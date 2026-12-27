import {dailyPost,privatePost} from './vk-copy.js';
import {cardFor} from './vk-days.js';

const keyFor=id=>'marketing-os.vk.v1.'+id;
export function removeDraft(id){localStorage.removeItem(keyFor(id))}
const editor=`<div id="vk-edit">
<button class="button primary" id="vk-week">посты на неделю · 7 дней</button><p class="hint" id="vk-name"></p>
<label>Сообщество ВК<input id="vk-address" placeholder="vk.ru/имя_группы" maxlength="120"></label>
<div class="form-actions"><button class="button" id="vk-open">Открытая стена</button><button class="button" id="vk-donut">Только для донов</button></div>
<p class="hint" id="vk-help"></p>
<div id="vk-calendar"><label>Дата карты · МСК<input type="date" id="vk-day" min="2026-12-14" max="2027-12-31"></label>
<button class="button" id="vk-fill">Вставить шаблон</button>
<div id="vk-choice" hidden><div id="vk-example"></div>
<button class="button" id="vk-apply">Использовать шаблон</button>
<button class="button" id="vk-keep">Оставить мой текст</button></div>
<button class="button" id="vk-undo" hidden>Вернуть предыдущий текст</button></div>
<label>Текст записи<textarea rows="9" maxlength="10000" id="vk-text"></textarea></label>
<div class="hint" id="vk-count"></div>
<div id="vk-options">
<label>Добавить фото · до 3 файлов<input id="vk-images" type="file" accept="image/jpeg,image/png" multiple></label>
<div class="hint">jpg или png до 3 МБ каждое · фото хранятся до закрытия редактора</div>
<div id="vk-thumbs"></div>
<label>Когда опубликовать · мск<select id="vk-when"><option value="now">сразу после подтверждения</option><option value="later">в день карты по времени</option></select></label>
<label id="vk-clock" hidden>Время по Москве<input type="time" id="vk-time" value="11:11"></label>
<p id="vk-timing" class="hint"></p></div>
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
   invalidate();el('choice').hidden=true;
   try{el('undo').hidden=localStorage.getItem(previous())===null}catch{}
   state.when=el('when').value;state.time=el('time').value;
   state.address=el('address').value.trim();state.date=el('day').value;
   if(state[mode]!==el('text').value && mode==='open')state.guid=crypto.randomUUID();
   state[mode]=el('text').value;
   el('count').textContent=state[mode].length+' / 10 000';
   try{localStorage.setItem(storageKey,JSON.stringify(state));el('count').textContent+=' · сохранено в браузере'}
   catch{note('Не удалось сохранить черновик. Скопируй текст перед закрытием.')}
 }
 el('week').hidden=!muun;
 el('week').onclick=()=>{location.hash='muun-week';};
 el('name').textContent=project.name;
 el('address').value=state.address;el('day').value=state.date;
 function switchTo(next){
   mode=next;
   el('when').value=state.when||'now';el('time').value=state.time||'11:11';
   for(const k of ['open','donut'])el(k).setAttribute('aria-pressed',String(mode===k));
   el('text').value=state[mode];
   el('help').textContent=mode==='donut'?(muun?'«муун, выкладывай» · ':'')+'Закрытый черновик. При публикации в ВК выбери доступ только для донов.':''+(muun?'Фото отправляются в ВК только после подтверждения.':'Скопируй текст в редактор ВК.').trim()+'';
   el('calendar').hidden=!muun;
   el('options').hidden=!muun||mode!=='open'||address()!=='lunar_blog';
   draw();
   save();label();
 }
 function label(){el('fill').textContent=mode==='donut'?'муун, выкладывай':'Карта дня · '+(cardFor(el('day').value)||'нет данных')}
 function storeDay(){
   state.days??={};
   state.days[state.date]={open:state.open,donut:state.donut,guid:state.guid,sent:state.sent,when:state.when,time:state.time,photoCount:state.photoCount};
 }
 function loadDay(date){
   storeDay();
   Object.assign(state,{date,when:date>now?'later':'now',time:'11:11',photoCount:0,open:'',donut:'',sent:null,guid:crypto.randomUUID()},state.days[date]||{});
   el('day').value=date;
 }
 if(muun&&state.date!==now)loadDay(now);
 el('day').onchange=()=>{
   if(!cardFor(el('day').value)){el('day').value=state.date;return note('Нет данных на эту дату.')}
   el('when').value=el('day').value>now?'later':'now';
   loadDay(el('day').value);switchTo(mode);
 };
 el('open').onclick=()=>switchTo('open');el('donut').onclick=()=>switchTo('donut');
 el('text').oninput=el('address').oninput=save;
 el('fill').onclick=()=>{
   const date=el('day').value,card=cardFor(date);
   if(!card)return note('Выбери дату из календаря Муун.');
   const sample=mode==='open'?dailyPost(date):privatePost(date);
   if(el('text').value===sample)return note('Этот шаблон уже в редакторе.');
   if(!el('text').value.trim()){el('text').value=sample;save();return}
   el('example').textContent=sample;el('choice').hidden=false;
 };
 const previous=()=>storageKey+'.previous.'+mode+'.'+state.date;
 el('apply').onclick=()=>{
   try{localStorage.setItem(previous(),el('text').value)}catch{return note('Нет места для копии. Текст сохранён без изменений.')}
   el('text').value=el('example').textContent;save();
 };
 el('keep').onclick=()=>el('choice').hidden=true;
 el('undo').onclick=()=>{
   const value=localStorage.getItem(previous());if(value===null)return;
   localStorage.setItem(previous(),el('text').value);el('text').value=value;save();
 };
 const albums=new Map();
 const album=()=>albums.get(state.date)||[];
 const planned=()=>el('when').value==='later';
 const instant=()=>planned()?Date.parse(state.date+'T'+el('time').value+':00+03:00')/1000:null;
 const stamp=()=>planned()?state.date.split('-').reverse().join('.')+' в '+el('time').value+' мск':'сейчас';
 function draw(){
   el('clock').hidden=!planned();
   el('timing').textContent=planned()?'публикация '+stamp():'';
   el('thumbs').replaceChildren();
   if(state.photoCount&&!album().length){
     const reset=document.createElement('button');reset.className='button';reset.textContent='Продолжить без фото';
     reset.onclick=()=>{state.photoCount=0;change()};
     el('thumbs').append('Добавь фото заново ('+state.photoCount+'). ',reset);
   }
   album().forEach((item,i)=>{
     const btn=document.createElement('button'),img=new Image();
     img.src=item.url;img.alt=item.file.name;btn.append(img,(i+1)+' · убрать ×');
     btn.onclick=()=>{URL.revokeObjectURL(item.url);album().splice(i,1);state.photoCount=album().length;change()};
     el('thumbs').append(btn);
   });
 }
 function change(){state.guid=crypto.randomUUID();save();draw()}
 el('images').onchange=()=>{
   const files=Array.from(el('images').files);el('images').value='';
   if(files.length+album().length>3||files.some(f=>!['image/jpeg','image/png'].includes(f.type)||!f.size||f.size>3000000))return note('Можно выбрать до трёх jpg или png размером до 3 МБ каждое.');
   albums.set(state.date,[...album(),...files.map(file=>({file,url:URL.createObjectURL(file)}))]);state.photoCount=album().length;change();
 };
 el('time').oninput=el('when').onchange=change;
 el('address').oninput=()=>{el('options').hidden=!muun||mode!=='open'||address()!=='lunar_blog';save()};
 function encode(file){return new Promise((resolve,reject)=>{
   const reader=new FileReader();reader.onload=()=>resolve(reader.result.split(',')[1]);reader.onerror=reject;reader.readAsDataURL(file);
 })}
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
   if(!el('options').hidden){
     if(state.photoCount&&!album().length)return note('Добавь фото заново или выбери «Продолжить без фото».');
     if(planned()&&!(instant()>Date.now()/1000+120))return note('Выбери время хотя бы на две минуты позже текущего или отправку сразу.');
     el('target').textContent+=' · '+stamp()+' · фото '+album().length;
   }
   el('body').textContent=state[mode];el('link').href='https://vk.ru/'+slug;
   el('link').textContent='Открыть сообщество ↗';el('review').hidden=false;el('review').scrollIntoView({block:'nearest'});
   el('info').textContent=mode==='donut'?'Публикуй вручную с ограничением доступа.':'Скопируй текст и вставь его в новую запись сообщества.';
   if(!muun||slug!=='lunar_blog'||mode!=='open')return;
   try{
     const r=await fetch('/api/vk',{cache:'no-store'});const data=await r.json();
     if(rev!==revision)return;
     if(!data.configured){el('info').textContent='Прямая отправка пока не подключена. Скопируй текст и открой сообщество.';return}
     el('admin').hidden=false;el('info').textContent='Прямая отправка доступна редактору Муун. Проверь время и порядок фото.';
   }catch{}
 };
 async function call(action,extra={}){
   const r=await fetch('/api/vk',{method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+el('code').value.trim()},body:JSON.stringify({...extra,action,groupId,message:action==='publish'?state.open:undefined,guid:state.guid})});
   const data=await r.json();if(!r.ok)throw Error(data.error||'Проверь доступ к ВК.');return data
 }
 el('code').oninput=()=>{revision++;groupId=null;el('publish').hidden=true};
 el('check').onclick=async()=>{
   const rev=revision;el('publish').hidden=true;
   try{const data=await call('check');if(rev!==revision)return;
     groupId=data.groupId;note('ВК подтвердил доступ к '+data.name);
     el('publish').textContent=planned()?'Запланировать в ВК':'Опубликовать на стене';
     el('publish').hidden=state.sent===state.guid;
     if(state.sent===state.guid)note('Этот текст уже отправлен.');
   }catch(e){if(rev===revision)note(e.message)}
 };
 el('publish').onclick=async()=>{
   if(!groupId||mode!=='open'||address()!=='lunar_blog'||state.sent===state.guid||el('body').textContent!==state.open)return;
   if(planned()&&!(instant()>Date.now()/1000+90))return note('Выбери более позднее время.');
   if(!confirm('Открытая стена vk.ru/lunar_blog · '+stamp()+' · фото '+album().length+'. Подтвердить?'))return;
   const guid=state.guid;
   form.inert=true;el('publish').hidden=true;
   try{
     const photos=[];
     for(const item of album()){
       note('Загрузка фото '+(photos.length+1)+' из '+album().length);
       const result=await call('upload',{image:await encode(item.file)});
       if(!result.attachment)throw Error('Фото не принято');
       photos.push(result.attachment);
     }
     note('Ожидаю ответ ВК…');
     const data=await call('publish',{publishAt:instant(),photos});state.sent=guid;save();
     el('review').hidden=false;el('link').href='https://vk.ru/wall-'+data.groupId+'_'+data.postId;
     el('link').textContent='Открыть запись ↗';el('info').textContent=planned()?'Запланировано в ВК на '+stamp():'Опубликовано в ВК.';
   }catch(e){note('Отправка не подтверждена. Проверь стену и отложенные записи перед повтором. '+e.message)}
   finally{form.inert=false;el('code').value='';groupId=null}
 };
 form.closest('dialog').addEventListener('close',()=>{for(const a of albums.values())for(const item of a)URL.revokeObjectURL(item.url);el('code').value='';revision++},{once:true});
 switchTo('open');
}
