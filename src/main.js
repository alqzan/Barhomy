import {icon} from './icons.js'
import {memories,report} from './journal.js'
import {care,bindCare,seedEvents,resetCare} from './care.js'
import {vaccines,bindVaccines,vaccineReminder} from './vaccines.js'
import {configured,connect} from './sync.js'
import {sky,waiting,arabic,dateAt,days} from './waiting.js'

const $=s=>document.querySelector(s)
const app=$('#app'), sheet=$('#sheet'), body=$('#sheetBody')
const esc=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))
const blank=()=>({born:false,birth:'',birthTime:'',due:'',tasks:[],events:[],seen:{},notes:[],vaccines:{}})
const bear=pose=>`<img src="./assets/${pose==='sleep'?'sleep':'awake'}.png" alt="" draggable="false">`
const day=86400000, key='barhomy.home.v1', people=['بابا','ماما','المرافق']
const standalone=()=>matchMedia('(display-mode: standalone)').matches || navigator.standalone
const color=matchMedia('(prefers-color-scheme: dark)')
let localOK=true
function read(k,fallback){
  try{return JSON.parse(localStorage.getItem(k))??fallback}catch{localOK=false;return fallback}
}
function write(k,v){try{localStorage.setItem(k,JSON.stringify(v));return true}catch{toast('تعذّر الحفظ على الجهاز. تحقق من مساحة التخزين.');return false}}
let data=blank(),revision=0, member=null, remote=null, status='', statusText='', session=0
let page='home', demo=false, offset=0, role=0, fakePrefs={}, returnPage='home', busy=false, noNet=false
let installPrompt=null, toastTimer, prefs, uid, user, ctx, activeDemo='day'
function toast(message){
  clearTimeout(toastTimer)
  const el=sheet.open?$('#sheetMsg'):$('#notice')
  el.textContent=message
  toastTimer=setTimeout(()=>el.textContent='',3600)
}
function close(){if(sheet.open)sheet.close();body.replaceChildren();$('#sheetMsg').textContent=''}
function modal(title,html){
  $('#dialogTitle').textContent=title
  $('#sheetMsg').textContent=''
  $('#notice').textContent=''
  body.innerHTML=html
  if(!sheet.open)sheet.showModal()
  sheet.scrollTop=0
  return body
}
$('#sheet .icon-btn').innerHTML=icon('x')
sheet.addEventListener('click',e=>{
 if(e.target!==sheet)return
 const b=sheet.getBoundingClientRect()
 if(e.clientY<b.top||e.clientY>b.bottom||e.clientX<b.left||e.clientX>b.right)close()
})
sheet.addEventListener('cancel',e=>{e.preventDefault();close()})
function go(to){
 close()
 page=to
 render()
 window.scrollTo(0,0)
}
function resetUser(){
 resetCare()
 close()
 data=blank()
 member=null
 revision=0
 page='home'
}
function local(){
 const saved=read(key,null)
 data=saved?.data||blank()
 revision=saved?.revision||0
 statusText=localOK?'محفوظ على هذا الجهاز فقط':'التخزين غير متاح'
}
async function start(){
 const current=++session
 if(!configured){local();render();return}
 status='connecting'
 render()
 try{
  const link=await connect({
   onData(next,rev,who){
     if(session!==current)return
     if(!who){resetUser();render();return}
     if(member&&member.id!==who.id)resetUser()
     member=who
     data=next||blank()
     revision=rev
     render()
   },
   onStatus(s,msg){
     if(session!==current)return
     status=s;statusText=msg
     if(['blocked','signedOut'].includes(s))resetUser()
     render()
   }
  })
  if(session!==current)link.close()
  else {remote=link;render()}
 }catch(e){if(session===current){status='error';statusText=e.message;render()}}
}
function signIn(){
 const dialog=modal('دخول العائلة',`<div class="stack"><p>${esc(statusText)}</p><button class="btn" data-action="${status==='blocked'?'signout':'login'}">${status==='blocked'?'تغيير الحساب':'المتابعة بحساب Google'}</button></div>`)
 return dialog
}
function canWrite(){
 if(!demo&&configured&&!member){signIn();return false}
 return true
}
async function save(patch,message,base,token){
 if(busy||!canWrite())return false
 if(noNet){
   if(sheet.open){
    const msg=$('#sheetMsg')
    msg.innerHTML='<button class="btn" type="button">غير متصل · إعادة الاتصال والحفظ</button>'
    msg.firstChild.onclick=()=>{noNet=false;save(patch,message,base,token)}
   }else toast('ما انحفظ. أعد الاتصال من شريط التجربة ثم حاول مجددًا.')
   return false
 }
 if(!demo&&!configured&&read(key,null)?.revision>revision)local()
 if(base!==revision||token!==session){toast('تغيّر السجل. أغلق النافذة وراجع آخر تحديث.');render();return false}
 busy=true
 const next={...data,...patch}
 try{
  let rev=base+1
  if(!demo){
   if(configured){
    if(!remote||status!=='online')throw Error('تعذّر الاتصال. راجع الشبكة وأعد المحاولة.')
    rev=await remote.save(next,base)
   }else if(!write(key,{revision:rev,data:next}))return false
  }
  if(token!==session)return false
  if(revision<rev){revision=rev;data=next}
  close();render()
  if(message)toast(message)
  return true
 }catch(e){if(token===session)toast(e.message);return false}
 finally{busy=false}
}
function theme(){
 const dark=prefs.mode==='dark'||(!prefs.mode&&color.matches)
 document.documentElement.classList.toggle('dark',dark)
 $('meta[name="theme-color"]').content=dark?'#112d50':'#d2eeff'
}
function prefer(patch){
 prefs={...prefs,...patch}
 if(demo)fakePrefs[uid]=prefs
 else write('barhomy.pref.'+uid,prefs)
 render()
}
function opt(action,name,label,detail=''){
 return `<button class="row-btn" data-action="${action}">${icon(name)}<span>${label}${detail?`<br><span class="tiny">${esc(detail)}</span>`:''}</span>${icon('chevron-left',17)}</button>`
}
function settings(){
 const mode=prefs.mode==='dark'?'داكن':prefs.mode==='light'?'فاتح':'تلقائي'
 return `<section class="settings"><h1>الإعدادات</h1>
 <section class="card"><h2>المظهر والجوال</h2>
 ${opt('mode','moon','المظهر · '+mode)}
 ${opt('mascot',prefs.hidden?'eye':'eye-off',prefs.hidden?'إظهار شخصية برهومي':'إخفاء شخصية برهومي')}
 ${!demo?opt('install','smartphone',standalone()?'التطبيق مثبّت':'تثبيت التطبيق'):''}</section>
 <section class="card"><h2>العائلة</h2>
 ${demo?opt('roles','users','الدور التجريبي · '+user):configured?opt(member?'signout':'signin','cloud',member?'تسجيل الخروج · '+esc(user):'تسجيل الدخول',statusText):opt('nickname','user-round','اسم المسجّل · '+esc(user),'الحفظ محلي على هذا الجهاز. المزامنة غير مهيّأة.')}
 ${data.born?opt('birthday','calendar-heart','تاريخ الميلاد',data.birth||'أكمل تاريخ الميلاد')+opt('backwait','cloud','العودة إلى الانتظار','تبقى التسجيلات محفوظة'):opt('due','calendar-days','الموعد المتوقع',data.due)}
 ${opt('tasks','clipboard-list','تجهيزات أول يوم')}
 ${opt(demo?'exit':'try',demo?'log-out':'circle-play',demo?'الخروج من التجربة':'جرّب يوم مع برهومي')}
 </section>
 <section class="card"><h2>الخصوصية</h2>
 <p class="tiny">${demo?'التجربة مؤقتة. تنتهي بياناتها عند الخروج.':configured?'يشارك الأعضاء المصرح لهم نفس سجل العائلة.':'البيانات محفوظة في هذا المتصفح وقد تُفقد عند مسح بياناته. أي شخص يستخدم هذا المتصفح يستطيع رؤيتها.'}</p>
 ${!demo&&!configured?opt('backup','download','تنزيل نسخة من سجلي')+opt('erase','trash-2','مسح بيانات هذا الجهاز'):''}
 </section></section>`
}
function age(now){
 if(!data.birth)return 'بيبي برهومي'
 const d=Math.max(0,-days(data.birth,now))
 if(!d)return 'يومه الأول'
 const w=Math.floor(d/7),r=d%7
 return 'عمره '+(w?(w===1?'أسبوع':w===2?'أسبوعين':arabic(w)+(w<=10?' أسابيع':' أسبوعًا'))+(r?' و':''):'')+(r===1?'يوم':r===2?'يومين':r?arabic(r)+' أيام':'')
}
function strip(){
 return `<div class="strip"><span>تجربة <small>· بيانات وهمية</small></span>
 <button data-action="roles">${icon('users',16)} ${user}</button>
 <button data-action="clock">${icon('clock',15)} ${new Date(ctx.now).toLocaleTimeString('ar-SA',{timeZone:'Asia/Riyadh',hour:'numeric',minute:'2-digit'})}</button>
 <button data-action="scenarios" aria-label="خيارات التجربة">${icon('rotate-ccw',17)}</button>
 <button data-action="exit">خروج</button></div>`
}
function render(){
 uid=demo?'role'+role:member?.id||'device'
 prefs=demo?fakePrefs[uid]||{}:read('barhomy.pref.'+uid,{})
 user=demo?people[role]:member?.name||prefs.name||'بابا'
 theme()
 if(page==='home'&&data.born)page='now'
 if((page==='now'||page==='log')&&!data.born)page='home'
 const base=revision,token=session
 ctx={page,now:demo?Math.floor((Date.now()+offset)/60000)*60000:Date.now(),data,user,uid,demo,mascot:!prefs.hidden,bear,icon,esc,go,render,modal,close,toast,
 save:(patch,msg='')=>save(patch,msg,base,token)}
 const home=page==='home'
 const nav=data.born?[['now','house','الآن'],['log','history','السجل'],['vaccines','syringe','التطعيمات'],['settings','settings','الإعدادات']]:[['home','house','الانتظار'],['vaccines','syringe','التطعيمات'],['settings','settings','الإعدادات']]
 const selected=document.querySelector('.vx-ages [aria-pressed=true]')?.dataset.vxAge
 app.className=home?'waiting':''
 app.innerHTML=`${home?sky():''}<div class="wrap">
 <header class="bar">
 <button class="brand" data-go="home"><img width="49" height="49" src="./assets/logo.svg" alt="">بيبي برهومي</button>
 <div class="tools">
 ${!standalone()&&!demo&&home?`<button class="install pair" aria-label="تثبيت التطبيق" data-action="install">${icon('download',20)}<span>تثبيت التطبيق</span></button>`:''}
 ${home?`<button class="icon-btn" aria-label="الإعدادات" data-go="settings">${icon('settings',22)}</button>`:`<button class="icon-btn" aria-label="الرئيسية" data-go="home">${icon('arrow-left')}</button>`}
 </div></header>
 ${demo?strip():''}
 ${demo&&noNet?'<button class="btn secondary" data-action="offline">غير متصل · إعادة الاتصال</button>':''}
 ${configured&&!demo&&!member?`<button class="btn secondary" data-action="signin">${icon('user-round')}${status==='connecting'?'جارٍ الاتصال':'دخول العائلة'}</button>`:''}
 ${data.born?`<div class="statusbar">${icon('calendar-heart',18)} ${age(ctx.now)} <button data-go="settings">${demo?'محاكاة فقط':esc(statusText)}</button></div>`:''}
 <main id="content">${home?waiting(ctx):page==='settings'?settings():page==='vaccines'?vaccines(ctx):care(ctx)+(page==='now'?vaccineReminder(ctx):'<section class="card journal">'+opt('memories','star','أول مرة','ذكريات برهومي')+opt('report','clipboard-list','جهّز للزيارة','ملخص آخر ٢٤ ساعة أو ٧ أيام')+'</section>')}</main>
 ${home?'':`<nav class="dock" aria-label="التنقل">${nav.map(([id,i,text])=>`<button class="nav-item" data-go="${id}" ${page===id?'aria-current="page"':''}>${icon(i)}${text}</button>`).join('')}</nav>`}
 </div>`
 if(page==='vaccines'){
   bindVaccines(ctx)
   if(selected)document.querySelector(`[data-vx-age="${selected}"]`)?.click()
 }else if(['log','now'].includes(page))bindCare(ctx)
}

