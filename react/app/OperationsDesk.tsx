import React,{useState,useEffect} from 'react'
import {UiSelect} from './runtime'
import {Trash2,Plus,Barcode,Printer,Download,ArrowUpRight} from 'lucide-react'
import {markets,digits} from '../../shared.mjs'
const names={bundles:'Bundles',accounts:'B2B catalogs',flows:'Workflows',segments:'Segments',reports:'Reports',apps:'Hosted apps'}
const blank={name:'',enabled:true,parts:[],off:0,skus:[],email:'',percent:10,units:1,trigger:'Order created',condition:'Total',min:0,action:'Tag',text:'',days:30,orders:1,group:'date',url:'',version:1}
const price=(n,m)=>markets[m]+' '+Number(n).toFixed(digits(m))
function Export({list}){
 return <button disabled={!list.length} onClick={()=>{
 const a=document.createElement('a')
 a.href=URL.createObjectURL(new Blob([JSON.stringify(list,null,2)],{type:'application/json'}));a.download='operations.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),3000)
 }}><Download size={16}/>Export JSON</button>
}
function Analysis({rule,rows,segment,m}){
 const groups=new Map()
 for(const r of rows){
 if(segment&&r.source==='POS')continue
 if(rule.days&&Date.parse(r.created_at)<Date.now()-rule.days*86400000||['Cancelled','Returned'].includes(r.status))continue
 const k=segment?r.buyer.email.toLowerCase():rule.group==='date'?new Date(r.created_at).toISOString().slice(0,10):rule.group==='city'?r.buyer.city:r[rule.group]||'Unassigned'
 const g=groups.get(k)||{label:k,count:0,value:0}
 g.count++;g.value=Number((g.value+Number(r.total)).toFixed(digits(m)));groups.set(k,g)
 }
 const list=[...groups.values()].filter(x=>x.count>=rule.orders&&x.value>=rule.min).sort((a,b)=>b.value-a.value)
 const [q,find]=useState('')
 const filtered=list.filter(x=>x.label.toLowerCase().includes(q.toLowerCase()))
 return <details><summary>{list.length} matching {segment?'customers':'groups'} · {rule.days||'All'} days</summary>
 <div className="toolrow"><input type="search" placeholder="Filter results" value={q} onChange={e=>find(e.target.value)}/><Export list={filtered}/></div>
 {filtered.map(x=><div className="line" key={x.label}><span>{x.label} · {x.count} orders</span><strong>{price(x.value,m)}</strong></div>)}</details>
}
const notes={
 bundles:'Choose components and quantities. Each full set earns the fixed saving. The best bundle or automatic merchandise offer applies. A manual code overrides it. Stock comes from the individual SKUs.',
 accounts:'Select a catalog for assisted sales at the counter. Only the saved company email and eligible products qualify. An empty selection includes all active products.',
 flows:'When an order is created or its status changes, matching rules create a tag, review or task in the queue. Rules apply to future events.',
 segments:'Group orders by email. Minimum spend and order count must both match. Cancellations and returned orders are excluded.',
 reports:'Group orders and filter by minimum group value and count. Includes pending orders. Excludes cancelled and returned orders. Enable Sales analytics in Marketplace to view reports.',
 apps:'Install a trusted developer’s hosted HTTPS app. It runs only when opened in a sandbox. It receives no store credentials or order data. The provider must allow embedding. Each installation is specific to this market.'
}
export function Desk({cfg,rows,m,api,save,demo,refresh,apps=false}){
 const [tab,choose]=useState(apps?'apps':sessionStorage.getItem('desk-tab')||'queue'),[data,set]=useState(null),[err,error]=useState(''),[busy,wait]=useState(false),[q,find]=useState(''),[d,edit]=useState(blank),[original,pick]=useState(''),[sku,select]=useState(''),[n,number]=useState(1),[url,launch]=useState('')
 const list=cfg.ops[tab]||[],items=rows.filter(r=>r.status==='Active'&&r.prices[m])
 function reset(){edit(blank);pick('');find('');select('');number(1);error('');launch('')}
 async function reload(){
 if(apps||demo)return
 wait(true)
 try{const snapshot=await api('desk?market='+m);if(tab==='reports'&&!snapshot.reports)choose('queue');set(snapshot)}catch(e){error(e.message)}finally{wait(false)}
 }
 useEffect(()=>{reload()},[])
 const commit=next=>save({...cfg,ops:{...cfg.ops,[tab]:next}})
 const patch=delta=>edit({...d,...delta})
 const field=(key,label,type='text')=><label>{label}<input type={type} min={type==='number'?0:undefined} step="any" required maxLength={key==='url'?500:120} value={d[key]} onChange={e=>patch({[key]:type==='number'?+e.target.value:e.target.value})}/></label>
 const option=(key,label,items)=><label>{label}<UiSelect value={d[key]} items={items} onValueChange={v=>patch({[key]:v})}/></label>
 function submit(e){
 e.preventDefault()
 if(tab==='apps'&&original&&d.version<=list.find(x=>x.market===m&&x.name===original).version)return error('Increase the version to update this app.')
 const row={...d,market:m,enabled:apps?false:d.enabled}
 commit([...list.filter(x=>!(x.name===original&&x.market===m)),row])
 }
 async function act(o,mode,index=-1){
 wait(true);error('')
 try{
 if(mode==='complete'){
 if(!confirm('Confirm stock can be restored now. For returns, confirm goods received. Settle any refund separately.'))return
 await api('orders',{id:o.id,status:o.service.target});refresh();return
 }
 await api('desk',{mode,id:o.id,index,at:o.work[index]?.at})
 await reload()
 }catch(e){error(e.message)}finally{wait(false)}
 }
 const contains=s=>s.toLowerCase().includes(q.trim().toLowerCase())
 const queue=data?.queue.filter(o=>contains([o.id,o.buyer.name,o.status,o.service?.reason,...o.flags,...o.work.map(w=>w.text)].join(' ')))||[]
 const show=list.filter(x=>x.market===m&&contains(x.name))
 return <fieldset disabled={busy} className="stack ops">
 {!apps&&<div className="sectionTabs">{Object.entries({queue:'Review queue',counter:'Point of sale',...names}).filter(([k])=>k!=='apps'&&(k!=='reports'||data?.reports)).map(([k,title])=><button key={k} aria-pressed={k===tab} onClick={()=>{reset();choose(k);sessionStorage.setItem("desk-tab",k)}}>{title}</button>)}</div>}
 {busy&&<progress/>}{err&&<p className="error" role="alert">{err}</p>}
 {tab==='counter'?<Counter {...{items,m,api,demo,refresh}} accounts={cfg.ops.accounts.filter(x=>x.enabled&&x.market===m)}/>:tab==='queue'?<>
 <section className="box toolkit"><div className="bar"><h2>Review queue · {m}</h2><button onClick={reload}>Refresh queue</button></div>
 <details className="addon-guide"><summary>Order review guide</summary>
 <p>Customers use the private receipt link after checkout. A cancellation can be requested until fulfillment starts. Returns can be requested on delivered orders. The link expires after 90 days.</p>
 <p>Review the reason and approval status, then complete after physically receiving returns. Confirm payment refunds separately. A duplicate order, repeated returns or a large line can flag an order for manual review.</p>
 <p>For abandoned bags, activate Resend in Marketplace and record consent. Subscribed shoppers who opt in at checkout can receive a seven-day bag link after one hour if no matching order exists.</p></details><p>Oldest 250 open orders. Risk indicators are prompts for review. Approval alone does not refund or restock.</p>
 <input type="search" placeholder="Reference, buyer, flag or task" value={q} onChange={e=>find(e.target.value)}/>
 {!queue.length&&!busy&&<p>{demo?'Use a connected store to review requests.':'No matching open tasks.'}</p>}</section>
 {queue.map(o=><section key={o.id} className="box toolkit"><h2>#{o.id.slice(0,8)} · {o.status} · {price(o.total,m)}</h2><p>{o.buyer.name} · {o.buyer.email} · {o.buyer.phone}</p>
 {o.flags.length>0&&!o.reviewed&&<div className="bar"><b>{o.flags.join(' · ')}</b><button onClick={()=>act(o,'review')}>Mark reviewed</button></div>}
 {['Approved','Requested'].includes(o.service?.state)&&<><p>{o.service.target==='Cancelled'?'Cancellation':'Return'} · {o.service.state} · {o.service.reason}</p>
 {o.service.state==='Requested'?<div className="bar">{(o.service.target==='Cancelled'?['Pending','Confirmed']:['Delivered']).includes(o.status)&&<button onClick={()=>act(o,'Approved')}>Approve</button>}<button className="danger" onClick={()=>act(o,'Declined')}>Decline</button></div>:<button onClick={()=>act(o,'complete')}>Complete and restock</button>}</>}
 {o.work.map((w,i)=>!w.done&&<div key={i} className="line"><span>{w.trigger} · {w.action} · {w.text}</span><button onClick={()=>act(o,'done',i)}>Done</button></div>)}</section>)}</>:<>
 <section className="box toolkit"><h2>{names[tab]} · {m}</h2><p>{notes[tab]}</p>
 {apps&&<details className="addon-guide"><summary>Hosted app integration guide</summary><p>Use a separate HTTPS origin and a page that permits embedding by this store. Review the publisher first. The app runs with allow-scripts only. It cannot use the admin session as an API, access the parent DOM, open popups or receive automatic customer exports. No store API key is needed.</p><p>Test the URL in a separate development market. Activate and launch. For blank frames check the publisher’s frame restrictions. Edit with a higher version to replace an installation. Re-activate after review. Disable or uninstall to remove launch access.</p></details>}
 {['segments','reports'].includes(tab)&&<p>Based on {data?.rows.length||0} most recent orders in this market. {data?.more?'Capped at 1,000 orders. ':''}Zero days includes the entire selection.</p>}
 {tab==='bundles'&&<label className="check"><input type="checkbox" checked={cfg.ops.combineShipping} onChange={e=>save({...cfg,ops:{...cfg.ops,combineShipping:e.target.checked}})}/>Combine unlimited automatic shipping with merchandise discounts across markets. Excludes credit and shipping codes.</label>}
 <form className="toolkit" onSubmit={submit}>
 {field('name','Name')}
 {tab==='apps'&&<div className="toolrow">{field('url','Hosted app URL','url')}{field('version','Version','number')}</div>}
 {tab==='flows'&&<><div className="toolrow">{option('trigger','When',['Order created','Confirmed','Shipped','Delivered','Returned','Cancelled'])}{option('condition','Check',['Total','Units','Risk flags'])}{field('min','At least','number')}</div><div className="toolrow">{option('action','Then',['Tag','Task','Review'])}{field('text','Label or instruction')}</div></>}
 {['segments','reports'].includes(tab)&&<div className="toolrow">{tab==='reports'&&option('group','Group by',['date','status','city','source','campaign','company'])}{field('days','Last days','number')}{field('orders','Minimum orders','number')}{field('min','Minimum '+markets[m],'number')}</div>}
 {tab==='accounts'&&<div className="toolrow">{field('email','Company email','email')}{field('percent','Discount %','number')}{field('units','Minimum units','number')}</div>}
 {tab==='bundles'&&field('off','Saving per set · '+markets[m],'number')}
 {['bundles','accounts'].includes(tab)&&<><div className="toolrow"><UiSelect aria-label="Product" value={sku} items={[{value:'',label:'Choose component'},...items.map(x=>({value:x.sku,label:x.title+' · '+x.sku}))]} onValueChange={select}/>
 {tab==='bundles'&&<label>Quantity<input type="number" min="1" max="99" value={n} onChange={e=>number(+e.target.value)}/></label>}
 <button type="button" disabled={!sku} onClick={()=>{patch(tab==='bundles'?{parts:[...d.parts.filter(x=>x.sku!==sku),{sku,units:n}]}:{skus:[...new Set([...d.skus,sku])]});select('')}}><Plus size={16}/>Include</button></div>
 {(tab==='bundles'?d.parts:d.skus.map(sku=>({sku}))).map(x=><div key={x.sku} className="line">{x.sku} {x.units&&'× '+x.units}<button type="button" onClick={()=>patch({parts:d.parts.filter(y=>y.sku!==x.sku),skus:d.skus.filter(s=>s!==x.sku)})}>Remove</button></div>)}</>}
 <div className="bar"><button className="primary" disabled={demo}>{original?'Update':apps?'Install disabled':'Save'} {names[tab]}</button>{original&&<button type="button" onClick={reset}>Cancel</button>}</div></form>
 <input type="search" placeholder="Filter by name" value={q} onChange={e=>find(e.target.value)}/>
 {!show.length&&<p>No matching entries.</p>}</section>
 {show.map(x=><section className="box toolkit" key={x.name}><div className="bar"><h3>{x.name} {apps&&'v'+x.version}</h3><span className="chip">{x.enabled?'Active':'Off'}</span></div>
 {apps&&<p>{x.url}</p>}
 {tab==='bundles'&&<p>{x.parts.map(p=>p.units+' × '+p.sku).join(' + ')} · Save {price(x.off,m)}</p>}
 {tab==='accounts'&&<p>{x.email} · {x.percent}% · {x.units}+ units · {x.skus.join(', ')||'All products'}</p>}
 {tab==='flows'&&<p>{x.trigger} · {x.condition} ≥ {x.min} · {x.action} · {x.text}</p>}
 <div className="bar"><button onClick={()=>{pick(x.name);edit({...blank,...x});document.querySelector('.ops form')?.scrollIntoView()}}>Edit</button>
 <button onClick={()=>commit(list.map(v=>v===x?{...v,enabled:!x.enabled}:v))}>{x.enabled?'Disable':'Activate'}</button>
 <button className="danger" onClick={()=>confirm('Remove '+x.name+'?')&&commit(list.filter(v=>v!==x))}><Trash2 size={16}/>{apps?'Uninstall':'Delete'}</button></div>
 {apps&&x.enabled&&<><button onClick={()=>launch(url===x.url?'':x.url)}><ArrowUpRight size={16}/>{url===x.url?'Close':'Launch sandbox'}</button>
 {url===x.url&&<iframe title={x.name} referrerPolicy="no-referrer" sandbox="allow-scripts" src={'/api/launcher?'+new URLSearchParams({name:x.name,market:m})} style={{width:'100%',height:460,border:0}}/>}</>}
 {x.enabled&&data&&['segments','reports'].includes(tab)&&<Analysis rule={x} rows={data.rows} segment={tab==='segments'} m={m}/>}</section>)}
 </>}
 </fieldset>
}
function Counter({items,m,api,demo,accounts,refresh}){
 const [lines,L]=useState([]),[company,C]=useState(''),[bill,B]=useState(null),[cash,P]=useState(''),[scan,S]=useState(''),[buyer,F]=useState({name:'',email:'',phone:'',address:'',city:''}),[err,E]=useState(''),[busy,W]=useState(false),[sale,R]=useState(null),[id]=useState(()=>crypto.randomUUID())
 const account=accounts.find(x=>x.name===company),pos=!account
 const available=items.filter(x=>!account?.skus.length||account.skus.includes(x.sku))
 function set(next){B(null);L(next);E('')}
 function add(s){
 const matches=available.filter(p=>p.sku===s||p.barcode===s)
 if(!s||matches.length!==1)return E('Use one unique SKU or barcode.')
 const n=(lines.find(x=>x[0]===matches[0].sku)?.[1]||0)+1
 if(n>matches[0].prices[m].stock||n>99)return E('Not enough stock or quantity limit reached.')
 set([...lines.filter(x=>x[0]!==matches[0].sku),[matches[0].sku,n]]);S('')
 }
 async function pay(){
 W(true);E('')
 const order={id,market:m,lines,company,pos,buyer:pos?{name:'Walk-in',city:'Store',address:'Counter',email:id+'@walkin.invalid',phone:'0000000'}:buyer}
 try{
 if(!bill)return B(await api('deskQuote',order))
 if(!confirm(pos?'Record cash received and deduct inventory?':'Place this company COD order?'))return
 const result=await api('manual',{...order,cash:Number(cash),total:bill.total})
 R(result.id)
 }catch(e){E(e.message);B(null)}finally{W(false)}
 }
 return <fieldset disabled={busy} className="box toolkit">
 <h2><Barcode size={22}/> Sales counter · {markets[m]}</h2>
 {!sale&&<p>Use a keyboard barcode scanner followed by Enter or browse active products. Walk-in sales record cash as delivered. Company orders require delivery details and use COD.</p>}
 {!sale?<><UiSelect aria-label="Customer type" items={[{value:'',label:'Walk-in · cash'},...accounts.map(x=>x.name)]} value={company} onValueChange={v=>{C(v);set([]);F({...buyer,email:accounts.find(x=>x.name===v)?.email||''})}}/>
 {account&&<div className="toolrow">{Object.keys(buyer).map(k=><label key={k}>{k}<input value={buyer[k]} readOnly={k==='email'} onChange={e=>{B(null);F({...buyer,[k]:e.target.value})}}/></label>)}</div>}
 <div className="toolrow"><input placeholder="Scan barcode or type SKU" value={scan} onChange={e=>S(e.target.value)} onKeyDown={e=>{if(e.key==='Enter'){e.preventDefault();add(scan.trim())}}}/><button onClick={()=>add(scan.trim())}>Add item</button>
 <UiSelect value="" aria-label="Find SKU" items={[{value:'',label:'Browse products'},...available.map(x=>({value:x.sku,label:x.title+' · '+x.sku}))]} onValueChange={v=>v&&add(v)}/></div></>:<h3>Receipt · {sale}</h3>}
 {lines.map(([sku,n])=><div className="line" key={sku}><span>{items.find(p=>p.sku===sku)?.title} · {sku} × {n}</span>{!sale&&<><button onClick={()=>add(sku)}>Add one</button><button onClick={()=>set(lines.filter(x=>x[0]!==sku))}>Remove</button></>}</div>)}
 {bill&&<><p>Subtotal {price(bill.subtotal,m)} · Discount {price(bill.discount,m)} · Delivery {price(bill.shipping,m)} · VAT {price(bill.vat||0,m)}</p><h2>Total {price(bill.total,m)}</h2>
 {pos&&<><label>Cash received<input type="number" min={bill.total} step="any" value={cash} readOnly={!!sale} onChange={e=>P(e.target.value)}/></label><b>Change {price(Math.max(0,Number(cash)-bill.total),m)}</b></>}</>}
 {err&&<p role="alert">{err}</p>}
 {sale?<div className="bar noPrint"><button onClick={()=>window.print()}><Printer size={16}/>Print receipt</button><button onClick={refresh}>Next sale</button></div>:<button aria-busy={busy} className="primary" disabled={!lines.length||demo||!!bill&&pos&&(!cash||Number(cash)<bill.total)} onClick={pay}>{!bill?'Calculate sale':pos?'Record cash sale':'Place company order'}</button>}
 </fieldset>
}
