// Transcribed reference, not an automated schedule or an eligibility engine.
// See docs/saudi-vaccinations.md for provenance and verification limits.
const ministry = 'https://www.moh.gov.sa'
export const reference = Object.freeze({
  page: ministry + '/HealthAwareness/EducationalContent/Vaccination/Pages/vaccination1.aspx',
  pdf: ministry + '/en/HealthAwareness/EducationalContent/HealthTips/Documents/Immunization-Schedule.pdf',
  guide: ministry + '/eServices/cards/Documents/Vaccination-Follow-up.pdf',
  version: 'd9f2492b109b8826427a04e9fc94bff360e743e1eb4c421b110f446bac0c4001',
  reviewed: '2026-12-22',
  currentForClinicalUse: false
})
const names = {
  HepB:'التهاب الكبد ب', HepA:'التهاب الكبد أ', BCG:'السل', RV:'فيروس الروتا',
  DTaP:'الثلاثي البكتيري للأطفال', Tdap:'الثلاثي البكتيري المخفّض المحتوى',
  Hib:'المستدمية النزلية ب', PCV:'المكورات الرئوية المقترن',
  IPV:'شلل الأطفال المعطّل', OPV:'شلل الأطفال الفموي', Measles:'الحصبة المفردة',
  MMR:'الحصبة والنكاف والحصبة الألمانية', MCV4:'المكورات السحائية الرباعي',
  Varicella:'الجديري المائي', HPV:'فيروس الورم الحليمي البشري'
}
const early = 'HepB RV DTaP Hib PCV IPV'
const visits = [
  [0, 'عند الولادة', 'HepB'],
  [2, 'عمر شهرين', early],
  [4, 'عمر ٤ أشهر', early],
  [6, 'عمر ٦ أشهر', 'BCG ' + early + ' OPV'],
  [9, 'عمر ٩ أشهر', 'Measles MCV4'],
  [12, 'عمر سنة', 'PCV OPV MCV4 MMR'],
  [18, 'عمر سنة ونصف', 'DTaP Hib OPV HepA Varicella MMR'],
  [24, 'عمر سنتين', 'HepA'],
  [48, 'من ٤ إلى ٦ سنوات', 'DTaP OPV Varicella MMR', 72],
  [132, 'عمر ١١ سنة', 'Tdap HPV'],
  [144, 'عمر ١٢ سنة', 'HPV'],
  [216, 'عمر ١٨ سنة', 'MCV4']
].map(([months, title, list, end]) => ({id:'m' + months, months, title, codes:list.split(' '), end}))

// Dates are Gregorian in the family time zone. Compute every age from birth.
export function ageDate(birth, months) {
  const [y, m, d] = birth.split('-').map(Number)
  const last = new Date(Date.UTC(y, m + months, 0)).getUTCDate()
  return new Date(Date.UTC(y, m + months - 1, Math.min(last, d))).toISOString().slice(0,10)
}
const civil = ms => new Date(ms + 10800000).toISOString().slice(0, 10)
const dateFormat = new Intl.DateTimeFormat('ar-SA-u-ca-gregory-nu-arab', {
  day:'numeric', month:'long', year:'numeric', timeZone:'Asia/Riyadh'
})
const timeFormat = new Intl.DateTimeFormat('ar-SA-u-ca-gregory-nu-arab', {
  hour:'numeric', minute:'2-digit', timeZone:'Asia/Riyadh'
})
const dayText = day => {
  const date = Date.parse(day + 'T12:00:00+03:00')
  return Number.isFinite(date) ? dateFormat.format(date) : 'راجع التاريخ'
}
const timeText = stamp => Number.isFinite(stamp) && Math.abs(stamp) < 8.64e15 ? timeFormat.format(stamp) : 'راجع الوقت'
const link = (url, title) => `<a href="${url}" target="_blank" rel="noopener noreferrer">${title} ↗</a>`

