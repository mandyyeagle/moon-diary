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
 b.textContent=x.file.name+' · '+(x.out?'готово v'+x.version:x.check?'проверено':x.cues.length?'черновик':'исходник')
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
 rows();list();validate()
}
v.onloadedmetadata=()=>{if(!j||v.currentSrc!==j.url)return;j.duration=v.duration;$('#seek').max=v.duration;validate();draw()}
v.onerror=()=>{if(j&&v.getAttribute('src'))tell('Браузер не открыл видео. Попробуйте MP4 с H.264.')}
$('#files').onchange=e=>{
 const before=jobs.length,skipped=[]
 for(const file of e.target.files){
 if(file.size>100*1024*1024||jobs.length>=10){skipped.push(file.name);continue}
 let base=file.name.replace(/\.[^.]*$/,'').replace(/[^\p{L}\p{M}\p{N}._ -]/gu,'_').slice(0,85)||'video'
 while(jobs.some(x=>x.base.toLowerCase()===base.toLowerCase()))base+='_2'
 jobs.push({file,url:URL.createObjectURL(file),base,script:'',cues:[],size:60,y:1495,version:0,lang:''})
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
 const t=v.currentTime;$('#seek').value=t;$('#clock').textContent=t.toFixed(2)+' / '+(j.duration||0).toFixed(2)+' с'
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
 await face.load();document.fonts.add(face);x.family=family;x.fontName=f.name
 if(j===x)$('#face').textContent=f.name
 invalidate(x)
 }catch{tell('Не удалось открыть шрифт.')}
}
$('#apply').onclick=()=>{for(const x of jobs)if(x.size!==j.size||x.y!==j.y||x.family!==j.family){x.family=j.family;x.fontName=j.fontName;x.size=j.size;x.y=j.y;invalidate(x)}tell('Стиль применён. Повторно проверьте изменённые ролики.')}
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
const srt=x=>x.cues.map((r,i)=>[i+1,stamp(r.a)+' --> '+stamp(r.b),layout(x,r.text).lines.join('\n')].join('\n')).join('\n\n')
function download(blob,name){const a=document.createElement('a');a.download=name;a.href=URL.createObjectURL(blob);a.click();setTimeout(()=>URL.revokeObjectURL(a.href),30000)}
$('#download').onclick=()=>download(new Blob([srt(j)]),j.base+'.srt')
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
 const speech=file==='speech',w=new Worker('./'+file+'.js',{type:speech?'module':'classic'})
 const finish=(val,err)=>{w.terminate();cancel=null;clearTimeout(timer);err?reject(Error(err)):resolve(val)}
 const timer=setTimeout(()=>finish(null,'Обработка заняла слишком долго. Попробуйте короткий ролик.'),900000)
 cancel=()=>finish(null,'Остановлено')
 w.onmessage=({data:r})=>{
 if(r.progress!==undefined)tell('Загрузка компонентов модели · '+r.progress+'%')
 else if(r.ready)tell('Распознаю речь на устройстве…')
 else if(r.p!==undefined)tell(r.p===100?'Проверяю декодирование…':'Собираю MP4 · '+r.p+'%')
 else finish(r,r.error)}
 w.onerror=()=>finish(null,'Не удалось запустить обработку. Обновите браузер или уменьшите файл.')
 w.postMessage(data)
 })
}
function task(fn){return async()=>{
 if(busy)return;busy=true;document.body.classList.add('busy');v.pause();$('main').inert=true;$('header').inert=true;$('#stop').hidden=false
 try{await fonts;await fn()}catch(e){tell(e.message)}finally{busy=false;document.body.classList.remove('busy');$('main').inert=$('header').inert=false;$('#stop').hidden=true;list();validate()}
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
 const {bytes,codec}=await work('render',{file:x.file,images})
 if(x.out)URL.revokeObjectURL(x.out.url)
 const blob=new Blob([bytes],{type:'video/mp4'})
 x.version++
 const name=x.base+(x.version>1?'_v'+x.version:'')+'.mp4'
 x.out={name,blob,url:URL.createObjectURL(blob),srt:srt(x)}
 tell('Готово · '+name+(codec==='aac'?' · звук перекодирован в AAC':' · исходная аудиодорожка'))
}
$('#export').onclick=task(()=>encode(j))
$('#batch').onclick=task(async()=>{for(const x of jobs.filter(x=>x.check&&!x.out)){await encode(x);list()}tell('Проверенные ролики собраны. Можно скачать ZIP.')})
$('#zip').onclick=task(async()=>{
 const items=jobs.filter(x=>x.out).map(x=>x.out)
 if(items.reduce((s,x)=>s+x.blob.size,0)>300*1024*1024)throw Error('Архив больше 300 МБ. Скачайте MP4 по отдельности.')
 const files=Object.create(null)
 for(const x of items){files[x.name]=new Uint8Array(await x.blob.arrayBuffer());files[x.name.replace(/\.mp4$/,'.srt')]=strToU8(x.srt)}
 download(new Blob([zipSync(files,{level:0})],{type:'application/zip'}),'UGC_'+items.length+'.zip');tell('В архиве только собранные ролики · '+items.length)
})
window.addEventListener('beforeunload',e=>{if(jobs.some(x=>x.cues.length||x.script)||busy){e.preventDefault();e.returnValue=''}})
select(null);fonts.then(draw)
