import {seal,unseal} from '../vault.mjs'

function validate(env){
 let address
 try{address=JSON.parse(env.SHIP_FROM_JSON)}catch{}
 if(!address||!['name','street1','city','zip','country','phone'].every(k=>typeof address[k]==='string'&&address[k].trim())||!/^[A-Z]{2}$/.test(address.country))throw Error('Complete sender address and use a two-letter country code')
}
async function verify(env,request){
 validate(env)
 await request('https://api.goshippo.com/addresses/?results=1',{headers:{Authorization:'ShippoToken '+env.SHIPPO_TOKEN}})
}
async function perform({env,sql,o,input,request}){
 const d=o.details,type=input.action,rateKey='rates/shippo/'+env.links.shippo.activation+'/'+o.id
 const ship=(path,data)=>request('https://api.goshippo.com/'+path,{headers:{Authorization:'ShippoToken '+env.SHIPPO_TOKEN,'Content-Type':'application/json'},method:data?'POST':'GET',body:data?JSON.stringify(data):undefined})
 if(type==='tracking'&&d.shippo){
 const r=await ship('transactions/'+encodeURIComponent(d.shippo.id)+'/')
 return {message:r.tracking_status||r.status,url:r.tracking_url_provider,label:r.label_url}
 }
 if(d.service?.state==='Approved'&&d.service.target==='Cancelled')throw Error('Approved cancellation. Review order before shipping.')
 if(o.status!=='Confirmed'||d.shippo||d.lines.some(l=>l.shipped))throw Error('Use a confirmed, unshipped order')
 if(type==='rates'){
 const {length,width,height,weight,postal,state}=input
 if(![length,width,height,weight].every(n=>Number.isFinite(+n)&&+n>0))throw Error('Enter dimensions in cm and weight in kg')
 const b=d.buyer
 const s=await ship('shipments/',{address_from:JSON.parse(env.SHIP_FROM_JSON),address_to:{name:b.name,city:b.city,street1:b.address,country:d.market,email:b.email,phone:b.phone,zip:postal,state},parcels:[{length,width,height,weight,distance_unit:'cm',mass_unit:'kg'}],async:false})
 const rates=(s.rates||[]).map(r=>({id:r.object_id,name:r.provider+' '+r.servicelevel.name+' · '+r.amount+' '+r.currency}))
 await seal(env,rateKey,{rates,version:d.version||0},900)
 return {rates,message:rates.length?'Rates valid for 15 minutes':'No matching service'}
 }
 if(type==='label'){
 const r=await unseal(env,rateKey)
 if(!r||r.version!==(d.version||0)||!r.rates.some(x=>x.id===input.rate))throw Error('Refresh rates')
 const [locked]=await sql`UPDATE icm_orders SET details=details||'{"labelPending":true}'::jsonb WHERE id=${o.id}::uuid AND status='Confirmed' AND details=${JSON.stringify(d)}::jsonb AND NOT(details ? 'labelPending') RETURNING id`
 if(!locked)throw Error('Check prior label request')
 const result=await ship('transactions/',{rate:input.rate,label_file_type:'PDF',async:false})
 if(result.status!=='SUCCESS')throw Error('Review transaction in Shippo before retrying')
 await sql`UPDATE icm_orders SET details=(details-'labelPending')||${JSON.stringify({shippo:{id:result.object_id},tracking:result.tracking_number,carrier:r.rates.find(x=>x.id===input.rate).name})}::jsonb WHERE id=${o.id}::uuid`
 return {label:result.label_url,message:'Label purchased. Confirm dispatch when handed to carrier.'}
 }
 throw Error('Unknown shipping operation')
}

async function poll({sql,env,request,update}){
 const rows=await sql`SELECT id,status,details FROM icm_orders WHERE status='Shipped' AND details ? 'shippo' AND coalesce(details#>>'{shippo,state}','')<>'DELIVERED' ORDER BY updated_at LIMIT 4`
 for(const o of rows){
 const result=await perform({env,sql,o,input:{action:'tracking'},request})
 await update(sql,o,{shippo:{...o.details.shippo,state:result.message,checked:new Date().toISOString()}})
 }

}

export default {id:'shippo',name:'Shippo',fields:['SHIPPO_TOKEN','SHIP_FROM_JSON'],actions:['rates','label','tracking'],validate,verify,perform,poll}
