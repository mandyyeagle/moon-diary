import {draw,render} from './week-views.js'
import {compose} from './week-copy.js'
import {zip} from './week-zip.js'
const root=new URL('../week/',import.meta.url)
const fmt=d=>d.split('-').reverse().join('.')
const short=d=>fmt(d).slice(0,5)
const names=['01-card.jpg','02-muun.jpg','03-moon.jpg']
const days=['вс','пн','вт','ср','чт','пт','сб']
const key='marketing-os.muun.free.v1'
const today=()=>new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Moscow'}).format(new Date())
const file=async f=>{const r=await fetch(new URL(f,root));if(!r.ok)throw Error(f);return r.blob()}
const jpg=c=>new Promise((resolve,reject)=>c.toBlob(b=>b?resolve(b):reject(Error('jpg')),'image/jpeg',.94))
async function album(t,moon){
 const [cover,img]=await Promise.all([file(t.n+'.jpg'),file('m'+t.n+'.jpg').then(b=>createImageBitmap(b))])
 const c=document.createElement('canvas');c.width=1080;c.height=1920
 const ctx=c.getContext('2d')
 draw(ctx,img,t);img.close()
 const second=await jpg(c);render(ctx,moon,t,false)
 return [cover,second,await jpg(c)]
}
const markup=`<section id="mw">
<div class="mw-top"><label>первая дата · мск<input type="date" id="mw-start"></label><button class="button primary" id="mw-build">собрать 7 дней</button><button class="button" id="mw-zip" disabled>скачать неделю ↓</button></div>
<p class="hint" id="mw-state" role="status"></p>
<div id="mw-days"></div>
<div class="mw-layout" id="mw-main" hidden>
<div><div class="mw-tags"><span id="mw-title"></span><button id="mw-preview" class="button">предпросмотр</button></div>
<textarea id="mw-text" aria-label="текст поста"></textarea><div id="mw-body" hidden></div>
<div class="mw-tags"><button class="button primary" id="mw-copy">копировать текст</button><span class="hint" id="mw-saved" role="status"></span></div></div>
<div><div class="mw-tags"><strong id="mw-card"></strong><span class="hint" id="mw-date"></span></div>
<div id="mw-photos"></div>
<div class="mw-tags"><button class="button" id="mw-dayzip" disabled>скачать день ↓</button><a href="https://vk.ru/lunar_blog" target="_blank" rel="noopener noreferrer">открыть группу ↗</a></div>
<label class="mw-tick"><input type="checkbox" id="mw-done"> я разместила пост в вк</label>
</div></div>
<details><summary id="mw-summary">история публикаций</summary><div id="mw-history"></div></details>
<p class="hint">тестовая неделя · открытые посты. черновики и отметки хранятся в этом браузере. публикация в вк вручную.</p></section>`
export async function openWeek(openModal){
 openModal('муун · неделя для вк',markup)
 const box=document.querySelector('#mw'),el=id=>box.querySelector('#mw-'+id),dialog=box.closest('dialog')
 dialog.scrollTop=0
 let calendar,dates,batch=[],selected,session=0,preview=false,store={},urls=[],loaded=true
 try{store=JSON.parse(localStorage.getItem(key)||'{}')}catch{loaded=false}
 function save(){
   try{if(!loaded)throw Error();localStorage.setItem(key,JSON.stringify(store));el('saved').textContent='сохранено в браузере'}
   catch{el('saved').textContent='не сохранено · скачай архив'}
 }
 function reset(){session++;urls.forEach(u=>URL.revokeObjectURL(u));urls=[]}
 dialog.addEventListener('close',reset,{once:true})
 const state=s=>el('state').textContent=s
 const active=()=>store[selected]
 function history(){
   const list=Object.keys(store).filter(d=>calendar[d]&&store[d].done).sort().reverse()
   el('summary').textContent='история публикаций · '+list.length
   el('history').replaceChildren()
   if(!list.length)el('history').textContent='здесь появятся посты, которые ты отметишь как размещённые.'
   for(const date of list){
     const b=document.createElement('button');b.className='button'
     b.textContent=fmt(date)+' · '+calendar[date].title.toLowerCase()
     b.onclick=()=>{el('start').value=dates[Math.min(dates.indexOf(date),dates.length-7)];build(date);dialog.scrollTop=0}
     el('history').append(b)
   }
 }
 function update(){
   for(const btn of el('days').children){
     const date=btn.dataset.date;btn.setAttribute('aria-pressed',String(date===selected))
     btn.querySelector('small').textContent=store[date].done?'✓ в вк':calendar[date].title.toLowerCase()
   }
   history()
 }
 function photos(){
   const item=batch.find(x=>x.date===selected)
   el('dayzip').disabled=!item.files;el('photos').replaceChildren()
   if(!item.files){el('photos').textContent=item.failed?'не удалось загрузить фото · собери неделю ещё раз':'готовлю три кадра…';return}
   item.urls.forEach((url,i)=>{
     const a=document.createElement('a'),img=new Image()
     a.href=url;a.download=selected+'-'+names[i];img.src=url;img.alt=['карта дня','совет муун','лунный фон'][i]
     a.append(img,img.alt+' ↓');el('photos').append(a)
   })
 }
 function show(date){
   selected=date
   el('title').textContent=preview?'муун · '+short(date):compose(calendar[date]).title
   el('text').value=active().text;el('body').textContent=active().text
   el('saved').textContent='';el('done').checked=!!active().done
   el('card').textContent=calendar[date].title.toLowerCase()
   el('date').textContent=fmt(date)
   photos();update()
 }
 async function build(focus){
   const start=dates.indexOf(el('start').value)
   if(start<0||start>dates.length-7)return state('выбери начало недели с '+fmt(dates[0])+' по '+fmt(dates.at(-7)))
   reset();const id=session
   batch=dates.slice(start,start+7).map(date=>({date}))
   el('days').replaceChildren();el('zip').disabled=true
   for(const {date} of batch){
     store[date]??={text:compose(calendar[date]).text,done:false}
     const b=document.createElement('button');b.dataset.date=date
     b.append(days[new Date(date).getUTCDay()]+' '+short(date),document.createElement('small'))
     b.onclick=()=>show(date);el('days').append(b)
   }
   el('main').hidden=false;show(focus||batch[0].date);save()
   state('готовлю изображения…')
   let moon
   try{
     moon=await createImageBitmap(await file('moon.png'))
     let ready=0
     for(const item of batch){
       if(id!==session||!box.isConnected)return
       try{
         const files=await album(calendar[item.date],moon)
         if(id!==session||!box.isConnected)return
         item.files=files;item.urls=files.map(f=>URL.createObjectURL(f));urls.push(...item.urls);ready++
       }catch{item.failed=true}
       if(selected===item.date)photos()
       state(short(batch[0].date)+' — '+short(batch[6].date)+' · 7 постов · '+ready*3+' из 21 изображений')
     }
     el('zip').disabled=ready!==7
     if(ready!==7)state('часть фото не загрузилась. нажми «собрать 7 дней» ещё раз, правки сохранятся.')
   }catch{state('не удалось загрузить лунный фон. попробуй собрать неделю ещё раз.')}
   finally{moon?.close()}
 }
 el('preview').onclick=()=>{
   preview=!preview;box.classList.toggle('wall',preview);el('title').textContent=preview?'муун · '+short(selected):compose(calendar[selected]).title;el('body').hidden=!preview;el('text').hidden=preview
   el('preview').textContent=preview?'редактировать':'предпросмотр'
 }
 el('text').oninput=()=>{active().text=el('text').value;el('body').textContent=active().text;save()}
 el('done').onchange=()=>{
   active().done=el('done').checked;save();update()
 }
 el('copy').onclick=async()=>{
   try{await navigator.clipboard.writeText(active().text);el('saved').textContent='текст скопирован'}
   catch{if(preview)el('preview').click();el('text').select();el('saved').textContent='скопируй выделенный текст'}
 }
 async function download(items){
   const id=session,files=[]
   for(const item of items){
     const folder=item.date+'/'
     files.push([folder+'post.txt',new Blob(['\ufeff',store[item.date].text],{type:'text/plain;charset=utf-8'})])
     item.files.forEach((f,i)=>files.push([folder+names[i],f]))
   }
   try{
     const archive=await zip(files);if(id!==session)return
     const a=document.createElement('a');a.href=URL.createObjectURL(archive)
     a.download='muun-'+items[0].date+(items.length===7?'-week':'')+'.zip'
     document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),60000)
   }catch{state('архив не собрался. скачай изображения по одному.')}
 }
 el('zip').onclick=()=>download(batch)
 el('dayzip').onclick=()=>download(batch.filter(x=>x.date===selected))
 el('build').disabled=true
 try{
   calendar=await (await file('days.json')).text().then(JSON.parse)
   dates=Object.keys(calendar).sort()
   const input=el('start');input.min=dates[0];input.max=dates.at(-7)
   input.value=today()>input.max?input.max:today()<input.min?input.min:today()
   el('build').disabled=false;el('build').onclick=()=>build()
   input.onchange=()=>{if(input.validity.valid&&input.value)build()}
   const fixed=new URLSearchParams(location.search).get('week');if(dates.includes(fixed)&&fixed<=input.max)input.value=fixed; if(box.isConnected)build()
 }catch{state('календарь недоступен. обнови страницу.')}
}
