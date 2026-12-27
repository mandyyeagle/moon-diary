import {dayKey,readToday,writeToday,addTask,safeSource} from './today-state.js';
const KEY='marketing-os.research.v1';
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const uid=()=>globalThis.crypto?.randomUUID?.()||Date.now().toString(36)+Math.random().toString(36).slice(2);
export async function api(endpoint,method='GET',data){
 if(method==='GET')return {configured:false,job:null};
 throw Error('В тестовой версии доступен ручной режим.');

}
export function context(p){const out={};for(const k of ['id','name','description','website','niche','audience','goal','positioning','competitors'])out[k]=p[k]||'';return out;}
export function mergeResult(day,result){
 let news=[...day.news],competitors=[...day.competitors];
 for(const x of result.signals||[]){if(!news.some(n=>n.url===x.url&&n.title===x.title))news.push({...x,id:uid(),origin:'ai'});}
 for(const x of result.competitors||[]){if(!competitors.some(n=>n.url===x.url&&n.title===x.title))competitors.push({...x,id:uid(),origin:'ai'});}
 return {...day,news,competitors};
}
export function loadResearch(storage,id){try{return JSON.parse(storage.getItem(KEY)||'{}')[id]||null;}catch{return null;}}
export function saveResearch(storage,id,result){let all={};try{all=JSON.parse(storage.getItem(KEY)||'{}')||{};}catch{}storage.setItem(KEY,JSON.stringify({...all,[id]:result}));}
function link(s){const u=safeSource(s.url);return u?'<a class="today-source" href="'+esc(u)+'" target="_blank" rel="noopener noreferrer">'+esc(s.source||'Источник')+'</a>':'';}
export function createResearchController({root,storage,openModal,closeModal,notify,active,projectsNow,renderToday}){
 let projects=[],selectedId='',query='',kind='Рынок',status=null,busy=false,error='',result=null;
 const kinds=['Рынок','Конкуренты','Аудитория','Тренды и контент','Свободный вопрос'];
 const selected=()=>projects.find(p=>p.id===selectedId);
 const saveDay=(id,transform)=>{try{let d=readToday(storage,id);writeToday(storage,id,dayKey(),transform(d));notify('Сохранено в «Сегодня»');return true;}catch{notify('Не удалось сохранить');return false;}};
 function render(){
  if(!active())return;
  const p=selected();if(!p){root.innerHTML='<section class="panel"><h1>Исследовать</h1><p>Сначала создай проект.</p><button class="button" data-action="return">К проектам</button></section>';return;}
  const options=projects.map(x=>'<option value="'+esc(x.id)+'" '+(x.id===selectedId?'selected':'')+'>'+esc(x.name)+'</option>').join('');
  const cards=(result?.sections||[]).map((x,i)=>'<button class="today-item research-card" data-research="section" data-i="'+i+'"><span class="today-item-meta">'+esc(x.kind)+'</span><strong>'+esc(x.title)+'</strong><span class="research-preview">'+esc(x.text)+'</span></button>').join('');
  const signals=(result?.signals||[]).map((x,i)=>'<button class="today-item research-card" data-research="signal" data-i="'+i+'"><span class="today-item-meta">'+esc(x.source)+'</span><strong>'+esc(x.title)+'</strong><span class="today-item-meta">2 идеи для проекта</span></button>').join('');
  const comp=(result?.competitors||[]).map((x,i)=>'<button class="today-item research-card" data-research="competitor" data-i="'+i+'"><span class="today-item-meta">'+esc(x.name)+'</span><strong>'+esc(x.title)+'</strong></button>').join('');
  root.innerHTML='<div class="research"><div class="today-top"><div><h1>Исследовать</h1></div><label class="today-project"><span class="sr-only">Проект</span><select id="research-project" '+(busy?'disabled':'')+'>'+options+'</select></label></div><section class="today-panel research-input"><div class="research-status"><span class="morning-dot '+(status?.configured?'connected':'')+'"></span>'+(status?.configured?'ИИ настроен':status?'Ручной режим · ИИ не подключён':'Проверка подключения…')+'</div><form id="research-form"><div class="research-kinds">'+kinds.map(k=>'<button type="button" class="research-chip '+(kind===k?'selected':'')+'" data-research="kind" data-kind="'+esc(k)+'" '+(busy?'disabled':'')+' aria-pressed="'+(kind===k)+'">'+esc(k)+'</button>').join('')+'</div><label><span class="sr-only">Что исследуем?</span><textarea id="research-query" maxlength="780" placeholder="Название компании, ссылка или вопрос" required '+(busy?'disabled':'')+'>'+esc(query)+'</textarea></label><p class="today-muted">Выбери тему и добавь вывод. Можно приложить ссылку на источник.</p><div class="form-actions"><button class="button primary" type="submit" '+(busy||!status?.configured?'disabled':'')+'>'+(busy?'Исследую…':'Запустить исследование')+'</button><button class="button primary" type="button" data-research="manual" '+(busy?'disabled':'')+'>Добавить вывод</button></div></form>'+(error?'<p class="research-error" role="alert">'+esc(error)+'</p>':'')+(!status?.configured?'<p class="today-muted">Автоматический поиск в тестовой версии отключён.</p>':'')+'</section>'+
  (result?'<div class="today-top research-result-head"><div><h2>Результаты</h2><p class="today-muted">'+esc(result.query||'Ручные выводы')+'</p></div><button class="button" data-research="export" '+(!(result.signals?.length||result.competitors?.length)?'disabled':'')+'>В «Сегодня»</button></div><div class="research-grid">'+(cards+signals+comp||'<section class="today-panel"><p class="today-muted">Подтверждённых материалов не найдено.</p></section>')+'</div>':'')+'</div>';
  document.querySelector('#research-query')?.addEventListener('input',e=>query=e.target.value);
  document.querySelector('#research-form')?.addEventListener('submit',async e=>{
   e.preventDefault();if(busy||!status?.configured)return;const target=selected();const q=query.trim();if(!q)return;busy=true;error='';render();
   try{const data=await api('research','POST',{project:context(target),query:kind+': '+q,date:dayKey()});result={...data,query:q,createdAt:new Date().toISOString()};saveResearch(storage,target.id,result);}
   catch(err){error=err.message;}finally{busy=false;render();}
  });
 }
 async function renderFor(next){projects=next;if(!selected())selectedId=projects[0]?.id||'';result=loadResearch(storage,selectedId);render();try{status=await api('status');}catch{status={configured:false};}render();}
 function showDetail(item,type){
  const ideas=item.ideas||[];openModal(item.title,'<div class="today-detail"><p>'+esc(item.text||item.description)+'</p>'+ (item.links||[item]).map(link).join('')+ideas.map((i,k)=>'<article class="idea-card"><h4>'+esc(i.title)+'</h4><p>'+esc(i.text)+'</p><button class="button primary" data-research-idea="'+k+'">В задачи</button></article>').join('')+'<button class="button" id="save-research-item">'+(type==='section'?'Добавить вывод в задачи':'Сохранить в «Сегодня»')+'</button></div>');
  document.querySelectorAll('[data-research-idea]').forEach(b=>b.onclick=()=>{if(saveDay(selectedId,d=>addTask(d,{id:uid(),title:ideas[Number(b.dataset.researchIdea)].title,done:false}))){b.disabled=true;b.textContent='В задачах';}});
  document.querySelector('#save-research-item').onclick=()=>{if(saveDay(selectedId,d=>type==='section'?addTask(d,{id:uid(),title:item.title,done:false}):mergeResult(d,type==='signal'?{signals:[item]}:{competitors:[item]})))closeModal();};
 }
 function manual(){openModal('Добавить вывод','<form id="manual-research"><label>Раздел<select name="kind">'+kinds.map(k=>'<option>'+esc(k)+'</option>').join('')+'</select></label><label>Название<input name="title" required maxlength="150"></label><label>Вывод<textarea name="text" required maxlength="1800"></textarea></label><label>Ссылка на источник (если есть)<input name="url" type="url"></label><div class="form-actions"><button class="button primary" type="submit">Сохранить</button><button class="button" type="button" data-close>Отмена</button></div></form>');document.querySelector('#manual-research select').value=kind;document.querySelector('#manual-research').onsubmit=e=>{e.preventDefault();const f=new FormData(e.currentTarget),get=k=>String(f.get(k)||'').trim(),url=safeSource(get('url'));if(get('url')&&!url){notify('Укажи ссылку http или https');return;}if(!get('title')||!get('text'))return;const next={...(result||{query:'Ручные выводы',signals:[],competitors:[],sections:[]}),sections:[...(result?.sections||[]),{kind:get('kind'),title:get('title'),text:get('text'),links:url?[{url,source:'Источник'}]:[]}]};try{saveResearch(storage,selectedId,next);result=next;closeModal();render();}catch{notify('Не удалось сохранить');}};}
 root.addEventListener('change',e=>{if(e.target.id==='research-project'){selectedId=e.target.value;result=loadResearch(storage,selectedId);query='';error='';render();}});
 root.addEventListener('click',e=>{const b=e.target.closest('[data-research]');if(!b)return;const i=Number(b.dataset.i);switch(b.dataset.research){case 'kind':kind=b.dataset.kind;render();break;case 'manual':manual();break;case 'section':if(result?.sections[i])showDetail(result.sections[i],'section');break;case 'signal':if(result?.signals[i])showDetail(result.signals[i],'signal');break;case 'competitor':if(result?.competitors[i])showDetail(result.competitors[i],'competitor');break;case 'export':saveDay(selectedId,d=>mergeResult(d,result));break;}});
 async function monitorSettings(p){
  try{
   const {configured,job}=await api('monitor?id='+encodeURIComponent(p.id));
   const zone=job?.zone||Intl.DateTimeFormat().resolvedOptions().timeZone||'Europe/Moscow';
   const state=job?.status==='complete'?'Сводка собрана '+job.lastSuccess:job?.status==='running'?'Сбор выполняется':job?.status==='error'?'Ошибка: '+job.error:'Сводки пока нет';
   openModal('Утренний мониторинг','<form id="monitor-form"><p class="hint">'+(configured?'Ключ настроен. Запросы к API могут быть платными.':'Ключ API пока не настроен.')+' Компьютер и сервер должны работать. Если время сегодня уже прошло, первое автоматическое выполнение будет завтра.</p><label>Время сбора<input type="time" name="time" required value="'+esc(job?.time||'06:00')+'"></label><label>Часовой пояс<input name="zone" readonly value="'+esc(zone)+'"></label><label class="monitor-toggle"><input type="checkbox" name="enabled" '+(job?.enabled?'checked':'')+' '+(!configured?'disabled':'')+'> Включить ежедневную сводку</label><p class="hint">'+esc(state)+'</p><div class="form-actions"><button class="button primary" type="submit">Сохранить</button>'+(configured?'<button class="button" type="button" id="run-digest">Собрать сейчас</button>':'')+'</div></form>'+(job?.result?'<button class="button monitor-import" id="import-digest">Добавить последнюю сводку в «Сегодня»</button>':''));
   const form=document.querySelector('#monitor-form');form.onsubmit=async e=>{e.preventDefault();const f=new FormData(form),b=form.querySelector('[type=submit]');b.disabled=true;try{await api('monitor','POST',{project:context(p),time:f.get('time'),zone,enabled:f.has('enabled')});notify('Расписание сохранено');closeModal();renderToday();}catch(err){notify(err.message);}finally{b.disabled=false;}};
   document.querySelector('#run-digest')?.addEventListener('click',async e=>{const b=e.currentTarget;b.disabled=true;b.textContent='Собираю…';try{const r=await api('research','POST',{project:context(p),mode:'digest',query:'Свежие инфоповоды и изменения конкурентов',date:dayKey()});if(saveDay(p.id,d=>mergeResult(d,r))){closeModal();renderToday();}}catch(err){notify(err.message);}finally{b.disabled=false;b.textContent='Собрать сейчас';}});
   document.querySelector('#import-digest')?.addEventListener('click',()=>{if(job.lastSuccess!==dayKey()){notify('Последняя сводка относится к другой дате.');return;}if(saveDay(p.id,d=>mergeResult(d,job.result))){closeModal();renderToday();}});
  }catch(err){notify(err.message);}
 }
 root.addEventListener('click',e=>{const b=e.target.closest('[data-monitor]');if(!b)return;const p=projectsNow().find(x=>x.id===b.dataset.monitor);if(p)monitorSettings(p);});
 return {render:renderFor};
}