function form(title,fields,submit,cb,hint=''){
 const dialog=modal(title,`<form class="stack">${hint?'<p>'+hint+'</p>':''}${fields}<button type="submit" class="btn">${submit}</button></form>`)
 dialog.querySelector('form').onsubmit=e=>{e.preventDefault();cb(Object.fromEntries(new FormData(e.target)))}
}
function due(){
 if(!canWrite())return
 const c=ctx
 form('موعد الولادة المتوقع',`<label class="field">التاريخ المتوقع<input name="due" type="date" value="${esc(data.due)}"></label>${data.due?'<button type="button" class="btn ghost" id="clearDue">إزالة الموعد</button>':''}`,'حفظ',({due})=>c.save({due},'تم الحفظ'),'الموعد اختياري، والعدّ التنازلي تقريبي. الولادة تحتاج تأكيدك.')
 if($('#clearDue'))$('#clearDue').onclick=()=>c.save({due:''})
}
function birthday(){
 if(!canWrite())return
 const c=ctx,editing=data.born
 form(editing?'تعديل تاريخ الميلاد':'نوّرت الدنيا يا برهومي',`
 <label class="field">تاريخ الميلاد<input type="date" name="birth" required max="${dateAt(c.now)}" value="${esc(data.birth||dateAt(c.now))}"></label>
 <label class="field">الوقت بتوقيت الرياض (اختياري)<input type="time" name="birthTime" value="${esc(data.birthTime)}"></label>
 ${!editing?'<button type="button" class="btn secondary" id="skipBirth">بدء السجل بدون تاريخ</button>':''}`,editing?'حفظ التعديل':demo?'تأكيد الميلاد التجريبي':'تأكيد الميلاد',async ({birth,birthTime})=>{
 if(Date.parse(birth+'T'+(birthTime||'00:00')+':00+03:00')>c.now)return toast('وقت الميلاد ما يقدر يكون في المستقبل')
 if(data.events.some(e=>!e.deleted&&e.start<Date.parse(birth+'T'+(birthTime||'00:00')+':00+03:00')))return toast('فيه تسجيلات أقدم من الميلاد. راجع التاريخ أولًا.')
 if(await c.save({born:true,birth,birthTime},editing?'حُفظ التعديل':'')&&!editing)welcome()
 },editing?'يتغيّر العمر المحسوب فقط، وتبقى مواعيد المركز والتطعيمات كما هي.':demo?'هذا ميلاد تجريبي فقط.':configured?'بعد التأكيد يبدأ سجل الرعاية على كل أجهزة العائلة.':'يبدأ السجل على هذا الجهاز فقط. المزامنة العائلية غير مهيّأة.')
 if($('#skipBirth'))$('#skipBirth').onclick=()=>{
  form('البدء بدون تاريخ','', 'تأكيد بدء السجل',async()=>{if(await c.save({born:true}))welcome()},'تقدر تضيف تاريخ الميلاد لاحقًا من الإعدادات.')
 }
}
function welcome(){
 go('now')
 modal('نوّرت الدنيا يا برهومي',`<div class="welcome stack">${prefs.hidden?'':bear('awake')}<h2>يا هلا بأحلى بداية!</h2><button class="btn" data-action="close">نبدأ أول يوم</button></div>`)
}
function tasks(){
 if(!canWrite())return
 const c=ctx
 const list=(data.tasks.length||data.customTasks)?structuredClone(data.tasks):['جهّزنا حقيبة المستشفى','رتّبنا مكان نوم برهومي','جهّزنا كرسي السيارة','جرّبنا تسجيل نومة','تأكدنا من دخول العائلة'].map(text=>({text,done:false}))
 function paint(){
   const el=modal('تجهيزات أول يوم',`<div class="stack">
   <div>${list.map((x,i)=>`<div class="pair"><label class="task" style="flex:1"><input data-index="${i}" type="checkbox" ${x.done?'checked':''}><span>${esc(x.text)}</span></label><button class="icon-btn" style="flex:none" aria-label="حذف ${esc(x.text)}" data-remove="${i}">${icon('x',17)}</button></div>`).join('')}</div>
   <form class="pair"><input required aria-label="مهمة جديدة" name="task" placeholder="أضف تجهيزًا…" maxlength="90"><button class="btn secondary" style="flex:none" aria-label="إضافة">${icon('plus')}</button></form>
   <button id="saveTasks" class="btn">حفظ التجهيزات</button></div>`)
   el.querySelectorAll('[data-index]').forEach(box=>box.onchange=()=>list[box.dataset.index].done=box.checked)
   el.querySelectorAll('[data-remove]').forEach(b=>b.onclick=()=>{list.splice(+b.dataset.remove,1);paint()})
   el.querySelector('form').onsubmit=e=>{e.preventDefault();const text=e.target.task.value.trim();if(text){list.push({text,done:false});paint()}}
   $('#saveTasks').onclick=()=>{
     const pending=el.querySelector('input[name=task]').value.trim()
     const tasks=pending?[...list,{text:pending,done:false}]:list
     c.save({tasks,customTasks:true},'حُفظت التجهيزات')
   }
 }
 paint()
}
function install(){
 const ios=/iPhone|iPad|iPod/.test(navigator.userAgent)||navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1
 if(standalone())return toast('أنت داخل تطبيق بيبي برهومي')
 if(installPrompt){
   const prompt=installPrompt;installPrompt=null
   prompt.prompt().catch(()=>install())
   return
 }
 const apple=`<h3>على الآيفون والآيباد</h3><p>افتح الرابط في سفاري، اضغط «مشاركة» ${icon('share',18)} ثم «إضافة إلى الشاشة الرئيسية» ${icon('square-plus',18)}. فعّل «فتح كتطبيق ويب» إذا ظهر، ثم اضغط «إضافة».</p>`
 const android='<h3>على أندرويد</h3><p>افتح القائمة ⋮ في Chrome، ثم اختر «إضافة إلى الشاشة الرئيسية» وبعدها «تثبيت التطبيق».</p>'
 modal('تثبيت التطبيق',`<div class="stack welcome"><img src="./assets/icon-192.png" width="84" height="84" style="border-radius:22px" alt="أيقونة برهومي">${ios?apple+android:android+apple}<p class="tiny">لأفضل تجربة ثبّت التطبيق قبل أول تسجيل. قد يختلف تخزين المتصفح عن تخزين التطبيق.</p><button class="btn" data-action="close">تم</button></div>`)
}
function enter(which){
 if(!demo){
   returnPage=page
   ++session;remote?.close();remote=null
   fakePrefs={};role=0
 }
 ++session
 resetUser()
 demo=true;activeDemo=which;noNet=false
 const start=Date.parse(dateAt(Date.now())+'T'+(which==='night'?'23:40':'20:40')+':00+03:00')
 offset=start-Date.now()
 if(which==='wait')data.due=dateAt(start+12*day)
 else{
    data.born=true
    data.birth=dateAt(start-(which==='visit'?65:12)*day)
    if(which==='day')data.events=seedEvents(start)
 }
 go(which==='visit'?'vaccines':'home')
}
function exit(){
 ++session
 demo=false;offset=0;role=0;noNet=false;fakePrefs={}
 resetUser();page=returnPage
 start();scrollTo(0,0)
}
function scenarios(){
 modal(demo?'خيارات التجربة':'جرّب يوم مع برهومي',`<div class="stack"><p>محاكاة على جهازك ببيانات وهمية. تنتهي عند الخروج ولا تغيّر سجل العائلة.</p><div>
 ${opt('day','sun','يوم فيه أحداث','جرّب الرضاعة والنوم والحفاض')}
 ${opt('wait','cloud','من الانتظار','جرّب لحظة الولادة')}
 ${opt('night','moon','ليلة تجريبية','سجل فارغ قبل منتصف الليل')}
 ${opt('visit','syringe','زيارة الشهرين')}
 ${demo?opt('reset','rotate-ccw','ابدأ من جديد')+opt('offline','wifi-off',noNet?'إعادة الاتصال':'جرّب انقطاع الاتصال'):''}
 </div></div>`)
}
function actions(a){
 switch(a){
 case 'close':close();break
 case 'install':install();break
 case 'mascot':prefer({hidden:!prefs.hidden});break
 case 'try':case 'scenarios':scenarios();break
 case 'day':case 'wait':case 'night':case 'visit':enter(a);break
 case 'reset':role=0;fakePrefs={};enter(activeDemo);break
 case 'exit':exit();break
 case 'roles':modal('التبديل بين أفراد الأسرة',people.map((n,i)=>opt('role'+i,role===i?'circle-check':'user-round',n)).join(''));break
 case 'role0':case 'role1':case 'role2':role=Number(a.at(-1));close();render();break
 case 'clock':modal('قدّم الوقت التجريبي',[5,15,30,35,60,180,1440].map(n=>opt('add'+n,'fast-forward',n===1440?'يوم كامل':arabic(n)+' دقيقة')).join(''));break
 case 'offline':noNet=!noNet;close();render();break
 case 'due':due();break
 case 'tasks':tasks();break
 case 'memories':memories(ctx);break
 case 'report':report(ctx);break
 case 'birthday':birthday();break
 case 'backwait':{
   const c=ctx
   form('العودة إلى الانتظار','', 'تأكيد العودة',async()=>{if(await c.save({born:false}))go('home')},'يرجع وضع الانتظار وتبقى بيانات الرعاية محفوظة، بما فيها أي نومة مستمرة.');break
 }
 case 'mode':modal('مظهر التطبيق',opt('auto','monitor','حسب الجهاز')+opt('dark','moon','داكن')+opt('light','sun','فاتح'));break
 case 'dark':case 'light':case 'auto':prefer({mode:a==='auto'?'':a});close();break
 case 'nickname':form('اسم المسجّل',`<label class="field">الاسم<input name="nickname" value="${esc(user)}" required maxlength="32"></label>`,'حفظ',({nickname})=>{if(nickname.trim()){prefer({name:nickname.trim()});close()}});break
 case 'signin':signIn();break
 case 'login':if(remote){remote.signIn().then(close).catch(e=>toast(e.message))}else{close();start()}break
 case 'signout':remote?.signOut().catch(e=>toast(e.message));break
 case 'backup':{
  const link=document.createElement('a')
  link.download='barhomy-'+dateAt(Date.now())+'.json'
  link.href=URL.createObjectURL(new Blob([JSON.stringify(data)],{type:'application/json'}))
  link.click();setTimeout(()=>URL.revokeObjectURL(link.href),1500);break
 }
 case 'erase':form('مسح السجل المحلي','', 'مسح كل التسجيلات',()=>{localStorage.removeItem(key);location.reload()},'يُحذف كل ما سجلته في هذا المتصفح بشكل نهائي. يمكنك تنزيل نسخة قبل المسح.');break
 default:if(demo&&/^add\d+$/.test(a)){offset+=Number(a.slice(3))*60000;close();render()}
 }
}
document.addEventListener('click',e=>{
 const btn=e.target.closest('button')
 if(!btn||busy)return
 if(btn.dataset.go)go(btn.dataset.go)
 if(btn.dataset.action)actions(btn.dataset.action)
})
window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();installPrompt=e})
window.addEventListener('appinstalled',()=>{installPrompt=null;close();render();toast('تم تثبيت بيبي برهومي')})
window.addEventListener('storage',e=>{
 if(!demo&&!configured&&e.key===key){if(!e.newValue)resetUser();local();render()}
})
color.addEventListener('change',theme)
function refresh(){
 if(!busy&&!sheet.open&&!document.hidden&&!document.activeElement?.matches('input,textarea,select')&&page!=='vaccines')render()
}
document.addEventListener('visibilitychange',refresh)
setInterval(refresh,30000)
start()
if('serviceWorker' in navigator)navigator.serviceWorker.register('./sw.js').catch(()=>toast('تعذّر تفعيل وضع عدم الاتصال'))
