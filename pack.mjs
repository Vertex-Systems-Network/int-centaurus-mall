import fs from 'node:fs'
import {build} from 'esbuild'
const root='react/.output/public/'
const files={}
for(const n of fs.readdirSync('node_modules/flag-icons/flags/4x3').filter(n=>/^[a-z]{2}\.svg$/.test(n)).map(n=>n.slice(0,2)))files['/flags/'+n+'.svg']=fs.readFileSync('node_modules/flag-icons/flags/4x3/'+n+'.svg','utf8')
for(const f of fs.readdirSync(root,{recursive:true})){
 if(!fs.statSync(root+f).isFile()||(!f.startsWith('assets')&&f!=='index.html'))continue
 files['/admin/'+f.replaceAll('\\','/')]=fs.readFileSync(root+f,'utf8')
}
await build({entryPoints:['live/main.mjs'],outfile:'dist/_worker.js',format:'esm',bundle:true,banner:{js:"import {connect as __icmSocket} from 'cloudflare:sockets';"},define:{__ICM_CF__:'true'},minify:true,loader:{'.html':'text'},plugins:[{name:'react',setup(b){b.onResolve({filter:/^react-assets$/},()=>({path:'assets',namespace:'icm'}));b.onLoad({filter:/.*/,namespace:'icm'},()=>({contents:'export default '+JSON.stringify(files)}))}}]})
