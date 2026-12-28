import {agency,attachAgent} from './agent.js';
import {fields,keys,labels,dateNow,shift,valid,number,normalize,fmt,ratio,period,aggregate,advice,blank,sample} from './metrics.js'
import {csv,read} from './metric-import.js'
import {addTask,readToday,writeToday,dayKey} from './today-state.js'
const key=id=>'marketing-os.stats.v1.'+id
const get=id=>JSON.parse(localStorage.getItem(key(id))||'null')||blank()
const e=s=>String(s??'').replace(/[<>"'&]/g,c=>'&#'+c.charCodeAt(0)+';')
const date=d=>d.split('-').reverse().join('.')
const btn=(a,t,primary=false,id='')=>`<button type="button" class="button ${primary?'primary':''}" data-stat="${a}" data-row="${e(id)}">${e(t)}</button>`
const options=(o,v)=>Object.entries(o).map(([k,t])=>`<option value="${e(k)}" ${k===v?'selected':''}>${e(t)}</option>`).join('')
const input=(k,t,v='',type='text',req=false)=>`<label>${e(t)}<input name="${k}" type="${type}" value="${e(v)}" maxlength="240" ${type==='number'?'min="0" step="0.01"':''} ${req?'required':''}></label>`
const hint=s=>'<p class="hint">'+e(s)+'</p>'
const row=(...values)=>'<tr>'+values.map(v=>'<td>'+v+'</td>').join('')+'</tr>'
const table=(heads,rows)=>'<div class="st-scroll"><table><thead><tr>'+heads.map(h=>'<th>'+e(h)+'</th>').join('')+'</tr></thead><tbody>'+rows.join('')+'</tbody></table></div>'
const change=(p,k)=>{
 if(!p.comparable(k))return '<small>нет сравнения</small>'
 const a=p.a[k],b=p.b[k],pct=['er','ctr','conversion'].includes(k)
 const delta=pct?fmt(a-b)+' п. п.':b>0?fmt((a-b)*100/b)+'%':fmt(a-b,k)
 return '<small class="'+(a>b?'st-up':a<b?'st-down':'')+'">'+(a>b?'+':'')+delta+' · было '+fmt(b,k)+'</small>'
}
function chart(rows,k,start,length){
 const points=rows.map(r=>[r.date,aggregate([r])[k]]).filter(r=>r[1]!=null)
 if(!points.length)return hint('Выбери показатель с данными или добавь статистику.')
 const max=Math.max(1,...points.map(x=>x[1])),min=Math.min(0,...points.map(x=>x[1]))
 let last=-2
 const coords=points.map(([d,n])=>{
  const day=(Date.parse(d)-Date.parse(start))/86400000
  const x=length===1?350:12+676*day/(length-1),y=136-(n-min)*124/(max-min)
  const move=last+1===day?'L':'M';last=day
  return {x,y,move,d,n}
 })
 return `<div class="st-row"><span>${date(start)}</span><b>макс. ${fmt(Math.max(...points.map(x=>x[1])),k)}</b><span>${date(shift(start,length-1))}</span></div><svg role="img" aria-label="${labels[k]} по дням" viewBox="0 0 700 150"><path stroke="#373638" d="M0 12H700M0 74H700M0 136H700"/><path stroke="#eacfa4" fill="none" stroke-width="2.5" d="${coords.map(p=>p.move+p.x+' '+p.y).join(' ')}"/>${coords.map(p=>`<circle cx="${p.x}" cy="${p.y}" r="${length>50?2:5}" fill="#f1dfbf"><title>${date(p.d)} · ${fmt(p.n,k)}</title></circle>`).join('')}</svg>`
}
function comparePosts(posts){
 if(!posts.length)return hint('Запиши результат публикации. Он появится здесь отдельно от показателей дня.')
 const groups=new Map()
 for(const post of posts){const k=[post.channel,post.format].filter(Boolean).join(' · ')||'Прочее';if(!groups.has(k))groups.set(k,[]);groups.get(k).push(post)}
 const breakdown=groups.size>1?'<details><summary>Сравнить форматы и площадки</summary>'+table(['Канал и формат','Постов','Клики','Клики / просмотры'],Array.from(groups,([k,rs])=>row(e(k),rs.length,fmt(aggregate(rs).clicks),fmt(aggregate(rs).ctr,'ctr'))))+'</details>':''
 return breakdown+table(['Пост','Канал','Охват','Реакции','ER','Переходы','Клики / просмотры',''],posts.slice().sort((x,y)=>(y.clicks??-1)-(x.clicks??-1)).map(r=>{
  const a=aggregate([r]);return row(e(r.title)+'<small>'+date(r.date)+' · '+e(r.format)+'</small>',e(r.channel),fmt(r.reach),fmt(r.likes),fmt(a.er,'er'),fmt(r.clicks),fmt(a.ctr,'ctr'),btn('posts','Открыть',false,r.id))
 }))
}
export function dashboard({root,openModal,modal,notify,projects,addMuun,openVK,go}){
 let pid='',tab='stats',data,from=shift(dateNow(),-6),to=dateNow(),metric='reach',span='7',suggestion='',demo=sample()
 const area=()=>root.querySelector('#st-dashboard')
 const real=()=>projects().find(x=>x.id===pid)
 const project=()=>real()||{id:'sample',name:'Демо · Муун',website:'https://tarot-muun.vercel.app/'}
 const save=next=>{
  if(pid==='sample')demo=next
  else localStorage.setItem(key(pid),JSON.stringify(next))
  data=next
 }
 function render(which=tab,selected=pid){
  tab=which;pid=selected
  if(!real()&&pid!=='sample')pid=projects()[0]?.id||'sample'
  try{data=real()?get(pid):demo}catch{root.innerHTML=hint('Не удалось прочитать журнал. Данные не перезаписаны.');return}
  const p=period(Object.values(data.days),from,to),isDemo=!real(),posts=data.posts.filter(r=>r.date>=from&&r.date<=to)
  suggestion=advice(p,posts,project())
  const choices=Object.fromEntries([...projects().map(x=>[x.id,x.name]),['sample','Демо · Муун']])
  let html=`<div class="st-row"><h1>${{stats:'Аналитика',content:'Контент',tests:'Эксперименты'}[tab]}</h1><select aria-label="Выбери проект" id="st-project">${options(choices,pid)}</select></div>`
  if(tab==='stats')html+=agency
  if(isDemo)html+='<div class="st-card st-row st-demo"><span>Демо · вымышленные цифры. Правки действуют до перезагрузки.</span>'+(!projects().some(x=>x.id==='tarot-muun')?btn('muun','Добавить TAROT MUUN',true):btn('muun','К данным Муун',true))+'</div>'
  if(tab!=='tests')html+=`<div class="st-row st-dates"><select id="st-span" aria-label="Период">${options({1:'Сегодня',7:'7 дней',30:'30 дней',365:'365 дней',custom:'Свои даты'},span)}</select><label>с <input id="st-from" type="date" value="${from}"></label><label>по <input id="st-to" type="date" value="${to}"></label>${btn('range','Показать')}</div>`
  if(tab==='stats'){
   html+='<div class="st-card st-lead"><div class="st-row"><b>По правилам · '+p.now.length+' из '+p.duration+' дн.</b>'+btn('day','+ показатели',true)+'</div><p>'+e(suggestion)+'</p><div class="st-actions">'+(!isDemo?btn('plan','В задачи на сегодня'):'')+btn('hypothesis','Проверить гипотезу')+btn('content','К контенту')+'</div></div>'
   html+='<div class="st-kpis">'+['followers','reach','views','er','clicks','conversion','income','balance'].map(k=>'<button class="st-card" data-stat="metric" data-row="'+k+'" aria-pressed="'+(k===metric)+'">'+(k==='reach'?'Охват по дням':labels[k])+'<strong>'+fmt(p.a[k],k)+'</strong>'+change(p,k)+'</button>').join('')+'</div>'
   html+='<section class="st-card"><div class="st-row"><h2>Динамика</h2><select id="st-metric" aria-label="Показатель">'+options(labels,metric)+'</select></div>'+chart(p.now,metric,from,p.duration)+hint('Сравнение с '+date(shift(from,-p.duration))+' — '+date(shift(from,-1))+'. Только при полном заполнении обоих периодов.')+'<details><summary>Как считаем</summary>'+hint('Подписчики — последнее известное число за период. Охват — сумма дневных охватов с возможными повторами. Остальные счётчики суммируются за заполненные дни. ER = (реакции + комментарии + репосты + сохранения) / охват × 100%. Доли учитывают только дни со всеми нужными полями. Разница долей — в процентных пунктах. Пропуски не заменяются нулями. Деньги — в рублях.')+'</details></section>'
   if(data.tests.some(t=>t.decision==='применить'))html+='<section class="st-card"><h2>Что решили применять</h2>'+data.tests.filter(t=>t.decision==='применить').map(t=>hint(t.title+' · '+t.notes)).join('')+'</section>'
   html+='<div class="st-pair"><section class="st-card"><h2>Путь к действию</h2>'+['views','visits','joins','clicks','opens','actions','returns','sales'].map(k=>'<div class="st-row st-line"><span>'+(k==='actions'&&pid==='tarot-muun'?'Вытянули карту':labels[k])+'</span><b>'+fmt(p.a[k])+'</b></div>').join('')+hint('События за период могут относиться к разным людям.')+'</section>'
   html+='<section class="st-card"><h2>Все проекты</h2>'+projects().map(x=>{
    const report=period(Object.values(get(x.id).days),from,to)
    return '<button class="st-switch" data-stat="switch" data-row="'+e(x.id)+'">'+e(x.name)+'<small>'+report.now.length+' дн. · переходы '+fmt(report.a.clicks)+'</small>'+change(report,'clicks')+'</button>'
   }).join('')+(!projects().length?hint('Здесь появятся твои проекты. Демо исключено.'):hint('Сравнение переходов по проектам за выбранные даты.'))+'</section></div>'
   html+='<section class="st-card"><div class="st-row"><h2>Статистика по дням</h2><div class="st-actions">'+btn('import','Импорт')+btn('export','CSV ↓')+'</div></div>'+hint('Ручные данные · Москва. Автоматический сбор выключен.')+(p.now.length?table(['Дата',labels[metric],'Просмотры','Клики',''],p.now.slice().reverse().map(r=>row(date(r.date),fmt(aggregate([r])[metric],metric),fmt(r.views),fmt(r.clicks),btn('day','Править',false,r.date)))):'')+'</section>'
  }
  if(tab==='stats'){
    html+='<section class="st-card"><div class="st-row"><h2>Приложение</h2>'+btn('day','Внести данные')+'</div>'+hint('Запуски, целевые действия и возвраты · ручной ввод или таблица. Определи одно действие для проекта, например вытягивание карты.')+table(['Событие','За период','Изменение'],['opens','actions','returns','conversion'].map(k=>row(labels[k],fmt(p.a[k],k),change(p,k))))+'</section>'
  }
  if(tab==='content'){
   html+='<section class="st-card"><h2>'+e(project().name)+'</h2>'+hint('Подготовь пост и добавь ссылку с метками, чтобы различать источники трафика.')+'<div class="st-actions">'+(pid==='tarot-muun'?btn('week','Посты на неделю',true):'')+(!isDemo?btn('vk','Открыть редактор ВК'):'')+btn('utm','Ссылка с UTM')+'</div></section>'
   if(pid==='tarot-muun'){
    html+='<section class="st-card st-row"><h2>карта дня · @LunarBlog</h2><a class="button" href="#telegram">открыть telegram</a></section>'
    const week=JSON.parse(localStorage.getItem('marketing-os.muun.free.v1')||'{}')
    const marked=Object.keys(week).filter(d=>week[d].done&&d>=from&&d<=to)
    if(marked.length)html+='<section class="st-card"><h2>Отмечены в плане Муун</h2>'+marked.map(d=>'<div class="st-row st-line"><span>'+date(d)+' · '+e(week[d].text.slice(0,42))+'</span>'+btn('record','Внести результат',false,d)+'</div>').join('')+'</section>'
   }
  }
  if(tab!=='tests')html+='<section class="st-card"><div class="st-row"><h2>Публикации</h2>'+btn('posts','+ результат')+'</div>'+comparePosts(posts)+'</section>'
  if(tab==='stats'){
   const rivals=data.rivals.filter(x=>x.date>=from&&x.date<=to).sort((a,b)=>a.date.localeCompare(b.date))
   html+='<section class="st-card"><div class="st-row"><h2>Конкуренты</h2>'+btn('rivals','+ наблюдение')+'</div>'+hint('Вноси публичные показатели вручную. Рост считаем относительно предыдущей записи с тем же названием в этом периоде.')+(rivals.length?table(['Дата','Название','Подписчики','Прирост','Посты','Наблюдение',''],rivals.map((r,i)=>{
    const prior=rivals.slice(0,i).reverse().find(x=>x.title===r.title)
    return row(date(r.date),e(r.title),fmt(r.followers),prior?fmt(r.followers-prior.followers):'—',fmt(r.count),e(r.notes),btn('rivals','Править',false,r.id))
   })):'')+'</section>'
  }
  if(tab==='tests')html+='<div class="st-card st-row"><span>Проверяй одно изменение за раз на сопоставимых периодах.</span>'+btn('tests','+ гипотеза',true)+'</div>'+data.tests.map(t=>'<section class="st-card"><div class="st-row"><small>'+date(t.date)+' · '+e(t.decision)+'</small>'+btn('tests','Изменить',false,t.id)+'</div><h2>'+e(t.title)+'</h2><p>'+fields[t.metric]+' · '+fmt(t.before,t.metric)+' → '+fmt(t.after,t.metric)+(t.before>0&&t.after!=null?' ('+fmt((t.after-t.before)*100/t.before)+'%)':'')+'</p>'+hint(t.notes)+'</section>').join('')+(!data.tests.length?hint('Например, сравни переходы по двум постам с разными первыми строками.'):'')
  root.innerHTML='<div id="st-dashboard">'+html+'</div>'
  if(tab==='stats')attachAgent({project:project(),demo:isDemo,period:p,posts,notify})
  area().onchange=ev=>{
   const t=ev.target
   if(t.id==='st-project')render(tab,t.value)
   if(t.id==='st-metric'){metric=t.value;render()}
   if(t.id==='st-span'){span=t.value;if(span!=='custom'){to=dateNow();from=shift(to,1-Number(span));render()}}
   if(t.type==='date')area().querySelector('#st-span').value='custom'
  }
  area().onclick=ev=>{const b=ev.target.closest('[data-stat]');if(b)action(b.dataset.stat,b.dataset.row)}
 }
 function download(rows){
  const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([csv(rows)],{type:'text/csv;charset=utf-8'}))
  a.download='marketing-'+pid+'-'+dateNow()+'.csv';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),30000)
 }
 function dialog(title,body,commit,remove,submit='Сохранить'){
  openModal(title,'<form id="stats-form">'+body+'<p class="hint" role="alert"></p><div class="form-actions"><button class="button primary">'+submit+'</button>'+btn('cancel','Отмена')+(remove?btn('delete','Удалить'):'')+'</div></form>')
  const f=modal.querySelector('#stats-form')
  const error=s=>f.querySelector('[role=alert]').textContent=s
  f.onsubmit=async ev=>{ev.preventDefault();try{
   if(await commit(Object.fromEntries(new FormData(f)),f)===false)return
   modal.close();render();notify(pid==='sample'?'Изменено в демо':'Сохранено в браузере')
  }catch(ex){error(ex.name==='QuotaExceededError'?'Нет места в браузере. Экспортируй данные.':ex.message)}}
  f.querySelector('[data-stat=cancel]').onclick=()=>modal.close()
  if(remove)f.querySelector('[data-stat=delete]').onclick=()=>{if(confirm('Удалить эту запись?')){remove();modal.close();render()}}
  return f
 }
 function action(a,id){
  if(a==='muun'){if(projects().some(p=>p.id==='tarot-muun')||addMuun())render(tab,'tarot-muun');return}
  if(a==='switch')return render(tab,id)
  if(a==='metric'){metric=id;render();return}
  if(a==='content')return go('content')
  if(a==='range'){
    const start=area().querySelector('#st-from').value,end=area().querySelector('#st-to').value
    if(!valid(start)||!valid(end)||start>end)return notify('Проверь даты периода')
    from=start;to=end;span='custom';render();return
  }
  if(a==='week'){location.hash='muun-week';return}
  if(a==='vk')return openVK(real(),openModal)
  if(a==='plan'&&real()){
    const current=readToday(localStorage,pid)
    const next=addTask(current,{id:crypto.randomUUID(),title:suggestion,done:false})
    writeToday(localStorage,pid,dayKey(),next);notify(next===current?'Уже в плане':'Добавлено в «Сегодня»');return
  }
  if(a==='export')return download(period(Object.values(data.days),from,to).now)
  if(a==='import'){
   let records=null
   const f=dialog('Импорт по дням',hint('CSV в UTF-8 или Excel (.xlsx), первый лист. Одна строка на дату. Названия колонок как в шаблоне или по-русски. Неизвестные колонки пропускаются. Пустые ячейки сохранят старые значения.')+btn('template','Скачать шаблон')+'<input name="file" type="file" accept=".csv,.xlsx" required><div id="st-pre"></div>',()=>{
     if(!records)throw Error('Сначала проверь файл')
     const days={...data.days}
     for(const r of records)days[r.date]={...days[r.date],...r}
     save({...data,days});from=records[0].date;to=records.at(-1).date;span='custom'
   },null,'Импортировать')
   f.querySelector('[data-stat=template]').onclick=()=>download([])
   const file=f.elements.file,pre=f.querySelector('#st-pre'),submit=f.querySelector('.primary')
   submit.disabled=true
   file.onchange=async()=>{
    records=null;submit.disabled=true;const source=file.files[0];pre.textContent='Читаю…'
    try{const parsed=await read(source);if(file.files[0]!==source)return
     records=parsed.sort((a,b)=>a.date.localeCompare(b.date))
     pre.textContent='Строк — '+records.length+'. Совпадений по дате — '+records.filter(r=>data.days[r.date]).length+'. Заполненные значения на эти даты будут заменены. '+Object.entries(records[0]).map(([k,v])=>(fields[k]||'Дата')+' '+v).join(' · ')
     submit.disabled=false
    }catch(err){pre.textContent=err.message}
   };return
  }
  if(a==='utm'){
    dialog('Ссылка с UTM',input('url','Адрес',project().website,'url',true)+input('utm_source','Источник','vk','text',true)+input('utm_medium','Канал','social','text',true)+input('utm_campaign','Кампания',(pid==='tarot-muun'?'muun_':'campaign_')+dateNow(),'text',true)+input('utm_content','Пост или вариант','')+'<textarea id="st-url" readonly aria-label="Готовая ссылка"></textarea>'+hint('Метки сохраняют источник в адресе. Для подсчёта переходов нужна аналитика на сайте.'),async(o,f)=>{
      const url=new URL(o.url);if(!['http:','https:'].includes(url.protocol))throw Error('Проверь адрес')
      for(const [k,v] of Object.entries(o))if(k.startsWith('utm_')&&v.trim())url.searchParams.set(k,v.trim())
      const box=f.querySelector('textarea');box.value=url.href;box.select()
      try{await navigator.clipboard.writeText(box.value);f.querySelector('[role=alert]').textContent='Ссылка скопирована'}catch{f.querySelector('[role=alert]').textContent='Скопируй выделенную ссылку'}
      return false
    },null,'Создать и скопировать');return
  }
  const hypoth=a==='hypothesis',record=a==='record',day=a==='day'
  if(hypoth){a='tests';id=''}
  const prefill=record?{date:id,title:JSON.parse(localStorage.getItem('marketing-os.muun.free.v1'))[id].text.split('\n')[0]}:{}
  if(record){a='posts';id=''}
  const obj=(day?data.days[id]:data[a].find(x=>x.id===id))||prefill
  const num=k=>input(k,fields[k],obj[k],'number')
  let form=input('date','Дата',obj.date||(tab==='tests'?dateNow():to),'date',true)
  if(day)form+=hint('Подписчики — на конец дня. Остальные показатели — только за этот день. Оставь поле пустым, если нет данных.')+'<div class="st-inputs">'+keys.map(num).join('')+'</div>'
  else form+=input('title',{posts:'Пост или рубрика',rivals:'Конкурент',tests:'Гипотеза'}[a],hypoth?suggestion:obj.title,'text',true)
  if(a==='posts')form+=input('channel','Площадка',obj.channel||'ВК')+input('format','Формат и время',obj.format)+'<div class="st-inputs">'+['reach','views','likes','comments','shares','saves','clicks','actions','income','cost'].map(num).join('')+'</div>'
  if(a==='rivals')form+=num('followers')+input('count','Число публикаций',obj.count,'number')
  if(a==='tests')form+='<label>Показатель<select name="metric">'+options(fields,obj.metric||'clicks')+'</select></label>'+input('before','До',obj.before,'number')+input('after','После',obj.after,'number')+'<label>Решение<select name="decision">'+options(Object.fromEntries(['проверяем','повторить','применить','отказаться'].map(x=>[x,x])),obj.decision)+'</select></label>'
  if(!day)form+='<label>Наблюдения и выводы<textarea name="notes" maxlength="1500">'+e(obj.notes)+'</textarea></label>'
  const f=dialog({day:'Данные за день',posts:'Результат поста',tests:'Эксперимент',rivals:'Наблюдение'}[a],form,o=>{
   if(!valid(o.date))throw Error('Проверь дату')
   if(day){
    const r=normalize(o)
    if(!id&&data.days[r.date])throw Error('Эта дата уже есть в журнале. Выбери «Править» в таблице.')
    save({...data,days:{...data.days,[r.date]:r}})
   }else{
    if(!o.title.trim())throw Error('Заполни название')
    for(const k of [...keys,'before','after','count'])if(k in o)o[k]=number(o[k],fields[k]?k:k==='count'?'views':o.metric)
    if(a==='rivals'&&o.followers==null)throw Error('Укажи число подписчиков')
    if(a==='posts'&&!keys.some(k=>o[k]!=null))throw Error('Укажи хотя бы один показатель')
    save({...data,[a]:[{...o,id:id||crypto.randomUUID()},...data[a].filter(x=>x.id!==id)]})
   }
   if(o.date<from||o.date>to){from=to=o.date;span='custom'}
   if(hypoth)go('tests')
  },id?()=>{
   if(day){const days={...data.days};delete days[id];save({...data,days})}
   else save({...data,[a]:data[a].filter(x=>x.id!==id)})
  }:null)
  if(day&&id)f.elements.date.readOnly=true
 }
 return {render,remove:id=>localStorage.removeItem(key(id))}
}
export function dailyBrief(project){
 try{
 const d=get(project.id),end=shift(dateNow(),-1),start=shift(end,-6)
 const r=period(Object.values(d.days),start,end)
 const posts=d.posts.filter(x=>x.date>=start&&x.date<=end)
 const saved=d.tests.filter(x=>x.decision==='применить').sort((a,b)=>b.date.localeCompare(a.date))[0]
 const facts=r.now.length?'Переходы · '+fmt(r.a.clicks)+'　Охват по дням · '+fmt(r.a.reach):'За прошедшие 7 дней пока нет данных.'
 return '<section class="today-panel"><div class="st-row"><h2>Итоги · '+date(start)+' — '+date(end)+'</h2>'+btnReport(project.id)+'</div><p>'+facts+'</p><p class="today-muted">'+e(advice(r,posts,project))+'</p>'+(saved?hint('Из экспериментов · '+saved.title+' — '+saved.notes):'')+'</section>'
 }catch{return ''}
}
function btnReport(id){return '<button class="button" data-action="report" data-id="'+e(id)+'">К аналитике</button>'}
