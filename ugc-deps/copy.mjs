import {mkdirSync,copyFileSync} from 'node:fs'
const out=process.argv[2]+'/ugc/vendor/'
mkdirSync(out,{recursive:true})
const copy=(file,name=file.split('/').pop())=>copyFileSync('ugc-deps/node_modules/'+file,out+name)
for(const name of ['js','wasm'])copy('@ffmpeg/core/dist/umd/ffmpeg-core.'+name)
for(const name of ['transformers.min.js','ort-wasm-simd-threaded.jsep.mjs','ort-wasm-simd-threaded.jsep.wasm'])copy('@huggingface/transformers/dist/'+name)
for(const lang of ['latin','latin-ext','devanagari'])copy('@fontsource/poppins/files/poppins-'+lang+'-500-normal.woff2')
copy('@fontsource/inter/files/inter-cyrillic-500-normal.woff2')
copy('fflate/esm/browser.js','zip.js')
for(const p of ['@fontsource/poppins','@fontsource/inter','@huggingface/transformers','fflate'])copy(p+'/LICENSE',p.split('/').pop()+'.txt')
