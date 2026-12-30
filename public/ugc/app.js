import {zipSync,strToU8} from './vendor/zip.js'
const $=s=>document.querySelector(s),v=$('video'),canvas=$('canvas'),ctx=canvas.getContext('2d')
let jobs=[],j,busy=false,cancel,until=0
const tell=s=>$('#status').textContent=s
const escape=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')
const round=x=>Math.round(x*100)/100
const langs={english:'английский',german:'немецкий',russian:'русский',french:'французский',hindi:'хинди',spanish:'испанский',italian:'итальянский',chinese:'китайский',japanese:'японский',korean:'корейский',thai:'тайский',telugu:'телугу',tamil:'тамильский',malayalam:'малаялам',portuguese:'португальский',turkish:'турецкий'}
for(const [k,l] of Object.entries(langs))$('#lang').add(new Option(l,k))
const fonts=Promise.all([...document.fonts].map(x=>x.load())).catch(()=>tell('Часть шрифтов недоступна. Проверьте оформление.'))
function list(){
 $('#count').textContent=jobs.length+' / 10'
 $('#list').replaceChildren(...jobs.map(x=>{
 const b=document.createElement('button');b.className='job'+(x===j?' sel':'')
 b.textContent=x.base+' · '+(x.out?'готово v'+x.version:x.check?'проверено':x.cues.length?'черновик':'исходник')
 b.onclick=()=>select(x);return b
 }))
 $('#zip').disabled=!jobs.some(x=>x.out);$('#batch').disabled=!jobs.some(x=>x.check&&!x.out);$('#remove').disabled=!j
 for(const el of document.querySelectorAll('article input,article textarea,article select,article button,section button,section input'))el.disabled=!j
}
function select(x){
 j=x;until=0;v.pause();v.removeAttribute('src');v.load();ctx.clearRect(0,0,1080,1920)
 $('#frame').classList.toggle('loaded',!!x)
 $('#face').textContent=x?.fontName||'Poppins Medium · Inter для кириллицы'
 for(const k of ['script','size','y','lang'])$('#'+k).value=x?.[k]??({size:60,y:1495}[k]||'')
 $('#check').checked=!!x?.check;$('#seek').value=0;$('#clock').textContent='0.00 с'
 $('#sz').value=x?.size||60;$('#yy').value=x?.y||1495
 if(x){v.src=x.url;tell(x.file.name)}
 else tell('Добавьте видео для обработки.')
 rows();list();validate();sync()
}
v.onloadedmetadata=()=>{if(!j||v.currentSrc!==j.url)return;j.duration=v.duration;j.w=v.videoWidth;j.h=v.videoHeight;$('#seek').max=v.duration;validate();draw()}
v.onerror=()=>{if(j&&v.getAttribute('src'))tell('Браузер не открыл видео. Попробуйте MP4 с H.264.')}
$('#files').onchange=e=>{
 const before=jobs.length,skipped=[]
 for(const file of e.target.files){
 if(file.size>100*1024*1024||jobs.length>=10){skipped.push(file.name);continue}
 let base=file.name.replace(/\.[^.]*$/,'').replace(/[^\p{L}\p{M}\p{N}._ -]/gu,'_').slice(0,85)||'video'
 while(jobs.some(x=>x.base.toLowerCase()===base.toLowerCase()))base+='_2'
 jobs.push({cuts:[],file,url:URL.createObjectURL(file),base,script:'',cues:[],size:60,y:1495,version:0,lang:''})
 }
 e.target.value='';select(jobs[before]||j);if(skipped.length)tell('Пропущены по лимиту очереди или размера: '+skipped.join(', '))
}
function invalidate(x=j){
 x.check=false;if(x.out)URL.revokeObjectURL(x.out.url);x.out=null
 if(x===j){$('#check').checked=false;validate();draw()}list()
}
$('#remove').onclick=()=>{if(!j||!confirm('Убрать ролик и его правки из очереди?'))return
 URL.revokeObjectURL(j.url);if(j.out)URL.revokeObjectURL(j.out.url)
 jobs=jobs.filter(x=>x!==j);select(jobs[0])}
