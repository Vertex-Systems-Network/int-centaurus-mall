import {sign,equal} from './vault.mjs'
import {markets} from './shared.mjs'
import {log} from './sessions.mjs'
const reply=(body,status=200)=>Response.json(body,{status,headers:{'Cache-Control':'no-store'}})
export async function receipt(env,id){
 const until=Date.now()+90*86400000
 return id+'.'+until+'.'+await sign(env.ADMIN_KEY,'service:'+id+':'+until)
}
export async function service(req,env,sql){
 if(req.method!=='POST'||req.headers.get('origin')!==new URL(req.url).origin||!req.headers.get('content-type')?.startsWith('application/json'))return reply({},403)
 const input=await req.json().catch(()=>null)
 const [id,until,sig]=String(input?.token||'').split('.')
 if(!/^[0-9a-f-]{36}$/i.test(id)||!/^\d{13}$/.test(until)||Number(until)<Date.now()||!equal(sig,await sign(env.ADMIN_KEY,'service:'+id+':'+until)))return reply({error:'Invalid or expired receipt'},403)
 const [row]=await sql`SELECT status,details FROM icm_orders WHERE id::text=${id}`
 if(!row)return reply({},404)
 const d=row.details
 const target=(['Confirmed','Pending'].includes(row.status)&&!d.shippo&&!d.labelPending&&!d.lines.some(l=>l.shipped))?'Cancelled':row.status==='Delivered'?'Returned':''
 let state=d.service?.state||''
 if(input.submit){
 if(!target||state||typeof input.reason!=='string'||!input.reason.trim()||input.reason.length>500)return reply({error:'Check reason or refresh order status'},409)
 const ticket={target,reason:input.reason.trim(),at:new Date().toISOString(),state:'Requested'}
 const [saved]=await sql`UPDATE icm_orders SET details=details||${JSON.stringify({service:ticket})}::jsonb,updated_at=now() WHERE id::text=${id} AND details=${JSON.stringify(d)}::jsonb AND status=${row.status} RETURNING id`
 if(!saved)return reply({error:'Refresh order status'},409)
 state=ticket.state
 }
 return reply({status:row.status,state,target:d.service?.target||target,tracking:d.tracking||'',carrier:d.carrier||''})
}
export async function desk(req,sql,user){
 if(req.method==='GET'){
 const m=new URL(req.url).searchParams.get('market')
 if(!Object.hasOwn(markets,m))return reply({},400)
 const [cfg]=await sql`SELECT config#>>'{_connections,analytics,enabled}'='true' AS reports FROM icm_catalog WHERE id=1`
 const params=new URL(req.url).searchParams
 if(params.has('analysis')){
 const type=params.get('analysis')
 if(!['segments','reports'].includes(type)||type==='reports'&&!cfg.reports)return reply({},403)
 const [c]=await sql`SELECT config->'ops' AS ops FROM icm_catalog WHERE id=1`
 const rule=c.ops?.[type]?.find(r=>r.enabled&&r.market===m&&r.name===params.get('name'))
 if(!rule)return reply({},404)
 const group=type==='segments'?'email':rule.group,offset=Number(params.get('offset')||0)
 if(!Number.isSafeInteger(offset)||offset<0)return reply({},400)
 const rows=await sql`WITH source AS (
 SELECT CASE ${group}::text WHEN 'date' THEN to_char(created_at AT TIME ZONE 'UTC','YYYY-MM-DD')
 WHEN 'email' THEN lower(details#>>'{buyer,email}') WHEN 'city' THEN details#>>'{buyer,city}'
 WHEN 'company' THEN details->>'company' WHEN 'campaign' THEN details->>'campaign'
 WHEN 'source' THEN CASE WHEN details ? 'pos' THEN 'POS' WHEN details ? 'company' THEN 'Wholesale' WHEN (details->>'manual')::boolean THEN 'Manual' WHEN details ? 'payment' THEN 'Card' ELSE 'COD' END
 ELSE status END AS bucket,(details->>'total')::numeric AS amount
 FROM icm_orders WHERE details->>'market'=${m} AND status NOT IN ('Cancelled','Returned')
 AND (${group}::text<>'email' OR NOT(details ? 'pos'))
 AND (${rule.days}::numeric=0 OR created_at>=now()-least(${rule.days}::numeric,100000)*interval '1 day'))
 SELECT coalesce(nullif(bucket,''),'Unassigned') AS label,count(*)::int AS count,sum(amount)::text AS value,count(*) OVER()::int AS matches FROM source GROUP BY 1
 HAVING count(*)>=${rule.orders} AND sum(amount)>=${rule.min} ORDER BY sum(amount) DESC,1 LIMIT 500 OFFSET ${offset}`
 return reply({rows})
 }
 const queue=await sql`SELECT id,status,created_at,details FROM icm_orders WHERE details->>'market'=${m} AND (details#>>'{service,state}'='Requested' OR details#>>'{service,state}'='Approved' OR (jsonb_array_length(coalesce(details->'flags','[]'))>0 AND details->>'reviewed' IS NULL) OR details->'work' @> '[{"done":false}]'::jsonb) ORDER BY created_at LIMIT 250`
 const simplify=({id,status,created_at,details:d})=>({id,status,created_at,total:d.total,buyer:d.buyer,company:d.company,source:d.pos?'POS':d.manual?'Manual':d.payment?'Card':'COD',campaign:d.campaign,radar:d.radar,flags:d.flags||[],work:d.work||[],service:d.service,reviewed:d.reviewed})
 return reply({reports:!!cfg?.reports,queue:queue.map(simplify),rows:[],more:false})
 }
 if(req.method!=='POST')return reply({},405)
 const {id,mode,index,at}=await req.json()
 const [order]=await sql`SELECT details,status FROM icm_orders WHERE id::text=${String(id)}`
 if(!order)return reply({},404)
 const d=order.details,old=JSON.stringify(d)
 if(mode==='review')d.reviewed=new Date().toISOString()
 else if(mode==='done'&&Number.isInteger(index)&&d.work?.[index]?.at===at&&at)d.work[index].done=true
 else if(['Approved','Declined'].includes(mode)&&d.service?.state==='Requested')d.service.state=mode
 else return reply({error:'Refresh this request'},409)
 d.history=[...d.history||[],{status:'Operations · '+mode,at:new Date().toISOString()}]
 const [saved]=await sql`UPDATE icm_orders SET details=${JSON.stringify(d)}::jsonb,updated_at=now() WHERE id::text=${id} AND details=${old}::jsonb AND status=${order.status} RETURNING id`
 if(!saved)return reply({error:'Order changed. Refresh and retry.'},409)
 await log(sql,user,'Operations · '+mode+' · '+id.slice(0,8))
 return reply({ok:true})
}
