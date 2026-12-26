import fs from 'node:fs'
import {build} from 'esbuild'
const root='console/.output/public/'
const files={}
for(const f of fs.readdirSync(root,{recursive:true})){
 if(!fs.statSync(root+f).isFile()||(!f.startsWith('_nuxt')&&f!=='index.html'))continue
 files['/admin/'+f.replaceAll('\\','/')]=fs.readFileSync(root+f,'utf8')
}
await build({entryPoints:['live/main.mjs'],outfile:'dist/_worker.js',format:'esm',bundle:true,minify:true,loader:{'.html':'text'},plugins:[{name:'nuxt',setup(b){b.onResolve({filter:/^nuxt-assets$/},()=>({path:'assets',namespace:'icm'}));b.onLoad({filter:/.*/,namespace:'icm'},()=>({contents:'export default '+JSON.stringify(files)}))}}]})