function layout(x,t){
 const font=x.size+'px '+(x.family?x.family+',':'')+'P,PE,PD,I,Arial,sans-serif'
 ctx.font=font
 const lines=[];let line=''
 const parts=t.trim().split(/\s+/)
 const add=(word,space)=>{const next=line+(space&&line?' ':'')+word
 if(ctx.measureText(next).width>850&&line){lines.push(line);line=word}else line=next}
 for(const w of parts){
 if(ctx.measureText(w).width<=850)add(w,true)
 else {let start=true;for(const {segment} of new Intl.Segmenter().segment(w)){add(segment,start);start=false}}
 }
 if(line)lines.push(line)
 return {lines,font}
}
function paint(c,x,text,mid){
 const {lines,font}=layout(x,text)
 c.font=font;c.textAlign='center';c.textBaseline='middle';c.lineJoin='round';c.lineWidth=10;c.strokeStyle='#000';c.fillStyle='#fff'
 lines.forEach((s,i)=>{let y=mid+(i-(lines.length-1)/2)*Math.round(x.size*1.4)
 c.shadowColor='#0009';c.shadowBlur=5;c.shadowOffsetY=4;c.strokeText(s,540,y);c.shadowColor='transparent';c.fillText(s,540,y)})
}
function draw(){
 if(!j)return
 const t=v.currentTime;const skip=j.cuts.find(z=>t>=z.a&&t<z.b-.001);if(skip&&!v.paused&&!until&&$('#skipCuts').checked){v.currentTime=skip.b;return}$('#seek').value=t;$('#clock').textContent=t.toFixed(2)+' / '+(j.duration||0).toFixed(2)+' с'
 ctx.clearRect(0,0,1080,1920)
 const r=j.cues.find(x=>t>=x.a&&t<x.b);if(r)paint(ctx,j,r.text,j.y)
 if(until&&t>=until){v.pause();until=0}
}
function tick(){draw();if(!v.paused)requestAnimationFrame(tick)}
v.onplay=()=>{$('#play').textContent='Ⅱ Пауза';tick()}
v.onpause=()=>{$('#play').textContent='▶ Смотреть'}
v.onseeked=draw
$('#seek').oninput=e=>{until=0;v.currentTime=+e.target.value;draw()}
$('#play').onclick=()=>{until=0;if(v.paused)v.play().catch(()=>tell('Не удалось запустить видео'));else v.pause()}
function issue(x){
 if(!x?.duration||x.duration>180)return 'Проверьте длительность и формат ролика (до 180 с).'
 if(x.cues.length&&!adjusted(x).length)return 'Монтаж удаляет все реплики.'
 if(!x.cues.length)return 'Добавьте реплики или импортируйте SRT.'
 if(x.cues.length>60)return 'Для одного экспорта доступно до 60 реплик.'
 for(const [i,r] of x.cues.entries()){
 const prefix='Реплика '+(i+1)+' · '
 if(!r.text.trim())return prefix+'нет текста'
 if(!(r.a>=0&&r.b>r.a&&r.b<=x.duration+.001))return prefix+'проверьте интервал'
 if(i&&x.cues[i-1].b>r.a)return prefix+'перекрытие с предыдущей'
 if(layout(x,r.text).lines.length>2)return prefix+'больше двух строк. Разделите фразу.'
 }
 return ''
}
function validate(){
 $('#result').replaceChildren()
 if(j)sync()
 if(!j){$('#warning').textContent='';return}
 const err=issue(j)
 $('#check').disabled=!!err;$('#export').disabled=!!err||!j.check;$('#download').disabled=!!err
 const slow=j.cues.filter(x=>x.b-x.a<.5||x.text.length/(x.b-x.a)>22).length
 $('#warning').textContent=err||[j.notice,slow?'Быстрых реплик: '+slow:'',Math.abs(v.videoWidth/v.videoHeight-9/16)>.01?'Кадр впишется в 9:16 с полями.':''].filter(Boolean).join(' · ')
 if(j.out){const a=document.createElement('a');a.textContent='↓ '+j.out.name;a.download=j.out.name;a.href=j.out.url;$('#result').append(a)}
}
function rows(){
 $('#rows').innerHTML=(j?.cues||[]).map((r,i)=>`<div class="cue"><div class="row"><small>${i+1}</small><input type="number" step=".001" min="0" aria-label="Начало" value="${r.a}">–<input type="number" step=".001" min="0" aria-label="Конец" value="${r.b}"><button title="Прослушать">▶</button><button>Разделить</button><button title="Удалить">×</button></div><textarea rows="2" aria-label="Реплика">${escape(r.text)}</textarea></div>`).join('')
 document.querySelectorAll('.cue').forEach((el,i)=>{
 const r=j.cues[i], [a,b]=el.querySelectorAll('input'),[play,split,del]=el.querySelectorAll('button'),t=el.querySelector('textarea')
 a.oninput=b.oninput=t.oninput=()=>{r.a=a.valueAsNumber;r.b=b.valueAsNumber;r.text=t.value;invalidate()}
 play.onclick=()=>{if(!Number.isFinite(r.a))return;v.currentTime=r.a;until=r.b;v.play().catch(()=>tell('Проверьте формат видео'))}
 split.onclick=()=>{
 const cut=t.selectionStart>0&&t.selectionStart<r.text.length?t.selectionStart:Math.ceil(r.text.length/2),mid=round((r.b+r.a)/2)
 if(!r.text.slice(cut).trim()||!r.text.slice(0,cut).trim())return tell('Поставьте курсор внутри фразы.')
 j.cues.splice(i+1,0,{a:mid,b:r.b,text:r.text.slice(cut).trim()});r.b=mid;r.text=r.text.slice(0,cut).trim();rows();invalidate()}
 del.onclick=()=>{j.cues.splice(i,1);rows();invalidate()}
 })
}
$('#add').onclick=()=>{const a=j.cues.at(-1)?.b||round(v.currentTime)
 j.cues.push({a,b:Math.min(Math.floor(j.duration*100)/100,a+1.5),text:''});rows();invalidate();$('#rows').lastElementChild.querySelector('textarea').focus()}
