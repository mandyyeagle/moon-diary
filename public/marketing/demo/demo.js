import {start,change,view,states} from '../src/crew-model.js'
const $=s=>document.querySelector(s)
const dest=new URLSearchParams(location.search).get('via')
const cta=new Map([['vk','в сообщения сообщества ВК'],['tg','в комментариях под постом в Telegram'],['ig','в директ Instagram'],['tiktok','в комментариях под видео в TikTok']]).get(dest)||'автору публикации'
const row=(a,b)=>`<div class="row"><span>${a}</span><span class="key">${b}</span></div>`
const intro=(k,h)=>`<div class="eyebrow">${k}</div><h1>${h}</h1>`
let step=0,n=12
const action=['Разобрать сообщения','В задачу дизайнеру','На согласование','Открыть сводку','Сколько нужно визитов?','Хочу попробовать','Пройти ещё раз']
function paint(){
 const d=start(true)
 const original=d.items.find(x=>x.id==='m1')
 if(step>=2)change(d,'marketing',{op:'create',topic:1,parent:original.id,to:'design',kind:'task',text:'проверить QR-код на пробном купоне',due:'2026-12-31'})
 if(step>=3)change(d,'design',{op:'move',id:d.items[0].id,state:2})
 if(step>=4)change(d,'video',{op:'create',kind:'note',topic:1,to:'owner',text:'ролик к акции готов к проверке'})
 const design=view(d,'design').items.find(x=>x.parent==='m1')
 const updates=view(d,'owner').items.filter(x=>x.rev>0)
 const scenes=[
 ()=>`${intro('31 декабря　·　23:47','у всех каникулы.<br><em>а у тебя ип.</em>')}<div class="notes"><div class="note"><small>маркетолог　·　23:43</small>а кто проверил qr-код?</div><div class="note"><small>дизайнер　·　23:45</small>а где финальная версия?</div><div class="note"><small>администратор　·　23:47</small>девочки, мы с какого числа?</div></div><p class="sp">и всё это ради одной акции.</p>`,
 ()=>`${intro('01　/　команда','одна акция.<br><em>одна тема.</em>')}<div class="box"><div class="row"><h2>подари подруге</h2><span class="chip">январь</span></div><p>купон для новых гостей<br>действует с 3 по 31 января</p><div class="line"><small>анна　→　майя</small><p>${original.text}</p></div></div><p class="sp">из сообщения можно сразу создать задачу.</p>`,
 ()=>`${intro('02　/　сегодня','каждый видит<br><em>свою часть.</em>')}<div class="box"><div class="flex"><span class="dot">М</span><div><h2>майя</h2><small>дизайнер · моё</small></div></div><div class="line"><small>подари подруге</small><h2>${design.text}</h2></div>${row('срок','31 декабря')}${row('статус',states[design.state])}</div><p class="sp">срок, исполнитель и исходное сообщение остаются вместе.</p>`,
 ()=>`${intro('03　/　ugc studio','а у монтажёра<br><em>свой помощник.</em>')}<div class="box"><div class="row"><h2>субтитры</h2><small>9 : 16</small></div><div class="screen">подари подруге<br>первый визит</div><div class="wave">${Array.from({length:42},(_,i)=>'<i style="height:'+(i>=15&&i<=21?4:8+Math.round(28*Math.sin(i*7)**2))+'px"></i>').join('')}</div>${row('пауза · пример','0,9 с')}</div><p class="sp">ИИ распознаёт речь. монтажёр проверяет текст и решает, что вырезать.</p>`,
 ()=>`${intro('04　/　владелец','пока вы отдыхали,<br><em>что изменилось?</em>')}<div class="box"><h2>что я пропустил?</h2>${updates.map(x=>`<div class="line"><small>${d.people.find(y=>y.id===(x.changed||x.by)).name.toLowerCase()} · ${x.kind==='note'?'сообщение':states[x.state]}</small><p>${x.text}</p></div>`).join('')}</div><p class="sp">вместо поисков по чатам — сводка изменений в системе.</p>`,
 ()=>`${intro('05　/　пример расчёта','акция вообще<br><em>окупится?</em>')}<div class="box">${row('дополнительные визиты','<b id="visits">'+n+'</b>')}<input type="range" min="0" max="25" value="${n}" aria-label="Дополнительные визиты">${row('с визита после затрат','990 руб.')}${row('бюджет акции','8 000 руб.')}<div class="line"><small>остаток до налогов и постоянных расходов</small><div class="big" id="money"></div></div></div><p class="sp">чтобы покрыть расходы на акцию, нужно 9 дополнительных визитов.</p>`,
 ()=>`${intro('06　/　набор в пилот','а теперь —<br><em>ваша студия.</em>')}<div class="box"><h2>какую задачу вы бы оставили помощнику на праздники?</h2><div class="line"><small>для участия напишите</small><div class="big key">«пилот»</div><p>${cta}</p></div></div><p class="sp">разберём один рабочий процесс вашей команды в Marketing OS.</p>`]
 $('section').innerHTML=scenes[step]()
 $('#back').disabled=step===0;$('#next').textContent=action[step]+'　→'
 $('#meter').innerHTML=action.map((_,i)=>'<i class="'+(step>=i?'done':'')+'"></i>').join('')
 if(step===5){
 const slider=$('input')
 slider.oninput=()=>{n=+slider.value;$('#visits').textContent=n;$('#money').textContent=(n*990-8000).toLocaleString('ru-RU')+' руб.'}
 slider.oninput()
 }
}
$('#next').onclick=()=>{step=(step+1)%action.length;paint()}
$('#back').onclick=()=>{step=Math.max(0,step-1);paint()}
paint()
