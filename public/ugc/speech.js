import {env,pipeline} from './vendor/transformers.min.js'
env.allowLocalModels=false
env.backends.onnx.wasm.numThreads=1
env.backends.onnx.wasm.wasmPaths=new URL('./vendor/',self.location).href
let asr
onmessage=async({data})=>{
 try{
 asr??=await pipeline('automatic-speech-recognition','Xenova/whisper-tiny',{device:'wasm',dtype:'q8',progress_callback:x=>{if(x.status==='progress')postMessage({progress:Math.round(x.progress)})}})
 postMessage({ready:true})
 const r=await asr(data.samples,{chunk_length_s:25,stride_length_s:4,return_timestamps:'word',task:'transcribe',...(data.lang?{language:data.lang}:{})})
 postMessage({words:r.chunks})
 }catch{postMessage({error:'Распознавание недоступно. Проверьте доступ к Hugging Face или загрузите SRT.'})}
}
