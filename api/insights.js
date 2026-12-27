import {randomUUID,timingSafeEqual,createHmac} from 'node:crypto'
const home='https://moon-diary-alpha.vercel.app',tarot='https://tarot-muun.vercel.app'
const bucket='marketing-os-daily-v1'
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
async function storage(path,data,opts={}){
 const key=process.env.SUPABASE_SERVICE_ROLE_KEY?.trim(),host=process.env.SUPABASE_URL?.trim()
 if(!key||!host)throw Error('storage_config')
 const r=await fetch(host.replace(/\/$/,'')+'/storage/v1/'+path,{method:opts.method||(data?'POST':'GET'),headers:{apikey:key,Authorization:'Bearer '+key,'Content-Type':'application/json',...(opts.upsert?{'x-upsert':'true'}:{})},signal:AbortSignal.timeout(8500),body:data?JSON.stringify(data):undefined,cache:'no-store'})
 const out=await r.json().catch(()=>({}))
 if(!r.ok){
  if(opts.missing&&(r.status===404||out.statusCode==404||['NoSuchKey','NoSuchBucket','not_found'].includes(out.error)))return null
  if(opts.duplicate&&(r.status===409||out.statusCode==409||out.error==='Duplicate'))return false
  throw Error('storage_'+r.status)
 }
 return out
}
let ready=false
async function init(create){
 if(ready)return
 let b=await storage('bucket/'+bucket,null,{missing:true})
 if(!b&&create){
  await storage('bucket',{id:bucket,name:bucket,public:false,file_size_limit:64000,allowed_mime_types:['application/json']},{duplicate:true})
  b=await storage('bucket/'+bucket)
 }
 if(!b||b.public!==false)throw Error('private_storage')
 ready=true
}
const read=path=>storage('object/authenticated/'+bucket+'/'+path,null,{missing:true})
const put=(path,obj,upsert=false)=>storage('object/'+bucket+'/'+path,obj,{upsert,duplicate:!upsert})
const list=(prefix,limit=500,start=0)=>storage('object/list/'+bucket,{prefix:prefix+'/',limit,offset:start,sortBy:{column:'name',order:'asc'}})
const limits=new Map()
function permit(req,cap){
 const now=Math.floor(Date.now()/60000)
 const key=req.headers['x-real-ip']||String(req.headers['x-forwarded-for']||'').split(',')[0]
 if(limits.size>2000)limits.clear()
 let slot=limits.get(key)
 if(slot?.now!==now){slot={now,n:0};limits.set(key,slot)}
 return ++slot.n<=cap
}
async function collect(date){
 const totals={date}
 for(const app of apps)totals[app]={opens:0,actions:0,listens:0,returns:0,details:0,sources:{},cards:{}}
 for(let skip=0;skip<=20000;skip+=500){
  const files=await list('raw/'+date,500,skip)
  if(!Array.isArray(files))throw Error('storage_list')
  for(const {name} of files){
    const [app,type,value]=name.split('_')
    if(!apps.includes(app)||!types.includes(type))continue
    const a=totals[app];a[type]++
    if(type==='opens'&&sources.includes(value))a.sources[value]=(a.sources[value]||0)+1
    if(type==='details'&&/^\d{1,2}$/.test(value))a.cards[value]=(a.cards[value]||0)+1
  }
  if(files.length<500)return totals
 }
 throw Error('more_than_20000')
}
async function summarize(input){
 if(!process.env.GROQ_API_KEY)throw Error('ai_config')
 const r=await fetch('https://api.groq.com/openai/v1/chat/completions',{method:'POST',headers:{Authorization:'Bearer '+process.env.GROQ_API_KEY,'Content-Type':'application/json'},signal:AbortSignal.timeout(22000),body:JSON.stringify({
  model:'openai/gpt-oss-120b',temperature:0.25,reasoning_effort:'low',max_completion_tokens:1350,
  messages:[{role:'system',content:'Ты аналитик Marketing OS. Дай короткую русскую сводку из трёх абзацев без Markdown: наблюдение с числами, осторожная гипотеза, один конкретный эксперимент и чем измерить эффект. До 750 знаков. Используй только переданные числа. Все значения — события, не уникальные люди. opens — открытия, actions — вытягивания карты в tarot или полученные ответы чата в muun, listens — старты озвучки, returns — первые входы в новый день с прежнего браузера, details — открытия описаний. Если период неполный или мало данных, укажи это и не делай вывод о тренде. Не придумывай причин, KPI и фактов. Не сравнивай несопоставимые периоды.'},{role:'user',content:JSON.stringify(input)}]
 })})
 if(!r.ok)throw Error('ai_'+r.status)
 const text=(await r.json()).choices?.[0]?.message?.content?.trim()
 if(!text)throw Error('ai_empty')
 return text.slice(0,1800)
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
async function clean(day){
 const folders=await list('raw',100)
 for(const dir of folders.filter(x=>/^\d{4}-\d{2}-\d{2}$/.test(x.name)&&x.name<offset(day,-7)).slice(0,3)){
  const prefix='raw/'+dir.name
  const files=await list(prefix,500)
  if(files.length)await storage('object/'+bucket,{prefixes:files.map(x=>prefix+'/'+x.name)},{method:'DELETE'})
 }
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
   await init(true)
   const result=await daily(yesterday);await clean(date)
   return send(result.complete?200:503,result.complete?'ok':'ai_unavailable')
  }
  if(req.method!=='POST'||![home,tarot].includes(origin)||!req.headers['content-type']?.startsWith('application/json'))return send(403,'origin')
  const {action,event,value}=req.body||{}
  if(action==='event'){
   if(!types.includes(event)||!permit(req,90))return send(400,'event')
   const app=origin===tarot?'tarot':'muun'
   let label='x'
   if(event==='opens')label=sources.includes(value)?value:'other'
   if(event==='details'){
    if(app!=='tarot'||!Number.isInteger(value)||value<0||value>21)return send(400,'card')
    label=String(value)
   }
   await init(false)
   await put('raw/'+date+'/'+app+'_'+event+'_'+label+'_'+randomUUID()+'.json',{n:1})
   return send(200,'counted')
  }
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
   await init(true)
   const current=await collect(date)
   if(!hasEvents(current))return send(400,'empty')
   return res.json({text:await summarize({partialDay:true,current})})
  }
  if(action!=='summary')return send(400,'action')
  await init(true)
  const [live,history]=await Promise.all([collect(date),Promise.all(Array.from({length:7},(_,i)=>read('reports/'+offset(date,-i-1)+'.json')))])
  return res.json({live,history:history.filter(Boolean)})
 }catch(err){
  const reason=String(err.message)
  return send(503,/^(storage_\d+|storage_config|private_storage|ai_\d+|ai_config|ai_empty|more_than_20000)$/.test(reason)?reason:'unavailable')
 }
}
