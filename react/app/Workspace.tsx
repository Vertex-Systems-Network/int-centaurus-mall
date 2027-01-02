import {quote} from '../../commerce.mjs'
import {delivery} from '../../workspace.mjs'
import {wallTime,utcTime} from '../../regional.mjs'
import React,{useEffect,useState} from 'react'
import {UiSelect} from './runtime'
import {adjustInventory} from '../../workspace.mjs'
import {markets} from '../../shared.mjs'
import {ArrowRight,Search,Truck,Boxes,ClipboardList,Trash2,Check,Plus,Star} from 'lucide-react'
export function Schedule({value,set,zone='Asia/Dubai'}){
 const [error,msg]=useState('')
 return <label>Publish automatically<input type="datetime-local" value={value?wallTime(value,zone):''} onChange={e=>{try{set(e.target.value?utcTime(e.target.value,zone):'');msg('')}catch(err){msg(err.message)}}}/><small>{zone} · Leave blank to keep as draft.</small>{error&&<span role="alert">{error}</span>}</label>
}
export function Finder({api,cfg,rows,open,edit,order,customer,close,ar}){
 const [q,set]=useState(''),[matches,list]=useState([]),[err,msg]=useState('')
 useEffect(()=>{
 let alive=true;list([]);msg('')
 if(q.trim().length<2)return
 const timer=setTimeout(()=>Promise.all(['Orders','Customers'].map(view=>api('orders',{action:'search',view,q}))).then(([a,b])=>{if(alive)list([...a.slice(0,5).map(o=>['#'+o.id.slice(0,8)+' · '+o.details.buyer.name,()=>order(o)]),...b.slice(0,5).map(c=>[c.email,()=>customer(c.buyer)])])}).catch(e=>{if(alive)msg(e.message)}),280)
 return()=>{alive=false;clearTimeout(timer)}
 },[q])
 const search=s=>s.toLowerCase().includes(q.toLowerCase())
 const options=[...rows.filter(r=>search(r.title+' '+r.sku)).slice(0,6).map(r=>[r.title+' · '+r.sku,()=>edit(r)]),...matches,...cfg.publishing.docs.filter(d=>d.kind!=='product'&&search(d.title)).slice(0,6).map(d=>[d.title,()=>open(d.kind==='page'?'Pages':'Blog',d.id)])]
 return <dialog className="quickFind" ref={e=>{if(e&&!e.open)e.showModal()}} onCancel={close}><div className="bar"><b>{ar?'البحث في المتجر':'Search store'}</b><button onClick={close}>Close</button></div><input autoFocus placeholder="Products, orders, customers and content" value={q} onChange={e=>set(e.target.value)}/>{err&&<p>{err}</p>}<div className="workColumn">{options.map(([label,run],i)=><button key={i} onClick={()=>{close();run()}}>{label}<ArrowRight size={15}/></button>)}</div></dialog>
}
export function Summary({api,cfg,rows,m,go,demo}){
 const [days,set]=useState('7'),[report,show]=useState(null),[err,msg]=useState(''),[hidden,toggle]=useState(()=>JSON.parse(localStorage.getItem('icm-widgets')||'[]'))
 useEffect(()=>{let active=true;show(null);if(!demo)api('integrations/overview?market='+m+'&days='+days).then(r=>{if(active)show(r)}).catch(e=>msg(e.message));return()=>{active=false}},[days,m])
 const tasks=[['Products',rows.some(r=>r.status==='Active'&&r.prices[m])],['Markets',cfg.shipping[m]!=null],['Pages',cfg.publishing.docs.some(x=>x.status==='Published'&&x.kind==='page')],['Marketing',Object.values(cfg.marketing?.[m]||{}).some(x=>x?.enabled)]]
 return <section className="box workCard"><div className="bar"><h2>Performance</h2><UiSelect items={['7','30','90'].map(value=>({value,label:value+' days'}))} value={days} onValueChange={set}/></div>
 {err&&<p>{err}</p>}
 {!hidden.includes('Sales')&&report&&<div className="workPair">{['orders','sales'].map(k=><div key={k} className="miniMetric"><small>{k==='orders'?'Orders':'Delivered sales'}</small><strong>{k==='sales'?markets[m]+' ':''}{report[k]}</strong><small>Previous period · {report['prev'+k]}</small></div>)}</div>}
 {!hidden.includes('Setup')&&<div className="toolrow">{tasks.map(([k,ok])=><button key={k} onClick={()=>go(k)}>{ok?<Check size={16}/>:<Plus size={16}/>}{k}</button>)}</div>}
 <details><summary>Dashboard widgets</summary>{['Sales','Setup'].map(k=><label className="check" key={k}><input type="checkbox" checked={!hidden.includes(k)} onChange={()=>{const v=hidden.includes(k)?hidden.filter(x=>x!==k):[...hidden,k];toggle(v);localStorage.setItem('icm-widgets',JSON.stringify(v))}}/>{k}</label>)}</details></section>
}
export function Rates({cfg,m,update,rows}){
 const rules=cfg.deliveryRules,blank={market:m,city:'',sku:'',fee:0,minWeight:0,maxWeight:0,limit:0,block:false}
 const [r,set]=useState(blank),[i,edit]=useState(-1)
 const patch=o=>set({...r,...o})
 return <section className="box workCard"><h2><Truck/>Shipping and COD rules · {markets[m]}</h2><small>Set a base delivery fee first. The first matching rule applies. Zero means no upper limit. Save changes to publish.</small>
 {rules.map((v,j)=>v.market===m&&<div className="bar" key={j}><button onClick={()=>{set(v);edit(j)}}>{v.city||'All cities'} · {v.sku||'All products'} · {v.minWeight}–{v.maxWeight||'∞'} g · {v.fee} {markets[m]}{v.block?' · No COD':''}</button><button onClick={()=>{update(rules.filter((_,n)=>n!==j));edit(-1);set(blank)}}>Remove</button></div>)}
 <div className="toolrow"><label>City<input value={r.city} onChange={e=>patch({city:e.target.value})}/></label>
 <label>Product<UiSelect items={[{value:'',label:'All products'},...rows.filter(x=>x.prices[m]).map(x=>({label:x.title+' · '+x.sku,value:x.sku}))]} value={r.sku} onValueChange={sku=>patch({sku})}/></label>
 {['minWeight','maxWeight','fee','limit'].map((k,n)=><label key={k}>{['Minimum grams','Maximum grams','Delivery fee','COD maximum'][n]}<input type="number" min="0" value={r[k]} onChange={e=>patch({[k]:Number(e.target.value)})}/></label>)}</div>
 <div className="bar"><label className="check"><input type="checkbox" checked={r.block} onChange={e=>patch({block:e.target.checked})}/>Disable cash on delivery</label><button onClick={()=>{update(i<0?[...rules,r]:rules.map((v,j)=>j===i?r:v));set(blank);edit(-1)}}>{i<0?'Add shipping rule':'Update rule'}</button></div></section>
}
export function Stock({rows,m,save}){
 const [s,select]=useState(''),[action,mode]=useState('Reserve'),[n,qty]=useState(1),[reason,note]=useState(''),[err,msg]=useState('')
 const p=rows.find(r=>r.sku===s)?.prices[m]
 return <details className="box toolkit"><summary>Stock reservations, damage and counts</summary>
 <UiSelect items={[{value:'',label:'Choose product'},...rows.filter(r=>r.prices[m]).map(r=>({label:r.title+' · '+r.sku,value:r.sku}))]} value={s} onValueChange={select}/>
 {p&&<><div className="toolrow"><span>Available · {p.stock}</span><span>Reserved · {p.reserved||0}</span><span>Damaged · {p.damaged||0}</span></div>
 <div className="toolrow"><UiSelect items={['Reserve','Release','Damaged','Restore','Recount']} value={action} onValueChange={mode}/><label>Units<input type="number" min={0} value={n} onChange={e=>qty(+e.target.value)}/></label><label>Reason<input value={reason} onChange={e=>note(e.target.value)}/></label>
 <button onClick={()=>{try{const next=structuredClone(rows);adjustInventory(next.find(x=>x.sku===s).prices[m],action,n,reason);save(next);note('');msg('')}catch(e){msg(e.message)}}}>Record adjustment</button></div>{err&&<p role="alert">{err}</p>}
 <small>Recount sets the available balance. Reserved and damaged units are excluded from checkout.</small>
 {p.movements?.map((v,i)=><p key={i}>{new Date(v.at).toLocaleString()} · {v.reason} · {v.change} → {v.balance}</p>)}</>}</details>
}
export function Recovery({api}){
 const [list,set]=useState([]),[cursor,next]=useState(''),[status,say]=useState('')
 async function load(c=''){say('Loading…');try{const r=await api('integrations/recovery?cursor='+encodeURIComponent(c));set([...(c?list:[]),...r.entries]);next(r.cursor);say(r.entries.length?'':'No reminders in this batch')}catch(e){say(e.message)}}
 return <details className="box toolkit"><summary>Cart and checkout recovery</summary><small>Only reminders requested by subscribers appear here. Purchases are checked before sending.</small><button onClick={()=>load()}>Refresh reminders</button>{status}{list.map((r,i)=><div key={i} className="bar"><b>{r.stage==='cart'?'Cart':'Checkout'}</b><span>{r.market} · {new Date(r.at).toLocaleString()}</span>{r.lines?.map(([s,n])=>s+' × '+n).join(', ')}</div>)}{cursor&&<button onClick={()=>load(cursor)}>Next</button>}</details>
}

