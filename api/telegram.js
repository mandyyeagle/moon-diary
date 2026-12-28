import {createHmac} from 'node:crypto'
import {eq as match,mac,diagnostic,schedule,manage} from '../internal/tg.js'
function sign(exp){return createHmac('sha256',process.env.MARKETING_OWNER_CODE).update('studio:'+exp).digest('hex')}
const cookie='__Host-muunStudio'
function session(req){
 const raw=String(req.headers.cookie||'').split(';').map(s=>s.trim()).find(s=>s.startsWith(cookie+'='))?.split('=')[1]
 if(!raw)return false
 const [exp,mac]=raw.split('.')
 return Number(exp)>Date.now()&&match(sign(exp),mac)
}
export default async function handler(req,res){
 res.setHeader('Cache-Control','private, no-store')
 const deny=()=>res.status(401).json({error:'login'})
 const body=req.body||{}
 let test=false
 try{
  if(!process.env.TELEGRAM_VAULT_KEY)return deny()
  if(req.method==='GET'){
   if(!process.env.CRON_SECRET||!match(req.headers.authorization,'Bearer '+process.env.CRON_SECRET))return deny()
   await schedule()
   return res.json({ok:true})
  }
  if(req.method!=='POST'||req.headers.origin!=='https://moon-diary-alpha.vercel.app'||!/^application\/json\b/i.test(req.headers['content-type']||''))return deny()
  if(body.action==='probe'&&/^\d{13}$/.test(body.id)&&Math.abs(Date.now()-Number(body.id))<300000&&match(body.sig,mac('probe:'+body.id))){
   test=true
   return res.json(await diagnostic(body.id,body.check===true))
  }
  if(!process.env.MARKETING_OWNER_CODE||!session(req))return deny()
  return res.json(await manage(body))
 }catch(e){return res.status(e.safe?400:503).json({error:e.safe||'service',...(test?{type:e.name,status:e.statusCode}: {})})}
}
