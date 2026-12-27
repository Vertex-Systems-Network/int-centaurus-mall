import React,{useState,useEffect} from 'react'
import {UiSelect} from './runtime'

function download(data,name){
 const el=document.createElement('a')
 el.href=URL.createObjectURL(new Blob([name.endsWith(".xml")?data:JSON.stringify(data,null,2)],{type:name.endsWith('.xml')?'application/xml':'application/json'}))
 el.download=name.endsWith('.xml')?name:name+'.json';el.click();setTimeout(()=>URL.revokeObjectURL(el.href),1500)
}
const tips={
 payments:'Stripe · Set secret key and signing secret, then register /api/integrations/webhook for checkout.session.completed and checkout.session.expired. Use test mode first. Card checkout is optional for AE, SA and QA.',
 mail:'Resend · Verify the sending domain. Set sender and API key. Record prior opt-in before scheduling email. Messages include an unsubscribe link.',
 courier:'Shippo · Use a test token and set SHIP_FROM_JSON to a Shippo sender address. Rates and labels are available on confirmed orders. Arrange COD collection separately.',
 meta:'Use a catalog management token, catalog ID and Graph API version. Use a dedicated catalogue per market.',
 google:'Google Merchant · Authorize the content scope. Use Merchant account ID and numeric data source ID. Set the matching English feed label.',
 tiktok:'TikTok Shop · Authorize the seller account. Map each existing listing in TIKTOK_SKUS_JSON using market, SKU, and product, sku and warehouse IDs.',
 invoice:'Connect a country-specific invoicing gateway. Set legal seller details and a trusted HTTPS endpoint that accepts the store invoice format. Verify the issued receipt with your provider.',
 backups:'Automatic encrypted backups retain 14 days of business data. Access keys, live sessions and image binaries are excluded.'
}
export function Connections({api,market,rev,demo,refresh}){
 const [status,set]=useState(null),[msg,say]=useState(''),[busy,wait]=useState(false),[cursor,page]=useState({}),[form,fields]=useState({}),[review,view]=useState('')
 const load=async()=>set(await api('integrations/status'))
 useEffect(()=>{if(!demo)load().catch(e=>say(e.message))},[])
 async function run(action,params={}){
 wait(true);say('')
 try{
 const result=await api('integrations/manage',{...params,action})
 if(action==='download'){download(result,'private-store-backup');say('Archive exported. Store privately.');return}
 if(action==='sync')page({...cursor,[params.provider]:result.next})
 if(action==='review')view(params.key)
 if(action==='restore'){refresh();return}
 say(result.message||JSON.stringify(result))
 await load()
 }catch(e){say(e.message)}finally{wait(false)}
 }
 function field(k,label,type='text'){
 return <label>{label}<input type={type} value={form[k]||''} onChange={e=>fields({...form,[k]:e.target.value})}/></label>
 }
 if(demo)return <section className="box">Integrations are disabled in demo mode.</section>
 return <fieldset className="stack" disabled={busy}>
 <div className="box toolkit"><h2>Connected services · {market}</h2>
 <p>Cloudflare Pages → Settings → Variables and Secrets → Production. Add the listed values as secrets, then redeploy. Never paste secrets into product fields. Configured indicates keys are present.</p>
 <p>Scheduled worker · {status?.last?.at||'Waiting for first run'} {status?.last?.errors?.join(', ')}</p>
 {busy&&<progress/>}{msg&&<p role="status" className="notice">{msg}</p>}</div>
 {status&&Object.entries(tips).map(([k,text])=><section className="box toolkit" key={k}>
 <div className="bar"><h2>{k.toUpperCase()}</h2><span className="chip">{status.missing[k].length?'Setup required':'Configured'}</span></div>
 <p>{text}</p><small style={{overflowWrap:'anywhere'}}>{status.missing[k].join(' · ')}</small>
 {['meta','google','tiktok'].includes(k)&&<div className="bar"><a href={'/feeds/'+k+'.csv?market='+market}>Download {market} feed</a>
 <button disabled={!!status.missing[k].length} onClick={()=>confirm('Submit active products to '+k+'?')&&run('sync',{provider:k,market,start:cursor[k]||0})}>{cursor[k]?'Next batch':'Sync inventory'}</button></div>}
 {k==='backups'&&!status.missing[k].length&&<>
 <button onClick={()=>run('snapshot')}>Back up now</button>
 {status.archives.map(key=><div className="line" key={key}><span>{key.slice(7)}</span><button onClick={()=>run('review',{key})}>Verify archive</button>
  {review===key&&<button onClick={()=>confirm('Export private customer, order and store data to this device?')&&run('download',{key})}>Export private copy</button>}
 {review===key&&<button onClick={()=>confirm('Restore missing products as unpriced drafts? Current products and orders are preserved.')&&run('restore',{key,rev})}>Recover missing products</button>}</div>)}</>}
 {k==='mail'&&!status.missing[k].length&&<><div className="toolrow">{field('email','Subscriber','email')}{field('consent','Consent evidence')}<button onClick={()=>run('member',{email:form.email,consent:form.consent})}>Record opt-in</button></div>
 {field('date','Start in local time','datetime-local')}{field('subject','Subject')}
 <textarea placeholder="Campaign message" value={form.text||''} onChange={e=>fields({...form,text:e.target.value})}/>
 <button disabled={!form.date} onClick={()=>confirm('Schedule delivery to all opted-in recipients?')&&run('schedule',{subject:form.subject,text:form.text,date:new Date(form.date).toISOString()})}>Schedule campaign</button>
 {status.campaigns.map(key=><button key={key} className="danger" onClick={()=>run('cancelCampaign',{key})}>Cancel {key.slice(9,17)}</button>)}</>}
 </section>)}
 </fieldset>
}
export function Dispatch({api,order,refresh}){
 const [box,set]=useState({length:'',width:'',height:'',weight:'',state:'',postal:''}),[r,show]=useState({}),[busy,wait]=useState(false)
 const d=order.details
 async function run(action,extra={}){
 wait(true)
 try{
 const result=await api('integrations/manage',{id:order.id,action,...extra})
 if(action==='xml')download(result.xml,'draft-'+order.id+'.xml')
 else if(action==='export')download(result,'invoice-'+order.id)
 else if(['invoice','refund','label'].includes(action)){alert(result.message);refresh()}
 else show(result)
 }catch(e){show({message:e.message})}finally{wait(false)}
 }
 return <details className="toolkit noPrint"><summary>Courier, payment & e-invoice</summary>
 <fieldset disabled={busy}>
 {d.payment&&<p>Stripe · {d.payment.state}</p>}
 {d.payment?.state==='paid'&&!d.refund&&['Returned','Cancelled'].includes(order.status)&&<button className="danger" onClick={()=>confirm('Refund the full Stripe payment now?')&&run('refund')}>Refund payment</button>}
 <button onClick={()=>run('export')}>Download invoice JSON</button>
 <button onClick={()=>run('xml')}>Download UBL draft</button>
 <small>Draft only. Obtain validation and any required clearance from your provider.</small>
 {d.filing?<p>{d.filing.status} · {d.filing.reference}</p>:<button onClick={()=>confirm('Submit buyer and order to the configured invoicing gateway?')&&run('invoice')}>Submit invoice</button>}
 {d.shippo?.state&&<p>Carrier status · {d.shippo.state}</p>}{d.shippo?<button onClick={()=>run('tracking')}>Refresh tracking & label</button>:order.status==='Confirmed'&&<>
 <p>Dimensions in cm, weight in kg. Shippo labels do not collect COD automatically.</p>
 <div className="toolrow">{Object.keys(box).map(k=><label key={k}>{k}<input value={box[k]} onChange={e=>{show({});set({...box,[k]:e.target.value})}}/></label>)}</div>
 <button onClick={()=>run('rates',box)}>Get shipping rates</button>
 {r.rates?.map(x=><button key={x.id} onClick={()=>confirm('Purchase shipping label for '+x.name+'?')&&run('label',{rate:x.id})}>{x.name} · Buy label</button>)}</>}
 {r.message&&<p>{r.message}</p>}
 {['url','label'].map(k=>/^https:\/\//.test(r[k]||'')&&<a key={k} target="_blank" rel="noreferrer" href={r[k]}>{k==='label'?'Download shipping label':'Track shipment'}</a>)}
 </fieldset></details>
}
