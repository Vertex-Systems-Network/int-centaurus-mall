import {Market} from './Marketplace'
import {Credentials} from './Shipping'
import React,{useState,useEffect} from 'react'
import {UiSelect} from './runtime'

function download(data,name){
 const el=document.createElement('a')
 el.href=URL.createObjectURL(new Blob([name.endsWith(".xml")?data:JSON.stringify(data,null,2)],{type:name.endsWith('.xml')?'application/xml':'application/json'}))
 el.download=name.endsWith('.xml')?name:name+'.json';el.click();setTimeout(()=>URL.revokeObjectURL(el.href),1500)
}
const tips={
tiktokSpend:"Authorize reporting for the advertiser in TikTok Business API and enter its numeric ID and access token.",

googleSpend:"Enter numeric customer and manager IDs without hyphens. Use - for direct access. Use a developer token and OAuth credentials with Google Ads access.",

metaSpend:"Enter the numeric ad account ID without act_ and a token with ads_read access.",

 shippo:'Create a Shippo API token and enter your sender address. Save verifies the token and starts tracking. Test with a test token first. COD collection is separate.',
 payments:'Stripe · Set secret key and signing secret, then register /api/integrations/webhook for checkout.session.completed and checkout.session.expired. Use test mode first. Card checkout is optional for AE, SA and QA.',
 renewal:'Use the client secret from the same Google web OAuth client as the Drive ID. Add your exact site origin followed by /api/drive-return to Authorized redirect URIs. Save credentials, then open Media and connect once.',
 translate:'Enable Cloud Translation API in Google Cloud, enable billing and create a key restricted to Cloud Translation. Save the key. In Languages select the destination and create a translation draft. Usage can incur charges.',
 smtp:'Use the provider hostname, 465 for TLS or 587 for STARTTLS, login, app password and a verified sender email. Saving verifies AUTH LOGIN without sending. Active SMTP takes priority over Resend.',
 twilio:'Twilio · Enter Account SID and Auth Token. Enter sender numbers with + and country code. Use - for an unused sender and its template. WhatsApp needs an approved HX template with five variables. Capture separate consent in Marketing.',
 mail:'Resend · Verify the sending domain. Set sender and API key. Record prior opt-in before scheduling email. Messages include an unsubscribe link.',
 meta:'Use a catalog management token, catalog ID and Graph API version. Use a dedicated catalogue per market.',
 google:'Google Merchant · Authorize the content scope. Use Merchant account ID and numeric data source ID. Set the matching English feed label.',
 tiktok:'TikTok Shop · Authorize the seller account. Map each existing listing in TIKTOK_SKUS_JSON using market, SKU, and product, sku and warehouse IDs.',
 invoice:'Connect a country-specific invoicing gateway. Set legal seller details and a trusted HTTPS endpoint that accepts the store invoice format. Verify the issued receipt with your provider.',
 backups:'Automatic encrypted backups retain 14 days of business data. Access keys, live sessions and image binaries are excluded.'
}
export function Connections({api,market,rev,demo,refresh,onRevision,onFeatures,go,apps}){
 const [selected,select]=useState('')
 const [status,set]=useState(null),[msg,say]=useState(''),[busy,wait]=useState(false),[cursor,page]=useState({}),[form,fields]=useState({}),[review,view]=useState('')
 const load=async()=>{const s=await api('integrations/status');set(s);onFeatures({analytics:s.connections.analytics.enabled,visitors:s.connections.visitors.enabled})}
 useEffect(()=>{if(!demo)load().catch(e=>say(e.message))},[])
 async function run(action,params={}){
 wait(true);say('')
 try{
 const result=await api('integrations/manage',{...params,action})
 if(action==='download'){download(result,'private-store-backup');say('Archive exported. Store privately.');return}
 if(action==='sync')page({...cursor,[params.provider]:result.next})
 if(action==='configure')onRevision(result.rev)
 if(action==='review')view(params.key)
 if(action==='restore'){refresh();return}
 say(result.message||JSON.stringify(result))
 await load();return true
 }catch(e){say(e.message)}finally{wait(false)}
 }
 function field(k,label,type='text'){
 return <label>{label}<input type={type} value={form[k]||''} onChange={e=>fields({...form,[k]:e.target.value})}/></label>
 }
 if(demo)return <section className="box">Integrations are disabled in demo mode.</section>
 return <fieldset className="stack" disabled={busy}>
 {selected==='backups'&&<p>Scheduled worker · {status?.last?.at||'Waiting for first run'} {status?.last?.errors?.join(', ')}</p>}
 {busy&&<progress/>}{msg&&<p role="status" className="notice">{msg}</p>}
 {!selected&&<details className="box"><summary>Hosted apps · Install and manage</summary>{apps}</details>}
 {status?<Market {...{status,run,selected,select:id=>{select(id);say("");fields({})},go}}/>:!msg&&<progress/>}
 {status&&Object.entries(tips).filter(([k])=>selected===k&&(k==="backups"||status.connections[k]?.enabled)).map(([k,text])=><section className="box toolkit" key={k}>
 <div className="bar"><h2>{k.toUpperCase()}</h2><span className="chip">{status.missing[k].length?'Setup required':'Configured'}</span></div>
 <p>{text}</p>{k!=="backups"&&<p>Configured means keys are present. Verify the connection in test mode before going live.</p>}<small style={{overflowWrap:'anywhere'}}> {status.missing[k].join(' · ')}</small>
 {['metaSpend','tiktokSpend','googleSpend','translate'].includes(k)&&!status.missing[k].length&&<ProviderStatus key={k} id={k} api={api}/>}
 {status.connections[k]&&<Credentials provider={k} connection={status.connections[k]} run={run}/>}
 {['meta','google','tiktok'].includes(k)&&<div className="bar"><a href={'/feeds/'+k+'.csv?market='+market}>Download {market} feed</a>
 <button disabled={!!status.missing[k].length} onClick={()=>confirm('Submit active products to '+k+'?')&&run('sync',{provider:k,market,start:cursor[k]||0})}>{cursor[k]?'Next batch':'Sync inventory'}</button></div>}
 {k==='backups'&&!status.missing[k].length&&<>
 <button onClick={()=>run('snapshot')}>Back up now</button>
 {status.archives.map(key=><div className="line" key={key}><span>{key.slice(7)}</span><button onClick={()=>run('review',{key})}>Verify archive</button>
  {review===key&&<button onClick={()=>confirm('Export private customer, order and store data to this device?')&&run('download',{key})}>Export private copy</button>}
 {review===key&&<button onClick={()=>confirm('Restore missing products as unpriced drafts? Current products and orders are preserved.')&&run('restore',{key,rev})}>Recover missing products</button>}</div>)}</>}
 {['mail','smtp'].includes(k)&&!status.missing[k].length&&<><div className="toolrow">{field('email','Subscriber','email')}{field('consent','Consent evidence')}<button onClick={()=>run('member',{market,email:form.email,consent:form.consent})}>Record opt-in</button></div>
 {field('date','Start in local time','datetime-local')}{field('subject','Subject')}
 <textarea placeholder="Campaign message" value={form.text||''} onChange={e=>fields({...form,text:e.target.value})}/>
 <button disabled={!form.date} onClick={()=>confirm('Schedule delivery to all opted-in recipients?')&&run('schedule',{subject:form.subject,text:form.text,date:new Date(form.date).toISOString()})}>Schedule campaign</button>
 {status.campaigns.map(key=><button key={key} className="danger" onClick={()=>run('cancelCampaign',{key})}>Cancel {key.slice(9,17)}</button>)}</>}
 </section>)}
 </fieldset>
}
export function Dispatch({api,order,refresh}){
 const [r,show]=useState({}),[busy,wait]=useState(false)
 const [links,features]=useState({})
 useEffect(()=>{api('integrations/shipping').then(features).catch(()=>{})},[])
 const d=order.details
 async function run(action,extra={}){
 wait(true)
 try{
 const result=await api('integrations/manage',{id:order.id,action,...extra})
 if(action==='xml')download(result.xml,'draft-'+order.id+'.xml')
 else if(action==='export')download(result,'invoice-'+order.id)
 else if(['invoice','refund'].includes(action)){alert(result.message);refresh()}
 else show(result)
 }catch(e){show({message:e.message})}finally{wait(false)}
 }
 return <details className="toolkit noPrint"><summary>Payment & e-invoice</summary>
 <fieldset disabled={busy}>
 {d.payment&&<p>Stripe · {d.payment.state}</p>}
 {links.payments&&d.payment?.state==='paid'&&!d.refund&&['Returned','Cancelled'].includes(order.status)&&<button className="danger" onClick={()=>confirm('Refund the full Stripe payment now?')&&run('refund')}>Refund payment</button>}
 <button onClick={()=>run('export')}>Download invoice JSON</button>
 <button onClick={()=>run('xml')}>Download UBL draft</button>
 <small>Draft only. Obtain validation and any required clearance from your provider.</small>
 {d.filing?<p>{d.filing.status} · {d.filing.reference}</p>:links.invoice&&<button onClick={()=>confirm('Submit buyer and order to the configured invoicing gateway?')&&run('invoice')}>Submit invoice</button>}
 {r.message&&<p>{r.message}</p>}
 </fieldset></details>
}

