import {legacy} from './world.mjs'
import {deliveryConfig,delivery} from './workspace.mjs'
import {publishing} from './publishing.mjs'
import {unseal} from './vault.mjs'
import {marketing,offers} from './marketing.mjs'
import {policies,bundleSaving,signals,screenOrder} from './operations.mjs'
import {business,taxes,reward,eligible,costed} from './business.mjs'
import {advancedConfig,move} from './advanced.mjs'
import {design} from './design.mjs'
import {markets,digits} from './shared.mjs'
export const stages={Pending:['Confirmed','Cancelled'],Confirmed:['Shipped','Cancelled'],Shipped:['Delivered','Returned'],Delivered:['Returned'],Cancelled:[],Returned:[]}
export function settings(a={}){
 const out=advancedConfig(a);out.ops=policies(a.ops);out.business=business(a.business)
 const views=a.views??[]
 if(!Array.isArray(views)||views.length>60)throw Error('Maximum 60 saved views')
 out.views=views.map(v=>{
 const {name,scope,market,status,q,level,size,columns,sort}=v
 if(typeof name!=='string'||!name.trim()||name.length>60||!['Products','Inventory'].includes(scope)||!Object.hasOwn(markets,market)||!['','Draft','Active','Archived'].includes(status)||typeof q!=='string'||q.length>200||!['All','Low stock','Sold out','In stock'].includes(level)||![10,25,50,100].includes(size)||!Array.isArray(columns)||columns.some(c=>!['Status','Price','Stock','Category'].includes(c))||!['Default','Title','Stock ↑','Stock ↓','Price ↑','Price ↓'].includes(sort))throw Error('Invalid catalogue view')
 return {...(v.category?{category:String(v.category).slice(0,200)}:{}),name:name.trim(),scope,market,status,q,level,size,columns:[...new Set(columns)],sort}
 })
 for(const k of ['theme','themeDraft','previousTheme'])if(a[k]!=null)out[k]=design(a[k],k==='theme')
 for(const k of ['name','logo','mark','email','headline','arabicHeadline','driveClient','facebook','instagram','tiktok','youtube','privacy','shippingPolicy','returns','accent']){
 const v=String(a[k]??'').trim()
 if(v.length> (['logo','mark'].includes(k)?1500:400))throw Error('Field too long: '+k)
 if(v&&['logo','mark','facebook','instagram','tiktok','youtube','privacy','shippingPolicy','returns'].includes(k)){
 const u=new URL(v)
 if(u.protocol!=='https:'||u.username||u.password)throw Error('Use HTTPS URLs only')
 }
 if(k==='driveClient'&&v&&!/^[\w.-]+\.apps\.googleusercontent\.com$/.test(v))throw Error('Invalid Google client ID')
 if(k==='email'&&v&&!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v))throw Error('Invalid email')
 if(k==='accent'&&v&&!/^#[a-f0-9]{6}$/i.test(v))throw Error('Invalid colour')
 out[k]=v
 }
 out.name=out.name||'My store'
 out.defaultMarket=Object.hasOwn(markets,a.defaultMarket)?a.defaultMarket:'AE'
 out.activeMarkets=a.activeMarkets??(legacy.includes(out.defaultMarket)?[...legacy]:[out.defaultMarket])
 if(!Array.isArray(out.activeMarkets)||out.activeMarkets.length>Object.keys(markets).length||new Set(out.activeMarkets).size!==out.activeMarkets.length||out.activeMarkets.some(m=>typeof m!=='string'||!Object.hasOwn(markets,m))||!out.activeMarkets.includes(out.defaultMarket))throw Error('Keep at least one active currency and choose an active default.')
 out.media=a.media??[]
 if(!Array.isArray(out.media)||out.media.length>500||out.media.some(u=>typeof u!=='string'||u.length>1500||!/^https:\/\//i.test(u)||new URL(u).protocol!=='https:'))throw Error('Use up to 500 HTTPS media links.')
 out.mediaMeta={}
 for(const u of out.media){
 const v=a.mediaMeta?.[u]
 if(!v)continue
 if(typeof v.name!=='string'||!v.name.trim()||v.name.length>120||v.bytes!=null&&(!Number.isInteger(v.bytes)||v.bytes<0||v.bytes>5000000))throw Error('Invalid media details')
 out.mediaMeta[u]={name:v.name.trim(),bytes:v.bytes??null}
 for(const [field,max] of [['alt',160],['arAlt',160],['caption',250],['folder',60]])if(v[field]!=null){
 if(typeof v[field]!=='string'||v[field].length>max)throw Error('Invalid media '+field)
 out.mediaMeta[u][field]=v[field].trim()
 }
 }
 out.shipping={}
 for(const [k,x] of Object.entries(a.shipping||{})){
 if(!Object.hasOwn(markets,k)||!Number.isFinite(x)||x<0||x>99999||+x.toFixed(digits(k))!==x)throw Error('Check shipping fee for '+k)
 out.shipping[k]=x
 }
 if(Object.keys(out.shipping).length&&(!out.email||!out.privacy||!out.returns||!out.shippingPolicy))throw Error('Add a contact email and policy links before opening checkout.')
 out.campaigns=(a.campaigns||[]).map(x=>{
 if(!/^[a-z0-9_-]{2,60}$/.test(x.slug)||typeof x.name!=='string'||!x.name.trim()||x.name.length>100||typeof x.source!=='string'||!x.source.trim()||x.source.length>60||!Object.hasOwn(markets,x.market))throw Error('Check campaign name, link, source and market.')
 return {name:x.name.trim(),slug:x.slug,source:x.source.trim(),market:x.market,enabled:!!x.enabled}
 })
 if(new Set(out.campaigns.map(c=>c.slug)).size!==out.campaigns.length||out.campaigns.length>200)throw Error('Use unique campaign identifiers, up to 200.')
 out.deals=(a.deals||[]).map(d=>{
 let code=String(d.code).trim().toUpperCase()
 if(!/^[A-Z0-9_-]{2,32}$/.test(code)||!Object.hasOwn(markets,d.market)||!['Percent','Fixed','Shipping','BuyGet'].includes(d.type)||!Number.isFinite(d.value)||d.value<0||d.value>999999||d.type!=='Shipping'&&!d.value||d.type==='Percent'&&d.value>100||!Number.isFinite(d.min)||d.min<0||d.expiry&&!/^\d{4}-\d\d-\d\d$/.test(d.expiry))throw Error('Check discount '+code)
 const start=d.start??'',expiry=d.expiry??'',skus=d.skus??[],minQty=d.minQty??1
 for(const date of [start,expiry])if(typeof date!=='string'||date&&(!/^\d{4}-\d{2}-\d{2}$/.test(date)||!Number.isFinite(Date.parse(date))||new Date(date).toISOString().slice(0,10)!==date))throw Error('Check discount dates · '+code)
 if(start&&expiry&&start>expiry)throw Error('Start date must be before expiry · '+code)
 if(!Number.isInteger(minQty)||minQty<1||minQty>5940)throw Error('Check minimum quantity · '+code)
 if(!Array.isArray(skus)||skus.length>2000||skus.some(s=>typeof s!=='string'||!/^[a-z0-9][a-z0-9._-]{0,63}$/i.test(s)))throw Error('Invalid discount SKUs')
 const limit=d.limit||0,buy=d.buy??1,free=d.free??1
 if(![limit,buy,free].every(Number.isSafeInteger)||limit<0||buy<1||free<1||buy+free>5940)throw Error('Check coupon limits and quantities')
 if(d.credit&&(d.automatic||d.type!=='Fixed'||d.min||d.skus?.length||limit||d.value!==Number(d.value.toFixed(digits(d.market)))))throw Error('Credit codes must use a fixed market amount without restrictions')
 return {credit:!!d.credit,limit,buy,free,code,automatic:!!d.automatic,type:d.type,market:d.market,min:d.min,value:d.value,start,expiry,skus:[...new Set(skus)],minQty,enabled:!!d.enabled}
 })
 if(new Set(out.deals.map(d=>d.code+'-'+d.market)).size!==out.deals.length)throw Error('Duplicate code for this market')
 out.deliveryRules=deliveryConfig(a.deliveryRules)
 out.publishing=publishing(a.publishing)
 out.marketing=marketing(a.marketing,out.deals)
 return out
}
export function quote(input,items,config,desk=false){
 const m=input.market
 if(markets[m]==='XXX'||!Object.hasOwn(markets,m)||!config.activeMarkets.includes(m)||(!(desk&&input.pos)&&!Object.hasOwn(config.shipping,m)))throw Error('Checkout is closed for this market.')
 const round=x=>Number(x.toFixed(digits(m)))
 if(!Array.isArray(input.lines)||input.lines.length<1||input.lines.length>60)throw Error('Check your bag.')
 const lines=input.lines.map(([sku,n])=>{
 let row=items.find(p=>p.sku===sku&&p.status==='Active'),p=row?.prices[m]
 if(!p||!Number.isInteger(n)||n<1||n>99||n>p.stock)throw Error('Stock changed. Refresh the page.')
 move(p,-n,'Checkout')
 return {sku,title:row.title,variant:row.variant,n,price:p.sale??p.price}
 })
 const zone=delivery(config,input,items,lines)
 const subtotal=round(lines.reduce((s,x)=>s+x.price*x.n,0)),shipping=(desk&&input.pos||config.marketing?.[m]?.threshold>0&&subtotal>=config.marketing[m].threshold)?0:zone?.fee??config.shipping[m];let code=String(input.code||'').trim().toUpperCase()
 let discount=0
 const today=new Date().toISOString().slice(0,10)
 const manual=!!code
 let matched=false,shippingDeal='',shippingOff=0
 const combine=config.ops?.combineShipping
 const pack=bundleSaving({lines,market:m},config)
 if(desk&&input.company){
 const a=config.ops.accounts.find(x=>x.market===m&&x.enabled&&x.name===input.company)
 if(!a||a.email!==input.buyer?.email?.trim().toLowerCase()||lines.some(l=>a.skus.length&&!a.skus.includes(l.sku))||lines.reduce((s,l)=>s+l.n,0)<a.units||manual)throw Error('Check company, contact, eligible products and minimum. Remove discount codes.')
 discount=round(subtotal*a.percent/100)
 return taxes({market:m,lines,subtotal,shipping,code:'',discount,company:a.name,total:round(subtotal+shipping-discount)},config)
 }
 if(manual&&code.includes(',')){
 const codes=code.split(',').map(x=>x.trim())
 if(!config.ops?.stack||new Set(codes).size!==codes.length||codes.length>10||codes.some(x=>!x))throw Error('Use distinct codes and enable combinations first.')
 const applied=[],remaining=lines.map(l=>round(l.price*l.n))
 for(const key of codes){
 const d=config.deals.find(x=>x.code===key&&x.market===m&&x.enabled&&!x.automatic)
 if(!d||d.credit||d.min>subtotal||d.start&&d.start>today||d.expiry&&d.expiry<today)throw Error('Unavailable or incompatible code')
 const indices=lines.map((l,i)=>i).filter(i=>!d.skus?.length||d.skus.includes(lines[i].sku))
 const selected=indices.map(i=>lines[i])
 const units=selected.reduce((s,l)=>s+l.n,0)
 if(units<(d.minQty||1)||d.type==='BuyGet'&&units<d.buy+d.free)throw Error('Check minimum units')
 const basis=round(indices.reduce((s,i)=>s+remaining[i],0))
 let amount=0
 if(d.type==='Shipping'){
 if(shippingDeal)throw Error('One delivery discount per order')
 shippingDeal=key;shippingOff=amount=shipping
 }else{
 amount=Math.min(basis,round(d.type==='BuyGet'?reward(selected,d.buy,d.free):d.type==='Percent'?basis*d.value/100:d.value))
 let rest=amount
 for(const i of indices){const take=Math.min(rest,remaining[i]);remaining[i]=round(remaining[i]-take);rest=round(rest-take)}
 }
 if(amount<=0)throw Error('No remaining eligible balance for '+key)
 discount=round(discount+amount);applied.push({code:key,amount})
 }
 return taxes({market:m,lines,subtotal,shipping,code:codes.join(','),applied,discount,bundle:'',shippingDeal,shippingOff,total:round(subtotal+shipping-discount)},config)
 }
 for(const d of config.deals){
 if(!d.enabled||d.market!==m)continue
 const extra=combine&&d.type==='Shipping'&&d.automatic&&!d.limit
 if(!extra&&(manual?d.automatic||d.code!==code:!d.automatic))continue
 if(d.min>subtotal||d.start&&d.start>today||d.expiry&&d.expiry<today)continue
 const eligible=d.skus?.length?lines.filter(l=>d.skus.includes(l.sku)):lines
 if(eligible.reduce((n,l)=>n+l.n,0)<(d.minQty??1))continue
 const basis=round(eligible.reduce((sum,l)=>sum+l.price*l.n,0))
 if(d.type==='BuyGet'&&eligible.reduce((s,l)=>s+l.n,0)<d.buy+d.free)continue
 const value=round(d.type==='BuyGet'?reward(eligible,d.buy,d.free):d.type==='Shipping'?shipping:d.type==='Percent'?basis*d.value/100:Math.min(d.value,basis))
 if(extra){if(value>shippingOff){shippingOff=value;shippingDeal=d.code}continue}
 matched=true
 if(value>discount){discount=value;code=d.code}
 }
 if(manual&&!matched)throw Error('Code unavailable for this order.')
 let bundle=''
 if(!manual&&pack.best>discount){bundle=pack.name;discount=pack.best;code=''}
 const primary=config.deals.find(d=>d.market===m&&d.code===code)
 if(primary?.credit||primary?.type==='Shipping'){shippingOff=0;shippingDeal=''}
 discount=round(discount+shippingOff)
 return taxes({market:m,lines,subtotal,shipping,code,discount,bundle,shippingDeal,shippingOff,applied:null,total:round(subtotal+shipping-discount)},config)
}
export async function orders(request,sql,action,env){
 const lookup=code=>env?.ICM_VAULT?unseal(env,'offer/'+code):null
 const result=(body,status=200)=>Response.json(body,{status,headers:{'Cache-Control':'no-store'}})
 let input
 if(request.method==='POST'){
 const raw=await request.text()
 if(raw.length>16000)return result({},413)
 try{input=JSON.parse(raw);if(!input||typeof input!=='object')throw Error()}catch{return result({},400)}
 }
 if(action==='orders'&&(request.method==='GET'||input?.action==='search')){
 const params=input?new URLSearchParams(input):new URL(request.url).searchParams
 const segment=params.get('segment')||''
 const start=Number(params.get('offset')||0)
 if(!Number.isSafeInteger(start)||start<0)return result({},400)
 const view=params.get('view'),q=(params.get('q')||'').trim(),status=params.get('status')||'',market=params.get('market')||'',email=params.get('email')||''
 if(q.length>300||email.length>300||status&&!Object.hasOwn(stages,status)||market&&!Object.hasOwn(markets,market))return result({},400)
 const from=params.get('from')||'',to=params.get('to')||''
 if([from,to].some(x=>x&&(!/^\d{4}-\d\d-\d\d$/.test(x)||!Number.isFinite(Date.parse(x))||new Date(x).toISOString().slice(0,10)!==x||x.startsWith('0000')))||from&&to&&from>to)return result({error:'Invalid date range'},400)
 const [features]=['business','summary'].includes(view)?await sql`SELECT config#>>'{_connections,analytics,enabled}'='true' AS analytics,config#>>'{_connections,visitors,enabled}'='true' AS visitors FROM icm_catalog WHERE id=1`:[]
 if(view==='business'){
 if(!features?.analytics)return result({},403)
 const resultRows=await sql`WITH delivered AS (SELECT details AS d,created_at FROM icm_orders WHERE status='Delivered')
 SELECT d->>'market' AS market, to_char(created_at,'YYYY-MM') AS period, count(*)::int AS orders,
 sum((d->>'total')::numeric) AS sales,sum(coalesce((d->>'vat')::numeric,0)) AS tax,
 sum((d->>'shipping')::numeric) AS shipping,sum((SELECT sum((x->>'cost')::numeric*(x->>'n')::int) FROM jsonb_array_elements(d->'lines') x)) AS cost,
 count(*) FILTER(WHERE EXISTS(SELECT 1 FROM jsonb_array_elements(d->'lines') x WHERE x->>'cost' IS NULL OR x ? 'returned'))::int AS incomplete
 FROM delivered GROUP BY 1,2 ORDER BY 2 DESC,1`
 const rewards=await sql`SELECT lower(details#>>'{buyer,email}') AS email,details->>'market' AS market,sum((details->>'points')::int)::int AS points FROM icm_orders WHERE status='Delivered' AND NOT EXISTS(SELECT 1 FROM jsonb_array_elements(details->'lines') x WHERE x ? 'returned') GROUP BY 1,2 HAVING sum((details->>'points')::int)>0 ORDER BY 3 DESC LIMIT 1000`
 const spent=await sql`SELECT details->>'market' AS market,details->>'code' AS code,sum((details->>'discount')::numeric) AS used FROM icm_orders WHERE status<>'Cancelled' AND details->>'code'<>'' GROUP BY 1,2`
 return result({resultRows,rewards,spent})
 }
 if(view==='summary'){
 const totals=await sql`SELECT details->>'market' AS market,status,count(*)::int AS n,sum((details->>'total')::numeric)::text AS amount FROM icm_orders GROUP BY 1,2 ORDER BY 1,2`
 const recent=await sql`SELECT id,created_at,status,details FROM icm_orders ORDER BY created_at DESC,id LIMIT 5`
 const coupons=await sql`SELECT details->>'market' AS market,part->>'code' AS code,count(*)::int AS uses,sum((part->>'amount')::numeric)::text AS discount,sum((details->>'total')::numeric)::text AS value FROM icm_orders CROSS JOIN LATERAL jsonb_array_elements(CASE WHEN jsonb_typeof(details->'applied')='array' THEN details->'applied' ELSE jsonb_build_array(jsonb_build_object('code',details->>'code','amount',details->>'discount')) END) part WHERE status NOT IN ('Cancelled','Returned') AND coalesce(part->>'code','')<>'' GROUP BY 1,2 ORDER BY 3 DESC,1,2`
 const campaigns=!features?.analytics?[]:await sql`SELECT details->>'campaign' AS slug,details->>'market' AS market,count(*)::int AS n,sum((details->>'total')::numeric)::text AS amount FROM icm_orders WHERE status NOT IN ('Cancelled','Returned') AND details->>'campaign'<>'' GROUP BY 1,2`
 return result({totals,recent,coupons,campaigns,features})
 }
 if(view==='Customers'){
 const rows=await sql`WITH links AS (
 SELECT lower(p->>'email') AS canonical,lower(v) AS alias FROM icm_catalog CROSS JOIN LATERAL jsonb_array_elements(coalesce(config->'profiles','[]'::jsonb)) p CROSS JOIN LATERAL jsonb_array_elements_text(p->'linked') v WHERE id=1
 ), buyers AS (
 SELECT coalesce(links.canonical,lower(details#>>'{buyer,email}')) AS email,details->'buyer' AS buyer,created_at,id FROM icm_orders LEFT JOIN links ON links.alias=lower(details#>>'{buyer,email}') WHERE NOT(details ? 'pos') AND (${market}::text='' OR details->>'market'=${market})
 ), contacts AS (
 SELECT lower(p->>'email') AS email,jsonb_build_object('email',lower(p->>'email'),'name',p->>'name','city',p->>'city','address',p->>'address','phone',p->>'phone') AS buyer
 FROM icm_catalog CROSS JOIN LATERAL jsonb_array_elements(coalesce(config->'profiles','[]'::jsonb)) p
 WHERE id=1 AND p->>'name'<>'' AND (${market}::text='' OR p->>'market'=${market})
 ), history AS (
 SELECT email,(jsonb_agg(buyer ORDER BY created_at DESC,id)->0) AS buyer,count(*)::int AS n,max(created_at) AS last_order,bool_or(strpos(lower(buyer::text),lower(${q}::text))>0) AS matched FROM buyers GROUP BY email
 ), grouped AS (
 SELECT coalesce(c.email,h.email) AS email,coalesce(c.buyer,h.buyer) AS buyer,coalesce(h.n,0) AS n,h.last_order
 FROM contacts c FULL JOIN history h ON h.email=c.email WHERE h.matched OR strpos(lower(c.buyer::text),lower(${q}::text))>0)
 SELECT *,count(*) OVER()::int AS matches FROM grouped WHERE (NULLIF(${from},'')::date IS NULL OR last_order>=NULLIF(${from},'')::date) AND (NULLIF(${to},'')::date IS NULL OR last_order<NULLIF(${to},'')::date+1) AND (${segment}::text='' OR (${segment}='none' AND n=0) OR (${segment}='recent' AND last_order>=now()-interval '30 days') OR (${segment}='lapsed' AND last_order<now()-interval '90 days') OR (${segment}='loyal' AND n>1 AND last_order>=now()-interval '30 days') OR (${segment}='repeat' AND n>1) OR (${segment}='first' AND n=1) OR (${segment}='due' AND last_order<=now()-make_interval(days=>coalesce((SELECT (config->>'followDays')::int FROM icm_catalog WHERE id=1),30))) OR (${segment}='vip' AND n>=5)) ORDER BY last_order DESC,email LIMIT 50 OFFSET ${start}`
 return result(rows)
 }
 const payFilter=params.get('payment')||'',trackingFilter=params.get('tracking')||''
 if(view==='Orders')return result(await sql`SELECT id,created_at,status,details,count(*) OVER()::int AS matches FROM icm_orders
 WHERE (${market}::text='' OR details->>'market'=${market}) AND (${status}::text='' OR status=${status})
 AND (NULLIF(${from},'')::date IS NULL OR created_at>=NULLIF(${from},'')::date) AND (NULLIF(${to},'')::date IS NULL OR created_at<NULLIF(${to},'')::date+1) AND (${payFilter}::text='' OR (${payFilter}='cod' AND details->>'payment' IS NULL AND details->>'pos' IS NULL) OR (${payFilter}='pos' AND details->>'pos' IS NOT NULL) OR (${payFilter} IN ('paid','pending') AND details#>>'{payment,state}'=${payFilter}) OR (${payFilter}='refund' AND details->>'refund' IS NOT NULL))
 AND (${trackingFilter}::text='' OR CASE WHEN coalesce(trim(details->>'tracking'),'')='' THEN 'no' ELSE 'yes' END=${trackingFilter})
 AND (${email}::text='' OR lower(details#>>'{buyer,email}')=lower(${email}) OR lower(details#>>'{buyer,email}') IN (SELECT lower(v) FROM icm_catalog CROSS JOIN LATERAL jsonb_array_elements(config->'profiles') p CROSS JOIN LATERAL jsonb_array_elements_text(p->'linked') v WHERE lower(p->>'email')=lower(${email})))
 AND strpos(lower(id::text||' '||details::text),lower(${q}::text))>0 ORDER BY created_at DESC,id LIMIT 50 OFFSET ${start}`)
 return result(await sql`SELECT id,created_at,status,details FROM icm_orders ORDER BY created_at DESC,id LIMIT 100 OFFSET ${start}`)
 }
 if(request.method!=='POST')return result({},405)
 const [state]=await sql`SELECT rev,items,config FROM icm_catalog WHERE id=1`
 const {rev,items}=state
 const stale=()=>result({error:'Data changed. Refresh and retry.'},409)
 if(action==='orders'||action==='expire'){
 const [old]=await sql`SELECT status,details FROM icm_orders WHERE id::text=${input.id}`
 if(!old)return stale()
 const details=old.details
 if(action==='expire'&&details.payment?.state!=='pending')return stale()
 if(details.payment?.terminal&&details.payment.state==='pending'&&action!=='expire')return stale()
 if(details.payment&&action!=='expire'&&(details.payment.state!=='paid'||['refund','reprice','amend'].includes(input.action)))return result({error:'Review online payment in Integrations.'},409)
 if((details.labelPending||details.filing||details.shippo)&&['reprice','amend','address'].includes(input.action))return result({error:'Review shipping label or submitted invoice first'},409)
 if(details.service?.state==='Approved'&&details.service.target==='Cancelled'&&(input.status==='Shipped'||input.action==='ship'))return result({error:'Resolve the approved cancellation first.'},409)
 if(['ship','receive'].includes(input.action)){
 const shipping=input.action==='ship'
 if(old.status!==(shipping?'Confirmed':'Delivered')||input.version!==(details.version||0))return stale()
 const i=input.index,n=input.units,line=details.lines[i]
 if(!Number.isInteger(i)||!line||!Number.isSafeInteger(n)||n<=0||typeof input.ref!=='string'||!input.ref.trim()||input.ref.length>120)return result({error:'Check units and reference'},400)
 const beforeLineUpdate=JSON.stringify(details)
 const key=shipping?'shipped':'returned'
 if((line[key]||0)+n>line.n)return result({error:'Too many units'},400)
 line[key]=(line[key]||0)+n
 if(!shipping){
 const a=items.find(p=>p.sku===line.sku)?.prices[details.market]
 if(!a||a.stock+n>9999999)return result({error:'Check return stock'},400)
 move(a,n,'Return · '+input.id.slice(0,8))
 }
 const status=details.lines.every(l=>l[key]===l.n)?shipping?'Shipped':'Returned':old.status
 const history=[...details.history||[],{status:key+' · '+line.sku+' × '+n+' · '+input.ref,at:new Date().toISOString()}]
 const next={...details,history,version:input.version+1}
 if(status!==old.status)next.work=signals(details,status,state.config)
 if(shipping&&details.service?.state==='Requested')next.service={...details.service,state:'Declined'}
 if(status==='Returned'&&details.service?.target===status)next.service={...details.service,state:'Completed'}
 const change=await sql`WITH locked AS (SELECT id FROM icm_catalog WHERE id=1 AND rev=${rev} FOR UPDATE),
 changed AS (UPDATE icm_orders SET details=${JSON.stringify(next)}::jsonb,status=${status},updated_at=now() WHERE id::text=${input.id} AND status=${old.status} AND details=${beforeLineUpdate}::jsonb AND coalesce((details->>'version')::int,0)=${input.version} AND EXISTS(SELECT 1 FROM locked) RETURNING id)
 UPDATE icm_catalog SET rev=rev+1,items=${JSON.stringify(items)}::jsonb,updated_at=now() WHERE id=1 AND EXISTS(SELECT 1 FROM changed) RETURNING rev`
 return change.length?result({details:next,status}):stale()
 }
 if(details.lines.some(l=>l.shipped)&&(input.status==='Cancelled'||['reprice','amend','address'].includes(input.action)))return result({error:'Shipment already started'},409)
 if(['reprice','amend'].includes(input.action)){
 if(details.company||details.pos)return result({error:'Return and reissue counter or company sales.'},409)
 if(!['Pending','Confirmed'].includes(old.status)||input.version!==(details.version||0))return stale()
 const original=new Map()
 for(const line of details.lines){
 const a=items.find(r=>r.sku===line.sku)?.prices[details.market]
 if(!a)return result({error:'Restore the original SKU first.'},409)
 if(!original.has(a))original.set(a,a.stock)
 a.stock+=line.n
 }
 let updated
 const temporary=structuredClone(items)
 try{updated=quote({market:details.market,buyer:details.buyer,lines:input.lines,code:input.code},temporary,await offers(sql,settings(await eligible(sql,state,details.market,input.id)),{...input,market:details.market,buyer:details.buyer},input.id,lookup))}
 catch(err){return result({error:err.message},400)}
 if(input.action==='reprice')return result(updated)
 if(JSON.stringify(input.preview)!==JSON.stringify(updated))return stale()
 for(let i=0;i<items.length;i++){
 const a=items[i].prices[details.market]
 if(!a)continue
 const target=temporary[i].prices[details.market].stock
 if(target>9999999)return result({error:'Stock limit exceeded'},409)
 if(original.has(a))a.stock=original.get(a)
 if(target!==a.stock)move(a,target-a.stock,'Order edit · '+input.id.slice(0,8))
 }
 const history=[...details.history||[],{status:'Items updated · '+details.total+' → '+updated.total,at:new Date().toISOString()}]
 const next={...details,...costed(updated,items,state.config||{}),history,version:input.version+1}
 const saved=await sql`WITH locked AS (SELECT id FROM icm_catalog WHERE id=1 AND rev=${rev} FOR UPDATE),
 changed AS (UPDATE icm_orders SET details=${JSON.stringify(next)}::jsonb,updated_at=now() WHERE id::text=${input.id} AND status=${old.status} AND details=${JSON.stringify(details)}::jsonb AND EXISTS(SELECT 1 FROM locked) RETURNING id)
 UPDATE icm_catalog SET rev=rev+1,items=${JSON.stringify(items)}::jsonb,updated_at=now() WHERE id=1 AND EXISTS(SELECT 1 FROM changed) RETURNING rev`
 return saved.length?result({details:next}):stale()
 }
 if(input.action==='address'){
 if(!['Pending','Confirmed'].includes(old.status)||input.version!==(details.version||0))return stale()
 const buyer={...details.buyer}
 for(const k of ['name','phone','city','address']){
 const value=input.buyer?.[k]
 if(typeof value!=='string'||value.trim().length<2||value.length>300||k==='phone'&&!/^\+?[0-9 -]{7,21}$/.test(value.trim()))return result({error:'Check '+k},400)
 buyer[k]=value.trim()
 }
 if(buyer.city!==details.buyer.city&&state.config?.deliveryRules?.some(r=>r.market===details.market&&r.city))return result({error:'Review city-based delivery charges before changing the city.'},409)
 const next={...details,buyer,version:input.version+1,history:[...details.history||[],{status:'Delivery details updated',at:new Date().toISOString()}]}
 const saved=await sql`UPDATE icm_orders SET details=${JSON.stringify(next)}::jsonb,updated_at=now() WHERE id::text=${input.id} AND status=${old.status} AND details=${JSON.stringify(details)}::jsonb RETURNING details`
 return saved.length?result(saved[0]):stale()
 }
 if(input.action==='refund'){
 const amount=input.amount
 if(old.status!=='Returned'||details.refund||!Number.isFinite(amount)||amount<=0||amount>details.total||Number(amount.toFixed(digits(details.market)))!==amount||typeof input.reference!=='string'||!input.reference.trim()||input.reference.length>120)return result({error:'Check return, amount and payment reference.'},400)
 const refund={amount,reference:input.reference.trim(),at:new Date().toISOString()}
 const saved=await sql`UPDATE icm_orders SET details=jsonb_set(details,'{refund}',${JSON.stringify(refund)}::jsonb),updated_at=now() WHERE id::text=${input.id} AND status='Returned' AND NOT (details ? 'refund') RETURNING details`
 return saved.length?result(saved[0]):stale()
 }
 if(input.action==='fulfillment'){
 if(typeof input.note!=='string'||input.note.length>1500||typeof input.tracking!=='string'||input.tracking.length>150||typeof input.carrier!=='string'||input.carrier.length>100)return result({},400)
 const version=details.version??0
 if(input.version!==version)return stale()
 const trackingUrl=typeof input.trackingUrl==='string'?input.trackingUrl.trim():details.trackingUrl||''
 if(trackingUrl){
 try{const link=new URL(trackingUrl);if(link.protocol!=='https:'||link.username||link.password||trackingUrl.length>1000)throw Error()}catch{return result({error:'Enter a valid HTTPS tracking link.'},400)}
 }
 const history=details.history||[]
 const changed=input.tracking.trim()!==(details.tracking||'')||input.carrier.trim()!==(details.carrier||'')||trackingUrl!==(details.trackingUrl||'')
 const next={...details,trackingUrl,history:changed?[...history,{at:new Date().toISOString(),status:'Manual tracking updated'}]:history,version:version+1,note:input.note.trim(),tracking:input.tracking.trim(),carrier:input.carrier.trim()}
 const saved=await sql`UPDATE icm_orders SET details=${JSON.stringify(next)}::jsonb,updated_at=now() WHERE id::text=${input.id} AND details=${JSON.stringify(details)}::jsonb RETURNING details`
 return saved.length?result(saved[0]):stale()
 }
 if(input.action||!stages[old.status]?.includes(input.status))return stale()
 const event={status:input.status,at:new Date().toISOString()}
 const nextStatus={...details,history:[...details.history||[],event],work:signals(details,input.status,state.config)}
 if(['Requested','Approved'].includes(details.service?.state)){
 if(details.service.target===input.status)nextStatus.service={...details.service,state:'Completed'}
 else if(input.status==='Shipped')nextStatus.service={...details.service,state:'Declined'}
 }

 if(['Cancelled','Returned'].includes(input.status)){
 for(const x of old.details.lines){
 let p=items.find(r=>r.sku===x.sku)?.prices[old.details.market]
 if(!p||p.stock+x.n-(x.returned||0)>9999999)return result({error:'Restore SKU and market before restocking.'},409)
 move(p,x.n-(x.returned||0),input.status+' · '+input.id.slice(0,8))
 }}
 const updated=await sql`WITH locked AS (SELECT id FROM icm_orders WHERE id::text=${input.id} AND status=${old.status} AND details=${JSON.stringify(details)}::jsonb FOR UPDATE),changed AS (UPDATE icm_catalog SET rev=rev+1,items=${JSON.stringify(items)}::jsonb,updated_at=now() WHERE id=1 AND rev=${rev} AND EXISTS(SELECT 1 FROM locked) RETURNING id)
 UPDATE icm_orders SET status=${input.status},details=${JSON.stringify(nextStatus)}::jsonb,updated_at=now() WHERE id::text=${input.id} AND status=${old.status} AND details=${JSON.stringify(details)}::jsonb AND EXISTS(SELECT 1 FROM changed) RETURNING id`
 return updated.length?result({ok:true}):stale()
 }
 const partner=['partner','partnerQuote'].includes(action)
 if(partner&&(input.grantRev!==rev||!input.company))return stale()
 const terminal=action==='terminal',manual=action==='manual',desk=terminal||manual||action==='deskQuote'||partner,pos=!partner&&desk&&input.pos===true
 let q
 try{q=quote({...input,pos},items,await offers(sql,settings(await eligible(sql,state,input.market)),input,'',lookup),desk)}catch(e){return result({error:e.message},400)}
 if(action==='manual'||action==='checkout'){
 const zone=delivery(state.config,input,items,q.lines)
 if(zone?.block||zone?.limit&&q.total>zone.limit)return result({error:'Cash on delivery is unavailable for this order.'},400)
 }
 if(action==='quote'||action==='deskQuote'||action==='partnerQuote')return result(q)
 if(input.total!==q.total)return stale()
 const buyer={}
 for(const k of ['name','email','phone','city','address']){
 let v=input.buyer?.[k]
 if(typeof v!=='string'||v.trim().length<2||v.length>300)return result({error:'Check '+k},400)
 buyer[k]=v.trim()
 }
 if(!/^\+?[0-9 -]{7,21}$/.test(buyer.phone)||!/^\S+@\S+\.\S+$/.test(buyer.email)||!/^([0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12})$/i.test(input.id))return result({error:'Check contact details.'},400)
 const campaign=state.config?.campaigns?.find(c=>c.enabled&&c.slug===input.campaign&&c.market===q.market)?.slug||''
 if(pos&&!terminal&&(!Number.isFinite(input.cash)||input.cash<q.total||input.cash>1e9))return result({error:'Check cash tendered'},400)
 const touch=typeof input.campaign==='string'&&/^j[a-f0-9]{24}$/.test(input.campaign)&&env?.ICM_VAULT?await unseal(env,'touch/'+input.campaign):null
 const info={...(touch?.market===q.market?{journey:input.campaign}:{}),...costed(q,items,state.config||{}),buyer,campaign,manual,...(action==='online'?{payment:{state:'pending'}}:{}),...(terminal?{pos:{reader:input.reader},payment:{terminal:true,state:'pending',intent:input.intent}}:pos?{pos:{cash:input.cash,change:Number((input.cash-q.total).toFixed(digits(q.market)))}}:{})}
 if(action==='manual'&&typeof input.note==='string')info.note=input.note.trim().slice(0,500)
 info.flags=pos?[]:await screenOrder(sql,buyer,q)
 info.work=signals(info,'Order created',state.config)
 if(pos&&!terminal)info.work=signals(info,'Delivered',state.config)
 const nextCfg=manual?{...state.config,business:{...state.config.business,drafts:(state.config.business?.drafts||[]).filter(d=>d.id!==input.id)}}:null
 const written=await sql`WITH changed AS (UPDATE icm_catalog SET config=CASE WHEN ${!!nextCfg} THEN jsonb_set(config,'{business}',${JSON.stringify(nextCfg?.business||{})}::jsonb) ELSE config END,rev=rev+1,items=${JSON.stringify(items)}::jsonb,updated_at=now() WHERE id=1 AND rev=${rev} AND NOT EXISTS(SELECT 1 FROM icm_orders WHERE id=${input.id}::uuid) RETURNING id)
 INSERT INTO icm_orders(id,status,details) SELECT ${input.id}::uuid,${pos&&!terminal?'Delivered':'Pending'},${JSON.stringify(info)}::jsonb FROM changed RETURNING id`
 return written.length?result({id:written[0].id}):stale()
}