function details(ctx, visit) {
  const value = ctx.data.born && ctx.data.vaccines?.[visit.id]
  const entries = value?.entries || []
  return { entries, appointment:value?.appointment, codes:new Set(entries.flatMap(item => item.codes)) }
}

function initialVisit(ctx) {
  if (!ctx.data.born) return visits[0]
  const bookings = visits.map(v => [v, details(ctx, v).appointment?.at])
    .filter(([,at]) => at >= ctx.now)
    .sort((a,b) => a[1]-b[1])
  if (bookings.length) return bookings[0][0]
  if (!ctx.data.birth) return visits[0]
  const today = civil(ctx.now)
  return visits.filter(v => ageDate(ctx.data.birth, v.months) <= today).at(-1) || visits[0]
}

function appointmentText(a) {
  return dayText(a.day) + ' • ' + timeText(a.at)
}

export function vaccineReminder(ctx) {
  const visit = initialVisit(ctx)
  const { appointment:a } = details(ctx, visit)
  return `<button type="button" class="vx-reminder card" data-go="vaccines">
    <span class="vx-badge">${ctx.icon('calendar-days',24)}</span>
    <span><strong>${a ? 'موعد المركز' : 'جدول التطعيمات'}</strong>
    <small>${a ? appointmentText(a) : 'استعرض الأعمار وسجّل مواعيدك'}</small></span>
    ${ctx.icon('chevron-left',20)}</button>`
}

const ageOption = (ctx,v,selected) => {
  const {entries,appointment} = details(ctx,v)
  const hint = appointment ? 'موعد مسجّل' : entries.length ? 'فيه تسجيلات' : ''
  return `<button type="button" data-vx-age="${v.id}" aria-pressed="${v === selected}">
    <span>${v.title}</span>
    ${hint ? `<small>${ctx.icon(appointment?'calendar-days':'check',15)} ${hint}</small>` : ''}
  </button>`
}

export function vaccines(ctx) {
  const previous = globalThis.document?.querySelector('[data-vx-age][aria-pressed="true"]')
  const selected = visits.find(v => v.id === previous?.dataset.vxAge) || initialVisit(ctx)
  return `<section class="vx" aria-labelledby="vx-title">
    <div class="vx-header">
      <div class="vx-row"><span class="vx-badge">${ctx.icon('shield-check',27)}</span>
        <div><h1 id="vx-title">التطعيمات</h1>
        <p>${ctx.data.born ? 'دوّن مواعيد المركز وما تأكّدت منه في سجل برهومي.' : 'استعرض جدول الوزارة، وبعد الولادة تقدر تسجّل المواعيد والتطعيمات.'}</p></div>
      </div>
      ${link(reference.pdf,'جدول الوزارة')}
    </div>
    <div class="vx-layout">
      <div class="vx-nav">
        <h2>العمر في جدول الوزارة</h2>
        <div class="vx-ages" role="group" aria-label="اختر العمر">
          ${visits.map(v => ageOption(ctx,v,selected)).join('')}
        </div>
      </div>
      <div id="vx-detail">${visitDetail(ctx,selected)}</div>
    </div>
    <details class="vx-foot card">
      <summary>عن الجدول ومصادره ${ctx.icon('chevron-down',18)}</summary>
      <p>نقلنا الأعمار وأسماء اللقاحات من ملف الوزارة المُنشأ عام ٢٠١٩. راجعنا محتواه في ٢٢ ديسمبر ٢٠٢٦. قد تتغيّر التوصيات، فطابقها مع المركز وسجل صحتي قبل الاعتماد عليها.</p>
      <p>يظهر لقاح الإنفلونزا في الجدول من عمر ٦ أشهر. اسأل المركز عن الجرعات المناسبة. يشير الملف القديم عند لقاح الورم الحليمي إلى البنات فقط، وتحتاج الأهلية الحالية إلى تأكيد من المركز.</p>
      <p>لمراجعة التطعيمات، افتح ملف التابع في تطبيق صحتي واختر «التطعيمات». التسجيل هنا يدوي ولا يغيّر بياناتك في صحتي.</p>
      <div class="vx-links">${link(reference.page,'وزارة الصحة')}${link(reference.pdf,'الجدول الوطني')}${link(reference.guide,'دليل صحتي')}</div>
    </details>
  </section>`
}