$('#check').onchange=e=>{j.check=e.target.checked;list();validate()}
for(const k of ['size','y'])$('#'+k).oninput=e=>{j[k]=Number(e.target.value);$('#sz').value=j.size;$('#yy').value=j.y;invalidate()}
$('#font').onchange=async e=>{
 const x=j,f=e.target.files[0];e.target.value=''
 if(!f)return
 if(f.size>25000000)return tell('Файл шрифта больше 25 МБ.')
 try{
 const family='UGC'+Date.now(),face=new FontFace(family,await f.arrayBuffer())
 await face.load();document.fonts.add(face);x.family=family;x.fontName=f.name;x.fontFile=f
 if(j===x)$('#face').textContent=f.name
 invalidate(x)
 }catch{tell('Не удалось открыть шрифт.')}
}
$('#apply').onclick=()=>{for(const x of jobs)if(x.size!==j.size||x.y!==j.y||x.family!==j.family){x.family=j.family;x.fontFile=j.fontFile;x.fontName=j.fontName;x.size=j.size;x.y=j.y;invalidate(x)}tell('Стиль применён. Повторно проверьте изменённые ролики.')}
$('#lang').onchange=e=>{j.lang=e.target.value}
$('#script').oninput=e=>{j.script=e.target.value;if(j.cues.length){j.notice='Исходник изменён. Пересоберите реплики или проверьте их вручную.';invalidate()}}
function phrases(){
 return j.script.split(/\r?\n/).map(s=>s.replace(/^\s*text overlay\s*:?/i,'').replace(/\([^)]*\)|\[[^\]]*\]/g,'').trim()).filter(Boolean)
}
function replace(cues,notice){
 if(!cues.length)return tell('Нет реплик для обработки.')
 if(j.cues.length&&!confirm('Заменить текущие реплики и тайминг?'))return
 j.notice=notice;j.cues=cues;rows();invalidate();v.currentTime=cues[0].a;tell(notice)
}
function distribute(lines){
 const sum=lines.reduce((n,l)=>n+l.length,0);let t=0
 return lines.map(text=>{const a=t;t+=text.length*j.duration/sum;return {text,a:Math.floor(a*100)/100,b:Math.floor(t*100)/100}})
}
$('#rough').onclick=()=>{if(j.duration)replace(distribute(phrases()),'Примерная разбивка по длине. Уточните паузы на слух.')}
const sec=s=>s.replace(',','.').split(':').reduce((n,x)=>n*60+Number(x),0)
$('#srt').onchange=async e=>{
 const x=j,file=e.target.files[0];e.target.value='';if(!file||file.size>300000)return
 const blocks=(await file.text()).trim().replaceAll('\r','').split(/\n\s*\n/)
 const out=blocks.map(s=>{const m=s.match(/(\d+:\d+:\d+[.,]\d+)\s*-->\s*(\d+:\d+:\d+[.,]\d+)[^\n]*\n([\s\S]+)/)
 return m&&{a:sec(m[1]),b:sec(m[2]),text:m[3].replace(/\s+/g,' ').trim()}})
 if(j===x){if(out.every(Boolean))replace(out,'Тайминг из SRT. Сверьте реплики.');else tell('Ошибка в формате SRT. Проверьте интервалы.')}}
