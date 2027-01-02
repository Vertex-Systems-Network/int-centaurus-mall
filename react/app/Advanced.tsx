import {X as IconX,Plus as IconPlus} from 'lucide-react'
import {digits,markets} from '../../shared.mjs'
import React,{useState} from 'react'
import {observer} from 'mobx-react-lite'
import {UiSelect} from './runtime'
import {allocated,matches} from '../../advanced.mjs'
import {Facet} from './CatalogTools'

export const Specifications=observer(function Specifications({p,rows,ar}){
 return <section className="box toolkit"><h2>{ar?'مواصفات المنتج':'Product specifications'}</h2>
 <Facet label={ar?'نوع المنتج':'Product type'} items={rows.map(r=>r.kind)} single values={p.kind?[p.kind]:[]} change={v=>p.kind=v[0]||''} ar={ar}/>
 <label>Barcode / GTIN<input maxLength={90} value={p.barcode||''} onChange={e=>p.barcode=e.target.value}/></label>
 <h3>Unit cost & margin</h3>{Object.entries(p.prices).map(([m,a]:any)=>{const price=a.sale||a.price;return <label key={m}>{markets[m]} · {price>0&&a.cost!=null?((price-a.cost)/price*100).toFixed(1)+'%':'—'}<input type="number" min={0} step="any" value={a.cost??''} onChange={e=>a.cost=e.target.value===''?null:Number(e.target.value)}/></label>})}
 {(p.attributes||[]).map((x,i)=><div className="toolrow" key={i}><label>Field<input required maxLength={60} value={x.name} onChange={e=>x.name=e.target.value}/></label><label>Value<input required maxLength={300} value={x.value} onChange={e=>x.value=e.target.value}/></label><button type="button" aria-label="Remove field" onClick={()=>p.attributes.splice(i,1)}><IconX size={16} aria-hidden="true"/></button></div>)}
 <button type="button" disabled={p.attributes?.length>=24} onClick={()=>p.attributes=[...p.attributes||[],{name:'',value:''}]}><IconPlus size={16} aria-hidden="true"/>{ar?'إضافة حقل':'Custom field'}</button>
 </section>
})
function Condition({r,set}){
 const numeric=['stock','price'].includes(r.field)
 return <div className="toolrow"><UiSelect items={['category','brand','tags','kind','title','price','stock','attribute']} value={r.field} onValueChange={field=>set({...r,field,value:'',op:['stock','price'].includes(field)?'above':'is'})}/>
 <UiSelect items={numeric?['above','below']:['is','contains']} value={r.op} onValueChange={op=>set({...r,op})}/>
  {r.field==='attribute'&&<input maxLength={60} placeholder="Custom field name" required value={r.key||''} onChange={e=>set({...r,key:e.target.value})}/>}<input aria-label="Rule value"  required maxLength={120} type={numeric?'number':'text'} step="any" value={r.value} onChange={e=>set({...r,value:e.target.value})}/></div>
}
export const Rules=observer(function Rules({rows,market,cfg,save,ar}){
 const [r,set]=useState({name:'',field:'category',op:'is',value:''})
 const count=x=>rows.filter(p=>matches(p,x,market)).length
 return <details className="toolkit"><summary>{ar?'مجموعات تلقائية':'Automatic collections'} · {cfg.rules.length}</summary>
 <p>Membership updates with each product and stock change. Preview for {market} includes drafts.</p>
 {cfg.rules.map((x,i)=><div className="line" key={x.name}><span><b>{x.name}</b> · {[x,...x.more||[]].map(c=>[c.field==='attribute'?c.key:c.field,c.op,c.value].join(' ')).join(x.mode==='Any'?' OR ':' AND ')} · {count(x)} SKUs</span><button type="button" onClick={()=>set({...x})}>Edit</button><button className="danger" onClick={()=>confirm('Remove this rule?')&&save(cfg.rules.filter((_,j)=>i!==j))}>Remove</button></div>)}
 <form className="toolkit" onSubmit={e=>{e.preventDefault();save([...cfg.rules.filter(x=>x.name!==r.name.trim()),{...r,name:r.name.trim()}])}}>
 <label>Collection name<input maxLength={70} value={r.name} required onChange={e=>set({...r,name:e.target.value})}/></label>
 <label>Match conditions<UiSelect value={r.mode||'All'} items={['All','Any']} onValueChange={mode=>set({...r,mode})}/></label>
 <Condition r={r} set={set}/>
 {(r.more||[]).map((v,i)=><div key={i}><Condition r={v} set={next=>set({...r,more:r.more.map((x,j)=>j===i?next:x)})}/><button type="button" onClick={()=>set({...r,more:r.more.filter((_,j)=>i!==j)})}>Remove condition</button></div>)}
 <button type="button" disabled={r.more?.length>=9} onClick={()=>set({...r,more:[...r.more||[],{field:'brand',value:'',op:'is'}]})}><IconPlus size={16} aria-hidden="true"/> Condition</button>
 <button className="primary">{cfg.rules.some(x=>x.name===r.name.trim())?'Update rule':'Save rule'} · {r.value?count(r):0} SKUs</button></form></details>
})
export const Locations=observer(function Locations({rows,market,save,dirty,ar}){
 const [tracking,track]=useState('')
 const [from,origin]=useState(''),[to,dest]=useState(''),[units,amount]=useState(1)
 const [sku,pick]=useState(''),[q,set]=useState(''),[bins,edit]=useState(null)
 const options=rows.filter(p=>p.prices[market]&&[p.sku,p.title,p.barcode].join(' ').toLowerCase().includes(q.toLowerCase()))
 const row=rows.find(p=>p.sku===sku),a=row?.prices[market]
 React.useEffect(()=>{edit(null)},[a])
 const list=bins??a?.locations??[]
 const free=(a?.stock||0)-allocated({locations:list})
 function change(i,v){edit(list.map((x,j)=>i===j?{...x,...v}:x))}
 return <details className="box toolkit"><summary>{ar?'المواقع وحركة المخزون':'Locations & stock history'} · {market}</summary>
 <input type="search" placeholder="Product, barcode or SKU" onKeyDown={e=>{if(e.key==='Enter'){e.preventDefault();const found=options.filter(r=>r.sku===q.trim()||r.barcode===q.trim());if(found.length!==1)return alert('Scan a unique barcode or SKU');pick(found[0].sku);edit(null);origin('');dest('')}}} value={q} onChange={e=>set(e.target.value)}/>
 <UiSelect items={[{label:'Select SKU',value:''},...options.map(p=>({value:p.sku,label:p.sku+' · '+p.title}))]} value={sku} onValueChange={v=>{pick(v);edit(null);origin('');dest('')}}/>
 {a&&<><p>{a.stock} total · {free} unassigned. Sales use unassigned units first, then locations in order. Returns go to unassigned stock.</p>
 {list.map((x,i)=><div className="toolrow" key={i}><label>Location<input maxLength={60} value={x.name} onChange={e=>change(i,{name:e.target.value})}/></label><label>Units<input type="number" min={0} value={x.qty} onChange={e=>change(i,{qty:Number(e.target.value)})}/></label><button aria-label="Remove location" onClick={()=>edit(list.filter((_,j)=>j!==i))}><IconX size={16} aria-hidden="true"/></button></div>)}
 <div className="bar"><button disabled={list.length>=25} onClick={()=>edit([...list,{name:'',qty:0}])}><IconPlus size={16} aria-hidden="true"/> Location</button><button className="primary" disabled={dirty||!bins||free<0} onClick={()=>save(sku,list)}>Save allocation</button></div>
 {list.length>=2&&!bins&&<details className="toolkit"><summary>Transfer between locations</summary>
 <label>From<UiSelect items={[{value:'',label:'Source'},...list.map(b=>b.name)]} value={from} onValueChange={origin}/></label>
 <label>To<UiSelect items={[{value:'',label:'Destination'},...list.map(b=>b.name)]} value={to} onValueChange={dest}/></label>
 <label>Transfer units<input type="number" min={1} value={units} onChange={e=>amount(+e.target.value)}/></label>
 <button disabled={dirty||!from||!to||from===to||!Number.isInteger(units)||units<1||!(list.find(b=>b.name===from)?.qty>=units)||!list.some(b=>b.name===to)} onClick={()=>{
 if(confirm('Move '+units+' units from '+from+' to '+to+' now?'))save(sku,list.map(b=>({...b,qty:b.qty+(b.name===from?-units:b.name===to?units:0)})),units+' · '+from+' → '+to)
 }}>Transfer now</button>
 <label>Transfer tracking reference<input maxLength={70} value={tracking} onChange={e=>track(e.target.value)}/></label>
 <button disabled={dirty||!tracking.trim()||!from||!to||from===to||!Number.isInteger(units)||units<1||!(list.find(b=>b.name===from)?.qty>=units)||!list.some(b=>b.name===to)} onClick={()=>{
 if(confirm('Dispatch and remove these units from sellable stock?'))save(sku,list.map(b=>b.name===from?{...b,qty:b.qty-units}:b),'Dispatch · '+tracking,{delta:-units,transit:[...a.transit||[],{id:crypto.randomUUID(),from,to,units,tracking}]})
 }}>Dispatch transfer</button></details>}
 {(a.transit||[]).map(t=><div className="line" key={t.id}>{t.from} → {t.to} · {t.units} in transit · {t.tracking}
 <button disabled={!!bins||dirty} onClick={()=>{if(confirm('Receive '+t.units+' at '+t.to+'?'))save(sku,list.map(b=>b.name===t.to?{...b,qty:b.qty+t.units}:b),'Receive · '+t.tracking,{delta:t.units,transit:a.transit.filter(x=>x.id!==t.id)})}}>Receive transfer</button></div>)}
 {dirty&&<small>Save stock adjustments first.</small>}
 {(a.movements||[]).map((m,i)=><div className="line" key={i}><span>{new Date(m.at).toLocaleString()} · {m.reason}</span><strong>{m.change>0?'+':''}{m.change} → {m.balance}</strong></div>)}</>}
 </details>
})
export function CustomerFile({email,cfg,save,buyer}){
 const [p,set]=useState(()=>({...cfg.profiles.find(v=>v.email===email)||{email,labels:'',note:''}}))
 return <details className="toolkit"><summary>Customer profile · {email}</summary><label>Labels<input maxLength={200} value={p.labels} onChange={e=>set({...p,labels:e.target.value})}/></label>
 <label>Private notes<textarea maxLength={1000} value={p.note} onChange={e=>set({...p,note:e.target.value})}/></label>
 <button onClick={()=>save([...cfg.profiles.filter(v=>v.email!==email),...p.name||p.labels||p.note?[p]:[]])}>Save profile</button>{cfg.business.template&&<a href={'mailto:'+encodeURIComponent(email)+'?body='+encodeURIComponent(cfg.business.template.replaceAll('{name}',buyer?.name||'').replaceAll('{store}',cfg.name))}>Prepare follow-up email</a>}</details>
}
export function Delivery({order,api,done,disabled}){
 const [buyer,set]=useState({...order.details.buyer}),[busy,wait]=useState(false),[error,warn]=useState('')
 return <details className="toolkit noPrint"><summary>Edit delivery details</summary>
 <form className="toolkit" onSubmit={async e=>{e.preventDefault();wait(true);try{
 const result=await api('orders',{action:'address',id:order.id,buyer,version:order.details.version||0})
 done(result.details)
 }catch(e){warn(e.message)}finally{wait(false)}}}>
 {['name','phone','city','address'].map(k=><label key={k}>{k}<input required maxLength={300} value={buyer[k]} onChange={e=>set({...buyer,[k]:e.target.value})}/></label>)}
 {error&&<p role="alert">{error}</p>}<button disabled={disabled||busy} aria-busy={busy}>Update delivery</button></form></details>
}