function visitDetail(ctx, v) {
  const {icon,esc,data,now} = ctx
  const {entries,appointment:a,codes} = details(ctx,v)
  const birthday = data.born && data.birth
  const atAge = birthday ? dayText(ageDate(birthday,v.months)) + (v.end ? ' – ' + dayText(ageDate(birthday,v.end)) : '') : ''
  const prior = (day) => birthday && day < birthday
  const dateConflict = entries.some(e => prior(e.date)) || (a && prior(a.day))
  return `<article class="card vx-content">
    <div>
      <h2>${v.title}</h2>
      ${atAge ? `<p>يوافق هذا العمر ${atAge} حسب الميلاد. أكّد الموعد مع المركز.</p>` : ''}
      ${dateConflict ? '<p role="alert">فيه تاريخ يسبق الميلاد. راجع التواريخ المسجّلة.</p>' : ''}
    </div>
    ${data.born ? `<section class="vx-book">
      <div class="vx-row">
        ${icon('calendar-days',23)}
        <div><h3>موعد المركز</h3><p>${a ? appointmentText(a) : 'ما سجّلنا موعدًا للحين'}</p>
          ${a?.place ? `<p>${esc(a.place)}</p>` : ''}
        </div>
        <button type="button" class="btn secondary" data-vx-action="appointment">
          ${a ? icon('pencil',17) + ' تعديل' : icon('plus',18) + ' أضف موعدًا'}</button>
      </div>
      ${a && a.at < now && !entries.length ? `<p>تبغى تراجع سجل صحتي؟ ${link(reference.guide,'الطريقة')}</p>` : ''}
      ${ctx.demo && a?.preview && a.at >= now ? '<p>معاينة التذكير فقط · «عندك موعد قريب» قبل يوم وقبل ساعتين.</p>' : ''}
    </section>` : ''}
    <section>
      <div class="vx-row">
        <h3>اللقاحات في الجدول</h3>
        ${data.born ? `<button type="button" class="btn" data-vx-action="add">${icon('plus',18)} سجّل تطعيمًا</button>` : ''}
      </div>
      <p class="vx-explain">قد تجمع حقنة واحدة أكثر من لقاح. تأكّد من الجدول الحالي مع المركز أو صحتي.</p>
      <ul class="vx-list">${v.codes.map(code => `<li>
        <span>${names[code]}${code === 'HPV' ? ' *' : ''}</span><bdi dir="ltr">${code}</bdi>
        ${codes.has(code) ? `<small>${icon('check',15)} مسجّل</small>` : ''}
      </li>`).join('')}</ul>
      ${v.codes.includes('HPV') ? '<p>* ورد في الملف للبنات فقط. تحقّق من الأهلية الحالية مع المركز.</p>' : ''}
      ${v.months === 6 ? '<p>وردت الإنفلونزا في شريط منفصل من عمر ٦ أشهر. اسأل المركز عن توقيتها.</p>' : ''}
    </section>
    ${data.born ? `<section>
      <h3>اللي تسجّل</h3>
      ${entries.length ? entries.map((e,index) => `<button type="button" class="vx-entry" data-vx-action="edit" data-vx-index="${index}">
        <span><strong>${esc(e.label || e.codes.map(c => names[c]).join('، '))}</strong>
          ${e.label && e.codes.length ? `<small>${esc(e.codes.map(c => names[c]).join('، '))}</small>` : ''}
          ${!e.codes.length ? '<small>نحتاج نطابقها مع المركز</small>' : ''}
          <small>${dayText(e.date)} · ${esc(e.source)} · سجّله ${esc(e.by)}</small>
          ${e.editedBy ? `<small>آخر تعديل من ${esc(e.editedBy)}</small>` : ''}
        </span>
        <span>${icon('pencil',16)} تعديل</span></button>`).join('') :
        '<p>ما فيه تطعيمات مسجّلة لهذا العمر. تقدر تنقلها من صحتي أو بطاقة التطعيم.</p>'}
    </section>` : ''}
  </article>`
}

