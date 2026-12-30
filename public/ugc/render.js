importScripts('./vendor/ffmpeg-core.js')
onmessage=async({data:{file,images,audio,cuts=[]}})=>{
 try{
 const core=await createFFmpegCore({wasmBinary:await (await fetch('./vendor/ffmpeg-core.wasm')).arrayBuffer()})
 const fs=core.FS
 fs.writeFile('video',new Uint8Array(await file.arrayBuffer()))
 let log=''
 core.setLogger(({message})=>{log=(log+' '+message).slice(-1800)})
 const run=(...args)=>{core.reset();return core.exec(...args)}
 if(audio){
 if(run('-i','video','-vn','-ar','16000','-ac','1','-f','f32le','a.raw'))throw Error('Не удалось извлечь звук')
 const samples=fs.readFile('a.raw')
 postMessage({samples:new Float32Array(samples.buffer)},[samples.buffer]);return
 }
 const inputs=['-i','video']
 let filters='[0:v]scale=1080:1920:force_original_aspect_ratio=decrease,pad=1080:1920:(ow-iw)/2:(oh-ih)/2,setsar=1,fps=30[v0]'
 for(const [i,x] of images.entries()){
 const name=i+'.png'
 fs.writeFile(name,new Uint8Array(await x.png.arrayBuffer()))
 inputs.push('-i',name)
 filters+=";[v"+i+"]["+(i+1)+":v]overlay=x=0:y="+x.y+":enable='gte(t,"+x.a+")*lt(t,"+x.b+")'[v"+(i+1)+"]"
 }
 let video='[v'+images.length+']',audioMap='0:a:0?'
 if(cuts.length){
  const keep=cuts.map(z=>'gte(t,'+z.a+')*lt(t,'+z.b+')').join('+')
  filters+=';'+video+"select='not("+keep+")',setpts=N/30/TB[vcut]"
  video='[vcut]'
  let start=0,labels=''
  const prefix=cuts.map((_,i)=>'[au'+i+']').join('')+'[au'+cuts.length+']'
  filters+=';[0:a:0]aresample=48000:async=1:first_pts=0,apad,asplit='+(cuts.length+1)+prefix
  for(const [i,z] of [...cuts,{a:cuts.at(-1).end}].entries()){
   filters+=';[au'+i+']atrim=start='+start+':end='+z.a+',asetpts=PTS-STARTPTS[seg'+i+']'
   labels+='[seg'+i+']';start=z.b
  }
  filters+=';'+labels+'concat=n='+(cuts.length+1)+':v=0:a=1[acut]'
  audioMap='[acut]'
 }
 let last=-1
 core.setProgress(({progress})=>{const p=Math.min(99,Math.floor(progress*100));if(p>last){last=p;postMessage({p})}})
 const encode=codec=>run(...inputs,'-filter_complex',filters,'-map',video,'-map',audioMap,'-map_metadata','-1','-map_chapters','-1','-c:v','libx264','-preset','veryfast','-threads','1','-crf','18','-pix_fmt','yuv420p','-c:a',codec,'-movflags','+faststart','out.mp4')
 let codec=cuts.length?'aac':'copy'
 if(encode(codec)){if(cuts.length)throw Error('Для монтажа нужна звуковая дорожка. Проверьте интервалы или отмените вырезки.');codec='aac';if(encode(codec))throw Error('Не удалось собрать MP4. Проверьте кодек и размер файла.')}
 postMessage({p:100})
 if(run('-v','error','-xerror','-i','out.mp4','-f','null','-'))throw Error('Ошибка декодирования готового видео')
 const bytes=fs.readFile('out.mp4')
 postMessage({bytes,codec},[bytes.buffer])
 }catch(e){postMessage({error:e.message||'Ошибка обработки'})}
}
