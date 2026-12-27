const studioHost='https://moon-diary-alpha.vercel.app'
const tarotHost='https://tarot-muun.vercel.app'
const anonymous=()=>{
 if(![studioHost,tarotHost].includes(location.origin)||navigator.globalPrivacyControl||navigator.doNotTrack==='1'||navigator.webdriver)return
 const send=(event,value)=>{
  try{fetch(studioHost+'/api/insights',{method:'POST',keepalive:true,referrerPolicy:'no-referrer',credentials:'omit',headers:{'Content-Type':'application/json'},body:JSON.stringify({action:'event',event,value})}).catch(()=>{})}catch{}
 }
 let opened=false
 function start(){
  if(opened||document.visibilityState==='hidden')return
  opened=true
  const tag=new URLSearchParams(location.search).get('utm_source')?.toLowerCase()
  const ref=document.referrer?new URL(document.referrer).hostname:''
  const source=tag?({vk:'vk',telegram:'telegram',tg:'telegram',muun:'muun',search:'search'}[tag]||'other'):/^(.*\.)?vk\.(ru|com)$/.test(ref)?'vk':ref==='t.me'?'telegram':ref==='moon-diary-alpha.vercel.app'?'muun':ref?'other':'direct'
  send('opens',source)
  try{
   const d=new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Moscow'}).format(new Date())
   const last=localStorage.getItem('muun.lastActiveDay')
   if(last&&last<d)send('returns')
   localStorage.setItem('muun.lastActiveDay',d)
  }catch{}
 }
 document.addEventListener('visibilitychange',start);start()
 return send
}
export const recordMuun=anonymous()||(()=>{})
