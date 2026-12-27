import { timingSafeEqual } from 'node:crypto';

const screen = 'lunar_blog';
const endpoint = 'https://api.vk.com/method/';
async function vk(method, fields) {
  const response = await fetch(endpoint + method, {
    method: 'POST', redirect:'error', signal: AbortSignal.timeout(8500),
    body:new URLSearchParams({ ...fields, access_token:process.env.VK_USER_TOKEN, v:'5.199' })
  });
  const result = await response.json();
  if (!response.ok || result.error || !result.response) throw new Error('VK');
  return result.response;
}
async function upload(group_id,encoded) {
  if(typeof encoded!=='string'||encoded.length>4000000)throw Error('size');
  const bytes=Buffer.from(encoded,'base64');
  const jpg=bytes.subarray(0,3).toString('hex')==='ffd8ff';
  if(!jpg&&bytes.subarray(0,8).toString('hex')!=='89504e470d0a1a0a')throw Error('format');
  const {upload_url}=await vk('photos.getWallUploadServer',{group_id});
  const url=new URL(upload_url);
  if(url.protocol!=='https:'||!['vk.com','vk.ru','userapi.com','vk-cdn.net','vkuserphoto.ru','vkuserphoto.com'].some(domain=>url.hostname.endsWith('.'+domain)))throw Error('host');
  const body=new FormData();
  body.append('photo',new Blob([bytes],{type:jpg?'image/jpeg':'image/png'}),jpg?'card.jpg':'card.png');
  const r=await fetch(url,{method:'POST',body,redirect:'error',signal:AbortSignal.timeout(18000)});
  if(!r.ok)throw Error('upload');
  const {photo,server,hash}=await r.json();
  if(!photo||photo==='[]'||!server||!hash)throw Error('photo');
  const [saved]=await vk('photos.saveWallPhoto',{group_id,photo,server,hash});
  if(!Number.isSafeInteger(saved.owner_id)||!Number.isSafeInteger(saved.id))throw Error('save');
  return 'photo'+saved.owner_id+'_'+saved.id;
}
export default async function handler(req,res) {
  res.setHeader('Cache-Control','no-store');
  const fail=(status,error)=>res.status(status).json({error});
  const key=process.env.VK_OS_KEY || '';
  const configured=!!process.env.VK_USER_TOKEN && key.length>=32;
  if(req.method==='GET')return res.json({configured});
  if(req.method!=='POST')return fail(405,'Метод недоступен');
  if(req.headers.origin!=='https://moon-diary-alpha.vercel.app' ||
    !req.headers['content-type']?.startsWith('application/json'))return fail(403,'Открой Marketing OS на основном сайте Муун.');
  if(!configured)return fail(503,'Доступ ВК не настроен.');
  const actual=Buffer.from(req.headers.authorization||''), expected=Buffer.from('Bearer '+key);
  if(actual.length!==expected.length || !timingSafeEqual(actual,expected))return fail(403,'Проверь код редактора.');
  const {action,message,guid,groupId}=req.body||{};
  if(!['check','upload','publish'].includes(action))return fail(400,'Неизвестное действие');
  let group;
  try {
    const data=await vk('groups.getById',{group_id:screen,fields:'screen_name,is_admin,admin_level,can_post'});
    group=(data.groups||data)[0];
  } catch {return fail(502,'ВК не подтвердил доступ. Проверь пользовательский ключ и соединение.');}
  if(!Number.isSafeInteger(group?.id)||group.id<=0||group.screen_name!==screen||!group.is_admin||
    Number(group.admin_level||0)<2||!group.can_post)return fail(403,'Нужны права редактора стены lunar_blog.');
  if(action==='check')return res.json({groupId:group.id,name:group.name});
  if(groupId!==group.id)return fail(400,'Проверь сообщество.');
  if(action==='upload'){
    try{return res.json({attachment:await upload(group.id,req.body.image)})}
    catch{return fail(502,'ВК не принял фото. Проверь формат, размер и доступ к фотографиям.')}
  }
  const {publishAt=null,photos=[]}=req.body;
  if(!Array.isArray(photos)||photos.length>3||photos.some(x=>typeof x!=='string'||!/^photo-?\d+_\d+$/.test(x)))return fail(400,'Проверь фотографии.');
  if(publishAt!==null&&(!Number.isSafeInteger(publishAt)||publishAt<Date.now()/1000+60))return fail(400,'Выбери время в будущем.');
  if(typeof message!=='string'|| !message.trim()||message.length>10000 ||
    typeof guid!=='string'||!/^[a-f0-9-]{36}$/.test(guid))return fail(400,'Проверь сообщество и текст.');
  try {
    const post=await vk('wall.post',{owner_id:String(-group.id),from_group:'1',message:message.trim(),guid,...(publishAt?{publish_date:String(publishAt)}:{}),...(photos.length?{attachments:photos.join(',')}:{})});
    if(!Number.isSafeInteger(post.post_id)||post.post_id<=0)throw new Error('no id');
    return res.json({postId:post.post_id,groupId:group.id});
  }catch{return fail(502,'ВК не подтвердил отправку. Проверь стену перед повтором.');}
}
