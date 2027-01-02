import {markets} from './world.mjs'
import {readFileSync,existsSync} from 'node:fs'
import {spawnSync} from 'node:child_process'
import {neon} from '@neondatabase/serverless'
import {createInterface} from 'node:readline/promises'
import {settings} from './commerce.mjs'
import {resolve} from 'node:path'
const rl=createInterface({input:process.stdin,output:process.stdout})
const ask=async label=>(await rl.question(label+' > ')).trim()
const check=process.argv.includes('--check')
const resume=process.argv.includes('--resume')
function wrangler(args,input){
 const r=spawnSync(process.execPath,[resolve('node_modules/wrangler/bin/wrangler.js'),...args],{input,stdio:[input?'pipe':'inherit','inherit','inherit']})
 if(r.status!==0)throw Error('Cloudflare step failed. Verify your account, project and permissions.')
}
async function run(){
 const project=process.env.PAGES_PROJECT||await ask('New Pages project slug')
 const name=process.env.STORE_NAME||await ask('Store name')
 const market=process.env.DEFAULT_MARKET||await ask('Default market (two-letter country code)')
 if(!/^[a-z0-9][a-z0-9-]{1,55}[a-z0-9]$/.test(project)||!name||!Object.hasOwn(markets,market))throw Error('Check the project, store name and market.')
 const config=settings({name,defaultMarket:market,activeMarkets:[market]})
 if(!existsSync('dist/_worker.js'))throw Error('Run npm run build first.')
 if(check){console.log('Setup inputs and bundle checked. No cloud resources changed.');return}
 const {DATABASE_URL,ADMIN_KEY}=process.env
 if(!DATABASE_URL||!ADMIN_KEY||ADMIN_KEY.length<32||ADMIN_KEY.trim()!==ADMIN_KEY)throw Error('Set DATABASE_URL and a random ADMIN_KEY of 32+ characters in .env.local.')
 const url=new URL(DATABASE_URL)
 if(!url.hostname.endsWith('.neon.tech')||!['postgres:','postgresql:'].includes(url.protocol))throw Error('Use a dedicated Neon connection string.')
 delete process.env.ADMIN_KEY;delete process.env.DATABASE_URL
 wrangler(['whoami'])
 console.log('Check your selected Cloudflare account. This sets secrets for '+project+' and publishes the store. Use a dedicated empty Neon database.')
 if(await ask('Type the exact slug to proceed')!==project)return
 const sql=neon(DATABASE_URL)
 const [checkDb]=await sql`SELECT to_regclass('public.icm_catalog') AS existing`
 if(checkDb.existing&&!resume)throw Error('Existing store found. Use a new Neon database or --resume for your own interrupted setup.')
 if(!resume)wrangler(['pages','project','create',project,'--production-branch','main','--compatibility-date','2026-06-01'])
 const statements=readFileSync('schema.sql','utf8').split(';').filter(s=>s.trim())
 await sql.transaction(tx=>[...statements.map(s=>tx.query(s)),tx`UPDATE icm_catalog SET config=${JSON.stringify(config)}::jsonb WHERE id=1 AND config='{}'::jsonb`])
 wrangler(['pages','secret','bulk','--project-name',project],JSON.stringify({DATABASE_URL,ADMIN_KEY}))
 wrangler(['pages','deploy','dist','--project-name',project,'--branch','main'])
 console.log('Open /admin on the deployed URL. Sign in with your private ADMIN_KEY.')
}
try{await run()}catch(e){console.error(String(e.message).replace(/postgres(?:ql)?:\/\/\S+/gi,'[redacted]'));process.exitCode=1}finally{rl.close()}
