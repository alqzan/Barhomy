import {icon} from './icons.js'
export const arabic=n=>n.toLocaleString('ar-EG')
export const dateAt=t=>new Date(t+10800000).toISOString().slice(0,10)
export const days=(date,t)=>Math.round((Date.parse(date)-Date.parse(dateAt(t)))/86400000)
const clouds = [
 [32,292,1.65],[236,406,.76],[1227,360,1.16],[1461,230,1.6],[1146,552,.88],[152,585,1.2],
 [439,173,.54],[999,255,.42],[674,580,.6]
]
const star = '<path d="M0-14Q1 -2 12 0 Q1 2 0 14 Q-1 2-12 0Q-1-2 0-14"/>'
const lucky='<path d="M-5-18Q0-29 5-18L10-8L21-6Q31-5 23 4L15 11L16 21Q17 31 7 26L0 22L-9 26Q-18 30-16 20L-15 10L-23 3Q-31-6-20-7L-10-8Z" fill="url(#gold)"/>'
function mobile(x,h,scale,tilt,moon=false){
  return `<g transform="translate(${x} 0) scale(${scale})"><path d="M0 0V${h/scale}" stroke="#93bfde" stroke-width="2" stroke-dasharray="6 6" stroke-linecap="round"/>
    <g transform="translate(0 ${h/scale}) rotate(${tilt})">${moon?'<path fill="url(#gold)" d="M-10-30C-57-12-21 55 19 24Q33 13 19 15C-11 18-22-6-6-24Q1-34-10-30"/><circle cx="15" cy="-14" r="3" fill="#ffcf54"/>':lucky}</g></g>`
}
export function sky(){
 return `<div class="sky-scene" aria-hidden="true"><svg viewBox="0 0 1440 850" fill="none">
 <defs><linearGradient id="plume" x2="0" y2="1"><stop stop-color="var(--cloud)" stop-opacity=".94"/><stop offset="1" stop-color="var(--cloud)" stop-opacity=".23"/></linearGradient>
 <linearGradient id="gold" x2=".3" y2="1"><stop stop-color="#ffe8a1"/><stop offset="1" stop-color="#ffbd42"/></linearGradient>
 <path id="puff" fill="url(#plume)" d="M-144 42C-176 24-157-20-103-16C-117-81-20-115 5-50C42-80 102-49 99-10C174-24 190 52 128 54Z"/></defs>
 ${clouds.map(([x,y,s])=>`<use href="#puff" transform="translate(${x} ${y}) scale(${s})"/>`).join('')}
 ${mobile(332,174,1.12,-14,true)}${mobile(422,95,.74,8)}${mobile(1115,157,.97,10)}${mobile(1052,73,.59,-12)}
 ${Array.from({length:38},(_,i)=>`<g transform="translate(${(i*293+79)%1440} ${(i*67+81)%651}) scale(${.23+(i%5)/8})" fill="${i%4?'white':'#ffcf61'}">${i%3?star:'<circle r="6"/>'}</g>`).join('')}
 </svg></div>`
}
export function waiting(ctx){
 const {data,now,mascot,bear,demo}=ctx
 const left=data.due&&days(data.due,now)
 const label=!data.due?'أضف موعد الولادة المتوقع':left>0?'باقي تقريبًا '+(left===1?'يوم':left===2?'يومين':arabic(left)+(left<=10?' أيام':' يومًا')):'ننتظرك بكل حب'
 return `<div class="wait-home">
 <div class="illustration">
 ${mascot?`<svg aria-hidden="true" viewBox="0 0 400 300">
 <g transform="translate(47 104) rotate(-14) scale(.68)">${lucky}</g><g transform="translate(359 72) rotate(12) scale(.57)">${lucky}</g>
 <g fill="white"><g transform="translate(88 46)">${star}</g><g transform="translate(373 149)">${star}</g></g>
 <g transform="translate(21 162) scale(.6)" fill="#ffcb62">${star}</g>
 </svg>${bear('awake')}`:'<img width="217" height="217" src="./assets/logo.svg" alt="">'}
 <button class="icon-btn" data-action="mascot" aria-label="${mascot?'إخفاء':'إظهار'} الشخصية">${icon(mascot?'eye-off':'eye',20)}</button>
 </div>
 <h1>ننتظرك يا برهومي</h1>
 <button class="wait-date" data-action="due">${icon(data.due?'calendar-days':'calendar-plus',20)}${label}${icon(data.due?'pencil':'chevron-left',17)}</button>
 <button class="btn wait-main" data-action="${demo?'birthday':'try'}">${icon(demo?'sparkles':'circle-play',26)}${demo?'جرّب لحظة الولادة':'جرّب يوم مع برهومي'}</button>
 <div class="quick">
 <button class="action-card" data-action="tasks"><span class="bubble">${icon('clipboard-list',26)}</span>تجهيزات أول يوم${icon('chevron-left',18)}</button>
 <button class="action-card" data-go="vaccines"><span class="bubble lilac">${icon('syringe',25)}</span>جدول التطعيمات${icon('chevron-left',18)}</button>
 </div>
 <button class="birth-btn" data-action="${demo?'exit':'birthday'}">${icon(demo?'log-out':'heart',22)}${demo?'الخروج من التجربة':'نوّرت الدنيا يا برهومي'}</button>
 </div>`
}
