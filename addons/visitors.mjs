import {sign} from '../vault.mjs'
const reply=(body,status=200)=>Response.json(body,{status,headers:{'Cache-Control':'no-store'}})
const prefix='traffic/'
const uuid=x=>typeof x==='string'&&/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/.test(x)
export async function record(req,env,sql,markets){
 const kv=env.ICM_VAULT
 if(!kv||req.headers.get('sec-fetch-site')!=='same-origin'||req.headers.get('sec-gpc')==='1')return reply({},403)
 const size=Number(req.headers.get('content-length'))
 if(size>800||!size)return reply({},413)
 const d=await req.json().catch(()=>null)
 if(d?.consent!==true||!uuid(d.user)||!uuid(d.session)||!Object.hasOwn(markets,d.market)||!['Mobile','Desktop'].includes(d.device)||!['Direct','Social','Search','Referral','Campaign'].includes(d.source))return reply({},400)
 const [row]=await sql`SELECT config#>'{_connections,visitors}' as plugin FROM icm_catalog WHERE id=1`
 if(!row?.plugin?.enabled)return reply({},404)
 if(!['page_view','view_item','add_to_cart','begin_checkout','purchase',...row.plugin.events||[]].includes(d.event))return reply({},400)
 const hash=async id=>(await sign(env.ADMIN_KEY,'traffic/'+id)).slice(0,20)
 const at=Date.now()
 const metadata={at,country:Object.hasOwn(markets,req.cf?.country)?req.cf.country:'Other',user:await hash(d.user),session:await hash(d.session),event:d.event,market:d.market,device:d.device,source:d.source}
 await kv.put(prefix+(9999999999999-at)+'/'+crypto.randomUUID(),'1',{metadata,expirationTtl:2592000})
 return reply({ok:true})
}
export async function visits(env){
 if(!env.links.visitors?.enabled||!env.ICM_VAULT)return reply({},404)
 const list=await env.ICM_VAULT.list({prefix,limit:1000})
 return reply({reports:(env.links.community||[]).filter(p=>p.enabled&&p.installed).map(p=>p.installed),rows:list.keys.map(x=>x.metadata).filter(Boolean),more:!list.list_complete})
}
