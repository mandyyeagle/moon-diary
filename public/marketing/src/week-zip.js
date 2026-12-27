// ZIP, method 0: photos are already compressed.
const utf=new TextEncoder()
const table=Uint32Array.from({length:256},(_,i)=>{for(let k=0;k<8;k++)i=i&1?0xedb88320^(i>>>1):i>>>1;return i})
function pack(...pairs){
 const a=new Uint8Array(pairs.reduce((n,[size])=>n+size,0)),v=new DataView(a.buffer)
 let p=0;for(const [size,x] of pairs){if(size===2)v.setUint16(p,x,true);else v.setUint32(p,x,true);p+=size}return a
}
export async function zip(files){
 const body=[],index=[]
 let pos=0,bytes=0
 for(const [path,file] of files){
   const b=new Uint8Array(await file.arrayBuffer()),name=utf.encode(path)
   let crc=-1;for(let i=0;i<b.length;i++)crc=table[(crc^b[i])&255]^(crc>>>8)
   const common=[[2,20],[2,2048],[2,0],[2,0],[2,33],[4,~crc],[4,b.length],[4,b.length],[2,name.length],[2,0]]
   const header=pack([4,0x04034b50],...common), entry=pack([4,0x02014b50],[2,20],...common,[2,0],[2,0],[2,0],[4,0],[4,pos])
   body.push(header,name,file);index.push(entry,name)
   pos+=header.length+name.length+b.length;bytes+=entry.length+name.length
 }
 return new Blob([...body,...index,pack([4,0x06054b50],[2,0],[2,0],[2,files.length],[2,files.length],[4,bytes],[4,pos],[2,0])],{type:'application/zip'})
}
