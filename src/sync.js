// Public Firebase web app settings only. See docs/firebase.md before enabling.
// Never put service account credentials or members' identities here.
const firebaseConfig = null
const familyId = 'home'
export const configured = Boolean(firebaseConfig?.projectId && firebaseConfig?.apiKey &&
  firebaseConfig?.authDomain && firebaseConfig?.appId)

function explain(err) {
  const messages = {
    'auth/unauthorized-domain': 'أضف نطاق الموقع إلى النطاقات المسموحة في Firebase.',
    'auth/operation-not-allowed': 'فعّل تسجيل الدخول بحساب Google في Firebase.',
    'auth/popup-blocked': 'اسمح بالنوافذ المنبثقة أو افتح الموقع في المتصفح وسجّل الدخول.',
    'auth/popup-closed-by-user': 'أُغلقت نافذة تسجيل الدخول.',
    'auth/cancelled-popup-request': 'أُلغيت محاولة تسجيل الدخول.',
    'auth/network-request-failed': 'تعذّر الاتصال بخدمة الدخول. تحقق من الشبكة.',
    'permission-denied': 'تحقّق من عضوية الحساب وصلاحيات سجل العائلة.',
    'unavailable': 'تعذّر الوصول إلى الخادم. تحقق من الاتصال ثم أعد المحاولة.',
    'unauthenticated': 'انتهت الجلسة. سجّل الدخول من جديد.',
    'aborted': 'تغيّر السجل من جهاز آخر. راجع آخر تحديث ثم أعد المحاولة.',
    'invalid-argument': 'تعذّر حفظ السجل. تحقق من قيم الحقول وحجم البيانات.'
  }
  return new Error(messages[err?.code] || 'تعذّر الاتصال بخدمة العائلة. تحقّق من الإعدادات والشبكة.')
}

let sdk
async function loadFirebase() {
  const [app, auth, store] = await Promise.all([
    import('https://www.gstatic.com/firebasejs/12.5.0/firebase-app.js'),
    import('https://www.gstatic.com/firebasejs/12.5.0/firebase-auth.js'),
    import('https://www.gstatic.com/firebasejs/12.5.0/firebase-firestore.js')
  ])
  const instance = app.initializeApp(firebaseConfig, 'barhomy')
  const session = auth.initializeAuth(instance, {
    persistence: auth.browserSessionPersistence,
    popupRedirectResolver: auth.browserPopupRedirectResolver
  })
  const db = store.initializeFirestore(instance, {
    localCache: store.memoryLocalCache(),
    ignoreUndefinedProperties: true
  })
  return { auth, store, session, db }
}

export async function connect({ onData, onStatus }) {
  if (!configured) throw new Error('لم تُجهّز المزامنة العائلية بعد.')
  onStatus('connecting', 'جارٍ الاتصال')
  let services
  try {
    services = await (sdk ??= loadFirebase())
  } catch (error) {
    sdk = undefined
    throw explain(error)
  }
  const { auth, session, store, db } = services
  const family = store.doc(db, 'families', familyId)
  const stop = []
  let closed = false, epoch = 0, member, ready = false, writing = false
  const status = (state, message) => { if (!closed) onStatus(state, message) }

  function clear() {
    epoch++
    for (const unsubscribe of stop.splice(0)) unsubscribe()
    ready = false
    member = undefined
    if (!closed) onData(null, 0, null)
  }

  function reject(error) {
    clear()
    status(['permission-denied', 'unauthenticated'].includes(error.code) ? 'blocked' : 'error',
      explain(error).message)
  }

  function offline() {
    ready = false
    status('offline', 'غير متصل · الحفظ متوقف')
  }
  function disconnected() {
    if (member) offline()
  }

  function watch(account) {
    if (closed) return
    clear()
    if (!account) return status('signedOut', 'سجّل الدخول للمشاركة')
    status('connecting', 'نتحقق من العضوية')
    const token = epoch
    const valid = () => !closed && token === epoch && session.currentUser?.uid === account.uid
    const listen = (ref, fn) => stop.push(store.onSnapshot(ref, {includeMetadataChanges:true},
      snap => {
        if (!valid() || snap.metadata.hasPendingWrites) return
        // Never trust a cached snapshot to authorize reading the family on this device.
        if (snap.metadata.fromCache || !navigator.onLine) return offline()
        fn(snap)
      },
      error => { if (valid()) reject(error) }
    ))
    const profile = store.doc(family, 'members', account.uid)
    let watching = false
    listen(profile, snap => {
      const data = snap.data()
      if (!data?.active || typeof data.name !== 'string' || !data.name.trim()) {
        return reject({code:'permission-denied'})
      }
      member = { id: account.uid, name: data.name.trim() }
      if (watching) return
      watching = true
      listen(family, current => {
        const document = current.data()
        // Firebase Console bootstrap document is {revision: 0} before the first save.
        if (document && (!Number.isInteger(document.revision) || document.revision < 0 ||
          (document.revision === 0 ? document.data != null : !document.data))) {
          return reject({code:'invalid-argument'})
        }
        ready = true
        onData(document?.data ?? null, document?.revision ?? 0, member)
        status('online', 'متزامن')
      })
    })
  }

  const stopAuth = auth.onAuthStateChanged(session, watch)
  window.addEventListener('offline', disconnected)
  const reconnect = () => {
    if (session.currentUser && !ready) watch(session.currentUser)
  }
  window.addEventListener('online', reconnect)

  async function save(data, baseRevision) {
    if (closed || !member || !ready || !navigator.onLine) throw explain({code:'unavailable'})
    if (writing) throw new Error('انتظر اكتمال الحفظ الحالي.')
    const token = epoch, uid = member.id
    const payload = structuredClone(data)
    const next = baseRevision + 1
    writing = true
    try {
      await store.runTransaction(db, async tx => {
        const doc = await tx.get(family)
        if (closed || token !== epoch || session.currentUser?.uid !== uid)
          throw {code:'unauthenticated'}
        if ((doc.data()?.revision ?? 0) !== baseRevision) throw {code:'aborted'}
        tx.set(family, {
          data: payload, revision: next, updatedBy: uid, updatedAt: store.serverTimestamp()
        })
      })
      if (closed || token !== epoch) throw {code:'unauthenticated'}
      return next
    } catch (error) {
      if (!closed && token === epoch && ['permission-denied','unauthenticated'].includes(error.code)) {
        reject(error)
      }
      throw explain(error)
    } finally {
      writing = false
    }
  }
  return {
    save,
    async signIn() {
      if (closed) throw explain({code:'unauthenticated'})
      const provider = new auth.GoogleAuthProvider()
      provider.setCustomParameters({prompt:'select_account'})
      try { await auth.signInWithPopup(session, provider) }
      catch (error) { throw explain(error) }
    },
    async signOut() {
      if (closed) return
      clear()
      try { await auth.signOut(session) }
      catch (error) { throw explain(error) }
    },
    close() {
      closed = true
      stopAuth()
      window.removeEventListener('offline', disconnected)
      window.removeEventListener('online', reconnect)
      clear()
    }
  }
}
