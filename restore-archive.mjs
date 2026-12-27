import fs from 'node:fs'
import {neon} from '@neondatabase/serverless'
import {validate} from './shared.mjs'
import {settings} from './commerce.mjs'
export async function restoreEmpty(sql,data){
 if(data?.v!==1||!Array.isArray(data.orders)||!Array.isArray(data.activity))throw Error('Invalid archive')
 validate(data.catalog.items)
 const cfg=settings(data.catalog.config)
 cfg.business.permissions=[]
 // Existing credentials must never regain access following a restore.
 const [result]=await sql`WITH restored AS (
 UPDATE icm_catalog SET config=${JSON.stringify(cfg)}::jsonb,items=${JSON.stringify(data.catalog.items)}::jsonb,rev=${data.catalog.rev+1},updated_at=now()
 WHERE id=1 AND rev=0 AND config='{}'::jsonb AND items='[]'::jsonb AND NOT EXISTS(SELECT 1 FROM icm_orders) AND NOT EXISTS(SELECT 1 FROM icm_sessions) AND NOT EXISTS(SELECT 1 FROM icm_activity) AND NOT EXISTS(SELECT 1 FROM icm_staff)
 RETURNING id), placed AS (
 INSERT INTO icm_orders(id,created_at,updated_at,status,details) SELECT x.id,x.created_at,x.updated_at,x.status,x.details FROM jsonb_populate_recordset(null::icm_orders,${JSON.stringify(data.orders)}::jsonb) x WHERE EXISTS(SELECT 1 FROM restored) RETURNING id),
 events AS (INSERT INTO icm_activity(actor,action,created_at) SELECT x.actor,x.action,x.created_at FROM jsonb_populate_recordset(null::icm_activity,${JSON.stringify(data.activity)}::jsonb) x WHERE EXISTS(SELECT 1 FROM restored) RETURNING id)
 SELECT (SELECT count(*) FROM restored)::int AS ok,(SELECT count(*) FROM placed)::int AS orders,(SELECT count(*) FROM events)::int AS events`
 if(!result.ok)throw Error('Target is not empty. Use a fresh database with schema.sql applied.')
 return result
}
if(process.argv[1]?.endsWith('/restore-archive.mjs')){
 if(!process.env.RECOVERY_DATABASE_URL||!process.argv[2])throw Error('Set RECOVERY_DATABASE_URL and give the private JSON path.')
 const data=JSON.parse(fs.readFileSync(process.argv[2],'utf8'))
 console.log(await restoreEmpty(neon(process.env.RECOVERY_DATABASE_URL),data))
}
