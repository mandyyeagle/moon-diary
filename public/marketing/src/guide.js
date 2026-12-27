const sections = {
 project: {
  title:'Создай первый проект',
  hint:'Начни с названия бренда или клиента. Аудиторию, цели и показатели можно заполнить позже.',
  example:[['Название','Студия керамики'],['Аудитория','Те, кто ищет необычный подарок'],['Цель','Получить 20 заявок на мастер-класс за месяц']],
  preview:'Паспорт проекта'
 },
 research: {
  title:'Собирай выводы о рынке',
  hint:'После создания проекта выбери тему и нажми «Добавить вывод». Сохрани наблюдение и ссылку на источник, чтобы вернуться к ним позже.',
  example:[['Тема','Аудитория'],['Наблюдение','Перед покупкой сертификата люди спрашивают, можно ли выбрать дату позже.'],['Идея','Указать срок действия сертификата рядом с ценой.']],
  preview:'Вывод исследования'
 },
 today: {
  title:'Составь план на сегодня',
  hint:'После создания проекта нажми «+ Добавить» в нужном блоке. Здесь можно вести задачи, собирать инфоповоды и следить за конкурентами.',
  example:[['Инфоповод','Открылась запись на выходные'],['Конкуренты','Соседняя студия показала, как проходит первое занятие.'],['Задача','Снять короткое видео о мастер-классе.']],
  preview:'План на день'
 }
};
const steps=[
 ['project','Проект','Опиши продукт, аудиторию и цель. В «Результатах» добавь охват и конверсию.'],
 ['research','Исследовать','Запиши, что важно клиентам и чем отличаются конкуренты.'],
 ['today','Сегодня','Преврати выводы в задачи и отмечай, что уже сделано.']
];
export function showGuide(root,tab){
 const page=sections[tab];
 root.innerHTML=`<section class="guide" aria-labelledby="guide-title">
   <div class="guide-intro">
     <div class="guide-copy">
       <h1 id="guide-title">${page.title}</h1>
       <p>${page.hint}</p>
       <button class="button primary" data-action="create">+ Создать проект</button>
     </div>
     <div class="guide-preview">
       <div class="guide-caption"><strong>${page.preview}</strong><span>Пример</span></div>
       <dl>${page.example.map(([label,text])=>`<div><dt>${label}</dt><dd>${text}</dd></div>`).join('')}</dl>
     </div>
   </div>
   <div class="guide-steps">${steps.map(([key,title,desc],i)=>`
     <button class="tile" data-guide="${key}" ${key===tab?'aria-label="Создать проект"':''}>
       <span class="guide-count">0${i+1} <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true"><path d="M2 8h12m-5-5 5 5-5 5" fill="none" stroke="currentColor" stroke-width="1.4"/></svg></span>
       <b>${title}</b><span>${desc}</span>
     </button>`).join('')}</div>
 </section>`;
}