export const Pricing=observer(function Pricing({rows,market,selected,save}){
 const [op,set]=useState('Set regular price'),[amount,enter]=useState('')
 const chosen=new Set(selected),changes=new Map(),places=digits(market)
 const clear=op==='Clear sale',sale=op==='Set sale price'
 let valid=clear||amount!==''&&Number.isFinite(+amount)
 for(const row of rows){
 const a=row.prices[market]
 if(!chosen.has(row.sku)||!a)continue
 const price=sale||clear?a.price:op==='Change by %'?Number((a.price*(1+Number(amount)/100)).toFixed(places)):Number(amount)
 const discount=clear?null:sale?Number(amount):a.sale
 if(price<=0||discount!==null&&(discount<=0||discount>=price))valid=false
 changes.set(row.sku,{...a,price,sale:discount})
 }
 return <details className="box toolkit"><summary>Bulk pricing · {markets[market]} · {changes.size} SKUs</summary>
 <UiSelect value={op} items={['Set regular price','Change by %','Set sale price','Clear sale']} onValueChange={set}/>
 {!clear&&<input type="number" step="any" aria-label="Price adjustment" value={amount} onChange={e=>enter(e.target.value)}/>}
 <p>{chosen.size-changes.size} skipped outside this market. Sale must be below regular price.</p>
 <div style={{maxHeight:240,overflow:'auto'}}>{rows.filter(r=>changes.has(r.sku)).map(r=>{
 const a=r.prices[market],b=changes.get(r.sku)
 return <div className="line" key={r.sku}><b>{r.sku}</b><span>{a.price} / {a.sale??'—'} → {b.price} / {b.sale??'—'}</span></div>
 })}</div>
 <button disabled={!valid||!changes.size} onClick={()=>{if(confirm('Update '+changes.size+' prices in '+market+'?'))save(rows.map(r=>changes.has(r.sku)?{...r,prices:{...r.prices,[market]:changes.get(r.sku)}}:r))}}>Apply prices</button>
 </details>
})

