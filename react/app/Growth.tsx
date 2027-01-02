import React,{useState} from 'react'
import {ArrowUp,ArrowDown,GripVertical,ChevronRight} from 'lucide-react'
import {UiSelect} from './runtime'
import {presets} from '../../marketing.mjs'
import {markets} from '../../shared.mjs'
export function Builder({r,edit,k,m,builder=false}){
 const move=(from,to)=>{if(from===to||to<0||to>3||from<0||from>3)return
 const blocks=[...r.blocks];blocks.splice(to,0,...blocks.splice(from,1));edit({blocks})}
 return <div className="stack">
 <div className="flowPath">{[presets[k][0],r.orders+'+ orders · '+r.spend+' '+markets[m]+'+',r.hours+'h',r.ab?'A / B':'A',r.channel,...(r.follow?['No order · '+r.delay+'h','Follow-up']:[])].map((v,i)=><React.Fragment key={i}>{i>0&&<ChevronRight size={15}/>}<strong>{v}</strong></React.Fragment>)}</div>
 <div className="toolrow">
 <label>Channel<UiSelect items={['cart','checkout'].includes(k)?['Email']:['Email','SMS','WhatsApp']} value={r.channel} onValueChange={channel=>edit({channel})}/></label>
 {['orders','spend','budget'].map((x,i)=><label key={x}>{['Minimum prior orders','Minimum market spend','Ad spend'][i]}<input type="number" min="0" step={i?'any':1} value={r[x]} onChange={e=>edit({[x]:Number(e.target.value)})}/></label>)}
 <label>Recommend SKU<input value={r.sku} placeholder="Automatic" onChange={e=>edit({sku:e.target.value})}/></label>
 </div>
 <label>Subject B · leave blank for A only<input maxLength={150} value={r.ab} onChange={e=>edit({ab:e.target.value})}/></label>
 {r.channel==='Email'&&r.ab&&<label className="check"><input type="checkbox" checked={!!r.autoWinner} onChange={e=>edit({autoWinner:e.target.checked})}/>Automatically use the winning subject</label>}
 {r.autoWinner&&r.ab?<small>After 100 sends per subject aged 24 hours, use the leader for 90 days if click rates differ by at least two percentage points.</small>:<small>Messages split approximately 50/50. Compare variants in Performance. </small>}
 {k==='referral'?<p>Friends only · first order · shareable seven-day code</p>:<label><input type="checkbox" checked={r.private} onChange={e=>edit({private:e.target.checked})}/> Unique code for recipient · 7 days</label>}
 <div className="toolrow"><label>Button text<input maxLength={50} value={r.cta??'Visit store'} onChange={e=>edit({cta:e.target.value})}/></label><label>Button color<input type="color" value={r.color||'#123f2c'} onChange={e=>edit({color:e.target.value})}/></label></div>
 <details><summary>Follow-up if no purchase</summary><label>Second subject · blank disables follow-up<input maxLength={150} value={r.follow} onChange={e=>edit({follow:e.target.value})}/></label><label>Wait hours · 24 to 120<input type="number" min={24} max={120} value={r.delay} onChange={e=>edit({delay:Number(e.target.value)})}/></label><small>Uses the same message and offer. Enable only with permission for additional messages.</small>
 <p>Each step waits after the previous step and checks clicks on the original message. A purchase stops the sequence.</p>
 {(r.steps||[]).map((step,i)=>{
 const update=patch=>edit({steps:r.steps.map((v,j)=>i===j?{...v,...patch}:v)})
 return <fieldset key={i}><legend>{i+1}</legend>
 <label>Wait hours · 24 to 120<input type="number" min={24} max={120} value={step.hours} onChange={e=>update({hours:+e.target.value})}/></label>
 <label>Condition<UiSelect items={['Always','Clicked','No click']} value={step.condition} onValueChange={condition=>update({condition})}/></label>
 <label>Subject<input maxLength={150} value={step.subject} onChange={e=>update({subject:e.target.value})}/></label>
 <label>Message<textarea maxLength={2000} value={step.body} onChange={e=>update({body:e.target.value})}/></label>
 <button type="button" onClick={()=>edit({steps:r.steps.filter((_,j)=>j!==i)})}>Remove step</button></fieldset>})}
 {(r.steps||[]).length<4&&<button type="button" onClick={()=>edit({steps:[...(r.steps||[]),{hours:48,condition:'No click',subject:r.subject,body:r.body}]})}>Add step</button>}</details>
 <details open={builder||undefined}><summary>Design email · drag blocks to reorder</summary>
 <div className="mailPreview"><h3 translate="no">{r.subject}</h3>
 {r.blocks.map((b,i)=><div key={b} draggable onDragStart={e=>e.dataTransfer.setData('text/plain',b)} onDragOver={e=>e.preventDefault()} onDrop={e=>{e.preventDefault();move(r.blocks.indexOf(e.dataTransfer.getData('text/plain')),i)}}>
 <GripVertical size={16}/><span><b>{b}</b><br/><bdi style={b==='Button'?{background:r.color||'#123f2c',padding:6,color:'white'}:{}}>{({Message:r.body,Offer:r.percent?(r.private?'Personal code':r.code)+' · '+r.percent+'%':'No coupon',Recommendations:r.sku||'Up to three available items',Button:r.cta||'Visit store'})[b]}</bdi></span>
 <button type="button" disabled={!i} aria-label={'Move '+b+' up'} onClick={()=>move(i,i-1)}><ArrowUp size={15}/></button>
 <button type="button" disabled={i===3} aria-label={'Move '+b+' down'} onClick={()=>move(i,i+1)}><ArrowDown size={15}/></button></div>)}</div></details>
 </div>
}
export function Growth({api,m,all}){
 const [report,set]=useState(null),[busy,wait]=useState(false),[notice,msg]=useState(''),[search,filter]=useState(''),[segment,pick]=useState('All')
 async function run(fn){wait(true);msg('');try{await fn()}catch(e){msg(e.message)}finally{wait(false)}}
 function load(cursor=''){run(async()=>{
 const d=await api('integrations/growth?market='+m+'&cursor='+encodeURIComponent(cursor))
 if(!d.people)throw Error('Owner access and connected storage required')
 if(cursor)for(const [k,v] of Object.entries(report.metrics)){
 if(!d.metrics[k])d.metrics[k]=v
 else for(const field of ['sent','clicked','delivered','unknown','orders','revenue'])d.metrics[k][field]+=v[field]
 }
 set(d)
 })}
 const people=(report?.people||[]).filter(p=>p.email.includes(search.toLowerCase())&&({'All':true,'One order':p.orders===1,'Repeat':p.orders>1,'VIP':p.orders>=3,'Inactive':p.days>=60,'Likely repeat':p.probability>=50})[segment])
 const fmt=v=>Number(v).toFixed(2)
 return <section className="box stack"><h2>Audience & performance · {markets[m]}</h2>
 <div className="toolrow"><button disabled={busy} onClick={()=>load()}>{busy?'Loading…':'Refresh performance'}</button>{report?.cursor&&<button disabled={busy} onClick={()=>load(report.cursor)}>Include more messages</button>}</div>
 {notice&&<p role="status">{notice}</p>}
 {report&&<>
 <small>SMS {report.sms?'configured':'unconfigured'} · WhatsApp {report.wa?'configured':'unconfigured'} · 90-day message history in batches of 12. Up to 3,000 latest delivered orders.</small>
 <div style={{overflowX:'auto'}}><table><thead><tr>{['Flow / test / channel','Accepted','Delivered','Unknown','Clicked','Sales','Revenue'].map(x=><th key={x}>{x}</th>)}</tr></thead>
 <tbody>{Object.entries(report.metrics).map(([key,x]:any)=><tr key={key}><td>{key}</td><td>{x.sent}</td><td>{x.delivered}</td><td>{x.unknown}</td><td>{x.clicked}</td><td>{x.orders}</td><td>{fmt(x.revenue)}</td></tr>)}</tbody></table></div>
 {!Object.keys(report.metrics).length&&<p>No messages in the loaded sample.</p>}
 {Object.keys(presets).filter(k=>all[k]?.budget>0).map(k=><p key={k}>{presets[k][0]} · Spend {all[k].budget} · Loaded ROAS {fmt(Object.values(report.metrics).reduce((n:number,x:any)=>n+(x.flow===k?x.revenue:0),0)/all[k].budget)}×</p>)}
 <div className="toolrow"><label>Customer email<input value={search} onChange={e=>filter(e.target.value)}/></label><label>Segment<UiSelect value={segment} onValueChange={pick} items={['All','One order','Repeat','VIP','Inactive','Likely repeat']}/></label></div>
 <small>{people.length} matches · first 100 shown. Nearest-neighbour estimates need five historical customers with purchases at least 90 days ago. Value includes recorded spend plus the next 90 days.</small>
 <div style={{overflowX:'auto'}}><table><thead><tr>{['Customer','Orders','Spend','Days since','90d repeat','Projected value'].map(x=><th key={x}>{x}</th>)}</tr></thead><tbody>{people.slice(0,100).map(p=><tr key={p.email}><td>{p.email}</td><td>{p.orders}</td><td>{fmt(p.spent)}</td><td>{p.days}</td><td>{p.probability==null?'Insufficient history':p.probability+'%'}</td><td>{p.value==null?'—':fmt(p.value)}</td></tr>)}</tbody></table></div></>}
 <details><summary>Subscriber preferences · replace profile</summary>
 <form className="stack" onSubmit={e=>{e.preventDefault();const f=e.currentTarget,d=Object.fromEntries(new FormData(f));run(async()=>{await api('integrations/manage',{...d,profile:true,action:'member',market:m,SMS:!!d.SMS,WhatsApp:!!d.WhatsApp});msg('Subscriber preferences saved');f.reset()})}}>
 <p>Enter verified email consent. Only select additional channels with separate permission. Blank fields remove previous preferences.</p>
 <div className="toolrow">{['email','consent','birthday','watch','phone'].map((name,i)=><label key={name}>{['Email','Consent evidence','Birthday MM-DD','Watch SKU','Phone +country code'][i]}<input name={name} required={i<2} type={i?'text':'email'}/></label>)}</div>
 <div className="toolrow">{['SMS','WhatsApp'].map(x=><label key={x}><input type="checkbox" name={x}/>{x} consent</label>)}<button disabled={busy}>Save profile</button></div></form></details>
 </section>
}
