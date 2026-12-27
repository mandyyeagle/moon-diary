import {labels} from './metrics.js'
import {addTask,readToday,writeToday,dayKey} from './today-state.js'
const cards=['шут','маг','верховная жрица','императрица','император','иерофант','влюблённые','колесница','сила','отшельник','колесо фортуны','справедливость','повешенный','смерть','умеренность','дьявол','башня','звезда','луна','солнце','суд','мир']
const channels={vk:'ВК',telegram:'Telegram',muun:'Муун',search:'Поиск',other:'Другие',direct:'Без источника'}
const date=d=>d.split('-').reverse().join('.')
const button=(id,txt,primary=false)=>'<button type="button" class="button '+(primary?'primary':'')+'" data-agent="'+id+'">'+txt+'</button>'
const esc=v=>String(v??'').replace(/[<>"'&]/g,c=>'&#'+c.charCodeAt(0)+';')
export const agency='<section class="st-card agent-report" id="agent-report" aria-label="Закрытая аналитика"><div class="st-row"><h2>Сводка агента</h2><span class="hint">Муун и Таро · МСК</span></div><div class="agent-content" role="status">Проверяю доступ…</div></section>'
async function ask(action,data={}){
 const r=await fetch('/api/insights',{method:'POST',headers:{'Content-Type':'application/json'},cache:'no-store',body:JSON.stringify({action,...data})})
 const result=await r.json()
 if(!r.ok)throw Error(result.status||'unavailable')
 return result
}
function box(rows,app){
 const t=rows[app],tarot=app==='tarot'
 const counts=[['Открытия',t.opens],[tarot?'Вытянули карту':'Ответы в чате',t.actions],['Запуски озвучки',t.listens],['Возвраты',t.returns]]
 const sources=Object.entries(t.sources).sort((a,b)=>b[1]-a[1]).map(([k,n])=>channels[k]+' · '+n)
 const popular=Object.entries(t.cards).sort((a,b)=>b[1]-a[1]).slice(0,3).map(([k,n])=>cards[k]+' · '+n)
 return '<div class="st-card"><b>'+(tarot?'TAROT MUUN':'Муун')+'</b>'+counts.map(([k,n])=>'<div class="st-row st-line">'+k+'<strong>'+Number(n).toLocaleString('ru-RU')+'</strong></div>').join('')+'<small>'+esc(sources.join(' / ')||'Источников пока нет')+'</small>'+(popular.length?'<small>Чаще открывали · '+esc(popular.join(', '))+'</small>':'')+'</div>'
}
export function attachAgent({project,demo,period,posts,notify}){
 const panel=document.querySelector('#agent-report')
 if(!panel)return
 const body=panel.querySelector('.agent-content')
 const on=(id,fn)=>{const b=body.querySelector('[data-agent="'+id+'"]');if(b)b.onclick=fn}
 function login(msg=''){
  body.innerHTML='<form class="st-actions"><input aria-label="Код владельца" type="password" placeholder="Код владельца" autocomplete="current-password" maxlength="100" required><button class="button primary">Войти</button></form><p class="hint">Личный доступ на 7 дней. Код MARKETING_OWNER_CODE — в <a href="https://vercel.com/moon-diary/moon-diary/settings/environment-variables" rel="noopener noreferrer" target="_blank">настройках Vercel</a>. Вход открывает данные двух приложений.</p><span role="alert">'+esc(msg)+'</span>'
  body.querySelector('form').onsubmit=async ev=>{
   ev.preventDefault();const input=body.querySelector('input'),code=input.value.trim();input.value=''
   try{await ask('login',{code});await load()}catch(e){login(e.message==='denied'?'Проверь код владельца.':'Вход временно недоступен.')}
  }
 }
 async function load(){
  try{
   const {live,history}=await ask('summary')
   const latest=history[0]
   body.innerHTML='<div class="st-row"><b>Сегодня · '+date(live.date)+'</b><div class="st-actions">'+button('reload','Обновить')+button('out','Выйти')+'</div></div><div class="st-pair">'+box(live,'tarot')+box(live,'muun')+'</div><p class="hint">События с момента подключения. Открытия включают перезагрузки. Возврат — первый запуск в другой день в том же браузере. В ручной журнал эти числа не добавляются.</p>'+
    '<div class="agent-brief"><b>Утренний отчёт'+(latest?' · за '+date(latest.data.date):'')+'</b><p>'+esc(latest?.text||'Первый отчёт появится после утреннего запуска. Расписание — раз в день, с 08:00 до 09:00 МСК.')+'</p></div>'+
    history.map(r=>'<details><summary>'+date(r.data.date)+' · события и сводка</summary><p>'+esc(r.text)+'</p><div class="st-pair">'+box(r.data,'tarot')+box(r.data,'muun')+'</div></details>').join('')+
    '<div class="st-actions">'+button('live','Разобрать сегодня с ИИ',true)+button('local',demo?'Разобрать демо':'Разобрать журнал проекта')+'</div><p class="hint">В Groq отправляются только числовые показатели и тип проекта. Тексты постов, переписка и личные вопросы не передаются.</p><div id="agent-answer"></div>'
   on('out',async()=>{try{await ask('logout');login()}catch{notify('Не удалось выйти. Попробуй ещё раз.')}})
   on('reload',load)
   const result=body.querySelector('#agent-answer')
   const run=async(mode)=>{
    if(mode==='local'&&!period.now.length){result.textContent='Сначала внеси показатели за выбранный период.';return}
    const controls=Array.from(body.querySelectorAll('button[data-agent=live],button[data-agent=local]'))
    controls.forEach(b=>b.disabled=true);result.textContent='Сопоставляю показатели…'
    try{
     const answer=await ask(mode==='local'?'analyze':'current',mode==='local'?{product:project.id==='tarot-muun'?'tarot':'project',current:{...period.a,days:period.now.length,duration:period.duration},previous:{...period.b,days:period.last.length,duration:period.duration},posts:posts.map(p=>Object.fromEntries(Object.keys(labels).filter(k=>typeof p[k]==='number').map(k=>[k,p[k]]))).slice(0,12)}:{})
     result.innerHTML='<b>'+esc(mode==='local'?(demo?'ИИ · тестовые данные':'ИИ · '+project.name):'ИИ · оба приложения сегодня')+'</b><p>'+esc(answer.text)+'</p>'+(!demo&&mode==='local'?button('task','Добавить в задачи'):'')
     on('task',()=>{
      const title=answer.text.split(/\n+/).filter(Boolean).at(-1).slice(0,300)
      try{writeToday(localStorage,project.id,dayKey(),addTask(readToday(localStorage,project.id),{title,id:crypto.randomUUID(),done:false}));notify('В задачах на сегодня')}catch{notify('Не удалось сохранить задачу')}
     })
    }catch(error){
     if(error.message==='private')return login()
     result.textContent=error.message==='empty'?'Пока нет событий для разбора.':error.message==='ai_429'||error.message==='limit'?'Достигнут лимит запросов. Попробуй позже.':'Сейчас ИИ недоступен. Сводка по правилам остаётся ниже.'
    }finally{controls.forEach(b=>b.disabled=false)}
   }
   on('live',()=>run('live'));on('local',()=>run('local'))
  }catch(e){
   if(e.message==='private')return login()
   body.innerHTML='<p class="hint">Серверная сводка недоступна. Локальный журнал работает.</p>'+button('reload','Повторить')
   on('reload',load)
  }
 }
 load()
}