function ProviderStatus({id,api}){
 const [info,show]=useState(null),[error,warn]=useState(''),[busy,wait]=useState(false)
 const isTranslation=id==='translate'
 async function check(refresh){
 wait(true);warn('')
 try{show(await api(isTranslation?'integrations/translation-check':'integrations/spend?id='+id,refresh&&!isTranslation?{}:undefined))}
 catch(e){warn(e.message)}finally{wait(false)}
 }
 useEffect(()=>{if(!isTranslation)check(false)},[id])
 return <section className="box stack">
 {info&&!info.pending&&(isTranslation?<><strong>Supported active languages</strong><bdi>{info.supported.join(', ')}</bdi><small>Manual translation required</small><bdi>{info.missing.join(', ')||'—'}</bdi></>:<><h3>{new Intl.NumberFormat(undefined,{style:'currency',currency:info.currency}).format(info.amount)}</h3><p>{info.since} — {info.until} · {new Date(info.at).toLocaleString()}</p></>)}
 {!isTranslation&&<small>Account total in source currency. Updated daily. Campaign budgets stay separate.</small>}
 {error&&<p role="alert">{error}</p>}
 <button disabled={busy} aria-busy={busy} onClick={()=>check(true)}>{isTranslation?'Check language support':'Sync ad spend'}</button></section>
}
