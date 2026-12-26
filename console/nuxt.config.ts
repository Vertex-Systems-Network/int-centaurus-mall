export default defineNuxtConfig({
 ssr:false, spaLoadingTemplate:'spa-loading-template.html', devtools:{enabled:false}, compatibilityDate:'2026-06-01',
 app:{baseURL:'/admin/',head:{title:'Store admin',meta:[{name:'robots',content:'noindex'}]}},
 telemetry:false, sourcemap:false, css:['~/style.css'],
 vite:{build:{assetsInlineLimit:10000}}
})
