import {ArrowLeft as IconBack,ArrowRight as IconNext} from 'lucide-react'
import {Community} from './Community'
import {Guide} from './AddonGuide'
import {Traffic} from './Traffic'
import React,{useState,useEffect} from 'react'
import {UiSelect} from './runtime'
import {ChartColumn,Users,Truck,CreditCard,Mail,ShoppingBag,Receipt,Database} from 'lucide-react'
const catalog=[
 ['tiktokSpend','TikTok Ads spend','Marketing',ChartColumn,'Read account spend for the last 30 complete days.'],

 ['googleSpend','Google Ads spend','Marketing',ChartColumn,'Read account spend for the last 30 complete days.'],

 ['metaSpend','Meta Ads spend','Marketing',ChartColumn,'Read account spend for the last 30 complete days.'],

 ['analytics','Sales analytics','Insights',ChartColumn,'Order values, monthly performance and campaign attribution.'],
 ['visitors','Visitor tracking','Insights',Users,'Consent-based journeys, session funnel and custom events.'],
 ['shippo','Shippo','Fulfillment',Truck,'Rates, shipping labels and tracking. Manual shipping stays available until verification.'],
 ['payments','Stripe','Finance',CreditCard,'Card checkout and refunds for supported markets.'],
 ['invoice','E-invoicing','Finance',Receipt,'Submit invoices through a verified gateway.'],
 ['renewal','Drive renewal','Marketing',Mail,'Use the client secret from the same Google web OAuth client as the Drive ID.'],
 ['translate','Google Translate','Marketing',Mail,'Enable Cloud Translation API in Google Cloud, enable billing and create a key restricted to Cloud Translation.'],
 ['smtp','Custom SMTP','Marketing',Mail,'Use the provider hostname, 465 for TLS or 587 for STARTTLS, login, app password and a verified sender email.'],
 ['twilio','Twilio','Marketing',Mail,'SMS and approved WhatsApp messages for consenting subscribers.'],
 ['mail','Resend','Marketing',Mail,'Opt-in campaigns and cart reminders.'],
 ['google','Google Merchant','Channels',ShoppingBag,'Submit a market catalog to Merchant Center.'],
 ['meta','Meta catalog','Channels',ShoppingBag,'Sync product batches to Meta.'],
 ['tiktok','TikTok Shop','Channels',ShoppingBag,'Update inventory for mapped seller listings.']
]
function Filter({label,list,value,set}){
 return <UiSelect aria-label={label} items={[...new Set([label,...list])]} value={value} onValueChange={set}/>
}
export function Market({status,run,selected,select,go}){
 const [q,search]=useState(''),[state,filter]=useState('All states'),[cat,group]=useState('All categories'),[names,set]=useState('')
 const links=status.connections,all=Object.values(links),active=all.filter(x=>x.enabled).length
 const rows=catalog.filter(([id,name,c,Icon,desc])=>{
 const x=links[id]
 return (cat==='All categories'||cat===c)&&[name,c,desc].join(' ').toLowerCase().includes(q.toLowerCase())&&({'All states':true,Installed:x.installed,Active:x.enabled,Disabled:x.installed&&!x.enabled,Available:!x.installed,Updates:x.installed&&x.version<x.latest}[state])
 })
 const open=id=>{select(id);set(links[id]?.events.join(', ')||'')}
 const x=links[selected]
 const change=async mode=>{if(await run('configure',{mode,provider:selected,events:names.split(',').map(n=>n.trim()).filter(Boolean)})&&mode==='remove')open('')}
 return <>
 <section className="box toolkit">
 <div className="bar"><h2>Add-ons</h2><button onClick={()=>open('backups')}><Database size={16}/> Backups</button></div>
 <div className="bar"><b>{active} active · {all.filter(x=>x.installed).length} installed · {all.length} available in catalog</b><span className="chip">{status.shipping==='manual'?'Manual tracking':'Shippo tracking'}</span></div>
 {!selected&&<div className="toolrow"><input type="search" placeholder="Search add-ons" value={q} onChange={e=>search(e.target.value)}/><Filter label="All categories" list={catalog.map(x=>x[2])} value={cat} set={group}/><Filter label="All states" list={['Available','Installed','Active','Disabled','Updates']} value={state} set={filter}/><button onClick={()=>{search('');filter('All states');group('All categories')}}>Clear</button></div>}
 {selected&&<button onClick={()=>open('')}><IconBack size={16} aria-hidden="true"/> All add-ons</button>}
 </section>
 {!selected&&<Community status={status} run={run}/>}
 {!selected&&<div className="extensions">{!rows.length&&<p>No matches. Clear the filters to browse all add-ons.</p>}
 {rows.map(([id,name,c,Icon,desc])=>{
 const a=links[id]
 return <article className="box" key={id}><div className="bar"><Icon size={22}/><small>{c} · v{a.latest}</small></div><h2>{name}</h2><p>{desc}</p><Guide id={id}/>
 <div className="bar"><span className="chip">{a.enabled?status.missing[id].length?'Setup needed':'Active':a.installed?'Disabled':'Available'}</span>
 {a.installed?<button onClick={()=>open(id)}>{a.version<a.latest?'Update':'Settings'} · {name}</button>:<button className="primary" onClick={async()=>{if(await run('configure',{provider:id,mode:'install'}))open(id)}}>Install {name}</button>}</div></article>
 })}</div>}
 {selected&&<section className="box"><Guide id={selected} active={selected==="backups"||x?.enabled}/></section>}
 {x&&<section className="box toolkit"><div className="bar"><h2>{catalog.find(a=>a[0]===selected)[1]} · v{x.version}</h2><span className="chip">{x.enabled?'Active':'Installed · off'}</span></div>
 <p>{x.changes} changes · Installed {x.installedAt?new Date(x.installedAt).toLocaleDateString():'before version 2'} · Last change {x.changedAt?new Date(x.changedAt).toLocaleString():'—'}</p>
 <div className="bar"><button className="primary" onClick={()=>change(x.enabled?'disable':'enable')}>{x.enabled?'Disable':'Activate'}</button>
 <button disabled={x.version>=x.latest} onClick={()=>change('update')}>{x.version<x.latest?'Update to v'+x.latest:'Up to date'}</button>
 <button className="danger" onClick={()=>confirm('Uninstall and delete saved settings and credentials? Order history stays intact.')&&change('remove')}>Uninstall</button></div>
 {!x.enabled&&<p>Activate to unlock the tools and connection settings.</p>}
 {x.enabled&&['analytics','visitors'].includes(selected)&&<button onClick={()=>go(selected==='analytics'?'Analytics':'Visitors')}>Open dashboard <IconNext size={16} aria-hidden="true"/></button>}
 {selected==='analytics'&&x.enabled&&<p>Manage optional conversion pixels in Business → Rewards. Configure public IDs only after reviewing consent settings.</p>}{selected==='visitors'&&<><label>Custom events · comma separated<input value={names} placeholder="custom_size_guide, custom_wishlist" onChange={e=>set(e.target.value)}/></label><button onClick={()=>change('preferences')}>Save event list</button>
 {x.enabled&&<p>After consent, call <code>window.icmTrack('custom_size_guide')</code> for a saved event. Up to 20 names. No personal data. Events expire after 30 days, including after uninstall.</p>}</>}
 </section>}
 </>
}
export function Visitors({api}){
 const [data,set]=useState(null),[err,error]=useState(''),[filters,F]=useState({}),[q,Q]=useState(''),[days,D]=useState('30 days'),[limit,L]=useState(30)
 const [poll,toggle]=useState(false)
 const load=()=>{error('');api('integrations/visits').then(set).catch(e=>{set(null);toggle(false);error(e.message)})}
 useEffect(()=>{if(!poll)return;const t=setInterval(()=>{if(!document.hidden)load()},60000);return ()=>clearInterval(t)},[poll])
 useEffect(()=>{load()},[])
 const fields={market:'All markets',event:'All events',device:'All devices',source:'All sources'}
 const events=(data?.rows||[]).filter(r=>Object.keys(fields).every(k=>k==='event'||!filters[k]||filters[k]===fields[k]||filters[k]===r[k])&&(r.user.includes(q)||r.session.includes(q)))
 const rows=events.filter(r=>Date.now()-r.at<parseInt(days)*86400000&&(!filters.event||filters.event===fields.event||filters.event===r.event))
 const count=(k,items=rows)=>new Set(items.map(x=>x[k])).size
 const steps=['page_view','view_item','add_to_cart','begin_checkout','purchase']
 return <div className="stack"><section className="box toolkit"><div className="bar"><h2>Visitor journeys</h2><label className="check"><input type="checkbox" checked={poll} onChange={e=>toggle(e.target.checked)}/>Refresh every minute</label><button onClick={load}>Refresh</button></div>
 <p>Consented browser events · latest 1,000 · 30-day retention. Purchases here are browser signals. Confirm sales in Orders.</p>
 <div className="toolrow"><Filter label="30 days" list={['7 days','1 day']} value={days} set={D}/>{Object.entries(fields).map(([k,label])=><Filter key={k} label={label} list={(data?.rows||[]).map(r=>r[k])} value={filters[k]||label} set={v=>F({...filters,[k]:v})}/>)}<input placeholder="Visitor or session ID" value={q} onChange={e=>Q(e.target.value.trim())}/><button onClick={()=>{F({});Q('');D('30 days');L(30)}}>Clear</button></div></section>
 {err?<p role="alert">{err}</p>:!data?<progress/>:<><section className="box toolkit"><h2>{count('user')} visitors · {count('session')} sessions · {rows.length} events</h2>
 <p>Sessions reaching each step within this selection</p>
 {steps.map(k=>{const n=count('session',rows.filter(r=>r.event===k));return <div className="line" key={k}><span>{k.replaceAll('_',' ')}</span><meter max={count('session')||1} value={n}/><b>{n}</b></div>})}</section>
 {data.reports?.map(r=><section className="box" key={r.id}><h2>{r.name} · v{r.version}</h2>{r.events.map(k=><div className="line" key={k}><span>{k}</span><b>{count('session',rows.filter(x=>x.event===k))} sessions</b></div>)}</section>)}<Traffic events={events} days={days} truncated={data.more}/><section className="box"><h2>Event timeline</h2>{!rows.length&&<p>No matching activity.</p>}{rows.slice(0,limit).map((r,i)=><div className="line" key={i}><span><b>{r.event}</b><p>{new Date(r.at).toLocaleString()} · {r.market} · {r.device} · {r.source}</p></span><button onClick={()=>Q(r.user)}>Visitor {r.user.slice(0,7)}</button><button onClick={()=>Q(r.session)}>Session {r.session.slice(0,7)}</button></div>)}{rows.length>limit&&<button onClick={()=>L(limit+50)}>Show more</button>}</section></>}
 </div>
}