const stamp=t=>new Date(Math.round(t*1000)).toISOString().slice(11,23).replace('.',',')
const srt=x=>adjusted(x).map((r,i)=>[i+1,stamp(r.a)+' --> '+stamp(r.b),layout(x,r.text).lines.join('\n')].join('\n')).join('\n\n')
function download(blob,name){const a=document.createElement('a');a.download=name;a.href=URL.createObjectURL(blob);a.click();setTimeout(()=>URL.revokeObjectURL(a.href),30000)}
$('#download').onclick=()=>download(new Blob([srt(j)]),stem(j)+'.srt')
function align(words){
 const lines=phrases(),ws=words.filter(w=>w.text.trim()&&Number.isFinite(w.timestamp?.[0]))
 if(!ws.length)throw Error('Речь не найдена. Укажите реплики вручную.')
 const end=i=>Math.min(Math.floor(j.duration*100)/100,ws[i].timestamp[1]??ws[i+1]?.timestamp[0]??j.duration)
 if(!lines.length){
 if(j.script.trim())throw Error('Проверьте поле Text overlay.')
 let out=[],part=''
 ws.forEach((w,i)=>{
 const text=(part+w.text).trim(),a=w.timestamp[0],prev=out.at(-1)
 if(!prev||a-prev.b>.45||end(i)-prev.a>3||layout(j,text).lines.length>2||/[.!?。！？]$/.test(part)){
 part=w.text.trim();out.push({a,b:end(i),text:part})
 }else{prev.text=part=text;prev.b=end(i)}
 })
 replace(out,'Черновик распознавания. Сверьте каждое слово с оригиналом.');return
 }
 const norm=s=>s.toLowerCase().normalize('NFC').replace(/[^\p{L}\p{M}\p{N}]/gu,'')
 let pos=0,miss=[]
 const out=distribute(lines)
 lines.forEach((line,n)=>{
 const target=norm(line);let found=false
 for(let k=pos;k<ws.length&&!found;k++){
 let t=''
 for(let i=k;i<ws.length&&t.length<target.length;i++){
 t+=norm(ws[i].text)
 if(t===target){out[n]={text:line,a:ws[k].timestamp[0],b:end(i)};pos=i+1;found=true;break}
 if(!target.startsWith(t))break
 }}
 if(!found)miss.push(n+1)
 })
 replace(out,miss.length?'Нет точного совпадения с речью, время по длине для № '+miss.join(', ')+'. Проверьте вручную.':'Фразы найдены в речи. Проверьте границы и паузы.')
}
function work(file,data){
 return new Promise((resolve,reject)=>{
 const speech=file!=='render',w=new Worker('./'+file+'.js?v=2',{type:speech?'module':'classic'})
 const finish=(val,err)=>{w.terminate();cancel=null;clearTimeout(timer);err?reject(Error(err)):resolve(val)}
 const timer=setTimeout(()=>finish(null,'Обработка заняла слишком долго. Попробуйте короткий ролик.'),900000)
 cancel=()=>finish(null,'Остановлено')
 w.onmessage=({data:r})=>{
 if(r.progress!==undefined)tell('Загрузка компонентов модели · '+r.progress+'%')
 else if(r.stage)tell('Обработка текста · '+r.stage)
 else if(r.ready)tell('Распознаю речь на устройстве…')
 else if(r.p!==undefined)tell(r.p===100?'Проверяю декодирование…':'Собираю MP4 · '+r.p+'%')
 else finish(r,r.error)}
 w.onerror=()=>finish(null,'Не удалось запустить обработку. Обновите браузер или уменьшите файл.')
 w.postMessage(data)
 })
}
function task(fn){return async()=>{
 if(busy)return;busy=true;$('#studio').inert=true;document.body.classList.add('busy');v.pause();$('main').inert=true;$('header').inert=true;$('#stop').hidden=false
 try{await fonts;await fn()}catch(e){tell(e.message)}finally{busy=false;$('#studio').inert=false;document.body.classList.remove('busy');$('main').inert=$('header').inert=false;$('#stop').hidden=true;list();validate()}
}}
$('#stop').onclick=()=>cancel?.()
$('#ai').onclick=task(async()=>{
 if(!j.duration||j.duration>180)throw Error('Проверьте длительность')
 tell('Извлекаю аудио…')
 const {samples}=await work('render',{file:j.file,audio:true})
 tell('Подготавливаю Whisper…')
 const {words}=await work('speech',{samples,lang:j.lang})
 align(words)
})
async function encode(x){
 if(issue(x)||!x.check)throw Error('Сначала проверьте реплики')
 tell('Готовлю субтитры · '+x.file.name)
 const images=[]
 for(const r of x.cues){
 const c=document.createElement('canvas');c.width=1080;c.height=280
 paint(c.getContext('2d'),x,r.text,140)
 images.push({a:r.a,b:r.b,y:x.y-140,png:await new Promise(ok=>c.toBlob(ok))})
 }
 const {bytes,codec}=await work('render',{file:x.file,images,cuts:x.cuts})
 if(x.out)URL.revokeObjectURL(x.out.url)
 const blob=new Blob([bytes],{type:'video/mp4'})
 x.version++
 let name;do{name=stem(x)+(x.version>1?'_v'+x.version:'')+'.mp4';if(!jobs.some(y=>y!==x&&y.out?.name.toLowerCase()===name.toLowerCase()))break;x.version++}while(true)
 x.out={name,blob,url:URL.createObjectURL(blob),srt:srt(x)}
 tell('Готово · '+name+(codec==='aac'?' · звук перекодирован в AAC':' · исходная аудиодорожка'))
}
$('#export').onclick=task(()=>encode(j))
$('#batch').onclick=task(async()=>{for(const x of jobs.filter(x=>x.check&&!x.out)){await encode(x);list()}tell('Проверенные ролики собраны. Можно скачать ZIP.')})
$('#zip').onclick=task(async()=>{
 const items=jobs.filter(x=>x.out).map(x=>x.out).sort((a,b)=>a.name.localeCompare(b.name,'ru',{numeric:true}))
 if(items.reduce((s,x)=>s+x.blob.size,0)>300*1024*1024)throw Error('Архив больше 300 МБ. Скачайте MP4 по отдельности.')
 const files=Object.create(null)
 for(const x of items){files[x.name]=new Uint8Array(await x.blob.arrayBuffer());files[x.name.replace(/\.mp4$/,'.srt')]=strToU8(x.srt)}
 files['delivery.txt']=strToU8('UGC Studio 2 · '+items.length+' MP4 + '+items.length+' SRT'+String.fromCharCode(10)+items.map(x=>x.name+' · '+(x.blob.size/1048576).toFixed(2)+' MB · 1080×1920 · 30 fps').join(String.fromCharCode(10)))
 download(new Blob([zipSync(files,{level:0})],{type:'application/zip'}),'UGC_'+items.length+'.zip');tell('В архиве только собранные ролики · '+items.length)
})
window.addEventListener('beforeunload',e=>{if(jobs.some(x=>x.cues.length||x.script||x.cuts.length)||busy||$('#draft').value){e.preventDefault();e.returnValue=''}})


