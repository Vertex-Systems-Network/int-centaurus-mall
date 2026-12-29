import React,{useState,useEffect} from 'react'
import {UiSelect} from './runtime'
import {markets} from '../../shared.mjs'
import {purchase} from '../../business.mjs'
const copy=x=>JSON.parse(JSON.stringify(x))
const id=()=>crypto.randomUUID()
const empty=market=>({id:id(),market,lines:[],code:'',buyer:{name:'',email:'',phone:'',city:'',address:''}})
export function Manual({rows,market,api,refresh,b,save,demo}){
 const [d,set]=useState(()=>empty(market)),[bill,show]=useState(null),[busy,wait]=useState(false),[error,warn]=useState(''),[q,search]=useState('')
 const patch=data=>{set({...d,...data});show(null);warn('')}
 const drafts=b.drafts.filter(v=>v.id!==d.id)
 async function run(){
 wait(true);warn('')
 try{
 if(!bill)show(await api('quote',d))
 else{
 if(!confirm('Place this COD order and deduct stock?'))return
 const result=await api('manual',{...d,total:bill.total})
 alert('Created order '+result.id.slice(0,8));refresh()
 }
 }catch(e){warn(e.message);show(null)}finally{wait(false)}
 }
 return <section className="box toolkit"><h2>Draft & manual orders</h2>
 {b.drafts.map(x=><div className="line" key={x.id}><b>{x.buyer.name||x.id.slice(0,8)} · {x.market}</b><button onClick={()=>{set(copy(x));show(null)}}>Load</button><button className="danger" onClick={()=>confirm('Delete draft?')&&save({drafts:b.drafts.filter(v=>v.id!==x.id)})}>Delete</button></div>)}
 <fieldset disabled={busy}><div className="bar"><strong>COD · {markets[d.market]}</strong><button onClick={()=>{set(empty(market));show(null)}}>New draft</button></div>
 <div className="toolrow">{Object.keys(d.buyer).map(k=><label key={k}>{k}<input maxLength={300} type={k==='email'?'email':'text'} value={d.buyer[k]} onChange={e=>patch({buyer:{...d.buyer,[k]:e.target.value}})}/></label>)}</div>
 <input type="search" placeholder="Product or SKU" value={q} onChange={e=>search(e.target.value)}/>
 <UiSelect value="" items={[{label:'Add product',value:''},...rows.filter(r=>r.status==='Active'&&r.prices[d.market]&&!d.lines.some(([s])=>s===r.sku)&&(r.title+' '+r.sku).toLowerCase().includes(q.toLowerCase())).map(r=>({value:r.sku,label:r.title+' · '+r.sku}))]} onValueChange={s=>s&&patch({lines:[...d.lines,[s,1]]})}/>
 {d.lines.map(([s,n],i)=><div key={s} className="toolrow"><label>{s}<input type="number" min={1} max={99} value={n} onChange={e=>patch({lines:d.lines.map((l,j)=>i===j?[s,+e.target.value]:l)})}/></label><button onClick={()=>patch({lines:d.lines.filter((_,j)=>j!==i)})}>Remove</button></div>)}
 <label>Discount code<input maxLength={32} value={d.code} onChange={e=>patch({code:e.target.value})}/></label>
 {bill&&<div className="notice">Subtotal {bill.subtotal} · Discount {bill.discount} · Delivery {bill.shipping} · VAT {bill.vat||0} · Total {markets[d.market]} {bill.total}</div>}
 <p>Drafts do not reserve stock. Configure delivery in Markets before placing orders.</p>
 {error&&<p role="alert">{error}</p>}
 <div className="bar"><button onClick={()=>save({drafts:[...drafts,d]})}>Save draft</button><button className="primary" disabled={demo||!d.lines.length} aria-busy={busy} onClick={run}>{bill?'Place COD order':'Calculate total'}</button></div></fieldset></section>
}
function Supply({b,save,rows,market}){
 const [term,find]=useState('')
 const [s,set]=useState({name:'',contact:''})
 const [p,update]=useState({sku:'',qty:1,cost:0,eta:'',tracking:'',supplier:''})
 const [error,warn]=useState('')
 const patch=data=>update({...p,...data})
 function change(x,status){
 const purchases=copy(b.purchases),po=purchases.find(a=>a.id===x.id),products=copy(rows)
 if(!confirm(status+' · '+po.sku+' × '+po.qty+'?'))return
 try{
 if(status==='Received')purchase(products,po)
 else po.status=status
 save({purchases},products)
 }catch(e){warn(e.message)}
 }
 return <><section className="box toolkit"><h2>Suppliers</h2>
 {b.suppliers.map(x=><p key={x.name}><strong>{x.name}</strong> · {x.contact}</p>)}
 <div className="toolrow"><label>Supplier<input maxLength={90} value={s.name} onChange={e=>set({...s,name:e.target.value})}/></label><label>Contact<input maxLength={250} value={s.contact} onChange={e=>set({...s,contact:e.target.value})}/></label><button disabled={!s.name.trim()||b.suppliers.some(v=>v.name===s.name)} onClick={()=>save({suppliers:[...b.suppliers,s]})}>Add supplier</button></div></section>
 <section className="box toolkit"><h2>Purchase orders · {market}</h2>
 <div className="toolrow"><UiSelect value={p.supplier} items={[{label:'Choose supplier',value:''},...b.suppliers.map(x=>x.name)]} onValueChange={supplier=>patch({supplier})}/>
 <UiSelect value={p.sku} items={[{label:'Choose SKU',value:''},...rows.filter(x=>x.prices[market]).map(x=>({label:x.sku+' · '+x.title,value:x.sku}))]} onValueChange={sku=>patch({sku})}/></div>
 <div className="toolrow">{['qty','cost','eta','tracking'].map(k=><label key={k}>{k}<input type={k==='tracking'?'text':k==='eta'?'date':'number'} value={p[k]} onChange={e=>patch({[k]:e.target.type==='number'?Number(e.target.value):e.target.value})}/></label>)}</div>
 <button className="primary" disabled={!p.supplier||!p.sku} onClick={()=>save({purchases:[{...p,id:id(),status:'Ordered',market},...b.purchases]})}>Create purchase order · {markets[market]} {(p.cost*p.qty).toFixed(2)}</button>
 {error&&<p role="alert">{error}</p>}
 <input type="search" placeholder="Supplier, SKU, status or tracking" value={term} onChange={e=>find(e.target.value)}/>{b.purchases.filter(x=>x.market===market&&[x.supplier,x.sku,x.status,x.tracking].join(" ").toLowerCase().includes(term.toLowerCase())).map(x=><div key={x.id} className="box"><strong>PO {x.id.slice(0,8)} · {x.supplier}</strong><p>{x.sku} × {x.qty} · {x.status} · {x.eta} {x.tracking}</p>
 {['Ordered','In transit'].includes(x.status)&&<div className="bar">{x.status==='Ordered'&&<button onClick={()=>change(x,'In transit')}>Mark in transit</button>}<button onClick={()=>change(x,'Received')}>Receive stock</button><button className="danger" onClick={()=>change(x,'Cancelled')}>Cancel</button></div>}</div>)}</section></>
}
export function Parts({o,api,done,disabled,owner}){
 const [n,amount]=useState(1),[ref,set]=useState(''),[index,choose]=useState(0),[err,warn]=useState(''),[busy,wait]=useState(false)
 const ship=o.status==='Confirmed',key=ship?'shipped':'returned'
 if(!ship&&(!owner||o.status!=='Delivered'))return null
 async function submit(){
 wait(true)
 try{await api('orders',{id:o.id,version:o.details.version||0,units:n,index,ref,action:ship?'ship':'receive'});done()}catch(e){warn(e.message)}finally{wait(false)}
 }
 return <details className="toolkit noPrint"><summary>{ship?'Partial fulfillment':'Receive returned units'}</summary>
 <UiSelect value={index} onValueChange={choose} items={o.details.lines.map((l,i)=>({value:i,label:l.sku+' · '+(l.n-(l[key]||0))+' remaining'}))}/>
 <label>Quantity<input type="number" min={1} value={n} onChange={e=>amount(+e.target.value)}/></label><label>{ship?'Tracking':'Return reference'}<input maxLength={120} value={ref} onChange={e=>set(e.target.value)}/></label>
 <button disabled={!ref.trim()||busy||disabled} aria-busy={busy} onClick={submit}>{ship?'Record shipment':'Restock units'}</button>
 {err&&<p role="alert">{err}</p>}</details>
}