function editor(ctx, v, action, index) {
  const {esc, data, now, user, demo} = ctx
  const {appointment, entries} = details(ctx,v)
  const isTime = action === 'appointment'
  const existing = isTime ? appointment : entries[index]
  const title = isTime ? (existing ? 'تعديل الموعد' : 'أضف موعدًا') : (existing ? 'تعديل التطعيم' : 'سجّل تطعيمًا')
  const min = data.birth ? ` min="${esc(data.birth)}"` : ''
  const others = entries.filter((_,i) => i !== index)
  const taken = new Set(others.flatMap(e => e.codes))
  const sources = ['نقلته من صحتي', 'بطاقة التطعيم', 'المركز الصحي']
  const part = isTime ? `
    <label class="field">تاريخ الموعد
      <input type="date" name="day" required${min} value="${esc(existing?.day || '')}"></label>
    <label class="field">الساعة بتوقيت الرياض
      <input type="time" name="time" required value="${esc(existing?.time || '')}"></label>
    <label class="field">اسم المركز (اختياري)
      <input type="text" name="place" maxlength="80" value="${esc(existing?.place || '')}" placeholder="مثال، مركز الحي"></label>
    ${demo ? `<label class="vx-choice"><input type="checkbox" name="preview" ${existing?.preview !== false ? 'checked' : ''}>معاينة التذكير في التجربة</label>` : ''}
    <p>أدخل موعدًا حجزته بنفسك. الحفظ هنا للتدوين فقط، ولا يرسل إشعارات.</p>
  ` : `
    <fieldset>
      <legend>اختر ما تأكّدت منه فقط</legend>
      ${v.codes.map(code => `<label class="vx-choice">
        <input type="checkbox" name="codes" value="${code}" ${taken.has(code) ? 'disabled' : ''} ${existing?.codes.includes(code) ? 'checked' : ''}>
        <span>${names[code]} ${taken.has(code) ? '· مسجّل' : ''}</span><bdi dir="ltr">${code}</bdi>
      </label>`).join('')}
    </fieldset>
    <label class="field">الاسم كما ورد في السجل (اختياري)
      <input name="label" maxlength="100" value="${esc(existing?.label || '')}" placeholder="اسم اللقاح المركّب أو غير المدرج"></label>
    <label class="field">تاريخ إعطاء التطعيم
      <input type="date" name="date" required${min} max="${civil(now)}" value="${esc(existing?.date || civil(now))}"></label>
    <label class="field">مصدر المعلومة
      <select name="source" required>
        <option value="">اختر المصدر</option>
        ${sources.map(s => `<option ${existing?.source === s ? 'selected' : ''}>${s}</option>`).join('')}
      </select></label>
  `
  const box = ctx.modal(title, `<form id="vx-form">
    <strong>${v.title}</strong>
    ${part}
    <p role="alert" hidden></p>
    <button type="submit" class="btn">${isTime ? 'حفظ الموعد' : 'حفظ التطعيم'}</button>
    ${existing ? `<button type="button" class="btn ghost" data-remove>${isTime ? 'إلغاء الموعد' : 'حذف التسجيل'}</button>` : ''}
  </form>`)
  const form = box.querySelector('#vx-form')
  const alert = form.querySelector('[role="alert"]')
  const warn = message => {
    alert.hidden = false
    alert.textContent = message
    alert.scrollIntoView({block:'nearest'})
  }
  let submitting = false
  async function commit(item) {
    if (submitting) return
    submitting = true
    const next = {...(data.vaccines?.[v.id] || {})}
    if (isTime) next.appointment = item
    else if (!existing) next.entries = [...entries,item]
    else next.entries = item ? entries.map((e,i) => i === index ? item : e) : others
    const message = isTime ? (item ? 'حفظنا الموعد' : 'ألغينا الموعد') : (item ? 'حفظنا التطعيم' : 'حذفنا التسجيل')
    try {
      await ctx.save({vaccines:{...data.vaccines,[v.id]:next}},message)
    } finally { submitting = false }
  }
  form.onsubmit = event => {
    event.preventDefault()
    const f = new FormData(form)
    const tracking = {
      by:existing?.by || user,
      reference:existing?.reference || reference.version,
      ...(existing ? {editedBy:user} : {})
    }
    if (isTime) {
      const day = f.get('day'), time = f.get('time')
      const at = Date.parse(day+'T'+time+'+03:00')
      if (!Number.isFinite(at) || day.length !== 10) return warn('راجع تاريخ الموعد ووقته.')
      return commit({day,time,at,place:f.get('place').trim(),preview:demo && f.has('preview'), ...tracking})
    }
    const codes = f.getAll('codes')
    const label = f.get('label').trim()
    if (!codes.length && !label) return warn('اختر لقاحًا أو اكتب اسمه كما ورد في السجل.')
    if (codes.some(c => taken.has(c))) return warn('هذا اللقاح مسجّل مسبقًا ضمن هذه الزيارة.')
    if (!codes.length && others.some(e => !e.codes.length && e.label === label && e.date === f.get('date')))
      return warn('هذا الاسم مسجّل في التاريخ نفسه. راجع الإدخال السابق.')
    return commit({codes,label,date:f.get('date'),source:f.get('source'),...tracking})
  }
  const remove = form.querySelector('[data-remove]')
  if (remove) remove.onclick = () => {
    const note = isTime ? 'ينحذف الموعد من برهومي فقط. حجز المركز والتطعيمات المسجّلة ما تتغيّر.' : 'ينحذف هذا التسجيل من برهومي فقط. سجل صحتي ما يتغيّر.'
    const confirm = ctx.modal(isTime ? 'إلغاء الموعد؟' : 'حذف التسجيل؟', `<div class="vx-delete">
      <p>${note}</p><button type="button" class="btn">تأكيد</button>
      <button type="button" class="btn ghost">تراجع</button></div>`)
    confirm.querySelector('.vx-delete .btn').onclick = () => commit(null)
    confirm.querySelector('.vx-delete .ghost').onclick = ctx.close
  }
}

export function bindVaccines(ctx) {
  const root = document.querySelector('.vx')
  if (!root) return
  const bar = root.querySelector('.vx-ages')
  function reveal(button) {
    const rect = button.getBoundingClientRect()
    const box = bar.getBoundingClientRect()
    if (rect.left < box.left || rect.right > box.right) {
      bar.scrollLeft += (rect.left + rect.right - box.left - box.right) / 2
    }
  }
  let current = bar.querySelector('[aria-pressed="true"]')
  reveal(current)
  root.onclick = event => {
    const button = event.target.closest('button')
    if (!button) return
    const {vxAge,vxAction,vxIndex} = button.dataset
    if (vxAge) {
      current.setAttribute('aria-pressed','false')
      current = button
      current.setAttribute('aria-pressed','true')
      reveal(button)
    }
    const visit = visits.find(v => v.id === current.dataset.vxAge)
    if (vxAge) root.querySelector('#vx-detail').innerHTML = visitDetail(ctx,visit)
    if (vxAction && ctx.data.born) editor(ctx,visit,vxAction,Number(vxIndex))
  }
}
