import {dailyPost,privatePost} from './vk-copy.js';
import {cardFor} from './vk-days.js';

const keyFor=id=>'marketing-os.vk.v1.'+id;
export function removeDraft(id){localStorage.removeItem(keyFor(id))}
const editor=`<div id="vk-edit">
<p class="hint" id="vk-name"></p>
<label>Сообщество ВК<input id="vk-address" placeholder="vk.ru/имя_группы" maxlength="120"></label>
<div class="form-actions"><button class="button" id="vk-open">Открытая стена</button><button class="button" id="vk-donut">Только для донов</button></div>
<p class="hint" id="vk-help"></p>
<div id="vk-calendar"><label>Дата карты · МСК<input type="date" id="vk-day" min="2026-12-14" max="2027-12-31"></label>
<button class="button" id="vk-fill">Вставить шаблон</button></div>
<label>Текст записи<textarea rows="9" maxlength="10000" id="vk-text"></textarea></label>
<div class="hint" id="vk-count"></div>
<div class="form-actions"><button class="button primary" id="vk-preview">Предпросмотр</button><button class="button" id="vk-copy">Копировать</button></div>
<div id="vk-review" hidden><p id="vk-target"></p><div id="vk-body"></div><a id="vk-link" target="_blank" rel="noopener noreferrer">Открыть сообщество ↗</a>
<p class="hint" id="vk-info"></p><div id="vk-admin" hidden>
<label>Код редактора Marketing OS<input type="password" id="vk-code" autocomplete="off"></label>
<button class="button" id="vk-check">Проверить доступ</button>
<button class="button primary" hidden id="vk-publish">Опубликовать на стене</button></div></div>
<p id="vk-note" role="status" class="hint"></p></div>`;
export function openVK(project,openModal){
 const muun=project.id==='tarot-muun';
 const now=new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Moscow'}).format(new Date());
 const storageKey=keyFor(project.id);
 let state={address:muun?'lunar_blog':'',date:now,open:'',donut:'',guid:crypto.randomUUID()};
 try{Object.assign(state,JSON.parse(localStorage.getItem(storageKey)||'{}'))}catch{}
 openModal('ВКонтакте',editor);
 const form=document.querySelector('#vk-edit'), el=id=>form.querySelector('#vk-'+id);
 let mode='open',groupId=null,revision=0;
 const note=s=>el('note').textContent=s;
 const address=()=>el('address').value.trim().replace(/^(https?:\/\/)?(www\.)?vk\.(com|ru)\//i,'').replace(/\/$/,'');
 function invalidate(){
   revision++;groupId=null;el('publish').hidden=true;el('review').hidden=true;
   el('admin').hidden=true;el('code').value='';note('');
 }
 function save(){
   invalidate();
   state.address=el('address').value.trim();state.date=el('day').value;
   if(state[mode]!==el('text').value && mode==='open')state.guid=crypto.randomUUID();
   state[mode]=el('text').value;
   el('count').textContent=state[mode].length+' / 10 000';
   try{localStorage.setItem(storageKey,JSON.stringify(state));el('count').textContent+=' · сохранено в браузере'}
   catch{note('Не удалось сохранить черновик. Скопируй текст перед закрытием.')}
 }
 el('name').textContent=project.name;
 el('address').value=state.address;el('day').value=state.date;
 function switchTo(next){
   mode=next;
   for(const k of ['open','donut'])el(k).setAttribute('aria-pressed',String(mode===k));
   el('text').value=state[mode];
   el('help').textContent=mode==='donut'?(muun?'«муун, выкладывай» · ':'')+'Закрытый черновик. При публикации в ВК выбери доступ только для донов.':'Можно скопировать текст и добавить картинки в редакторе ВК.';
   el('calendar').hidden=!muun;
   save();label();
 }
 function label(){el('fill').textContent=mode==='donut'?'муун, выкладывай':'Карта дня · '+(cardFor(el('day').value)||'нет данных')}
 function storeDay(){
   state.days??={};
   state.days[state.date]={open:state.open,donut:state.donut,guid:state.guid,sent:state.sent};
 }
 function loadDay(date){
   storeDay();
   Object.assign(state,{date,open:'',donut:'',sent:null,guid:crypto.randomUUID()},state.days[date]||{});
   el('day').value=date;
 }
 if(muun&&state.date!==now)loadDay(now);
 el('day').onchange=()=>{
   if(!cardFor(el('day').value)){el('day').value=state.date;return note('Нет данных на эту дату.')}
   loadDay(el('day').value);switchTo(mode);
 };
 el('open').onclick=()=>switchTo('open');el('donut').onclick=()=>switchTo('donut');
 el('text').oninput=el('address').oninput=save;
 el('fill').onclick=()=>{
   const date=el('day').value,card=cardFor(date);
   if(!card)return note('Выбери дату из календаря Муун.');
   if(el('text').value.trim()&&!confirm('Заменить текущий текст шаблоном?'))return;
   el('text').value=mode==='open'?dailyPost(date):privatePost(date);
   save();
 };
 el('copy').onclick=async()=>{
   if(!el('text').value.trim())return note('Сначала добавь текст.');
   try{await navigator.clipboard.writeText(el('text').value);note('Текст скопирован. '+(mode==='donut'?'В ВК выбери доступ только для донов.':'Запись ещё не опубликована.'))}
   catch{el('text').select();note('Скопируй выделенный текст вручную.')}
 };
 el('preview').onclick=async()=>{
   invalidate();
   const slug=address(),rev=revision;
   if(!/^[a-zA-Z0-9_.-]{2,64}$/.test(slug))return note('Введи короткий адрес сообщества ВК.');
   if(!state[mode].trim())return note('Сначала добавь текст.');
   el('target').textContent='vk.ru/'+slug+(mode==='donut'?' · только для донов':' · открытая стена');
   el('body').textContent=state[mode];el('link').href='https://vk.ru/'+slug;
   el('link').textContent='Открыть сообщество ↗';el('review').hidden=false;el('review').scrollIntoView({block:'nearest'});
   el('info').textContent=mode==='donut'?'Публикуй вручную с ограничением доступа.':'Скопируй текст и вставь его в новую запись сообщества.';
   if(!muun||slug!=='lunar_blog'||mode!=='open')return;
   try{
     const r=await fetch('/api/vk',{cache:'no-store'});const data=await r.json();
     if(rev!==revision)return;
     if(!data.configured){el('info').textContent='Прямая отправка пока не подключена. Скопируй текст и открой сообщество.';return}
     el('admin').hidden=false;el('info').textContent='Прямая отправка доступна редактору Муун. Только текст, без изображений.';
   }catch{}
 };
 async function call(action){
   const r=await fetch('/api/vk',{method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+el('code').value.trim()},body:JSON.stringify({action,groupId,message:action==='publish'?state.open:undefined,guid:state.guid})});
   const data=await r.json();if(!r.ok)throw Error(data.error||'Проверь доступ к ВК.');return data
 }
 el('code').oninput=()=>{revision++;groupId=null;el('publish').hidden=true};
 el('check').onclick=async()=>{
   const rev=revision;el('publish').hidden=true;
   try{const data=await call('check');if(rev!==revision)return;
     groupId=data.groupId;note('ВК подтвердил доступ к '+data.name);
     el('publish').hidden=state.sent===state.guid;
     if(state.sent===state.guid)note('Этот текст уже отправлен.');
   }catch(e){if(rev===revision)note(e.message)}
 };
 el('publish').onclick=async()=>{
   if(!groupId||mode!=='open'||address()!=='lunar_blog'||state.sent===state.guid||el('body').textContent!==state.open)return;
   if(!confirm('Опубликовать этот текст сейчас от имени vk.ru/lunar_blog для всех?'))return;
   const guid=state.guid;
   form.inert=true;el('publish').hidden=true;
   try{
     const data=await call('publish');state.sent=guid;save();
     el('review').hidden=false;el('link').href='https://vk.ru/wall-'+data.groupId+'_'+data.postId;
     el('link').textContent='Открыть запись ↗';el('info').textContent='Опубликовано в ВК.';
   }catch{note('Не удалось подтвердить публикацию. Проверь стену перед повтором.')}
   finally{form.inert=false;el('code').value='';groupId=null}
 };
 form.closest('dialog').addEventListener('close',()=>{el('code').value='';revision++},{once:true});
 switchTo('open');
}
