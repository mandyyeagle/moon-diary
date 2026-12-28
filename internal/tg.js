import {randomBytes,randomUUID,createCipheriv,createDecipheriv,createHmac,timingSafeEqual} from 'node:crypto'
import {put,get} from '@vercel/blob'
import {send} from '@vercel/queue'
import {album,info} from './tg-album.js'
const channel='@LunarBlog',bot='moon_diary_channel_bot',path='telegram/config.json'
export const moscow=(now=new Date())=>new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Moscow'}).format(now)
const plus=(date,n)=>new Date(Date.parse(date)+86400000*n).toISOString().slice(0,10)
const at=(date,time)=>Date.parse(date+'T'+time+':00+03:00')
const vault=()=>Buffer.from(process.env.TELEGRAM_VAULT_KEY,'hex')
export function eq(a,b){if(!a||!b||typeof a!=='string'||typeof b!=='string')return false
 const x=Buffer.from(a),y=Buffer.from(b);return x.length===y.length&&timingSafeEqual(x,y)}
export function mac(input){return createHmac('sha256',vault()).update(input).digest('hex')}
function seal(s){
 const nonce=randomBytes(12),c=createCipheriv('aes-256-gcm',vault(),nonce)
 return Buffer.concat([nonce,c.update(s,'utf8'),c.final(),c.getAuthTag()]).toString('base64')
}
function open(s){
 const b=Buffer.from(s,'base64'),c=createDecipheriv('aes-256-gcm',vault(),b.subarray(0,12))
 c.setAuthTag(b.subarray(-16))
 return Buffer.concat([c.update(b.subarray(12,-16)),c.final()]).toString('utf8')
}
const error=code=>{throw Object.assign(Error(code),{safe:code})}
async function read(key){
 const r=await get(key,{access:'private',useCache:false})
 return r?{value:await new Response(r.stream).json(),etag:r.blob.etag}:{value:null}
}
const write=(k,data,etag)=>put(k,JSON.stringify(data),{access:'private',addRandomSuffix:false,contentType:'application/json',cacheControlMaxAge:60,allowOverwrite:!!etag,...(etag?{ifMatch:etag}:{})})
const lock=d=>'telegram/posts/'+d+'.json'
const timeOk=t=>typeof t==='string'&&/^([01]\d|2[0-3]):[0-5]\d$/.test(t)&&t>='01:05'
const settings=async()=>{const r=await read(path);return {...r,value:r.value||{enabled:false,time:'11:11'}}}
async function api(token,method,params){
 let r,d
 try{
  r=await fetch('https://api.telegram.org/bot'+token+'/'+method,{method:'POST',redirect:'error',signal:AbortSignal.timeout(method==='sendMediaGroup'?45000:8500),body:params instanceof FormData?params:new URLSearchParams(params)})
  d=await r.json()
 }catch{error('network')}
 if(!r.ok||!d.ok)error(r.status===401?'token':r.status===403?'rights':'telegram')
 return d.result
}
export async function verify(token){
 if(typeof token!=='string'||!/^\d{5,16}:[\w-]{25,100}$/.test(token))error('token')
 const me=await api(token,'getMe',{})
 if(me.username?.toLowerCase()!==bot||!me.is_bot)error('bot')
 const group=await api(token,'getChat',{chat_id:channel})
 if(group.type!=='channel'||group.username?.toLowerCase()!=='lunarblog'||!Number.isSafeInteger(group.id))error('channel')
 const member=await api(token,'getChatMember',{chat_id:group.id,user_id:me.id})
 if(member.status!=='administrator'||!member.can_post_messages)error('rights')
 return group.id
}
function signature({date,version,kind}){return mac([kind,date,version].join('|'))}
export async function enqueue(c,date,kind='daily'){
 const wait=kind==='test'?3:Math.max(0,Math.ceil((at(date,c.time)-Date.now())/1000))
 const payload={date,version:c.version,kind}
 await send('muun-telegram',{...payload,sig:signature(payload)},{delaySeconds:wait,retentionSeconds:172800,idempotencyKey:[kind,c.version,date].join('-')})
}
export async function schedule(){
 const {value:c}=await settings()
 if(c.enabled&&c.from<=moscow())await enqueue(c,moscow())
}
export async function deliver(c,date,manual=false){
 if(date!==moscow()||!c.enabled)error('inactive')
 if((await read(lock(date))).value)error('duplicate')
 const token=open(c.credential)
 const chat=await verify(token)
 if(chat!==c.chat)error('channel')
 const {photos,caption,title}=await album(date)
 const form=new FormData();form.set('chat_id',String(chat))
 form.set('media',JSON.stringify(photos.map((_,i)=>({type:'photo',media:'attach://file'+i,...(i?{}:{caption})}))))
 photos.forEach((b,i)=>form.set('file'+i,new Blob([b],{type:'image/jpeg'}),i+'.jpg'))
 const {value:latest}=await settings()
 if(!latest.enabled||latest.version!==c.version||moscow()!==date)error('inactive')
 if(!manual&&(Date.now()<at(date,c.time)||Date.now()>=at(date,c.time)+3600000))error('window')
 const record={date,title,state:'pending',started:new Date().toISOString(),manual}
 try{await write(lock(date),record)}catch{if((await read(lock(date))).value)error('duplicate');error('storage')}
 try{
  const result=await api(token,'sendMediaGroup',form)
  if(!Array.isArray(result)||result.length!==3||result.some(m=>!m.message_id||m.chat?.id!==chat||!m.photo?.length))error('pending')
  const saved=await read(lock(date))
  await write(lock(date),{...record,state:'sent',messageId:result[0].message_id},saved.etag)
 }catch{error('pending')}
}
export async function worker(job){
 if(!job||!eq(job.sig,signature(job)))return
 const {date,kind,version}=job
 if(kind==='test'){
  const a=await album(date)
  await write('telegram/checks/'+version+'.json',{ok:a.photos.length===3})
  return
 }
 const {value:c}=await settings()
 if(kind!=='daily'||!c.enabled||version!==c.version||date!==moscow()||date<c.from)return
 if(Date.now()>=at(date,c.time)+3600000)return
 try{await deliver(c,date)}
 catch(e){
  if(['duplicate','inactive','pending'].includes(e.safe))return
  const p='telegram/errors/'+date+'.json'
  await write(p,{date,state:'error',code:e.safe||'service'},(await read(p)).etag)
  throw Error('retry')
 }
}
export async function manage(body){
 const date=moscow(),{action,time}=body
 const {value:c,etag}=await settings()
 if(action==='status'){
  const {caption,title}=info(date)
  const rows=await Promise.all(Array.from({length:7},async(_,i)=>{
   const d=plus(date,-i);return (await read(lock(d))).value||(await read('telegram/errors/'+d+'.json')).value
  }))
  return {date,caption,title,time:c.time,enabled:c.enabled,connected:!!c.credential,from:c.from,rows:rows.filter(Boolean),next:c.enabled?(at(date,c.time)>Date.now()&&c.from<=date&&!rows[0]?.started?date:plus(date,1)):null}
 }
 if(action==='pause'){await write(path,{...c,enabled:false,version:randomUUID()},etag);return {ok:true}}
 if(action==='post'){
  if(body.date!==date||body.confirm!==channel)error('confirm')
  await deliver(c,date,true);return {ok:true}
 }
 if(action==='enable'){
  if(body.localOff!==true||!timeOk(time)||date!==body.date)error('confirm')
  const token=body.token?.trim()||(c.credential&&open(c.credential))
  const chat=await verify(token)
  const from=body.skipToday||at(date,time)<=Date.now()?plus(date,1):date
  info(from)
  const next={enabled:true,version:randomUUID(),time,from,chat,credential:seal(token)}
  if(from===date&&at(date,time)-Date.now()<15000)error('soon')
  await enqueue(next,from)
  await write(path,next,etag)
  return {ok:true,from}
 }
 error('action')
}
export async function diagnostic(id,check){
 if(check)return {received:!!(await read('telegram/checks/'+id+'.json')).value}
 const a=await album(moscow())
 const r=await fetch('https://api.telegram.org/',{redirect:'manual',signal:AbortSignal.timeout(9000)})
 if(r.status>=500)error('network')
 await enqueue({version:id},moscow(),'test')
 return {http:r.status,sizes:a.photos.map(f=>f.length),title:a.title}
}