function Performance({api,market,demo,b,cfg,commit}){
 const [month,choose]=useState(''),[term,find]=useState('')
 const [data,load]=useState(null),[err,warn]=useState('')
 useEffect(()=>{if(!demo)api('orders?view=business').then(load).catch(e=>warn(e.message))},[])
 if(!data)return <p>{demo?'Available on live orders':err||'Calculating…'}</p>
 return <section className="box toolkit"><h2>Delivered orders · {markets[market]}</h2><p>Gross profit excludes shipping and VAT. Missing unit costs or partial returns hide profit for that month.</p>
 <div className="toolrow"><label>Reporting month<input type="month" value={month} onChange={e=>choose(e.target.value)}/></label><button onClick={()=>choose('')}>All months</button></div>
 <div className="scroll"><table><thead><tr>{['Month','Orders','Sales','VAT','Cost','Gross profit','Average order'].map(k=><th key={k}>{k}</th>)}</tr></thead>
 <tbody>{data.resultRows.filter(x=>x.market===market&&(!month||x.period===month)).map(x=><tr key={x.period}>{[x.period,x.orders,x.sales,x.tax,x.incomplete?'—':x.cost,x.incomplete?'—':(+x.sales-x.tax-x.shipping-x.cost).toFixed(3),(x.sales/x.orders).toFixed(3)].map((n,i)=><td key={i}>{n}</td>)}</tr>)}</tbody></table></div>
 {!data.resultRows.some(x=>x.market===market)&&<p>No delivered orders yet.</p>}
 <input type="search" value={term} onChange={e=>find(e.target.value)} placeholder="Gift code or reward email"/><h2>Gift balances</h2>{cfg.deals.filter(d=>d.market===market&&d.credit&&d.code.toLowerCase().includes(term.toLowerCase())).map(d=><p key={d.code}>{d.code} · {Math.max(0,d.value-Number(data.spent.find(s=>s.market===market&&s.code===d.code)?.used||0)).toFixed(3)}</p>)}
 <h2>Earned points</h2><p>Delivered orders only. Returns excluded. Up to 1,000 balances.</p>
 {data.rewards.filter(x=>x.market===market&&x.email.toLowerCase().includes(term.toLowerCase())).map(x=><Redeem key={x.email} {...{x,b,cfg,commit,market}}/>)}</section>
}
function Rules({b,market,save}){
 const [t,change]=useState(b.tax[market]||{rate:0,included:true,number:''}),[v,set]=useState(b)
 return <section className="box toolkit"><h2>Tax & invoices · {market}</h2>
 <p>One rate on the discounted total including shipping. Confirm your applicable rate and invoice requirements before enabling.</p>
 <div className="toolrow"><label>VAT %<input type="number" step="any" min={0} max={100} value={t.rate} onChange={e=>change({...t,rate:+e.target.value})}/></label><label>Registration number<input value={t.number} maxLength={80} onChange={e=>change({...t,number:e.target.value})}/></label></div>
 <label className="check"><input type="checkbox" checked={t.included} onChange={e=>change({...t,included:e.target.checked})}/>Prices include VAT</label>
 <h3>All markets</h3><label>Invoice footer<textarea maxLength={800} value={v.invoice} onChange={e=>set({...v,invoice:e.target.value})}/></label>
 <label>Low stock threshold<input type="number" min={0} value={v.low} onChange={e=>set({...v,low:+e.target.value})}/></label>
 <label>Points per net merchandise currency unit<input type="number" min={0} value={v.points} onChange={e=>set({...v,points:+e.target.value})}/></label>
 <button className="primary" onClick={()=>save({...v,tax:{...b.tax,[market]:t}})}>Save business settings</button></section>
}
function Redeem({x,b,cfg,commit,market}){
 const [points,set]=useState(0),[value,change]=useState(0)
 const issued=b.loyalty.filter(y=>y.email===x.email&&y.market===market)
 const available=x.points-issued.reduce((n,y)=>n+y.points,0)
 function issue(){
 if(!confirm('Convert '+points+' points to '+value+' '+markets[market]+' credit?'))return
 const code=id().replaceAll('-','').slice(0,24).toUpperCase()
 commit({...cfg,business:{...b,loyalty:[...b.loyalty,{email:x.email,points,code,market}]},deals:[...cfg.deals,{code,market,type:'Fixed',credit:true,value,min:0,enabled:true}]})
 }
 return <details className="toolkit"><summary>{x.email} · {available} available</summary>
 {issued.map(y=><p key={y.code}>{y.points} points · {y.code}</p>)}
 <p>Issue a private bearer code. Anyone with the code can use the credit.</p>
 <div className="toolrow"><label>Points to spend<input type="number" value={points} onChange={e=>set(+e.target.value)}/></label>
 <label>Credit value<input type="number" value={value} onChange={e=>change(+e.target.value)}/></label>
 <button disabled={!Number.isInteger(points)||points<1||points>available||value<=0} onClick={issue}>Convert points</button></div></details>
}
function CampaignDesk({analytics,b,save,market,cfg,commit}){
 const [credit,multi]=useState(false)
 const [pixels,edit]=useState(b.pixels)
 const [template,set]=useState(b.template),[code,generate]=useState(()=>id().replaceAll('-','').slice(0,24).toUpperCase()),[value,amount]=useState(0)
 return <section className="box toolkit">
 <h2>Gift codes</h2><label className="check"><input type="checkbox" checked={credit} onChange={e=>multi(e.target.checked)}/>Reusable gift balance</label>
 <p>{credit?'Remaining credit carries forward. Cancelled orders restore credit. Returned orders require manual review.':'Single use on merchandise worth at least the voucher amount.'} Redeem in the checkout code field. Keep codes private.</p>
 <label>Code<input value={code} readOnly/></label><label>Value · {markets[market]}<input type="number" min={0} value={value} onChange={e=>amount(+e.target.value)}/></label>
 <button disabled={value<=0} onClick={()=>commit({...cfg,deals:[...cfg.deals,{type:'Fixed',market,value,code,credit,min:credit?0:value,limit:credit?0:1,enabled:true}]})}>Issue voucher</button>
 {cfg.deals.filter(d=>d.market===market&&d.credit).map(d=><p key={d.code}>{d.code} · Original value {d.value} · {d.enabled?'Enabled':'Disabled'}</p>)}
 {analytics&&<><h2>Conversion tracking</h2><p>Use public IDs only. Save empty values to disconnect. Store visitors must opt in before tags load.</p>
 {['google','meta','tiktok'].map((k,i)=><label key={k}>{['Google Analytics measurement ID','Meta Pixel ID','TikTok Pixel ID'][i]}<input value={pixels[k]||''} onChange={e=>edit({...pixels,[k]:e.target.value.trim()})}/></label>)}
 <button onClick={()=>save({pixels})}>Save tracking IDs</button></>}
 <h2>Follow-up email template</h2><p>Use {'{name}'} and {'{store}'}. Open a customer profile to prepare the message for review.</p>
 <textarea maxLength={2000} value={template} onChange={e=>set(e.target.value)}/><button onClick={()=>save({template})}>Save template</button>
 </section>
}
export function Business({analytics,rows,cfg,commit,market,api,refresh,demo,tab,setTab}){
 const b=cfg.business,save=(updates,items=rows)=>commit({...cfg,business:{...b,...updates}},items)
 const low=rows.filter(p=>p.prices[market]?.stock<=b.low&&p.status==='Active')
 const open=b.purchases.filter(p=>p.market===market&&['Ordered','In transit'].includes(p.status))
 return <div className="stack"><div className="sectionTabs" role="group" aria-label="Business">{['Alerts','Purchasing','Manual orders','Reports','Rewards','Tax & invoices','Backups'].filter(k=>k!=='Reports'||analytics).map(k=><button key={k} aria-pressed={tab===k} className={tab===k?'primary':''} onClick={()=>setTab(k)}>{k}</button>)}</div>
 {tab==='Alerts'?<section className="box toolkit"><h2>Notification center · {market}</h2>
 <p>{low.length} low stock · {open.length} open purchases · {b.drafts.filter(d=>d.market===market).length} draft orders</p>
 {low.map(r=><div key={r.sku} className="line">{r.title} · {r.sku}<b>{r.prices[market].stock} left</b></div>)}
 {open.map(p=><div key={p.id} className="line">{p.sku} · {p.status} · {p.supplier}<b>{p.eta&&p.eta<new Date().toISOString().slice(0,10)?'Overdue ':''}{p.eta}</b></div>)}</section>
 :tab==='Purchasing'?<Supply {...{b,save,rows,market}}/>:tab==='Manual orders'?<Manual {...{rows,market,api,refresh,b,save,demo}}/>:tab==='Reports'&&analytics?<Performance {...{api,market,demo,b,cfg,commit}}/>:tab==='Rewards'?<CampaignDesk {...{analytics,b,save,market,cfg,commit}}/>:tab==='Backups'?<Backups/>:<Rules {...{b,market,save}}/>}</div>
}
const archive='icm-backups-v1'
function db(){
 return new Promise<IDBDatabase>((ok,fail)=>{
 const r=indexedDB.open(archive,1)
 r.onupgradeneeded=()=>r.result.createObjectStore('versions',{keyPath:'rev'})
 r.onerror=()=>fail(r.error);r.onsuccess=()=>ok(r.result)
 })
}
export async function snapshot(rows,rev){
 if(localStorage.getItem(archive)!=='on')return
 try{
 const database=await db(),transaction=database.transaction('versions','readwrite'),s=transaction.objectStore('versions')
 s.put({rows:copy(rows),rev,at:Date.now()})
 const keys=s.getAllKeys();keys.onsuccess=()=>keys.result.slice(0,-7).forEach(k=>s.delete(k))
 transaction.onabort=()=>localStorage.setItem(archive,'failed')
 database.close()
 }catch{localStorage.setItem(archive,'failed')}
}
function Backups(){
 const [list,show]=useState([]),[enabled,toggle]=useState(localStorage.getItem(archive))
 useEffect(()=>{db().then(d=>{const req=d.transaction('versions').objectStore('versions').getAll();req.onsuccess=()=>show(req.result.reverse());d.close()}).catch(()=>toggle('failed'))},[enabled])
 return <section className="box toolkit"><h2>Automatic product backups</h2>
 <p>On this device only. Keeps seven recent product revisions including costs, stock and image links. Excludes orders, settings and media files. Use a private device.</p>
 <label className="check"><input type="checkbox" checked={enabled==='on'} onChange={e=>{const state=e.target.checked?'on':'off';localStorage.setItem(archive,state);toggle(state)}}/>Save on catalogue load and product changes</label>
 {enabled==='failed'&&<p role="alert">Browser storage unavailable. Check storage space.</p>}
 {list.map(v=><button key={v.rev} onClick={()=>{const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify({rows:v.rows})],{type:'application/json'}));a.download='products-'+v.rev+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000)}}>Export #{v.rev} · {new Date(v.at).toLocaleString()}</button>)}</section>
}
