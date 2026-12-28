import fs from 'node:fs'
import {join} from 'node:path'
import {createCanvas,loadImage,GlobalFonts} from '@napi-rs/canvas'
import {draw,render} from '../public/marketing/src/week-views.js'
const home=join(process.cwd(),'public/marketing/week')
const days=JSON.parse(fs.readFileSync(join(home,'days.json'),'utf8'))
for(const [family,alias] of [['manrope','Manrope'],['playfair-display','Playfair Display']]){
 for(const lang of ['cyrillic','latin']){
  const path=join(process.cwd(),'node_modules/@fontsource',family,'files',family+'-'+lang+'-400-normal.woff2')
  if(!GlobalFonts.registerFromPath(path,alias))throw Error('font')
 }
}
function stop(message){throw Error(message)}
const questions=[
'Какой первый шаг ты можешь сделать, пока ещё не знаешь всего пути?',
'Какой свой навык ты привыкла недооценивать?',
'Что ты уже знаешь точно, а что пока только предполагаешь?',
'Чему сегодня нужна твоя забота?',
'Какое простое правило освободит тебе время?',
'Какой чужой совет ты проверила на собственном опыте?',
'Какой выбор ты сделала бы, если бы не боялась кого-то разочаровать?',
'Что ты оставишь за пределами сегодняшнего маршрута?',
'В какой ситуации тебе поможет спокойный голос?',
'Какой вопрос хочется обдумать в тишине?',
'Какая перемена открыла тебе неожиданный путь?',
'Что изменится, если выслушать обе стороны?',
'Что ты замечаешь, когда перестаёшь торопить ответ?',
'С чем ты уже готова попрощаться?',
'Какой темп позволит тебе пройти весь путь?',
'Где привычка решает за тебя?',
'Что в твоих планах стоит проверить на прочность?',
'Какая мечта всё ещё вызывает улыбку?',
'Какой страх сейчас звучит убедительнее фактов?',
'Чем ты гордишься, но редко об этом говоришь?',
'Какое решение хочется пересмотреть с учётом того, что ты теперь знаешь?',
'Какой результат пора признать и отпраздновать?'];
export function info(key){
 const t=days[key],l=t;if(t?.date!==key||l?.date!==key||t.title!==l.card||!t.idea||!t.advice||!questions[t.n]||!l.phase||!l.moon||!l.sun||!Number.isFinite(l.elongation))stop('Нет согласованных данных на '+key);
 const tip=t.advice.split('Лунный фон')[0].trim();
 const caption=['КАРТА ДНЯ • '+t.title+'\n'+key.split('-').reverse().join('.'),'Сегодняшнему дню соответствует карта «'+t.title+'». '+tip,'Идея дня — '+t.idea[0].toLowerCase()+t.idea.slice(1),'☽ '+l.phase+' · Луна — '+l.moon+' · Солнце — '+l.sun,questions[t.n],'Символическая подсказка для самоанализа.','Вытянуть личную карту на свой вопрос → https://tarot-muun.vercel.app/'].join('\n\n');
 if(caption.length>1024)stop('Слишком длинная подпись');
 return {t,l,caption,title:t.title}
}
export async function album(key){
 const {t,l,caption}=info(key);
 const cover=fs.readFileSync(join(home,t.n+'.jpg'));
 const can=createCanvas(1080,1920),ctx=can.getContext('2d');
 const portrait=await loadImage(join(home,'m'+t.n+'.jpg'));
 if(draw(ctx,portrait,t,true)[1]>662)stop('Текст не помещается');
 draw(ctx,portrait,t);const tips=can.toBuffer('image/jpeg',95);
 render(ctx,await loadImage(join(home,'moon.png')),l,false);
 const photos=[cover,tips,can.toBuffer('image/jpeg',94)];
 for(const b of photos)if(b.length>10000000||b.length<10000||b.readUInt16BE(0)!==65496)stop('Ошибка изображения');
 return {photos,caption,id:t.id,title:t.title}
}
