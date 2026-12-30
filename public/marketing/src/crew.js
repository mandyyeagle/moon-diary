import {start,change,roles,today,view,states} from './crew-model.js'
const esc=x=>String(x??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const btn=(op,text,cls='',id='')=>`<button type="button" class="${cls}" data-op="${op}" data-id="${esc(id)}">${esc(text)}</button>`
const opt=(v,text,selected)=>`<option value="${esc(v)}" ${String(v)===String(selected)?'selected':''}>${esc(text)}</option>`
const date=d=>d.split('-').reverse().join('.')
const key='mos.team.demo.1'
function calculator(el){
 const inputs=[['Свободных мест в месяц',60,3000],['Сколько удастся заполнить, %',40,100],['Средний чек, ₽',2200,1000000],['Доля после переменных затрат, %',45,100],['Продвижение и подарки, ₽',8000,10000000],['Подписка, ₽ · гипотеза',4990,1000000],['Часов рутины команды',240,50000],['Доля сэкономленного времени, %',25,100]]
 el.innerHTML=`<div class="stack"><a href="#team">← в команду</a><h1>Сколько денег упускает мой бизнес?</h1><p class="sub">Сценарий на месяц · исходные числа условные. Меняйте их под свою студию.</p><div class="split"><div class="box">${inputs.map(([name,v,max])=>`<label class="bar">${name}<input type="number" min="0" max="${max}" value="${v}" style="width:118px"></label>`).join('')}</div><div class="box accent" aria-live="polite"></div></div></div>`
 const calc=()=>{
 const [n,r,c,m,a,s,h,t]=[...el.querySelectorAll('input')].map(i=>i.valueAsNumber)
 const count=Math.floor(n*r/100),income=count*c,net=income*m/100-a-s
 const rub=x=>new Intl.NumberFormat('ru-RU',{maximumFractionDigits:0}).format(x)+' ₽'
 const min=c*m>0?Math.ceil((a+s)/(c*m/100)):Infinity
 el.querySelector('.accent').innerHTML=[...el.querySelectorAll('input')].every(i=>i.value&&i.validity.valid)?
 `<small>Остаток после затрат на визиты, продвижение и подписку</small><output>${rub(net)}</output><p>${count} дополнительных визитов<br>${rub(income)} выручки<br>${rub(income*m/100)} после переменных затрат</p><p>${min>n?'При этих условиях свободных мест или дохода с визита недостаточно для окупаемости.':'Для окупаемости нужно визитов — '+min}</p><div class="item"><h2>${+(h*t/100).toFixed(1)} ч высвобождается</h2><small>Время не прибавляем к доходу. Учитываем только дополнительные визиты. Постоянные расходы и налоги в расчёт не входят.</small></div>`:'Проверьте значения. Нужны целые неотрицательные числа в пределах диапазона.'
 }
 el.oninput=calc;calc()
}
export function openCrew(root,tab){
 root.innerHTML='<section class="crew"><div class="stack" id="board"></div><dialog aria-label="Команда"></dialog></section>'
 const el=root.firstChild,board=el.firstChild,dialog=el.lastChild,local=tab==='team'
 const q=s=>el.querySelector(s)
 if(tab==='potential')return calculator(el)
 let d,db,me,scope=0,topic=-1,filter='',busy=false,msg='',search=''
 let id='design'
 const person=v=>d.people.find(x=>x.id===v)
 const name=v=>v==='all'?'все':person(v)?.name||'—'
 const topics=sel=>d.topics.map((v,i)=>opt(i,v,sel)).join('')
 const people=sel=>d.people.filter(p=>!p.off).map(p=>opt(p.id,p.name+' · '+roles[p.role][0],sel)).join('')
 const active=()=>el.isConnected
 function popup(title,html){
 dialog.innerHTML=`<div class="stack"><div class="bar"><h2>${esc(title)}</h2>${btn('close','Закрыть','plain')}</div>${html}<p role="alert" class="status"></p></div>`
 if(!dialog.open)dialog.showModal()
 }
 dialog.onclose=()=>{if(!dialog.open)dialog.innerHTML=''}
 function login(){
 d=null;dialog.close()
 board.innerHTML=`<div class="bar"><h1>Закрытая команда</h1><a href="#team">посмотреть демо ↗︎</a></div>
 <div class="split"><form class="box" data-form="join"><h2>Войти в компанию</h2>
 <label>Доступ<select name="mode"><option value="join">Сотрудник</option><option value="owner">Владелец Marketing OS</option></select></label>
 <label>Персональный код<input required name="code" type="password" autocomplete="off"></label>
 <button class="primary">Войти</button><p class="status" role="alert">${esc(msg)}</p></form>
 <div class="box"><h2>Где взять код?</h2><p>Владелец входит с кодом аналитики MARKETING_OWNER_CODE. Код для сотрудника создаёт владелец в разделе «Участники».</p><small>Код владельца не передавайте команде. Доступ сохраняется до 7 дней. На общем устройстве выходите после работы.</small></div></div>`
 }
 async function request(body,auth=false){
 const r=await fetch(auth?'/api/insights':'/api/crew',{method:'POST',headers:{'Content-Type':'application/json'},cache:'no-store',redirect:'error',body:JSON.stringify(body)})
 if(!r.ok)throw Error(String(r.status))
 return r.json()
 }
 async function run(a={op:'status'}){
 if(busy)return
 busy=true;msg=''
 try{
 let code
 if(local){
 if(!db){const save=JSON.parse(localStorage.getItem(key)||'null');db=save?.db||start(true);id=save?.id||id;if(!db.people.some(p=>p.id==='video')){db.people.push({id:'video',role:'video',name:'Алиса'});db.items.push({...start(true).items.find(x=>x.to==='video'),id:'demo-video'})}}
 if(a.op!=='status'){
  const copy=structuredClone(db);change(copy,id,a)
  localStorage.setItem(key,JSON.stringify({db:copy,id}));db=copy
 }
 d=view(db,id)
 }else{
 if(a.op==='logout'){
 await request({op:'logout'});if(id==='owner')await request({action:'logout'},true)
 login();return
 }
 if(a.op==='owner'){await request({action:'login',code:a.code},true);a={op:'status'}}
 const res=await request({...a,rev:d?.rev})
 d=res.data;code=res.code;id=d.me
 }
 if(!active())return
 if(dialog.open)dialog.close()
 me=person(id)
 if(a.op==='topic'){topic=d.topics.length-1;scope=2;filter=''}
 if(a.op==='create'||a.op==='idea'){filter='';search='';if(a.op==='create'){scope=0;topic=-1}}
 if(a.op!=='status')msg=local?'Сохранено в демо':'Сохранено в команде'
 render()
 if(code)popup('Личный код доступа',`<p>Передайте сотруднику ссылку и код по защищённому каналу. Код действует до замены или отзыва и показывается один раз.</p><a href="#company">${esc(location.origin+'/marketing/#company')}</a><input aria-label="Личный код" readonly value="${esc(code)}">${btn('copy','Скопировать код','primary')}`)
 }catch(e){
 msg=({'401':'Войдите с действующим кодом.','409':'Изменения не сохранены. Коллега обновил данные. Скопируйте свой текст, закройте окно и обновите список.','400':'Проверьте поля и права доступа.',invalid:'Проверьте данные.'})[e.message]||'Не удалось загрузить или сохранить. Обновите страницу.'
 if(e.message==='401'||!d&&!local)login()
 else if(dialog.open)dialog.querySelector('.status').textContent=msg
 else if(d)render()
 else board.textContent=msg
 }finally{busy=false}
 }
 function item(x){
 const mine=x.by===id||x.to===id,lead=['owner','manager'].includes(me.role),task=x.kind==='task'
 const parent=d.items.find(t=>t.id===x.parent)
 return `<article class="item"><div class="bar"><small>${esc(d.topics[x.topic])} · ${esc(name(x.by))} → ${esc(name(x.to))}${x.personal?' · лично':''}</small>${x.rev>(d.pref.seen||0)?'<small class="warm">новое</small>':''}</div>
 ${parent?'<small>↳ '+esc(parent.text.slice(0,90))+'</small>':''}
 <p>${esc(x.text)}</p><div class="line">
 ${task?`<small class="${x.state===3?'done':x.due<today()?'danger':''}">${x.due===today()?'сегодня':date(x.due)}</small>${mine||lead?`<select aria-label="Статус задачи" data-move="${esc(x.id)}">${states.map((s,i)=>i===3&&!lead&&x.by!==id&&x.state!==3?'':opt(i,s,x.state)).join('')}</select>`:esc(states[x.state])}`:'<small>'+new Date(x.when).toLocaleString('ru-RU',{timeZone:'Europe/Moscow',day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'})+'</small>'}
 ${task&&person(x.to)?.role==='video'?btn('studio','В UGC Studio','plain',x.id):''}${btn('reply','Ответить','plain',x.id)}${!task?btn('convert','В задачу','plain',x.id):''}${btn('thread','Вся тема','plain',x.topic)}</div></article>`
 }
 function render(){
 const [role,dept,,idea]=roles[me.role],pref=d.pref,subs=pref.topics||[]
 const own=x=>x.by===id||x.to===id||x.to==='all'||subs.includes(x.topic)
 const peer=v=>roles[person(v)?.role]?.[1]===dept
 const visible=d.items.filter(x=>(topic<0||x.topic===topic)&&(scope===2||own(x)||scope===1&&(peer(x.by)||peer(x.to)))).sort((a,b)=>b.when-a.when)
 const checks={tasks:x=>x.kind==='task'&&x.state!==3,review:x=>x.kind==='task'&&x.state===2,new:x=>x.rev>(d.pref.seen||0),notes:x=>x.kind==='note'}
 const list=visible.filter(x=>(!filter||checks[filter](x))&&(!search||[x.text,name(x.to),name(x.by),d.topics[x.topic]].join(' ').toLowerCase().includes(search.toLowerCase())))
 const priority=visible.filter(checks.tasks).sort((a,b)=>a.due.localeCompare(b.due))[0]
 const showIdea=!pref.idea||pref.idea==='restore'||pref.idea<=today()&&/^20/.test(pref.idea)
 board.innerHTML=`<div class="bar"><small>${esc(d.name)} · ${date(today())} · мск</small><div class="line">${local?'<a href="#company">Войти в команду ↗︎</a>':btn('status','Обновить','plain')+btn('logout','Выйти','plain')}</div></div>
 <div class="bar"><h1>Сегодня · ${esc(me.name)}</h1>${local?`<select aria-label="Роль в демо" id="role">${people(id)}</select>`:`<small>${esc(role)} · ${dept}</small>`}</div>
 <div class="bar"><div class="line">${['Моё','Моя команда','Компания'].map((t,i)=>btn('scope',t,i===scope?'on':'',i)).join('')}</div>
 ${btn('members','Участники · '+d.people.filter(p=>!p.off).length,'plain')}</div>
 <div class="nums">${[['tasks','открыто задач'],['review','на согласовании'],['new','обновлений']].map(([k,l])=>`<button data-op="filter" data-id="${k}" class="${filter===k?'on':''}"><strong>${visible.filter(checks[k]).length}</strong><small>${l}</small></button>`).join('')}</div>
 <div class="bar"><small>${['Мои задачи и сообщения, общие объявления и подписки','Моё и отдел «'+dept+'»','Все открытые темы и мои личные сообщения'][scope]}</small>${btn('digest','Что я пропустил?','plain')}</div>
 <p class="status" role="status">${esc(msg)}</p>
 <div class="split"><div class="stack"><div class="box">
 <div class="bar"><h2>${filter?({tasks:'Открытые задачи',review:'Согласования',new:'Обновления',notes:'Обсуждения'})[filter]:'Рабочая лента'}</h2><div class="line">${btn('note','Написать')}${btn('task','+ Задача','primary')}</div></div>
 <div class="line"><select id="topic" aria-label="Тема">${opt(-1,'Все темы',topic)+topics(topic)}</select>${btn('topic','+ Тема','plain')}${topic>=0?btn('follow',subs.includes(topic)?'Отписаться':'Подписаться','plain'):''}</div>
 <form data-form="find" style="grid-template-columns:1fr auto"><input name="search" aria-label="Поиск по ленте" placeholder="Поиск по ленте" value="${esc(search)}"><button>Найти</button></form>
 <div class="line">${btn('filter','Обсуждения',filter==='notes'?'on':'plain','notes')}${filter||search||topic>=0?btn('clear','Сбросить фильтры','plain'):''}</div>
 ${list.map(item).join('')||'<p class="sub">Здесь пока пусто. Создайте задачу или выберите другую тему.</p>'}
 </div></div>
 <aside class="stack"><section class="box accent"><small>В фокусе · ${esc(role)}</small>
 ${priority?`<h2>${esc(priority.text)}</h2><small>${date(priority.due)} · ${esc(name(priority.to))}</small>`:'<h2>Нет открытых задач</h2>'}
 <div class="item"><small>Идея по роли · шаблон</small><p>${esc(idea)}</p>
 <div class="line">${showIdea?btn('accept','В задачи','primary')+btn('discuss','Обсудить')+btn('later','На завтра','plain')+btn('skip','Скрыть','plain'):btn('restore','Вернуть предложение','plain')}</div></div></section>
 <div class="box"><h2>Компания</h2><p class="sub">${esc(d.brief)||'Заполните общие условия работы для всех сотрудников.'}</p>
 ${id==='owner'?btn('profile','Изменить описание','plain'):''}
 <a href="/ugc/" target="_blank" rel="noopener">UGC Studio · видеомонтаж ↗︎</a><a href="/marketing/demo/">Как работает команда ↗︎</a><a href="#potential">Рассчитать потенциал бизнеса ↗︎</a>
 <details><summary>Мои подписки · ${subs.length}</summary>${d.topics.map((v,i)=>`<div class="bar">${esc(v)}${btn('toggle',subs.includes(i)?'Отписаться':'Подписаться','plain',i)}</div>`).join('')}</details>
 ${local?`<small>Демо на этом устройстве. Роли и задачи условные. Не вводите личные данные.</small>${btn('reset','Сбросить демо','plain')}`:'<small>Чтобы увидеть изменения коллег, нажмите «Обновить». Время — московское.</small>'}
 </div></aside></div>`
 }
 function compose(kind,parent,convert){
 const task=kind==='task',to=parent?(parent.by===id?parent.to:parent.by):task?id:'all'
 popup(task?'Новая задача':'Сообщение',`<form data-form="create">
 <input type="hidden" name="kind" value="${kind}"><input type="hidden" name="parent" value="${esc(parent?.id)}">
 ${parent?`<small>${esc(parent.text)}</small><input type="hidden" name="topic" value="${parent.topic}">`:`<label>Тема<select name="topic">${topics(Math.max(topic,0))}</select></label>`}
 <label>${task?'Исполнитель':'Кому'}<select name="to">${task||parent?.personal?'':opt('all','Всем',to)}${people(to)}</select></label>
 <label>${task?'Что сделать':'Текст'}<textarea maxlength="500" name="text" rows="4" required>${convert?esc(parent.text):''}</textarea></label>
 ${task?`<label>Срок<input type="date" name="due" required value="${today()}"></label>`:''}
 ${parent?.personal?'<input type="hidden" name="personal" value="on"><small>Только участникам личной переписки</small>':'<label class="line"><input type="checkbox" name="personal">Лично · только мне и адресату</label><small>По умолчанию запись видна всей компании. Названия тем всегда общие.</small>'}
 <button class="primary">${task?'Создать задачу':'Отправить'}</button></form>`)
 }
 function members(){
 const edit=!local&&id==='owner'
 popup('Участники',`${edit?`<form data-form="invite"><label>Имя<input required name="name" maxlength="40"></label><label>Роль<select name="role">${Object.entries(roles).slice(1).map(([v,r])=>opt(v,r[0])).join('')}</select></label><button class="primary">Создать доступ</button></form>`:''}
 ${d.people.filter(p=>!p.off).map(p=>`<div class="item"><p>${esc(p.name)} · ${roles[p.role][0]}</p>${edit&&p.id!=='owner'?`<div class="line">${btn('rotate','Заменить код','plain',p.id)}${btn('revoke','Отключить','plain',p.id)}</div>`:''}</div>`).join('')}`)
 }
 el.onchange=e=>{
 const x=e.target
 if(x.id==='role'){id=x.value;localStorage.setItem(key,JSON.stringify({db,id}));scope=0;topic=-1;filter=search='';run();return}
 if(x.id==='topic'){topic=Number(x.value);filter='';render();return}
 if(x.dataset.move)run({op:'move',id:x.dataset.move,state:Number(x.value)})
 }
 el.onsubmit=e=>{
 e.preventDefault()
 const form=e.target,a=Object.fromEntries(new FormData(form)),op=form.dataset.form
 if(op==='find'){search=a.search.trim();render();return}
 if(op==='create'&&a.personal&&a.to==='all'){dialog.querySelector('.status').textContent='Выберите одного адресата';return}
 run({...a,op:op==='join'?a.mode:op})
 }
 el.onclick=async e=>{
 const b=e.target.closest('[data-op]');if(!b||busy)return
 const {op,id:v}=b.dataset
 switch(op){
 case 'studio':{
 const x=d.items.find(x=>x.id===v)
 if(!x)return
 try{
 sessionStorage.setItem('mos.ugc.brief',JSON.stringify({task:x.text,topic:d.topics[x.topic],due:x.due,back:local?'team':'company'}))
 const studio=window.open('/ugc/#brief','_blank')
 if(studio)studio.opener=null
 else{msg='Разрешите открытие вкладки UGC Studio';render()}
 }finally{sessionStorage.removeItem('mos.ugc.brief')}
 return
 }
 case 'close':dialog.close();return
 case 'copy':try{await navigator.clipboard.writeText(dialog.querySelector('input').value);b.textContent='Скопировано'}catch{dialog.querySelector('input').select()}return
 case 'scope':scope=Number(v);filter=search='';topic=-1;break
 case 'filter':filter=filter===v?'':v;break
 case 'clear':filter=search='';topic=-1;break
 case 'thread':scope=2;filter=search='';topic=Number(v);break
 case 'members':members();return
 case 'profile':popup('Паспорт компании',`<form data-form="profile"><label>Название<input name="name" required maxlength="60" value="${esc(d.name)}"></label><label>Общая информация<textarea name="brief" rows="6" maxlength="1200">${esc(d.brief)}</textarea></label><button class="primary">Сохранить</button></form>`);return
 case 'topic':popup('Общая тема','<form data-form="topic"><label>Название<input name="name" maxlength="48" required></label><button class="primary">Создать</button></form>');return
 case 'task':case 'note':compose(op);return
 case 'reply':case 'convert':compose(op==='reply'?'note':'task',d.items.find(i=>i.id===v),op==='convert');return
 case 'follow':case 'toggle':run({op:'follow',topic:op==='toggle'?Number(v):topic});return
 case 'reset':if(local&&confirm('Сбросить только демонстрационные изменения?')){localStorage.removeItem(key);location.reload()}return
 case 'digest':{
 const updates=d.items.filter(x=>x.rev>(d.pref.seen||0))
 popup('Изменения в компании',`<small>С последней отметки · ${updates.length} записей. Показаны последние состояния, включая ваши изменения.</small><div class="stack clip">${updates.map(x=>`<div class="item"><small>${esc(name(x.changed||x.by))} · ${esc(d.topics[x.topic])} · ${x.kind==='task'?states[x.state]:'сообщение'}</small><p>${esc(x.text)}</p></div>`).join('')||'Новых записей нет'}</div>${btn('read','Отметить всё прочитанным','primary')}`);return
 }
 case 'accept':case 'discuss':case 'later':case 'skip':case 'restore':
 if(op==='discuss'&&!confirm('Разместить идею в общей теме компании?'))return
 run({op:'idea',choice:op,topic:Math.max(topic,0)});return
 case 'rotate':case 'revoke':if(!confirm('Старый код перестанет действовать. Продолжить?'))return
 run({op,id:v});return
 default:run({op});return
 }
 msg='';render()
 }
 board.textContent='Открываю команду…'
 run()
}
