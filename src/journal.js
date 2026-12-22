import {arabic,dateAt} from './waiting.js'
import {totals} from './care.js'

export function memories(c) {
  const {esc,icon,data,now}=c
  const today=dateAt(now)
  function list() {
    const groups=new Map()
    const notes=data.notes.map((note,i)=>({...note,i})).sort((a,b)=>b.date.localeCompare(a.date))
    for(const note of notes){
      const title=new Date(note.date).toLocaleDateString('ar-EG',{month:'long',year:'numeric'})
      if(!groups.has(title))groups.set(title,[])
      groups.get(title).push(note)
    }
    const sheet=c.modal('أول مرة',`<div class="stack">
      <button class="btn" id="newMoment">${icon('plus')} دوّن ذكرى</button>
      ${notes.length?[...groups].map(([month,items])=>`<section class="card">
      <h3>${month}</h3>${items.map(item=>`<button class="row-btn" data-moment="${item.i}">${icon('star')}<span>${esc(item.text)}<br><span class="tiny">${esc(item.date)} · ${esc(item.by)}</span></span>${icon('pencil',16)}</button>`).join('')}</section>`).join(''):'<p>أول ابتسامة أو ضحكة، اكتبوا لحظاتكم الحلوة هنا.</p>'}
      </div>`)
    sheet.querySelector('#newMoment').onclick=()=>edit()
    sheet.querySelectorAll('[data-moment]').forEach(button=>button.onclick=()=>edit(+button.dataset.moment))
  }
  function edit(index) {
    const entry=data.notes[index]
    const box=c.modal(entry?'تعديل الذكرى':'ذكرى جديدة',`<form class="stack">
      <label class="field">وش صار اليوم؟<textarea required maxlength="240" rows="3" name="text" placeholder="أول مرّة ابتسم لنا…">${esc(entry?.text)}</textarea></label>
      <label class="field">التاريخ<input name="date" type="date" required value="${esc(entry?.date||today)}" max="${today}"></label>
      <button class="btn" type="submit">حفظ الذكرى</button>
      ${entry?'<button class="btn ghost" id="forget" type="button">حذف الذكرى</button>':''}
      </form>`)
    const notes=[...data.notes]
    box.querySelector('form').onsubmit=e=>{
      e.preventDefault()
      const f=new FormData(e.target)
      if(!f.get('text').trim())return c.toast('اكتب الذكرى أولًا')
      notes[index??notes.length]={date:f.get('date'),text:f.get('text').trim(),by:c.user}
      c.save({notes},'حفظنا الذكرى')
    }
    if(entry)box.querySelector('#forget').onclick=()=>{
      const prompt=c.modal('نحذف الذكرى؟','<button class="btn" id="confirm">تأكيد الحذف</button>')
      prompt.querySelector('#confirm').onclick=()=>c.save({notes:notes.filter((_,i)=>i!==index)},'حُذفت الذكرى')
    }
  }
  list()
}

export function report(c,days=1){
  const {icon,now,data}=c
  const begin=now-days*86400000, t=totals(data.events,begin,now+1)
  const date=n=>new Date(n).toLocaleString('ar-EG',{dateStyle:'medium',timeStyle:'short',timeZone:'Asia/Riyadh'})
  const rows=[
    ['النوم المسجّل',t.sleep?arabic(Math.floor(t.sleep/60000))+' دقيقة'+(t.ongoing?' · يشمل الجاري':''):'ما فيه تسجيل'],
    ['رضاعة طبيعية',arabic(t.feed-t.bottles)],
    ['رضّاعات',arabic(t.bottles)],
    ['كمية الحليب المسجّلة',t.measured?arabic(t.ml)+' مل من '+arabic(t.measured)+' من أصل '+arabic(t.bottles):'غير مسجّلة'],
    ['تغييرات الحفاض',arabic(t.diapers)],
    ['منها بول',arabic(t.wet)],
    ['منها براز',arabic(t.dirty)]
  ]
  const el=c.modal('ملخص زيارة الطبيب',`<section class="stack report">
    ${c.demo?'<b>تجربة · بيانات وهمية</b>':''}
    <div class="pair"><button class="btn ${days===1?'':'secondary'}" id="one">آخر ٢٤ ساعة</button><button class="btn ${days===7?'':'secondary'}" id="seven">آخر ٧ أيام</button></div>
    <p>من ${date(begin)} إلى ${date(now)}</p>
    <div>${rows.map(([label,result])=>`<div class="pair" style="justify-content:space-between;padding:9px 0;border-bottom:1px solid var(--line)"><span>${label}</span><b>${result}</b></div>`).join('')}</div>
    <p class="tiny">الملخص يعتمد على ما أدخلته الأسرة. قد تكون بعض الأحداث والكميات غير مسجّلة.</p>
    ${c.demo?'':'<button class="btn" id="print">'+icon('download')+' طباعة أو حفظ PDF</button>'}</section>`)
  el.querySelector('#one').onclick=()=>report(c,1)
  el.querySelector('#seven').onclick=()=>report(c,7)
  if(!c.demo)el.querySelector('#print').onclick=()=>window.print()
}
