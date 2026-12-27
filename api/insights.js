import {put as writeBlob,get as readBlob} from '@vercel/blob'
import {timingSafeEqual,createHmac} from 'node:crypto'
const home='https://moon-diary-alpha.vercel.app',tarot='https://tarot-muun.vercel.app'
const today=()=>new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Moscow'}).format(new Date())
const offset=(d,i)=>new Date(Date.parse(d)+86400000*i).toISOString().slice(0,10)
const types=['opens','actions','listens','returns','details']
const sources=['vk','telegram','muun','search','other','direct']
const apps=['tarot','muun']
function match(a,b){
 if(!a||!b||typeof a!=='string'||typeof b!=='string')return false
 const x=Buffer.from(a),y=Buffer.from(b)
 return x.length===y.length&&timingSafeEqual(x,y)
}
function sign(exp){return createHmac('sha256',process.env.MARKETING_OWNER_CODE).update('studio:'+exp).digest('hex')}
const cookie='__Host-muunStudio'
function session(req){
 const raw=String(req.headers.cookie||'').split(';').map(s=>s.trim()).find(s=>s.startsWith(cookie+'='))?.split('=')[1]
 if(!raw)return false
 const [exp,mac]=raw.split('.')
 return Number(exp)>Date.now()&&match(sign(exp),mac)
}
async function snapshot(path){
 const r=await readBlob(path,{access:'private',useCache:false})
 if(!r)return {data:null,etag:null}
 if(!r.blob.etag)throw Error('storage_etag')
 return {data:await new Response(r.stream).json(),etag:r.blob.etag}
}
async function read(path){return (await snapshot(path)).data}
async function put(path,data,overwrite=false,etag){
 return writeBlob(path,JSON.stringify(data),{access:'private',contentType:'application/json',addRandomSuffix:false,allowOverwrite:overwrite,cacheControlMaxAge:60,...(etag?{ifMatch:etag}:{})})
}
const limits=new Map()
function permit(req,cap){
 const now=Math.floor(Date.now()/60000)
 const key=req.headers['x-real-ip']||String(req.headers['x-forwarded-for']||'').split(',')[0]
 if(limits.size>2000)limits.clear()
 let slot=limits.get(key)
 if(slot?.now!==now){slot={now,n:0};limits.set(key,slot)}
 return ++slot.n<=cap
}
function empty(date){
 const totals={date}
 for(const app of apps)totals[app]={opens:0,actions:0,listens:0,returns:0,details:0,sources:{},cards:{}}
 return totals
}
const collect=async d=>(await read('days/'+d+'.json'))||empty(d)
async function update(date,app,items){
 const path='days/'+date+'.json'
 for(let i=0;i<4;i++){
  const {data,etag}=await snapshot(path)
  const totals=data||empty(date),a=totals[app]
  for(const {event,value} of items){
   a[event]++
   if(event==='opens'){
    const source=sources.includes(value)?value:'other'
    a.sources[source]=(a.sources[source]||0)+1
   }
   if(event==='details')a.cards[value]=(a.cards[value]||0)+1
  }
  try{await put(path,totals,!!etag,etag);return}
  catch(err){
   if(i===3||(!/already exists|precondition|etag|if.match|modified|conflict/i.test(err.message)&&err.name!=='BlobPreconditionFailedError'))throw err
   await new Promise(resolve=>setTimeout(resolve,80+Math.random()*180))
  }
 }
}
const names={followers:'подписчики',reach:'сумма охватов',views:'просмотры',likes:'реакции',comments:'комментарии',shares:'репосты',saves:'сохранения',visits:'визиты',joins:'подписки',clicks:'переходы',opens:'запуски',actions:'целевые действия',returns:'возвраты',sales:'покупки',income:'доход',cost:'расходы',ctr:'переходы на сто просмотров',er:'вовлечённость в процентах',conversion:'действия на сто запусков',balance:'доход минус расходы',listens:'запуски озвучки',details:'открытия описаний карт'}
function explain(d,app){
 const parts=[]
 for(const k of Object.keys(names))if(Number.isFinite(d?.[k])){
 const label=k==='actions'&&app==='tarot'?'вытягивания карты':k==='actions'&&app==='muun'?'ответы чата':names[k]
 parts.push(label+' — '+d[k].toLocaleString('ru-RU',{maximumFractionDigits:2}))
 }
 return parts.join(', ')
}
function facts(input){
 if(input.product){
  const summary=(d)=>d?.days?'данные за '+d.days+' из '+(d.duration||d.days)+' дн. · '+explain(d,input.product):'нет данных'
  return 'Выбранный период · '+summary(input.current)+'\nПредыдущий · '+summary(input.previous)
 }
 const appTotals=d=>'Таро · '+explain(d.tarot,'tarot')+'\nМуун · '+explain(d.muun,'muun')
 return (input.partialDay?'Сегодня, день ещё идёт':'За '+input.day.date)+'\n'+appTotals(input.current||input.day)+(input.previous?'\nПредыдущий день\n'+appTotals(input.previous):'')
}
async function summarize(input){
 if(!process.env.GROQ_API_KEY)throw Error('ai_config')
 const r=await fetch('https://api.groq.com/openai/v1/chat/completions',{method:'POST',headers:{Authorization:'Bearer '+process.env.GROQ_API_KEY,'Content-Type':'application/json'},signal:AbortSignal.timeout(22000),body:JSON.stringify({
  model:'openai/gpt-oss-120b',temperature:0.25,reasoning_effort:'low',max_completion_tokens:1350,
  messages:[{role:'system',content:'Ты маркетолог. Пользователь уже видит проверенные цифры выше. Не повторяй цифры, не указывай проценты и не придумывай факты. Ответь по-русски без Markdown двумя короткими абзацами: «Гипотеза» и «Как проверить». Выбери одно конкретное изменение и одну метрику для проверки. Учитывай только переданные показатели и их точные названия. Не путай переходы по ссылке, запуски приложения и действия в нём. Не оценивай тренд по неполным данным. Для Таро предложи тест карточек, озвучки или кнопки вытягивания. Для Муун — диалога или подсказок. Лимит 500 знаков.'},{role:'user',content:(input.product||'Муун и Таро')+'\n'+facts(input)+(input.posts?.length?'\nПубликации\n'+input.posts.map(p=>explain(p,input.product)).join('\n'):'')}]

 })})
 if(!r.ok)throw Error('ai_'+r.status)
 const text=(await r.json()).choices?.[0]?.message?.content?.trim()
 if(!text)throw Error('ai_empty')
 return facts(input)+'\n\n'+text.slice(0,1000)
}
const hasEvents=d=>apps.some(a=>types.some(k=>d[a]?.[k]>0))
async function daily(day){
 const path='reports/'+day+'.json',existing=await read(path)
 if(existing?.complete)return existing
 const data=await collect(day),prior=await read('reports/'+offset(day,-1)+'.json')
 const report={data,complete:true,created:new Date().toISOString(),text:'За этот день нет зарегистрированных событий. Проверь подключение источников.',ai:false}
 if(hasEvents(data)){
   try{report.text=await summarize({day:data,previous:prior?.data||null});report.ai=true}
   catch{report.complete=false;report.text='ИИ временно недоступен. События сохранены.'}
 }
 await put(path,report,true)
 return report
}
function filter(input){
 const totals={}
 for(const k of ['followers','reach','views','likes','comments','shares','saves','visits','joins','clicks','opens','actions','returns','sales','income','cost','ctr','er','conversion','balance','days','duration']){
  if(Number.isFinite(input?.[k])&&Math.abs(input[k])<=1e15)totals[k]=input[k]
 }
 return totals
}
export default async function handler(req,res){
 res.setHeader('Cache-Control','private, no-store');res.setHeader('Vary','Origin')
 const origin=req.headers.origin
 const send=(code,status)=>res.status(code).json({status})
 if(origin===tarot||origin===home){
  res.setHeader('Access-Control-Allow-Origin',origin);res.setHeader('Access-Control-Allow-Methods','POST, OPTIONS')
  res.setHeader('Access-Control-Allow-Headers','Content-Type');res.setHeader('Access-Control-Max-Age','3600')
 }
 if(req.method==='OPTIONS')return res.status(204).end()
 const date=today(),yesterday=offset(date,-1)
 try{
  if(req.method==='GET'){
   const secret=process.env.CRON_SECRET
   if(!secret||!match(req.headers.authorization,'Bearer '+secret))return send(401,'private')
   const result=await daily(yesterday)
   return send(result.complete?200:503,result.complete?'ok':'ai_unavailable')
  }
  if(req.method!=='POST'||![home,tarot].includes(origin))return send(403,'origin')
  const json=req.headers['content-type']?.startsWith('application/json')
  let payload=req.body
  if(!json){
   if(!req.headers['content-type']?.startsWith('text/plain')||typeof payload!=='string'||payload.length>3000)return send(400,'format')
   try{payload=JSON.parse(payload)}catch{return send(400,'format')}
  }
  const {action,event,value}=payload||{}
  if(action==='event'){
   const app=origin===tarot?'tarot':'muun'
   const items=payload.items||[{event,value}]
   if(!Array.isArray(items)||!items.length||items.length>25||!permit(req,12))return send(400,'event')
   for(const item of items){
    if(!types.includes(item?.event))return send(400,'event')
    if(item.event==='details'&&(app!=='tarot'||!Number.isInteger(item.value)||item.value<0||item.value>21))return send(400,'card')
   }
   await update(date,app,items)
   return send(200,'counted')
  }
  if(!json)return send(400,'format')
  if(origin!==home||!process.env.MARKETING_OWNER_CODE)return send(403,'private')
  if(action==='logout'){res.setHeader('Set-Cookie',cookie+'=; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=0');return send(200,'out')}
  if(action==='login'){
   if(!permit(req,12)||!match(req.body.code,process.env.MARKETING_OWNER_CODE))return send(401,'denied')
   const exp=Date.now()+7*86400000
   res.setHeader('Set-Cookie',cookie+'='+exp+'.'+sign(exp)+'; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=604800')
   return send(200,'ok')
  }
  if(!session(req))return send(401,'private')
  if(action==='analyze'){
   if(!permit(req,15))return send(429,'limit')
   const current=filter(req.body.current),previous=filter(req.body.previous)
   if(!current.days)return send(400,'empty')
   const product=['tarot','muun'].includes(req.body.product)?req.body.product:'project'
   const posts=Array.isArray(req.body.posts)?req.body.posts.slice(0,12).map(filter):[]
   return res.json({text:await summarize({product,current,previous,posts})})
  }
  if(action==='current'){
   if(!permit(req,15))return send(429,'limit')
   const current=await collect(date)
   if(!hasEvents(current))return send(400,'empty')
   return res.json({text:await summarize({partialDay:true,current})})
  }
  if(action!=='summary')return send(400,'action')
  const [current,history]=await Promise.all([read('days/'+date+'.json'),Promise.all(Array.from({length:7},(_,i)=>read('reports/'+offset(date,-i-1)+'.json')))])
  if(!current){
   try{await put('days/'+date+'.json',empty(date))}catch(err){if(!await read('days/'+date+'.json'))throw err}
  }
  return res.json({live:current||await collect(date),history:history.filter(Boolean)})
 }catch(err){
  const reason=String(err.message);console.error('insights',err.name,reason.match(/^(storage_[A-Za-z0-9_]+|ai_\w+|private_storage)$/)?.[0]||'exception')
  return send(503,/^(storage_[A-Za-z0-9_]+|storage_config|private_storage|ai_\d+|ai_config|ai_empty|more_than_20000)$/.test(reason)?reason:'unavailable')
 }
}
