import {draw,render} from './week-views.js'
const messages={
 login:'введи код владельца marketing os', token:'проверь токен из BotFather',bot:'нужен токен @moon_diary_channel_bot',
 rights:'дай боту право публиковать сообщения в @LunarBlog', channel:'проверь канал @LunarBlog',telegram:'telegram отклонил запрос. проверь канал и доступ бота',
 network:'нет ответа telegram',pending:'результат неизвестен. проверь канал вручную, повтор заблокирован',
 duplicate:'попытка отправки уже была. проверь канал',inactive:'настройки изменились. обнови страницу',confirm:'проверь дату, время и отключение windows',
 soon:'выбери время хотя бы через минуту',service:'не удалось получить ответ сервера. обнови статус и проверь канал'
}
const date=d=>d.split('-').reverse().join('.')
const command=String.raw`$line = Get-Content -LiteralPath 'D:\marketing-os-v01\marketing-os\.env' | Where-Object { $_ -match '^\s*TELEGRAM_BOT_TOKEN\s*=' } | Select-Object -First 1
if ($line -match '([0-9]{5,16}:[\w-]{25,100})') { Set-Clipboard -Value $Matches[1]; Write-Host 'OK' } else { Write-Host 'Token not found' }`
async function api(action,data={}){
 const auth=['login','logout'].includes(action)
 const res=await fetch(auth?'/api/insights':'/api/telegram',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({action,...data}),redirect:'error',cache:'no-store'})
 const json=await res.json()
 if(!res.ok)throw Error(res.status===401?'login':json.error||'service')
 return json
}
async function preview(box,key){
 const t=(await (await fetch('./week/days.json')).json())[key]
 const load=async file=>{const img=new Image();img.src='./week/'+file;await img.decode();return img}
 const [cover,portrait,moon]=await Promise.all([load(t.n+'.jpg'),load('m'+t.n+'.jpg'),load('moon.png'),document.fonts.ready])
 const canvas=()=>{const c=document.createElement('canvas');c.width=1080;c.height=1920;return c}
 const a=canvas(),b=canvas()
 draw(a.getContext('2d'),portrait,t);render(b.getContext('2d'),moon,t,false)
 box.replaceChildren(...[cover,a,b].map((el,i)=>{
  const link=document.createElement('a');link.href=i?el.toDataURL('image/jpeg',.94):el.src
  link.download=key+'-'+(i+1)+'.jpg';link.title=['карта','совет','лунный фон'][i]
  el.style='width:100%;border-radius:10px;display:block';link.append(el);return link
 }))
}
export function openTelegram(root){
 root.innerHTML=`<div id="st-dashboard" style="max-width:780px;margin:auto">
 <div class="st-row"><h1>карта дня</h1><a href="#content" class="button">к контенту</a></div>
 <div class="st-row"><a href="https://t.me/LunarBlog" target="_blank" rel="noopener">@LunarBlog ↗</a><span class="hint">telegram · москва</span></div>
 <div role="status" style="color:#e9cca5">проверяю подключение…</div>
 <div id="tg-body" style="display:grid;gap:14px;grid-template-columns:minmax(0,1fr)"></div></div>`
 const wrap=root.firstElementChild,box=wrap.querySelector('#tg-body'),status=wrap.querySelector('[role=status]')
 const q=s=>box.querySelector(s)
 function login(){
  box.innerHTML=`<form class="st-card"><h2>вход для владельца</h2>
  <input type="password" placeholder="код владельца marketing os" aria-label="код владельца" autocomplete="current-password" required>
  <button class="button">войти</button>
  <p class="hint">нужен тот же код, что для аналитики. его можно посмотреть в <a href="https://vercel.com/moon-diary/moon-diary/settings/environment-variables" target="_blank" rel="noopener">настройках vercel ↗</a> в переменной MARKETING_OWNER_CODE.</p></form>`
  q('form').onsubmit=e=>{e.preventDefault();run('login',{code:q('input').value})}
 }
 function panel(s){
  const today=s.rows.find(r=>r.date===s.date)
  box.innerHTML=`<section class="st-card">
   <div class="st-row"><h2>${s.enabled?'расписание включено':s.connected?'на паузе':'бот не подключён'}</h2><button class="button" id="refresh">обновить</button></div>
   <p>${s.next?'ближайшая отправка по плану · '+date(s.next)+' в '+s.time:'автоматических отправок нет'}</p>
   ${s.enabled?'<div class="st-actions"><button class="button" id="pause">поставить на паузу</button></div>':''}
   <p class="hint">планировщик работает в облаке. возможна задержка. календарь подготовлен по 31.12.2027.</p></section>
   <details class="st-card" ${s.enabled?'':'open'}><summary style="cursor:pointer">настроить публикацию</summary>
   <form style="display:grid;gap:16px;margin-top:16px">
   <label>ежедневно в <input type="time" min="01:05" required value="${s.time}"> мск</label>
   <p class="hint">@moon_diary_channel_bot · право публикации проверим перед включением</p>
   <input type="password" autocomplete="off" aria-label="токен бота" placeholder="${s.connected?'новый токен, если меняешь':'токен бота из BotFather'}" ${s.connected?'':'required'}>
   <details><summary style="cursor:pointer">как взять токен с компьютера</summary>
   <p class="hint">скопируй команду ниже и выполни в powershell. она прочитает локальный файл .env и скопирует токен в буфер. после «OK» вставь его в поле выше и очисти буфер обмена.</p>
   <pre style="white-space:pre-wrap;overflow-wrap:anywhere;font-size:12px"></pre>
   <button type="button" id="copy" class="button">скопировать команду</button></details>
   <p class="hint">если на пк настроена отправка, открой MUUN-Album → pause.cmd, нажми Y и проверь через status.cmd, что задача отключена.</p>
   <label><input style="flex:none" type="checkbox" required id="off">отправка с windows отключена или не настроена</label>
   <label><input style="flex:none" type="checkbox" id="skip" ${today?.started?'checked disabled':''}>начать с завтрашнего дня</label>
   <button class="button">${s.enabled?'сохранить расписание':'проверить и включить'}</button>
   <p class="hint">если выбранное время уже прошло, первая автоматическая отправка будет завтра.</p></form></details>
   <section class="st-card"><h2 id="title"></h2>
   <div id="photos" style="display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px"></div>
   <p id="caption" style="white-space:pre-line;font-size:15px"></p>
   ${s.enabled&&!today?.started?'<button class="button" id="post">опубликовать сегодня вручную</button>':''}</section>
   <section class="st-card"><h2>облачные отправки · 7 дней</h2><div id="rows"></div></section>
   <button class="button" id="out">выйти</button>`
  q('#title').textContent=date(s.date)+' · '+s.title
  q('#caption').textContent=s.caption
  const photos=q('#photos')
  preview(photos,s.date).catch(()=>photos.textContent='предпросмотр недоступен')
  q('pre').textContent=command
  q('#copy').onclick=async e=>{try{await navigator.clipboard.writeText(command);e.target.textContent='скопировано'}catch{e.target.textContent='выдели команду вручную'}}
  if(!s.rows.length)q('#rows').textContent='пока пусто'
  for(const row of s.rows){
   const el=document.createElement(row.state==='sent'?'a':'p')
   if(row.state==='sent'){el.href='https://t.me/LunarBlog/'+row.messageId;el.target='_blank';el.rel='noopener'}
   el.style='display:block;padding:7px 0'
   el.textContent=date(row.date)+' · '+(row.state==='sent'?row.title+' · опубликовано ↗':messages[row.code||row.state]||messages.service)
   q('#rows').append(el)
  }
  q('#refresh').onclick=()=>run('status')
  q('#out').onclick=()=>run('logout')
  if(q('#pause'))q('#pause').onclick=()=>run('pause')
  if(q('#post'))q('#post').onclick=()=>{if(confirm('отправить три изображения и подпись в @LunarBlog сейчас? проверь, что за сегодня ещё нет поста.'))run('post',{date:s.date,confirm:'@LunarBlog'})}
  q('form').onsubmit=e=>{e.preventDefault();const token=q('[type=password]').value;q('[type=password]').value=''
   run('enable',{date:s.date,time:q('[type=time]').value,localOff:q('#off').checked,skipToday:q('#skip').checked,token})}
 }
 async function run(action,data){
  if(box.inert)return
  box.inert=true;status.textContent='проверяю…'
  try{
   if(action!=='status')await api(action,data)
   if(action==='logout'){login();status.textContent='';return}
   const s=await api('status')
   if(!wrap.isConnected)return
   panel(s);status.textContent=({pause:'расписание на паузе',enable:'бот проверен, расписание сохранено',post:'telegram подтвердил отправку'})[action]||''
  }catch(e){
   if(e.message==='login')login()
   status.textContent=e.message==='login'&&action==='login'?'код не подошёл или превышен лимит попыток':messages[e.message]||messages.service
   if(!box.children.length)box.innerHTML='<a href="" class="button">повторить</a>'
  }finally{box.inert=false;if(action!=='status')status.scrollIntoView({block:'nearest'})}
 }
 run('status')
}
