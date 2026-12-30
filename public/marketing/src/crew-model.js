export const roles={
 owner:['собственник','управление','утвердить бюджет и критерий успеха','сравнить доход от новых визитов с расходами на подарки и продвижение'],
 manager:['управляющий','управление','согласовать условия с администраторами','проверить, все ли сотрудники получили новые условия акции'],
 marketing:['маркетолог','продвижение','сформулировать условия январской акции','сравнить две формулировки приглашения и считать дошедших гостей'],
 design:['дизайнер','продвижение','проверить макеты купона 100 × 100 мм','проверить QR-код на пробном отпечатке до печати тиража'],
 smm:['SMM-специалист','продвижение','подготовить анонс для соцсетей','сделать две версии анонса для действующих и новых гостей'],
 ads:['таргетолог','продвижение','разметить ссылки по источникам','сравнить стоимость визита по рекламным каналам'],
 analyst:['аналитик','аналитика','подготовить отчёт о первых визитах','разделить выданные купоны, записи и оплаченные визиты'],
 admin:['администратор','сервис','проверить порядок записи по купону','подготовить короткий ответ про совместимость со скидками'],
 video:['видеомонтажёр','продвижение','подготовить ролик о подарке для подруг с субтитрами','сверить текст с речью и проверить положение титров до экспорта'],
 master:['мастер','сервис','рассказать гостям о подарке для подруг','собрать частые вопросы гостей для администратора']
}
export const today=()=>new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Moscow'}).format(new Date())
const plus=(n)=>new Date(Date.parse(today())+86400000*n).toISOString().slice(0,10)
export const states=['к работе','в работе','на согласовании','готово']
export function start(demo=false){
 const people=[{id:'owner',role:'owner',name:'владелец'}]
 const d={rev:0,name:demo?'Студия · демо':'Моя компания',brief:'',people,topics:['общие вопросы'],items:[],prefs:{}}
 if(!demo)return d
 d.topics.push('подари подруге','контент','результаты')
 d.brief='Купон для новых гостей на первое посещение с 3 по 31 января 2027 года. Не суммируется с другими акциями.'
 const names=['владелец','Ирина','Анна','Майя','Саша','Илья','Елена','Лера','Алиса','Алина']
 Object.keys(roles).forEach((role,i)=>{
 if(i)people.push({id:role,role,name:names[i]})
 d.items.push({id:'s'+i,kind:'task',by:'owner',to:role,text:roles[role][2],topic:1,due:plus(i%3),state:i%3,when:Date.now(),rev:0})
 })
 d.items.push({id:'m1',kind:'note',by:'marketing',to:'design',topic:1,text:'Текст согласован. На обороте оставляем QR-код и срок действия купона.',when:Date.now(),rev:0},
 {id:'m2',kind:'note',by:'manager',to:'all',topic:0,text:'Все изменения условий фиксируем в теме акции до печати.',when:Date.now(),rev:0})
 return d
}
export function check(ok){if(!ok)throw Error('invalid')}
export function clean(s,max=500){
 check(typeof s==='string'&&s.trim().length>0&&s.trim().length<=max)
 return s.trim()
}
export function view(d,id){
 const {prefs,...data}=d
 return {...data,me:id,people:d.people.map(({id,name,role,off})=>({id,name,role,off})),pref:prefs[id]||{},items:d.items.filter(x=>!x.personal||x.by===id||x.to===id)}
}
export function change(d,id,a){
 const me=d.people.find(p=>p.id===id&&!p.off)
 check(me)
 const boss=id==='owner',lead=boss||me.role==='manager'
 const p=d.prefs[id]??={}
 const topic=Number(a.topic)
 const valid=()=>check(Number.isInteger(topic)&&topic>=0&&topic<d.topics.length)
 const who=to=>check(d.people.some(x=>x.id===to&&!x.off))
 const task=d.items.find(x=>x.id===a.id&&(!x.personal||x.to===id||x.by===id))
 const now=Date.now(),rev=d.rev+1
 const add=x=>{check(d.items.length<800);d.items.unshift({...x,id:crypto.randomUUID(),by:id,when:now,rev})}
 switch(a.op){
 case 'profile':check(boss);d.name=clean(a.name,60);d.brief=String(a.brief||'').trim().slice(0,1200);break
 case 'read':p.seen=d.rev;break
 case 'follow':valid();p.topics=p.topics||[];p.topics=p.topics.includes(topic)?p.topics.filter(t=>t!==topic):[...p.topics,topic];break
 case 'topic':{
  const t=clean(a.name,48);check(!d.topics.includes(t)&&d.topics.length<60);d.topics.push(t);break
 }
 case 'idea':
  check(['later','skip','restore','accept','discuss'].includes(a.choice))
  p.idea=a.choice==='later'?plus(1):a.choice
  if(a.choice==='accept'||a.choice==='discuss'){
   valid();add({kind:a.choice==='accept'?'task':'note',text:roles[me.role][3],topic,to:a.choice==='accept'?id:'all',state:0,due:today()})
  }break
 case 'create':{
  valid();check(['task','note'].includes(a.kind))
  if(a.to!=='all'||a.kind==='task'||a.personal)who(a.to)
  if(a.parent){
   const src=d.items.find(x=>x.id===a.parent)
   check(src&&src.topic===topic&&(!src.personal||(a.personal&&[src.by,src.to].includes(id)&&[src.by,src.to].includes(a.to))))
  }
  if(a.kind==='task')check(/^\d{4}-\d\d-\d\d$/.test(a.due)&&Number.isFinite(Date.parse(a.due)))
  add({text:clean(a.text),kind:a.kind,to:a.to,personal:!!a.personal,topic,parent:a.parent?clean(a.parent,70):'',state:0,due:a.kind==='task'?a.due:''});break
 }
 case 'move':
  check(task?.kind==='task'&&Number.isInteger(a.state)&&states[a.state]&&(lead||task.by===id||task.to===id))
  if(a.state===3)check(lead||task.by===id)
  Object.assign(task,{state:a.state,when:now,rev,changed:id});break
 default:check(false)
 }
 d.rev=rev
}
