import {env,pipeline} from './vendor/transformers.min.js'
env.allowLocalModels=false
env.backends.onnx.wasm.numThreads=1
env.backends.onnx.wasm.wasmPaths=new URL('./vendor/',self.location).href
onmessage=async({data:{mode,lines,lang}})=>{
 try{
 const generate=await pipeline('text-generation','onnx-community/Qwen2.5-0.5B-Instruct',{device:'wasm',dtype:'q4',progress_callback:x=>{if(x.status==='progress')postMessage({progress:Math.round(x.progress)})}})
 const out=[]
 for(const [i,s] of lines.entries()){
 postMessage({stage:(i+1)+' / '+lines.length})
 const rule=mode==='write'?'Напиши по-русски короткий разговорный сценарий для вертикального видео по брифу. Начни с вопроса, покажи одно действие, заверши призывом. Только 4 короткие реплики, каждая с новой строки. Не выдумывай факты, цифры и отзывы.':mode==='translate'?'Translate the following subtitle into '+lang+'. Return only the translation. No explanations. Preserve names and numbers.':'You are a proofreader. Correct only spelling and punctuation of this single subtitle. Keep its original language and wording. Return only the corrected text. If correct, repeat unchanged.'
 const answer=await generate([{role:'system',content:rule},{role:'user',content:s}],{max_new_tokens:mode==='write'?180:100,do_sample:false,return_full_text:false})
 const result=answer[0].generated_text
 const t=(typeof result==='string'?result:result.at(-1)?.content)?.trim()
 if(!t)throw Error('empty')
 out.push(mode==='write'?t:t.replace(/\s+/gu,' '))
 }
 postMessage({out})
 }catch(e){postMessage({error:'Не удалось запустить локальную модель. Проверьте доступ к Hugging Face и свободную память. Доступны ручные правки и шаблон.'})}
}
