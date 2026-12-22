// The family calendar uses Riyadh time, independent of each phone's timezone.
const minute = 60_000, hour = 60 * minute, day = 24 * hour
const dateKey = t => new Date(t + 3 * hour).toISOString().slice(0, 10)
const inputTime = t => new Date(t + 3 * hour).toISOString().slice(0, 16)
const parseTime = value => Date.parse(value + '+03:00')
const midnight = key => parseTime(key + 'T00:00')
const fmt = settings => new Intl.DateTimeFormat('ar-EG-u-ca-gregory', {timeZone:'Asia/Riyadh', ...settings})
const clock = fmt({hour:'numeric', minute:'2-digit',hour12:true})
const calendar = fmt({day:'numeric', month:'short', year:'numeric'})
const when = (t,now) => dateKey(t)===dateKey(now) ? clock.format(t) : calendar.format(t)+'، '+clock.format(t)
const ar = value => String(value).replace(/[0-9]/g, n=>'٠١٢٣٤٥٦٧٨٩'[n])
const safe = val => String(val ?? '').replace(/[<>&"']/g, c=>({'<':'&lt;','>':'&gt;','&':'&amp;','"':'&quot;',"'":'&#39;'}[c]))
const human = ms => {
  const m = Math.max(0,Math.floor(ms/minute)), h=Math.floor(m/60)
  if (!m) return 'أقل من دقيقة'
  return [h ? ar(h)+' س' : '', m%60 ? ar(m%60)+' د' : ''].filter(Boolean).join(' و')
}
const elapsed = (t,now) => now-t<minute ? 'الآن' : 'من '+human(now-t)
const symbols={
  sleep:'<path d="M20.8 14A9 9 0 0 1 10 3.2a9 9 0 1 0 10.8 10.8Z" fill="currentColor" fill-opacity=".2"/><path d="m17 2 1 3 3 1-3 1-1 3-1-3-3-1 3-1 1-3Z"/>',
  sun:'<circle cx="12" cy="12" r="5" fill="currentColor" fill-opacity=".25"/><path d="M12 1v2m0 18v2M1 12h2m18 0h2M4 4l1.5 1.5M18.5 18.5 20 20M4 20l1.5-1.5M18.5 5.5 20 4"/>',
  feed:'<g transform="rotate(32 12 12)"><path d="M7 10v9a2.5 2.5 0 0 0 2.5 2.5h5A2.5 2.5 0 0 0 17 19v-9Z" fill="currentColor" fill-opacity=".15"/><rect x="6" y="7" width="12" height="3" rx="1"/><path d="M7 7c0-2 3-2 3-3.5a2 2 0 1 1 4 0C14 5 17 5 17 7M7 14h4m-4 3h2"/></g>',
  diaper:'<path d="M2 6c0-1 .5-1.5 1.5-1.5h17Q22 4.5 22 6v4a10 10 0 0 1-20 0Z" fill="currentColor" fill-opacity=".15"/><path d="M2 8h20M2 12q6 1 7 7m13-7q-6 1-7 7M6 8v2m12-2v2"/>',
  arrow:'<path d="m14 6-6 6 6 6"/>',
  plus:'<path d="M12 5v14M5 12h14"/>',
  edit:'<path d="M14 5l5 5M4 20l5-1L21 7a2 2 0 0 0 0-3l-1-1a2 2 0 0 0-3 0L5 15Z"/>',
  note:'<path d="M6 3h12q3 0 3 3v9q0 3-3 3H9l-6 4V6q0-3 3-3ZM8 8h8m-8 5h5"/>'
}
const ico = name=>`<svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round" stroke-linecap="round">${symbols[name]||''}</svg>`
const badge = kind=>`<span class="bb-badge bb-${safe(kind)}">${ico(kind)}</span>`
const allKinds = {sleep:'النوم',feed:'الرضاعة',diaper:'الحفاض'}
const button=(action,label,cls='')=>`<button type="button" class="bb-btn ${cls}" data-care="${safe(action)}">${label}</button>`
const diapers = {wet:'نمبر ١ · بول',dirty:'نمبر ٢ · براز',both:'الاثنين'}
const feedKinds = {bottle:'رضّاعة',nursing:'طبيعي'}
const stool = ['طبيعي','لين','سائل','قاسي']
const uid = () => globalThis.crypto?.randomUUID?.() || Date.now()+'-'+Math.random().toString(36).slice(2)
const sortLatest = (a,b)=> b.start - a.start || b.updated-a.updated
const list = data => (data.events||[]).filter(e=>!e.deleted).sort(sortLatest)
const appearance = e => e.type==='sleep' ? 'sleep' : e.type==='diaper' ? 'diaper' : 'feed'
const labels = (e,now) => {
  if (e.type==='sleep') return e.end ? 'نوم · '+human(e.end-e.start) : 'نوم مستمر · '+human(now-e.start)
  if (e.type==='feed') return e.kind==='nursing' ?
    ['طبيعي',e.side,e.minutes ? ar(e.minutes)+' د':''].filter(Boolean).join(' · ') :
    ['رضّاعة',e.ml ? ar(e.ml)+' مل':'',e.milk].filter(Boolean).join(' · ')
  return ['حفاض',diapers[e.kind],e.consistency].filter(Boolean).join(' · ')
}
function credit(e){
  return safe(e.by)+(e.editedBy && e.editedBy!==e.by ? ' · '+(e.type==='sleep' && e.end && e.action!=='تعديل'?'صحى مع ':'عدّلها ')+safe(e.editedBy):'')
}
export function seedEvents(now) {
  const events = []
  function add(ago,by,type,props){
    const start = now-ago*minute
    events.push({id:uid(),type,by,editedBy:by,start,updated:start,...props})
  }
  add(275,'ماما','feed',{kind:'nursing',side:'يمين',minutes:14})
  add(265,'بابا','sleep',{end:now-170*minute,updated:now-170*minute,editedBy:'ماما'})
  add(121,'بابا','diaper',{kind:'both',consistency:'لين'})
  add(60,'ماما','feed',{kind:'bottle',ml:60})
  add(35,'بابا','sleep',{})
  return events
}
function rows(events,now) {
  return events.map(e=>`<button type="button" data-care="edit:${safe(e.id)}" class="bb-row">
    ${badge(appearance(e))}
    <span class="bb-main"><strong>${safe(labels(e,now))}</strong><small>${credit(e)}</small>${e.note?`<small>${safe(e.note)}</small>`:''}</span>
    <span class="bb-time">${when(e.start,now)}${e.end?`<small>حتى ${when(e.end,now)}</small>`:''}</span>
    ${ico('arrow')}</button>`).join('')
}
const overlaps = (e,a,b)=> e.type==='sleep'?e.start<b&&(!e.end||e.end>a):e.start>=a&&e.start<b
export function totals(events,a,b) {
  const period=events.filter(e=>!e.deleted&&overlaps(e,a,b))
  const sleep=period.filter(e=>e.type==='sleep')
  const feed=period.filter(e=>e.type==='feed')
  const bottles=feed.filter(e=>e.kind==='bottle'), measured=bottles.filter(e=>e.ml>0)
  const diapers=period.filter(e=>e.type==='diaper')
  return {
    sleep:sleep.reduce((sum,e)=>sum+Math.max(0,Math.min(e.end||b,b)-Math.max(a,e.start)),0),
    ongoing:sleep.some(e=>!e.end),
    feed:feed.length,bottles:bottles.length,measured:measured.length,ml:measured.reduce((n,e)=>n+Number(e.ml),0),
    diapers:diapers.length,wet:diapers.filter(e=>e.kind!=='dirty').length,dirty:diapers.filter(e=>e.kind!=='wet').length
  }
}
function stats(events,a,b){
  const t=totals(events,a,b)
  const measure=t.bottles ? t.measured ? ar(t.ml)+' مل'+(t.measured<t.bottles?' · '+ar(t.measured)+' من '+ar(t.bottles):'') : 'الكمية غير مسجلة':''
  return `<div class="bb-stats">
    <div>${badge('sleep')}<span>النوم</span><b>${t.sleep?human(t.sleep):t.ongoing?'الآن':'—'}</b>${t.ongoing?'<small>يشمل الجاري</small>':''}</div>
    <div>${badge('feed')}<span>الرضعات</span><b>${ar(t.feed)}</b><small>${measure}</small></div>
    <div>${badge('diaper')}<span>الحفاضات</span><b>${ar(t.diapers)}</b><small>بول ${ar(t.wet)} · براز ${ar(t.dirty)}</small></div>
  </div>`
}

let showLastDay = false, logDate='', kindFilter='', byFilter='', lastPage='', lastUser='', receipt=null
export function resetCare(){
  receipt=null
  showLastDay=false
  kindFilter=byFilter=logDate=lastPage=lastUser=''
}
const currentDay=(now)=>!logDate||logDate>dateKey(now)?dateKey(now):logDate
function options(values,selected,defaultLabel=''){
  return (defaultLabel?`<option value="">${safe(defaultLabel)}</option>`:'')+
    Object.entries(values).map(([key,value])=>`<option value="${safe(key)}" ${key===selected?'selected':''}>${safe(value)}</option>`).join('')
}
function logView({now},events){
  const key=currentDay(now), a=midnight(key), b=a+day
  const authors=[...new Set(events.map(e=>e.by))]
  if (!authors.includes(byFilter)) byFilter=''
  const filtered=events.filter(e=>overlaps(e,a,b)&&(!kindFilter||kindFilter===e.type)&&(!byFilter||byFilter===e.by))
  let visual=''
  for(const e of filtered){
    const left = Math.max(0,(e.start-a)/day*100)
    const width = Math.max(0,Math.min(b,e.end||now)-Math.max(a,e.start))/day*100
    visual+=`<i class="bb-${appearance(e)}" style="left:${left}%${e.type==='sleep'?';width:'+width+'%':''}"></i>`
  }
  return `<section class="card">
    <div class="bb-head"><h2>سجل برهومي</h2>${button('past',ico('plus')+'سجّل شيء فاتك','bb-text')}</div>
    <div class="bb-date">${button('prev','السابق')}<input type="date" id="bb-date" aria-label="تاريخ السجل" value="${key}" max="${dateKey(now)}"><button type="button" class="bb-btn" data-care="next" ${key===dateKey(now)?'disabled':''}>التالي</button></div>
    <div class="bb-fields"><select aria-label="النوع" id="bb-kind">${options(allKinds,kindFilter,'كل الأنواع')}</select><select id="bb-by" aria-label="من سجّل" >${options(Object.fromEntries(authors.map(x=>[x,x])),byFilter,'كل الأشخاص')}</select></div>
    <div class="bb-head"><h3>${key===dateKey(now)?'اليوم':calendar.format(a)}</h3>${key!==dateKey(now)||kindFilter||byFilter?button('today','رجوع لليوم','bb-text'):''}</div>
    ${stats(filtered,a,Math.min(now+1,b))}
    <div class="bb-chart" dir="ltr" aria-hidden="true">${visual}</div><div class="bb-axis" dir="ltr" aria-hidden="true"><span>٠</span><span>٦</span><span>١٢</span><span>١٨</span><span>٢٤</span></div>
    ${rows(filtered,now)||'<p class="bb-dim">ما فيه تسجيلات بهالاختيار.</p>'}
  </section>`
}
function missed(ctx){
  const since = ctx.data.seen?.[ctx.uid] || 0
  return ctx.data.events.filter(e=>e.updated>since).sort((a,b)=>(b.end||b.start)-(a.end||a.start))
}
function dashboard(ctx,events){
  const {data,now}=ctx
  const latest = type=>events.find(e=>e.type===type)
  const sleep=latest('sleep'), nap=sleep&&!sleep.end
  const start=sleep&&(sleep.end||sleep.start)
  const actionCard=(type,title,action)=>{
    const e=latest(type)
    return `<article class="card bb-action bb-${type}">
      <div class="bb-title">${badge(type)}<b>${title}</b></div>
      <strong>${e?elapsed(e.start,now):'ما سجّلنا للحين'}</strong>
      ${e?button('edit:'+e.id,safe(labels(e,now).replace('حفاض · ',''))+' · '+when(e.start,now),'bb-link'):'<small>بانتظار أول تسجيل</small>'}
      ${button(type,ico('plus')+action,'bb-accent')}
    </article>`
  }
  const changes = missed(ctx)
  const note = data.handoff
  return `<div class="bb-quick">
    <article class="card bb-state">
      ${ctx.mascot?`<div class="bb-bear" aria-hidden="true">${ctx.bear(nap?'sleep':'awake')}</div>`:''}
      <button type="button" class="bb-mascot" data-action="mascot" aria-label="${ctx.mascot?'إخفاء':'إظهار'} الشخصية" title="${ctx.mascot?'إخفاء':'إظهار'} الشخصية">${ctx.icon(ctx.mascot?'eye-off':'eye',18)}</button>
      <div class="bb-title">${badge(sleep&&!nap?'sun':'sleep')}<b>نوم برهومي</b></div>
      <h2>${sleep?(nap?'نايم ':'صاحي ')+elapsed(start,now):'ما سجّلنا نوم للحين'}</h2>
      ${sleep?button('edit:'+sleep.id,(nap?'نام ':'صحى ')+when(start,now)+' · '+safe(nap?sleep.by:sleep.editedBy||sleep.by)+ico('edit'),'bb-link'):button('pastSleep','أضف نومة سابقة','bb-link')}
      ${button('sleep',ico(nap?'sun':'sleep')+(nap?'صحى':'نام'),'bb-primary')}
    </article>
    ${actionCard('feed','آخر رضعة','رضعة جديدة')}
    ${actionCard('diaper','آخر حفاض','تغيير حفاض')}
  </div>
  <div class="bb-lower">
    <section class="card">
      <div class="bb-head"><h3>الملخص</h3><div class="bb-tabs">${button('daily','اليوم',showLastDay?'':'is-on')}${button('24h','آخر ٢٤ ساعة',showLastDay?'is-on':'')}</div></div>
      ${stats(events,showLastDay?now-day:midnight(dateKey(now)),now+1)}
      <button class="bb-handoff" type="button" data-care="handoff">${ico('note')}<span><strong>وش فاتني؟</strong><small>${note?.text&&!note.done?safe(note.text):changes.length?ar(changes.length)+' من التحديثات':'شوف الملخص أو اترك ملاحظة'}</small></span>${ico('arrow')}</button>
    </section>
    <section class="card">
      <div class="bb-head"><h3>آخر التسجيلات</h3>${button('log','عرض السجل '+ico('arrow'),'bb-text')}</div>
      ${rows(events.slice(0,3),now)||'<p class="bb-dim">بانتظار أول تسجيل</p>'}
      ${button('past',ico('plus')+'سجّل شيء فاتك','bb-wide')}
    </section>
  </div>`
}

function session(ctx){return [ctx.demo,ctx.uid].join('/')}
function notice(ctx) {
  const e=receipt?.event
  if(!e||receipt.until<Date.now()||!ctx.data.events.some(i=>i.id===e.id&&i.updated===e.updated))return ''
  return `<div class="bb-notice" role="status"><strong>${e.deleted?'تم الحذف':receipt.prev?'تم التحديث':'تم التسجيل'}</strong>
   ${e.deleted?'':button('edit:'+e.id,'تفاصيل','bb-text')}${button('undo','تراجع','bb-text')}${button('dismiss','×','bb-dismiss')}</div>`
}
export function care(ctx){
  const key=session(ctx)
  if (lastUser!==key||lastPage!==ctx.page){
    resetCare()
  }
  lastUser=key
  lastPage=ctx.page
  const events=list(ctx.data)
  return `<div class="bb">${notice(ctx)}${ctx.page==='log'?logView(ctx,events):dashboard(ctx,events)}</div>`
}

function editFields(e,now,dayKey){
  const historical=dayKey&&dayKey!==dateKey(now)
  const t=e.start??(historical?midnight(dayKey)+12*hour:now)
  const timeInput=(name,label,value)=>`<label>${label}<input required type="datetime-local" name="${name}" value="${inputTime(value)}" max="${inputTime(now)}"></label>`
  const select=(name,title,items,value,placeholder='')=>`<label>${title}<select name="${name}">${options(items,value,placeholder)}</select></label>`
  const optional=(name,title,values)=>select(name,title,Object.fromEntries(values.map(x=>[x,x])),e[name],'بدون تحديد')
  const number=(name,title)=>`<label>${title}<input inputmode="numeric" type="number" name="${name}" value="${safe(e[name]||'')}" min="1" max="9999" placeholder="اختياري"></label>`
  const nap=e.type==='sleep', newbornNap=nap&&!e.id
  return `<form class="bb-form" id="bb-form">
    ${e.id?`<small>سجّلها ${credit(e)}</small>`:''}
    ${timeInput('start',nap?'بداية النوم':'وقت التسجيل',newbornNap?t-30*minute:t)}
    <div class="bb-presets">${button('ago:0','الآن')}${button('ago:5','قبل ٥ دقايق')}${button('ago:15','قبل ربع ساعة')}</div>
    ${nap?(e.end||newbornNap?timeInput('end','وقت الاستيقاظ',e.end||t):'<small>النومة مستمرة</small>'):
     e.type==='feed'?`${select('kind','الرضاعة',feedKinds,e.kind)}
      <div class="bb-fields" data-when="bottle">${number('ml','الكمية (مل)')}${optional('milk','نوع الحليب',['مسحوب','صناعي','مختلط'])}</div>
      <div class="bb-fields" data-when="nursing">${number('minutes','المدة (دقائق)')}${optional('side','الجهة',['يمين','يسار','الجهتان'])}</div>`:
     `${select('kind','الحفاض',diapers,e.kind)}<div data-when="dirty both">${optional('consistency','القوام',stool)}</div>`}
    <label>ملاحظة<input type="text" name="note" maxlength="180" value="${safe(e.note)}" placeholder="اختياري"></label>
    <small role="alert" id="bb-error"></small>
    <button class="bb-btn bb-primary">حفظ</button>
    ${e.id?button('remove','حذف التسجيل','bb-danger'):''}
  </form>`
}
function invalid(e,events,now){
  if(!Number.isFinite(e.start)||e.start>now||e.end>now)return 'تحقّق من الوقت، ما نقدر نسجّل في المستقبل.'
  if(e.type==='sleep'&&!e.deleted){
    if(e.end!=null && (!Number.isFinite(e.end)||e.end<e.start))return 'وقت الاستيقاظ يسبق بداية النوم.'
    if(events.some(i=>i.type==='sleep'&&i.id!==e.id&&(!i.end&&!e.end||overlaps(i,e.start,e.end??Infinity))))return 'فيه نومة متداخلة مع هذا الوقت. راجع السجل.'
  }
  return ''
}
function detailsFromForm(form,old){
  const f = new FormData(form)
  const e={type:old.type,start:parseTime(f.get('start')),note:f.get('note').trim()}
  if(old.id)Object.assign(e,{id:old.id,by:old.by})
  if(inputTime(old.start??e.start)===f.get('start')&&old.start)e.start=old.start
  if(old.type==='sleep'&&f.get('end')){
    e.end=old.end&&inputTime(old.end)===f.get('end')?old.end:parseTime(f.get('end'))
  }
  for(const key of ['kind','consistency','milk','side','minutes','ml'])if(f.get(key)){
    e[key]=['minutes','ml'].includes(key)?Number(f.get(key)):f.get(key)
  }
  return e
}
export function bindCare(ctx) {
  const root=document.querySelector('.bb')
  if(!root)return
  const {data,user,now}=ctx
  const events=list(data)
  const revision=Math.max(now,1+Math.max(0,...data.events.map(e=>e.updated||0)))
  let busy=false
  const noteBox=root.querySelector('.bb-notice')
  if(noteBox){
    const expires=receipt.until
    setTimeout(()=>{
      noteBox.remove()
      if(receipt?.until===expires)receipt=null
    },Math.max(0,expires-Date.now()))
  }
  const listen=(node,cb)=>node.addEventListener('click',ev=>{
    const btn = ev.target.closest('[data-care]')
    if(!btn||busy)return
    const [act,arg]=btn.dataset.care.split(':')
    cb(act,arg)
  })
  function choose(title,buttons,cb,hint=''){
    const el=ctx.modal(title,`<div class="bb-choices">${hint?`<p>${safe(hint)}</p>`:''}
      ${buttons.map(([k,l])=>button(k,l,'bb-wide')).join('')}</div>`)
    listen(el.querySelector('.bb-choices'),cb)
  }
  async function commit(value,undo=false,force=false){
    if(busy)return
    const prev=data.events.find(e=>e.id===value.id)
    const error=invalid(value,events,now)
    if(error){ctx.toast(error);return}
    if(!value.id&&!force&&value.type!=='sleep'){
      const dupe=events.find(e=>e.type===value.type&&e.kind===value.kind&&Math.abs(e.start-value.start)<2*minute)
      if(dupe)return choose('فيه تسجيل مشابه', [['check','مراجعة التسجيل'],['keep','حفظ الاثنين']],op=>op==='check'?edit(dupe):commit(value,false,true),labels(dupe,now)+' · '+dupe.by)
    }
    const action=value.deleted?'حذف':prev&&!prev.end&&value.end?'صحى':prev?'تعديل':'تسجيل'
    const event={id:uid(),by:user,...value,updated:revision,editedBy:user,action}
    const next=prev?data.events.map(e=>e.id===event.id?event:e):[...data.events,event]
    const previousReceipt=receipt
    receipt=undo?null:{prev,event,until:Date.now()+12500}
    busy=true
    try{
      const ok=await ctx.save({events:next},undo?'تراجعنا عن آخر تغيير':'')
      if(!ok)receipt=previousReceipt
    }finally{busy=false}
  }
  function edit(e){
    const box=ctx.modal((e.id?'تعديل ':'تسجيل ')+allKinds[e.type],editFields(e,now,currentDay(now)))
    const form=box.querySelector('#bb-form')
    function updateFields(){
      form.querySelectorAll('[data-when]').forEach(group=>{
        group.hidden=!group.dataset.when.split(' ').includes(form.elements.kind.value)
        group.querySelectorAll('input,select').forEach(control=>control.disabled=group.hidden)
      })
    }
    updateFields()
    form.addEventListener('change',updateFields)
    form.addEventListener('submit',ev=>{
      ev.preventDefault()
      const value=detailsFromForm(form,e)
      const error=invalid(value,events,now)
      if(error){form.querySelector('#bb-error').textContent=error;return}
      commit(value)
    })
    listen(form,(act,arg)=>{
      if(act==='ago')form.elements.start.value=inputTime(now-Number(arg)*minute)
      if(act==='remove')choose('تحذف التسجيل؟',[['delete','تأكيد الحذف'],['no','رجوع']],op=>op==='delete'?commit({...e,deleted:true}):edit(e),labels(e,now)+' · '+when(e.start,now))
    })
  }
  function feed(){
    const last=events.find(e=>e.type==='feed'&&e.side)
    choose('رضعة جديدة',[['nursing','طبيعي'],['bottle',ico('feed')+'رضّاعة']],kind=>commit({type:'feed',kind,start:now}),last?'آخر جهة · '+last.side+' · '+when(last.start,now):'')
  }
  function diaper(){
    const last=events.find(e=>e.type==='diaper'&&e.kind!=='wet')
    choose('تغيير حفاض',Object.entries(diapers),kind=>{
      const save=consistency=>commit({type:'diaper',start:now,kind,consistency})
      if(kind==='wet')save('')
      else choose('قوام البراز',[...stool.map(x=>[x,x]),['skip','حفظ بدون تحديد']],c=>save(c==='skip'?'':c))
    },last?'آخر براز · '+when(last.start,now):'')
  }
  function handoff(){
    const changes=missed(ctx)
    const note=data.handoff||{}
    const latestChange=Math.max(0,...changes.map(e=>e.updated))
    const newEvents=changes.filter(e=>!e.deleted)
    const lastFeed=newEvents.find(e=>e.type==='feed')
    const lastNap=newEvents.find(e=>e.type==='sleep')
    const count=newEvents.filter(e=>e.type==='diaper').length
    const digest=[
      lastNap?(lastNap.end?'صحى برهومي ':'نام برهومي ')+when(lastNap.end||lastNap.start,now):'',
      lastFeed?'آخر رضعة · '+labels(lastFeed,now):'',
      count?'مرات تغيير الحفاض · '+ar(count):''
    ].filter(Boolean).join('، ')
    const el=ctx.modal('وش فاتني؟',`<div class="bb-form">
      <strong>${changes.length?'آخر التحديثات':'أنت على اطلاع'}</strong>
      ${digest?`<p>${safe(digest)}</p>`:''}
      <div class="bb-changes">${changes.map(e=>`<div><small>${safe(e.action||(e.deleted?'حذف':e.end?'صحى':e.editedBy!==e.by?'تعديل':'تسجيل'))} · ${safe(e.editedBy||e.by)} · ${when(e.start,now)}</small><br>${safe(labels(e,now))}</div>`).join('')}</div>
      ${changes.length?button('read','استلمت','bb-primary'):''}
      ${note.text?`<div>${safe(note.by)} · ${safe(note.text)} ${note.done?'✓ تمت':button('done','تمت')}</div>`:''}
      <label>ملاحظة لمن يستلم بعدك<input id="bb-note" placeholder="مثلاً، الرضّاعة النظيفة في الشنطة" maxlength="180"></label>
      ${button('write',note.text?'استبدال الملاحظة':'حفظ الملاحظة')}
    </div>`)
    listen(el.querySelector('.bb-form'),op=>{
      if(op==='read')ctx.save({seen:{...data.seen,[ctx.uid]:latestChange}},'تم استلام التحديثات')
      if(op==='done')ctx.save({handoff:{...note,done:true}},'تمت')
      if(op==='write'){
        const text=el.querySelector('#bb-note').value.trim()
        if(text)ctx.save({handoff:{text,by:user,done:false}},'حُفظت الملاحظة')
        else ctx.toast('أضف ملاحظتك أولًا')
      }
    })
  }
  const actions={
    sleep:()=>{
      const active=events.find(e=>e.type==='sleep'&&!e.end)
      return commit(active?{...active,end:now}:{type:'sleep',start:now})
    },
    feed,diaper,handoff,
    past:()=>choose('سجّل شيء فاتك',Object.entries(allKinds).map(([k,label])=>[k,ico(k)+label]),type=>edit({type})),
    pastSleep:()=>edit({type:'sleep'}),
    edit:id=>{const e=events.find(e=>e.id===id);if(e)edit(e)},
    dismiss:()=>{receipt=null;noteBox?.remove()},
    undo:()=>{
      if(!receipt)return
      const {prev,event}=receipt
      if(!data.events.some(e=>e.id===event.id&&e.updated===event.updated))return ctx.toast('تغيّر السجل. راجع آخر تحديث.')
      commit(prev||{...event,deleted:true},true)
    },
    daily:()=>{showLastDay=false;ctx.render()},
    '24h':()=>{showLastDay=true;ctx.render()},
    prev:()=>{logDate=dateKey(midnight(currentDay(now))-day);ctx.render()},
    next:()=>{logDate=dateKey(midnight(currentDay(now))+day);ctx.render()},
    today:()=>{kindFilter=byFilter=logDate='';ctx.render()},
    log:()=>ctx.go('log')
  }
  listen(root,(act,arg)=>actions[act]?.(arg))
  root.querySelector('#bb-date')?.addEventListener('change',e=>{logDate=e.target.value;ctx.render()})
  root.querySelector('#bb-kind')?.addEventListener('change',e=>{kindFilter=e.target.value;ctx.render()})
  root.querySelector('#bb-by')?.addEventListener('change',e=>{byFilter=e.target.value;ctx.render()})
}
