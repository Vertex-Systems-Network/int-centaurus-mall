import {build} from 'esbuild'
import fs from 'node:fs'
const dir='.output/public'
fs.rmSync('.output',{recursive:true,force:true})
const buildResult=await build({entryPoints:['app/main.tsx'],bundle:true,format:'esm',minify:true,jsx:'automatic',jsxImportSource:'icm',alias:{'icm/jsx-runtime':process.cwd()+'/app/locale-runtime.ts'},loader:{'.html':'text','.js':'jsx'},metafile:true,outdir:dir+'/assets',entryNames:'[name]-[hash]',define:{'process.env.NODE_ENV':'"production"'}})
const file=ext=>'/admin/'+Object.keys(buildResult.metafile.outputs).find(x=>x.endsWith(ext)).slice(dir.length+1)
fs.writeFileSync(dir+'/index.html',`<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><link rel="icon" href="/store-icon"><title>Store admin</title><link rel="stylesheet" href="${file('.css')}"></head><body><div id="root"><div class="welcome"><div class="bones box"><i class="sk-heading"></i><i class="sk-field"></i></div></div></div><script type="module" src="${file('.js')}"></script></body></html>`)
