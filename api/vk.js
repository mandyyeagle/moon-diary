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
  if(!['check','publish'].includes(action))return fail(400,'Неизвестное действие');
  let group;
  try {
    const data=await vk('groups.getById',{group_id:screen,fields:'screen_name,is_admin,admin_level,can_post'});
    group=(data.groups||data)[0];
  } catch {return fail(502,'ВК не подтвердил доступ. Проверь пользовательский ключ и соединение.');}
  if(!Number.isSafeInteger(group?.id)||group.id<=0||group.screen_name!==screen||!group.is_admin||
    Number(group.admin_level||0)<2||!group.can_post)return fail(403,'Нужны права редактора стены lunar_blog.');
  if(action==='check')return res.json({groupId:group.id,name:group.name});
  if(groupId!==group.id || typeof message!=='string'|| !message.trim()||message.length>10000 ||
    typeof guid!=='string'||!/^[a-f0-9-]{36}$/.test(guid))return fail(400,'Проверь сообщество и текст.');
  try {
    const post=await vk('wall.post',{owner_id:String(-group.id),from_group:'1',message:message.trim(),guid});
    if(!Number.isSafeInteger(post.post_id)||post.post_id<=0)throw new Error('no id');
    return res.json({postId:post.post_id,groupId:group.id});
  }catch{return fail(502,'ВК не подтвердил отправку. Проверь стену перед повтором.');}
}
