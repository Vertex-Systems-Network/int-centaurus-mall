import {transform} from 'esbuild'
export default defineNuxtConfig({
 ssr:false, spaLoadingTemplate:'spa-loading-template.html', devtools:{enabled:false}, compatibilityDate:'2026-06-01',
 app:{baseURL:'/admin/',head:{title:'Store admin',meta:[{name:'robots',content:'noindex'}]}},
 telemetry:false, sourcemap:false, css:['~/style.css'],
 vite:{plugins:[{
  name:'icm-react-panels',enforce:'pre',
  async transform(code,id){
   if(!id.endsWith('.react.js'))return
   return await transform(code,{loader:'jsx',jsx:'automatic',jsxImportSource:'react',format:'esm'})
  }
 }],build:{assetsInlineLimit:10000}}
})