const cleanName=s=>s.trim().replace(/[^\p{L}\p{M}\p{N}._-]/gu,'_').slice(0,40)
const stem=x=>(x.prefix?cleanName(x.prefix)+'_':'')+x.base
const short=t=>Number(t.toFixed(2))+' с'
function mapped(x,t){return Math.round((t-x.cuts.reduce((n,z)=>n+Math.max(0,Math.min(t,z.b)-z.a),0))*1000)/1000}
function adjusted(x){return x.cues.map(r=>({...r,a:mapped(x,r.a),b:mapped(x,r.b)})).filter(r=>r.b>r.a)}
const button=(id,label,i)=>`<button data-${id}="${i}">${label}</button>`
const zone={reels:[.14,.20,.12],tiktok:[.12,.24,.17],shorts:[.12,.19,.16]}
function guide(){
 const z=zone[j?.guide],box=$('#guides')
 box.hidden=!z
 $('#zoneInfo').textContent=''
 if(!z)return
 box.style.inset=`${z[0]*100}% ${z[2]*100}% ${z[1]*100}% 6%`
 const n=j.cues.filter(r=>{const ls=layout(j,r.text).lines,h=j.size*(ls.length===2?1.22:.6)+6
 return j.y-h<1920*z[0]||j.y+h>1920*(1-z[1])||ls.some(l=>ctx.measureText(l).width+10>1080*(1-2*z[2]))}).length
 $('#zoneInfo').textContent=(n?'За рамкой могут оказаться реплики: '+n:'Текст внутри ориентира')+'. Примерная зона, не попадёт в экспорт.'
}
function sync(){
 const x=j
 $('#guide').value=x?.guide||'';guide()
 $('#clientTag').textContent=x?.client?[x.client,x.notes].filter(Boolean).join('\n'):''
 $('#settings').textContent=x?[x.fontName||'Poppins / Inter',x.size+' px','y '+x.y,x.guide||'без рамки',langs[x.lang]||'автоязык'].join(' · '):'Добавьте видео и настройте стиль в редакторе.'
 $('#delivery').replaceChildren()
 for(const a of [...jobs].sort((a,b)=>stem(a).localeCompare(stem(b),'ru',{numeric:true}))){
 const r=document.createElement('div');r.className='entry'
 const name=document.createElement(a.out?'a':'span');name.textContent=a.out?.name||stem(a)
 if(a.out){name.href=a.out.url;name.download=a.out.name}
 r.append(name,document.createTextNode(a.out?'готово':a.check?'ожидает сборки':'проверить'));$('#delivery').append(r)
 }
 $('#bundle').disabled=!jobs.some(y=>y.out)
 $('#quality').textContent=x?.duration?[x.w+' × '+x.h+' · '+short(x.duration)+' · '+(x.file.size/1048576).toFixed(1)+' МБ',x.h<1920||x.w<1080?'Разрешение ниже экспортного.':'',x.audio||'Звук ещё не проверен.',issue(x)].filter(Boolean).join('\n'):'Добавьте видео.'
 $('#offers').innerHTML=(x?.offers||[]).map((z,i)=>`<div class="entry"><span>${z.kind} · ${short(z.a)} — ${short(z.b)}</span>${button('listen','▶︎',i)}${button('trim','Убрать',i)}</div>`).join('')
 $('#cuts').innerHTML=x?.cuts.length?`<small>После монтажа · ${short(mapped(x,x.duration))}</small>`+x.cuts.map((z,i)=>`<div class="entry"><span>${short(z.a)} — ${short(z.b)}</span>${button('undo','Вернуть',i)}</div>`).join(''):'Без вырезок'
 const lines=x?phrases():[],dif=[]
 if(x)for(let i=0;i<Math.max(lines.length,x.cues.length);i++){
 const s=x.cues[i]?.text||''
 if(lines.length&&s!==lines[i])dif.push((i+1)+'. '+(lines[i]||'—')+' → '+(s||'—'))
 if(/\s{2,}|\s[,.!?]|\b(\w+)\s+\1\b/iu.test(s))dif.push((i+1)+'. Проверьте пробелы или повтор слова.')
 }
 $('#diff').textContent=dif.join('\n')||(lines.length?'Фразы совпадают построчно.':'Для сравнения вставьте утверждённые реплики в Text overlay.')
}
$('#guide').onchange=e=>{j.guide=e.target.value;guide()}
$('#bundle').onclick=()=>$('#zip').click()
function tab(id){
 for(const b of document.querySelectorAll('nav button'))b.classList.toggle('active',b.dataset.tab===id)
 for(const p of document.querySelectorAll('.panel'))p.hidden=p.id!==id
 sync()
}
document.querySelector('nav').onclick=e=>{if(e.target.dataset.tab)tab(e.target.dataset.tab)}
function cut(a,b){
 if(!j?.duration)return tell('Добавьте видео')
 a=Math.round(a*30)/30;b=Math.round(b*30)/30
 if(!(a>=0&&b-a>=.06&&b<=j.duration)||j.cuts.some(z=>a<z.b&&b>z.a)||j.cuts.length>=15||mapped(j,j.duration)-(b-a)<.15)return tell('Нужны непересекающиеся интервалы внутри ролика, максимум 15.')
 const n=j.cues.filter(r=>r.a<b&&r.b>a).length
 if(n&&!confirm('Затронуто реплик: '+n+'. Вырезать этот интервал и пересчитать SRT?'))return
 j.cuts.push({a,b,end:j.duration});j.cuts.sort((x,y)=>x.a-y.a)
 invalidate();tell('Фрагмент исключён из экспорта. Проверьте склейку.')
}
$('#addCut').onclick=()=>cut($('#from').valueAsNumber,$('#to').valueAsNumber)
$('#cuts').onclick=e=>{if(e.target.dataset.undo!==undefined){j.cuts.splice(+e.target.dataset.undo,1);invalidate()}}
$('#offers').onclick=e=>{
 const {listen,trim}=e.target.dataset,z=j?.offers?.[listen??trim]
 if(!z)return
 if(trim!==undefined)cut(z.a,z.b)
 else{v.currentTime=Math.max(0,z.a-.2);until=z.b+.2;v.play().catch(()=>tell('Не удалось запустить видео'))}
}
$('#analyse').onclick=task(async()=>{
 if(!j?.duration||j.duration>180)throw Error('Выберите короткое видео со звуком')
 tell('Измеряю громкость и ищу паузы…')
 const {samples:s}=await work('render',{file:j.file,audio:true})
 let peak=0,sum=0,clips=0,start=-1,offers=[]
 for(let i=0;i<s.length;i+=320){
 let level=0
 for(let k=i;k<Math.min(i+320,s.length);k++){
 const f=Math.abs(s[k]);level+=f*f;peak=Math.max(peak,f);if(f>=.999)clips++
 }
 sum+=level
 if(level/320<.0001){if(start<0)start=i}
 else if(start>=0){if(i-start>=12800)offers.push({a:start/16000+.15,b:i/16000-.15,kind:'Тишина'});start=-1}
 }
 if(start>=0&&s.length-start>=12800)offers.push({a:start/16000+.15,b:s.length/16000-.15,kind:'Тишина'})
 j.cues.forEach((r,i)=>{
 if(i&&r.text.trim()&&r.text.trim().toLowerCase()===j.cues[i-1].text.trim().toLowerCase())offers.push({...r,kind:'Возможный дубль'})
 else if(/^(эм+|мм+|ээ+|uh+|um+)[.,! ]*$/iu.test(r.text.trim()))offers.push({...r,kind:'Запинка?'})
 })
 const db=n=>n?Math.round(20*Math.log10(n)):-Infinity
 j.audio='Пик '+db(peak)+' дБFS · RMS '+db(Math.sqrt(sum/s.length))+' дБFS'+(clips?' · возможна перегрузка':'')+(peak<.05?' · тихая дорожка':'')
 j.offers=offers;tell('Фрагментов для прослушивания: '+offers.length+'. Ничего не удалено.')
})
function profiles(mode,key,value){
 return new Promise((ok,fail)=>{
 const req=indexedDB.open('ugc-customers',1)
 req.onupgradeneeded=()=>req.result.createObjectStore('profiles')
 req.onerror=()=>fail(Error('Хранилище недоступно'))
 req.onsuccess=()=>{
 const db=req.result,t=db.transaction('profiles','readwrite'),s=t.objectStore('profiles')
 const r=mode==='save'?s.put(value,key):mode==='del'?s.delete(key):mode==='get'?s.get(key):s.getAllKeys()
 t.oncomplete=()=>{db.close();ok(r.result)};t.onabort=()=>fail(Error('Ошибка сохранения профиля'))
 }
 })
}
async function refreshProfile(name=''){
 const list=await profiles('list')
 $('#profiles').replaceChildren(new Option('Новый заказчик',''),...list.map(s=>new Option(s,s)))
 $('#profiles').value=name
}
$('#profiles').onchange=task(async()=>{
 const p=await profiles('get',$('#profiles').value)
 for(const k of ['clientName','prefix','notes'])$('#'+k).value=p?.[k]||''
})
$('#saveProfile').onclick=task(async()=>{
 const name=$('#clientName').value.trim()
 if(!j||!name)throw Error('Выберите видео и введите имя заказчика')
 if(await profiles('get',name)&&!confirm('Заменить профиль настройками выбранного ролика?'))return
 const p={clientName:name,notes:$('#notes').value,prefix:cleanName($('#prefix').value),size:j.size,y:j.y,guide:j.guide,lang:j.lang,fontFile:j.fontFile,fontName:j.fontName}
 await profiles('save',name,p);await refreshProfile(name)
 Object.assign(j,{client:name,notes:p.notes,prefix:p.prefix});invalidate();tell('Профиль сохранён для этого браузера.')
})
$('#useProfile').onclick=task(async()=>{
 const p=await profiles('get',$('#profiles').value)
 if(!p||!jobs.length)throw Error('Выберите профиль и добавьте видео')
 if(jobs.some(x=>x.out)&&!confirm('Готовые сборки снимутся с выдачи. Применить настройки заново?'))return
 let family
 if(p.fontFile){family='UGC'+Date.now();const f=new FontFace(family,await p.fontFile.arrayBuffer());await f.load();document.fonts.add(f)}
 for(const x of jobs){Object.assign(x,{client:p.clientName,notes:p.notes,prefix:p.prefix,size:p.size,y:p.y,guide:p.guide,lang:p.lang,fontFile:p.fontFile,fontName:p.fontName,family});invalidate(x)}
 select(j);tell('Настройки применены ко всей очереди. Проверьте видео.')
})
$('#deleteProfile').onclick=task(async()=>{
 const k=$('#profiles').value
 if(k&&confirm('Удалить профиль «'+k+'» из браузера?')){await profiles('del',k);await refreshProfile();for(const f of ['clientName','prefix','notes'])$('#'+f).value=''}
})
refreshProfile().catch(()=>tell('Профили недоступны. Проверьте настройки хранения браузера.'))


