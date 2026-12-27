export const TODAY_KEY='marketing-os.today.v1';
export function dayKey(date=new Date()){return [date.getFullYear(),String(date.getMonth()+1).padStart(2,'0'),String(date.getDate()).padStart(2,'0')].join('-');}
export function readToday(storage,projectId,date=dayKey()){
  try{const data=JSON.parse(storage.getItem(TODAY_KEY)||'{}');const day=data[projectId]?.[date];if(day&&Array.isArray(day.news)&&Array.isArray(day.competitors)&&Array.isArray(day.tasks))return day;}catch{}
  return {news:[],competitors:[],tasks:[]};
}
export function writeToday(storage,projectId,date,day){
  let data={};try{data=JSON.parse(storage.getItem(TODAY_KEY)||'{}')||{};}catch{}
  data={...data,[projectId]:{...data[projectId],[date]:day}};storage.setItem(TODAY_KEY,JSON.stringify(data));
}
export function addTask(day,task){
  if(day.tasks.some(t=>t.title.trim().toLowerCase()===task.title.trim().toLowerCase()))return day;
  return {...day,tasks:[...day.tasks,task]};
}
export function toggleTask(day,id){return {...day,tasks:day.tasks.map(t=>t.id===id?{...t,done:!t.done}:t)};}
export function safeSource(value){try{const u=new URL(value);return ['http:','https:'].includes(u.protocol)?u.href:'';}catch{return '';}}
export const tarotExample={
 id:'tarot-example-1',title:'Карта дня как повод вернуться в приложение',
 description:'Используем уже существующую механику карты дня: ежедневный архетип, связанный в приложении с астрологическим фоном. Это пример контент-гипотезы, а не найденная новость.',
 ideas:[
 {title:'Карусель «Если бы день был картой Таро»',text:'Покажи сегодняшнюю карту, затем экран с расшифровкой, подсказкой и астрологическим фоном. В последнем кадре предложи читательнице задать свой вопрос и воспользоваться собственной колодой или приложением.'},
 {title:'Сторис «Одна карта — два вопроса»',text:'На первом экране предложи вопрос на день, на втором покажи, как получить персональную подсказку в TAROT MUUN. Проверь переходы в приложение по отдельной ссылке.'}
 ]
};