export function Amend({order,api,products,cfg,disabled,money,done}){
 const d=order.details
 const [lines,set]=useState(()=>d.lines.map(x=>[x.sku,x.n]))
 const [code,enter]=useState(cfg.deals.some(x=>x.code===d.code&&x.market===d.market&&x.automatic)?'':d.code||'')
 const [preview,show]=useState(null),[busy,wait]=useState(false),[error,warn]=useState('')
 const [filter,find]=useState('')
 async function run(){
 wait(true);warn('')
 try{
 const response=await api('orders',{action:preview?'amend':'reprice',id:order.id,version:d.version||0,lines,code,preview})
 if(preview)done(response.details)
 else show(response)
 }catch(e){warn(e.message);show(null)}finally{wait(false)}
 }
 return <details className="toolkit noPrint"><summary>Edit order items</summary>
 <fieldset disabled={disabled||busy}>
 <p>Current prices, shipping and promotions apply to every line.</p>
 {lines.map(([sku,n],i)=><label className="toolrow" key={i}>{sku}
 <input aria-label={'Units '+sku} type="number" value={n} min={1} max={99} onChange={e=>{set(lines.map((x,j)=>i===j?[sku,+e.target.value]:x));show(null)}}/>
 <button onClick={()=>{set(lines.filter((_,j)=>j!==i));show(null)}}>Remove</button></label>)}
 <input type="search" placeholder="Search available products" value={filter} onChange={e=>find(e.target.value)}/>
 <UiSelect value="" items={[{label:'Add item',value:''},...products.filter(x=>x.status==='Active'&&x.prices[d.market]&&!lines.some(([id])=>id===x.sku)&&(x.title+' '+x.sku).toLowerCase().includes(filter.toLowerCase())).map(x=>({value:x.sku,label:x.title+' · '+x.sku}))]} onValueChange={sku=>{if(sku){set([...lines,[sku,1]]);show(null)}}}/>
 <label>Coupon<input value={code} onChange={e=>{enter(e.target.value);show(null)}}/></label>
 {preview&&<>{preview.lines.map((x,i)=><p key={i}>{x.title} × {x.n} · {money(x.price*x.n,d.market)}</p>)}<p>Shipping {preview.shipping} · Discount {preview.discount}</p><strong>{money(d.total,d.market)} → {money(preview.total,d.market)}</strong></>}
 {error&&<p role="alert">{error}</p>}
 <button aria-busy={busy} disabled={!lines.length} onClick={run}>{preview?'Confirm changes & update stock':'Preview revised total'}</button>
 </fieldset></details>
}
