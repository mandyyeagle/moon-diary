import {fields,keys,normalize,shift} from './metrics.js'
export function csv(rows){
 return '\ufeff'+[['date',...keys],...rows.map(r=>[r.date,...keys.map(k=>r[k]??'')])].map(r=>r.join(';')).join('\r\n')
}
function split(s){
 const sep=[';',',','\t'].sort((a,b)=>s.split(/\r?\n/)[0].split(b).length-s.split(/\r?\n/)[0].split(a).length)[0]
 let rows=[],row=[],field='',q=false
 for(let i=0;i<s.length;i++){
  const c=s[i]
  if(c==='"'){if(q&&s[i+1]==='"'){field+='"';i++}else q=!q}
  else if(!q&&(c===sep||c==='\n')){row.push(field.trim());field='';if(c==='\n'){rows.push(row);row=[]}}
  else field+=c
 }
 if(q)throw Error('Незакрытые кавычки в CSV')
 rows.push([...row,field.trim()]);return rows
}
// Read only the first worksheet and shared strings. Never run spreadsheet formulas.
async function xlsx(buf){
 const view=new DataView(buf),u16=n=>view.getUint16(n,true),u32=n=>view.getUint32(n,true)
 let end=buf.byteLength-22
 while(end>0&&u32(end)!==0x06054b50)end--
 if(!end||u16(end+10)>1500)throw Error('Не удалось прочитать XLSX. Сохрани лист в CSV.')
 const entries=new Map(),decode=b=>new TextDecoder().decode(b)
 let off=u32(end+16)
 for(let i=0;i<u16(end+10);i++){
  const len=u16(off+28),name=decode(buf.slice(off+46,off+46+len))
  entries.set(name,off);off+=46+len+u16(off+30)+u16(off+32)
 }
 async function xml(name){
  const e=entries.get(name);if(e==null)return null
  const p=u32(e+42),start=p+30+u16(p+26)+u16(p+28)
  let stream=new Blob([buf.slice(start,start+u32(e+20))]).stream()
  if(u16(e+10)===8)stream=stream.pipeThrough(new DecompressionStream('deflate-raw'))
  let size=0,parts=[]
  for await(const part of stream){size+=part.length;if(size>8000000)throw Error('Слишком большой лист');parts.push(part)}
  const text=await new Blob(parts).text()
  if(/<!DOCTYPE/i.test(text))throw Error('Неизвестный формат листа')
  return new DOMParser().parseFromString(text,'application/xml')
 }
 const sheet=await xml('xl/worksheets/sheet1.xml'),strings=await xml('xl/sharedStrings.xml')
 if(!sheet)throw Error('Не найден лист sheet1. Сохрани таблицу как CSV.')
 const words=Array.from(strings?.getElementsByTagName('si')||[],e=>e.textContent)
 return Array.from(sheet.getElementsByTagName('row'),r=>{
  const cells=[]
  for(const c of r.getElementsByTagName('c')){
   const col=(c.getAttribute('r')||'').replace(/\d/g,'').split('').reduce((a,v)=>26*a+v.charCodeAt(0)-64,0)
   if(col<1||col>256)continue
   const v=c.getElementsByTagName('v')[0]?.textContent??c.getElementsByTagName('is')[0]?.textContent??''
   cells[col-1]=c.getAttribute('t')==='s'?words[Number(v)]:v
  }return cells
 })
}
export async function read(file){
 if(!file||file.size>4000000)throw Error('Выбери файл CSV или XLSX до 4 МБ')
 const excel=/\.xlsx$/i.test(file.name)
 const rows=(excel?await xlsx(await file.arrayBuffer()):split((await file.text()).trim())).filter(row=>row.some(v=>String(v??'').trim()))
 if(rows.length<2||rows.length>5001)throw Error('Нужны заголовки и от 1 до 5000 строк')
 const titles={date:'Дата',...fields}
 const header=Array.from(rows.shift(),v=>Object.keys(titles).find(k=>[k,titles[k].toLowerCase()].includes(String(v??'').trim().toLowerCase())))
 if(!header.includes('date')||new Set(header.filter(Boolean)).size!==header.filter(Boolean).length)throw Error('Нужна колонка «date» или «Дата». Заголовки не должны повторяться.')
 const seen=new Set()
 return rows.map((row,i)=>{
  const o={};header.forEach((key,j)=>{if(key)o[key]=row[j]})
  if(excel&&/^\d{5}$/.test(o.date))o.date=shift('1899-12-30',Number(o.date))
  if(/^\d\d\.\d\d\.\d{4}$/.test(o.date))o.date=o.date.split('.').reverse().join('-')
  try{const item=normalize(o);if(seen.has(item.date))throw Error('Дата повторяется');seen.add(item.date);return item}
  catch(e){throw Error('Строка '+(i+2)+' — '+e.message)}
 })
}
