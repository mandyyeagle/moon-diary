import {get,put} from '@vercel/blob'
import {createHmac,timingSafeEqual,randomBytes,randomUUID,createHash} from 'node:crypto'
import {roles,clean,check,start,change,view} from '../public/marketing/src/crew-model.js'
const file='team/studio-v1.json'
const memberCookie='__Host-mosMember'
const hash=v=>createHash('sha256').update(v).digest('hex')
const hmac=v=>createHmac('sha256',process.env.MARKETING_OWNER_CODE).update(v).digest('hex')
function same(x,y){
 if(!x||!y)return false
 const a=Buffer.from(x),b=Buffer.from(y)
 return a.length===b.length&&timingSafeEqual(a,b)
}
function identify(req,d){
 const field=name=>String(req.headers.cookie||'').split(';').map(x=>x.trim()).find(x=>x.startsWith(name+'='))?.slice(name.length+1)||''
 const [exp,sig]=field('__Host-muunStudio').split('.')
 if(Number(exp)>Date.now()&&same(sig,hmac('studio:'+exp)))return 'owner'
 const [id,until,proof]=field(memberCookie).split('.')
 const user=d.people.find(x=>x.id===id&&!x.off&&x.key)
 if(user&&Number(until)>Date.now()&&same(proof,hmac('crew:'+id+':'+until+':'+user.key)))return id
}
export default async function handler(req,res){
 res.setHeader('Cache-Control','private, no-store')
 const deny=()=>res.status(401).json({error:'login'})
 if(req.method!=='POST'||req.headers.origin!=='https://moon-diary-alpha.vercel.app'||!/^application\/json\b/i.test(req.headers['content-type']||'')||!process.env.MARKETING_OWNER_CODE)return deny()
 const a=req.body||{}
 const cookie=(s,t)=>res.setHeader('Set-Cookie',memberCookie+'='+s+'; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age='+t)
 try{
 if(a.op==='logout'){cookie('',0);return res.json({ok:true})}
 const data=await get(file,{access:'private',useCache:false})
 const d=data?await new Response(data.stream).json():start()
 let id=identify(req,d),code
 if(a.op==='join'){
  if(id==='owner')return deny()
  const key=hash(String(a.code||'').trim())
  const u=d.people.find(x=>x.key&&!x.off&&same(x.key,key))
  if(!u)return deny()
  const until=Date.now()+604800000
  cookie(u.id+'.'+until+'.'+hmac('crew:'+u.id+':'+until+':'+u.key),604800)
  id=u.id
 }
 if(!id)return deny()
 if(!['status','join'].includes(a.op)){
  if(a.rev!==d.rev)return res.status(409).json({error:'conflict'})
  if(['invite','revoke','rotate'].includes(a.op)){
   check(id==='owner')
   let person
   if(a.op==='invite'){
    check(d.people.length<80&&Object.hasOwn(roles,a.role)&&a.role!=='owner')
    person={id:randomUUID(),name:clean(a.name,40),role:a.role}
    d.people.push(person)
   }else{
    person=d.people.find(x=>x.id===a.id&&x.id!=='owner'&&!x.off)
    check(person)
   }
   if(a.op==='revoke'){person.off=true;delete person.key}
   else{code=randomBytes(24).toString('base64url');person.key=hash(code)}
   d.rev++
  }else change(d,id,a)
  const json=JSON.stringify(d)
  check(Buffer.byteLength(json)<2000000)
  await put(file,json,{access:'private',contentType:'application/json',cacheControlMaxAge:60,addRandomSuffix:false,allowOverwrite:!!data,...(data?{ifMatch:data.blob.etag}:{})})
 }
 return res.json({data:view(d,id),code})
 }catch(e){
 const status=e.message==='invalid'?400:/precondition|already exists|conflict/i.test(e.name+' '+e.message)?409:503
 return res.status(status).json({error:status===409?'conflict':status===400?'invalid':'storage'})
 }
}