for(const [k,l] of Object.entries(langs))$('#target').add(new Option(l,k))
$('#target').value='russian'
async function author(mode,lines,lang){
 if(!lines.length||lines.some(s=>!s.trim())||lines.join('').length>4500)throw Error('Нужны непустые реплики, до 4500 символов.')
 if(!confirm('Запустить Qwen на устройстве? При первой загрузке потребуется около 786 МБ и свободная память.'))return
 tell('Подготовка локальной модели…')
 return (await work('author',{mode,lines,lang})).out
}
for(const mode of ['proof','translate'])$('#'+mode).onclick=task(async()=>{
 if(!j?.cues.length)throw Error('Сначала создайте реплики.')
 const src=j,lang=$('#target').value,lines=j.cues.map(r=>r.text),snapshot=JSON.stringify(j.cues)
 const out=await author(mode,lines,lang);if(!out)return
 const dest=$('#variants');dest.replaceChildren()
 out.forEach((s,i)=>{
 const label=document.createElement('label'),t=document.createElement('textarea')
 label.textContent=(i+1)+'. '+lines[i];t.rows=2;t.value=s;label.append(t);dest.append(label)
 })
 const save=document.createElement('button');save.textContent='Создать отдельную версию'
 save.onclick=()=>{
 if(!jobs.includes(src)||JSON.stringify(src.cues)!==snapshot||src!==j)return tell('Вернитесь к исходному ролику. При изменении текста повторите проверку.')
 if(jobs.length>=10)return tell('Освободите одно место в очереди')
 const cues=src.cues.map((r,i)=>({...r,text:dest.querySelectorAll('textarea')[i].value.trim()}))
 let base=src.base+'_'+(mode==='proof'?'proof':lang)
 while(jobs.some(x=>x.base.toLowerCase()===base.toLowerCase()))base+='_2'
 const copy={...src,cuts:structuredClone(src.cuts),cues,base,version:0,url:URL.createObjectURL(src.file),out:null,check:false,offers:[],notice:'Проверьте новую версию',lang:mode==='proof'?src.lang:lang}
 jobs.push(copy);dest.replaceChildren();select(copy);tab('editor')
 }
 dest.append(save);tell('Сверьте вариант с оригиналом. Можно отредактировать каждую строку.')
})
const brief=()=>['product','pain','scene','cta'].map(k=>$('#'+k).value.trim())
$('#template').onclick=()=>{
 const [product,pain,scene,cta]=brief()
 if(!product||!pain||!scene)return tell('Заполните продукт, ситуацию и действие.')
 $('#draft').value=['Знакомо? '+pain,'Проверим, как работает '+product+'.',scene,cta||'А как вы это проверяете?'].join('\n')
}
$('#generate').onclick=task(async()=>{
 if(!brief()[0])throw Error('Добавьте тему сценария')
 const r=await author('write',[brief().join('. ')]);if(r){$('#draft').value=r[0];tell('Черновик готов. Проверьте факты.')}
})
$('#insert').onclick=()=>{
 if(!j||!$('#draft').value.trim())return tell('Нужны ролик и черновик.')
 if(j.script&&!confirm('Заменить Text overlay черновиком?'))return
 $('#script').value=$('#draft').value;$('#script').dispatchEvent(new Event('input'));tab('editor')
}
$('#txt').onclick=()=>{if($('#draft').value.trim())download(new Blob([$('#draft').value]),'script.txt')}
select(null);fonts.then(draw)


if(location.hash==='#brief'){
 try{
  const b=JSON.parse(sessionStorage.getItem('mos.ugc.brief'));sessionStorage.removeItem('mos.ugc.brief')
  if(b){$('#brief').hidden=false;$('#brief p').textContent=[b.topic,b.task,'до '+b.due].join(' · ')
  $('#brief a').href='/marketing/#'+(b.back==='company'?'company':'team')}
 }catch{}
}
