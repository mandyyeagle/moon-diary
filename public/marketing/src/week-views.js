function draw(ctx,img,t,measure=false){
const c=ctx,W=1080,H=1920
const font=(s,h=false)=>c.font=s+'px '+(h?'"Playfair Display",Georgia,serif':'Manrope,Arial,sans-serif')
const wrap=(txt,w)=>{let out=[],line='';for(let word of txt.trim().split(/\s+/)){let next=(line+' '+word).trim();if(line&&c.measureText(next).width>w){out.push(line);line=word}else line=next}out.push(line);return out}
let sz=37,ls,idea,advice,total
do {font(sz);ls=Math.round(sz*1.35);idea=wrap(t.idea,856);advice=wrap(t.advice,856);total=(idea.length+advice.length)*ls+195;if(total<662||sz<=27)break;sz--}while(true)
if(measure)return [sz,total]
c.fillStyle='#04050a';c.fillRect(0,0,W,H)
c.save();c.filter='blur(32px) brightness(38%)';c.drawImage(img,-80,220,1240,1850);c.restore()
c.drawImage(img,0,0,1080,1080)
let fade=c.createLinearGradient(0,953,0,1081);fade.addColorStop(0,'#06081000');fade.addColorStop(1,'#060810');c.fillStyle=fade;c.fillRect(0,950,W,142)
fade=c.createLinearGradient(0,1090,0,H);fade.addColorStop(0,'#060810');fade.addColorStop(1,'#03050722');c.fillStyle=fade;c.fillRect(0,1090,W,H-1090)
c.beginPath();c.roundRect(56,1051,968,766,36);let p=c.createLinearGradient(80,1050,930,1817);p.addColorStop(0,'#101722ee');p.addColorStop(.55,'#070c16eb');p.addColorStop(1,'#050710ef');c.fillStyle=p;c.fill();c.strokeStyle='#c2a678b3';c.lineWidth=2;c.stroke()
let y=1068+(660-total)*.5
function body(h,lines){y+=55;font(50,true);c.fillStyle='#e7c48f';c.fillText(h,111,y);y+=58;font(sz);c.fillStyle='#f8f8fa';for(let l of lines){c.fillText(l,111,y);y+=ls}y-=15}
body('Идея на день',idea);body('Совет дня',advice)
font(24);c.fillStyle='#c4c6cf';c.fillText('Символическая подсказка для самоанализа, не научный прогноз.',111,1761,856)
}
function render(c,img,t,detail){
c.save(); c.drawImage(img,0,0,1080,1920)
let a=t.elongation*Math.PI/180,side=Math.sin(a)>=0?1:-1
c.save();c.translate(540,519);c.scale(321,316);c.beginPath()
for(let i=0;i<=180;i++){let p=i*Math.PI/180;c.lineTo(-side*Math.sin(p),-Math.cos(p))}
for(let i=180;i>=0;i--){let p=i*Math.PI/180;c.lineTo(side*Math.cos(a)*Math.sin(p),-Math.cos(p))}
c.closePath();c.restore();c.save();c.filter='blur(4px)';c.fillStyle='rgba(0,7,18,.89)';c.fill();c.restore()
let gr=c.createLinearGradient(64,1014,930,1830);gr.addColorStop(0,'rgba(9,17,29,.84)');gr.addColorStop(.52,'rgba(4,9,20,.89)');gr.addColorStop(1,'rgba(5,9,19,.78)')
c.beginPath();c.roundRect(56,1016,968,766,43);c.fillStyle=gr;c.fill();c.strokeStyle='#c1a17ca8';c.lineWidth=2;c.stroke()
c.fillStyle='#efece5';c.font='42px Manrope,Arial,sans-serif';c.fillText(t.date.split('-').reverse().join('.'),132,1161)
let rows=[['Луна: '+t.moon,'Эмоции и внутренние потребности',t.feeling],[t.phase,'Символический этап развития',t.action],['Солнце: '+t.sun,'Цели и приоритеты',t.goal]]
rows.forEach(([h,s,d],i)=>{
let y=1203+i*176;c.fillStyle='#b9a18155';c.fillRect(112,y,856,1.6);c.fillStyle='#ebcc9d';c.font='53px "Playfair Display",Georgia,serif';c.fillText(h,112,y+76,856)
let str=detail?d[0].toUpperCase()+d.slice(1):s,sz=34;do{c.font=sz+'px Manrope,Arial,sans-serif';sz--}while(c.measureText(str).width>854&&sz>25)
c.fillStyle='#d2d7e1';c.fillText(str,112,y+132,855)
})
c.restore()
}
export {draw,render}
