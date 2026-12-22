// Run against the local Firestore emulator only. See docs/firebase.md.
import { initializeTestEnvironment, assertFails, assertSucceeds } from '@firebase/rules-unit-testing'
import { getDocFromServer, setDoc, deleteDoc, collection, getDocs, serverTimestamp, doc, setLogLevel } from 'firebase/firestore'
import { readFile } from 'node:fs/promises'
import assert from 'node:assert/strict'

setLogLevel('error')
const env = await initializeTestEnvironment({
  projectId: 'demo-barhomy',
  firestore: { host: '127.0.0.1', port: 8189, rules: await readFile('firestore.rules', 'utf8') }
})
const profile = (db, id) => doc(db, 'families/home/members', id)
const family = db => doc(db, 'families/home')
const account = (id, provider='google.com') => env.authenticatedContext(id, {
  firebase: {sign_in_provider: provider}, email_verified:true
}).firestore()
const record = (updatedBy, revision) => ({
  updatedBy, revision, updatedAt:serverTimestamp(),
  data:{born:false, birth:'', due:'', birthTime:'', events:[], notes:[], tasks:[], seen:{}, vaccines:{}}
})
async function allow(id, active) {
  await env.withSecurityRulesDisabled(async ctx => setDoc(profile(ctx.firestore(), id), {active,name:id}))
}
try {
  await env.clearFirestore()
  const parent = account('a'), other = account('b'), helper = account('c'), outsider = account('d')
  const guest = env.unauthenticatedContext().firestore()
  for (const id of ['a','b','c']) await allow(id, true)
  await assertFails(setDoc(profile(outsider, 'd'), {active:true, name:'d'}))
  await assertFails(setDoc(profile(parent, 'd'), {active:true, name:'d'}))
  await assertFails(getDocFromServer(profile(outsider,'a')))
  await assertSucceeds(getDocFromServer(profile(parent,'a')))
  await assertFails(setDoc(family(outsider), record('d', 1)))
  await assertSucceeds(setDoc(family(parent), record('a',1)))
  for (const db of [guest, outsider, account('a','password')]) {
    await assertFails(getDocFromServer(family(db)))
    await assertFails(setDoc(family(db), record('d',2)))
  }
  await assertFails(getDocFromServer(doc(parent,'families/other')))
  await assertFails(getDocs(collection(parent,'families')))
  await assertFails(deleteDoc(family(parent)))
  await assertFails(setDoc(family(parent), record('c',2)))
  await assertFails(setDoc(family(parent), {...record('a',2),updatedAt:new Date(0)}))
  await assertFails(setDoc(family(parent), {...record('a',2),data:{}}))
  await assertFails(setDoc(family(parent), record('a',5)))
  const writes = await Promise.allSettled([
    setDoc(family(other), record('b',2)), setDoc(family(parent), record('a',2))
  ])
  assert.equal(writes.filter(result=>result.status==='fulfilled').length,1)
  await assertSucceeds(setDoc(family(helper), record('c',3)))
  assert.equal((await getDocFromServer(family(parent))).data().revision,3)
  await allow('c',false)
  await assertFails(getDocFromServer(family(helper)))
  await assertFails(setDoc(family(helper), record('c',4)))
  console.log('PASS: family isolation, role equality, revocation, ownership, schema and revision checks')
} finally {
  await env.cleanup()
}