export function CheckoutTest({rows,cfg,m}){
 const [city,location]=useState(''),[sku,pick]=useState(''),[units,set]=useState(1)
 const possible=rows.filter(r=>r.status==='Active'&&r.prices[m]?.stock>0)
 const missing=[!cfg.activeMarkets.includes(m)&&'Activate market',!possible.length&&'Add an active product with stock',cfg.shipping[m]==null&&'Set a delivery fee',(!cfg.email||!cfg.privacy||!cfg.returns||!cfg.shippingPolicy)&&'Complete contact and policy links',markets[m]==='XXX'&&'No settlement currency'].filter(Boolean)
 const input={market:m,buyer:{city},lines:[[sku,units]]}
 let result,err
 if(sku&&!missing.length){
 try{
 const q=quote(input,structuredClone(rows),cfg)
 const zone=delivery(cfg,input,rows,q.lines)
 result=zone?.block||zone?.limit&&q.total>zone.limit?'COD unavailable':markets[m]+' '+q.total
 }catch(e){err=e.message}
 }
 return <section className="box workCard"><h2>Checkout simulator</h2>
 <p>Local price and COD check only. No order, stock change or payment.</p>
 {missing.length?missing.map(x=><p key={x}>{x}</p>):<div className="toolrow">
 <label>Product<UiSelect value={sku} items={[{value:'',label:'Choose product'},...possible.map(r=>({value:r.sku,label:r.title+' · '+r.sku}))]} onValueChange={pick}/></label>
 <label>City<input value={city} onChange={e=>location(e.target.value)}/></label>
 <label>Units<input type="number" min="1" max="99" value={units} onChange={e=>set(+e.target.value)}/></label>
 <strong role="status">{err||result}</strong></div>}</section>
}
