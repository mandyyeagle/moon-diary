export const fields={followers:'Подписчики',reach:'Охват',views:'Просмотры',likes:'Реакции',comments:'Комментарии',shares:'Репосты',saves:'Сохранения',visits:'Визиты в группу',joins:'Новые подписки',clicks:'Переходы',opens:'Запуски',actions:'Целевые действия',returns:'Возвраты',sales:'Покупки',income:'Доход',cost:'Расходы'}
export const labels={...fields,er:'Вовлечённость',ctr:'Переходы / просмотры',conversion:'Действия / запуски',balance:'Доход минус расходы'}
export const keys=Object.keys(fields)
export const dateNow=()=>new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Moscow'}).format(new Date())
export const shift=(d,i)=>new Date(Date.parse(d)+86400000*i).toISOString().slice(0,10)
export const valid=d=>/^\d{4}-\d\d-\d\d$/.test(d)&&Number.isFinite(Date.parse(d))&&shift(d,0)===d&&d>='2000-01-01'&&d<='2100-12-31'
export const fmt=(n,key)=>n==null?'—':n.toLocaleString('ru-RU',{maximumFractionDigits:2})+(['er','ctr','conversion'].includes(key)?'%':['balance','income','cost'].includes(key)?' ₽':'')
export const number=(val,k)=>{
 if(val==null||String(val).trim()==='')return null
 const v=String(val).replace(/\s/g,'').replace(',','.')
 if(!/^\d+(\.\d{1,2})?$/.test(v)||Number(v)>1e12||(!['income','cost'].includes(k)&&!Number.isInteger(+v)))throw Error('Проверь число в поле «'+fields[k]+'»')
 return +v
}
export function normalize(row){
 const date=row.date
 if(!valid(date))throw Error('Проверь дату. Нужен формат ГГГГ-ММ-ДД или ДД.ММ.ГГГГ')
 const out={date}
 for(const k of keys){let n=number(row[k],k);if(n!==null)out[k]=n}
 if(Object.keys(out).length<2)throw Error('Укажи хотя бы один показатель')
 return out
}
export const ratio=(n,d)=>n!=null&&d>0?100*n/d:null
export function aggregate(rows){
 const a={}
 for(const k of keys){
  const values=rows.map(r=>r[k]).filter(v=>v!=null)
  a[k]=!values.length?null:k==='followers'?values.at(-1):values.reduce((s,n)=>s+n,0)
 }
 function rate(nums,den){
  const complete=rows.filter(r=>[...nums,den].every(k=>r[k]!=null))
  return ratio(complete.reduce((s,r)=>s+nums.reduce((v,k)=>v+r[k],0),0),complete.reduce((s,r)=>s+r[den],0))
 }
 a.er=rate(['likes','comments','shares','saves'],'reach')
 a.ctr=rate(['clicks'],'views')
 a.conversion=rate(['actions'],'opens')
 a.balance=rows.length&&rows.every(r=>r.income!=null&&r.cost!=null)?a.income-a.cost:null
 return a
}
export function period(rows,from,to){
 const duration=Math.round((Date.parse(to)-Date.parse(from))/86400000)+1
 const sorted=rows.slice().sort((x,y)=>x.date.localeCompare(y.date))
 const select=(a,b)=>sorted.filter(r=>r.date>=a&&r.date<=b)
 const now=select(from,to),last=select(shift(from,-duration),shift(from,-1))
 const a=aggregate(now),b=aggregate(last)
 const req={er:['likes','comments','shares','saves','reach'],ctr:['clicks','views'],conversion:['actions','opens'],balance:['income','cost']}
 const comparable=k=>[now,last].every(list=>list.length===duration&&list.every(row=>(req[k]||[k]).every(m=>row[m]!=null)))&&a[k]!=null&&b[k]!=null
 return {now,last,a,b,duration,comparable}
}
export function advice(p,posts,project){
 const {a,b,comparable,now,duration}=p
 if(!now.length)return 'Добавь статистику за два соседних периода, чтобы сравнить результаты.'
 const step=project.id==='tarot-muun'?'Проверь путь от ссылки в посте до кнопки «вытянуть карту».':'Проверь, легко ли найти главное действие на странице перехода.'
 if(comparable('ctr')&&a.ctr<b.ctr)return 'Доля переходов снизилась с '+fmt(b.ctr,'ctr')+' до '+fmt(a.ctr,'ctr')+'. Протестируй два варианта призыва к действию на одной рубрике.'
 if(comparable('conversion')&&a.conversion<b.conversion)return 'Доля целевых действий снизилась. '+step
 if(comparable('reach')&&a.reach<b.reach)return 'Сумма дневных охватов снизилась. Сравни частоту публикаций и форматы за оба периода.'
 if(posts.filter(p=>p.clicks!=null).length>1){
 const best=posts.filter(p=>p.clicks!=null).sort((x,y)=>y.clicks-x.clicks)[0]
 if(best.clicks>0)return 'У поста «'+best.title+'» '+fmt(best.clicks)+' переходов. Повтори формат на другой теме и сравни переходы на 100 просмотров.'
 }
 if(now.length<duration)return 'Заполни пропущенные дни. Данные есть за '+now.length+' из '+duration+'.'
 if(comparable('clicks')&&a.clicks>b.clicks)return 'Переходов стало больше на '+fmt(a.clicks-b.clicks)+'. '+step
 return 'Проверь одну гипотезу. Добавь к следующему посту отдельную UTM-ссылку и сравни переходы с предыдущей публикацией.'
}
export const blank=()=>({days:{},posts:[],tests:[],rivals:[]})
export function sample(){
 const data=blank()
 for(let i=0;i<60;i++){
 const date=shift(dateNow(),i-59),v=400+(i*171)%360+8*i
 data.days[date]={date,followers:500+6*i,reach:v,views:v*2,likes:32+i,comments:7,shares:3+i%5,saves:15,visits:90,joins:9,clicks:Math.round(v*(i>52?.06:.11)),opens:38,actions:28,returns:12,sales:i%4,income:(i%4)*350,cost:120}
 }
 data.posts=['карта дня','выбери карту','луна сегодня'].map((title,i)=>({id:String(i),title,date:shift(dateNow(),-i),reach:[520,920,450][i],views:[600,1200,650][i],clicks:[27,85,32][i],likes:[32,85,21][i],channel:'ВК',format:['пост','карусель','сторис'][i]}))
 data.tests=[{id:'a',title:'Вопрос в начале поста увеличит число комментариев',metric:'comments',before:8,after:13,date:shift(dateNow(),-3),decision:'повторить',notes:'Проверить ещё на двух публикациях.'}]
 return data
}
