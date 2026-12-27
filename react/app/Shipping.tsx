import React,{useEffect,useState} from 'react'

export function Credentials({provider,connection,run}){
 const [values,edit]=useState({}),[open,toggle]=useState(false)
 const [sender,set]=useState({})
 const fields=connection.fields
 async function save(){
 const data={...values}
 if(fields.includes('SHIP_FROM_JSON'))data.SHIP_FROM_JSON=JSON.stringify(sender)
 if(await run('configure',{provider,mode:'save',values:data})){edit({});set({});toggle(false)}
 }
 return <div className="toolkit">
 <div className="bar">
 <button type="button" onClick={()=>{toggle(!open);edit({});set({})}}>{open?'Cancel':connection.saved?'Replace credentials':'Set up credentials'}</button>
 {connection.saved&&provider!=='shippo'&&<button type="button" className="danger" onClick={()=>confirm('Remove saved credentials? Any Cloudflare settings remain in effect.')&&run('configure',{provider,mode:'remove'})}>Remove saved credentials</button>}
 </div>
 {open&&<div className="box toolkit">
 {fields.map(key=>key==='SHIP_FROM_JSON'?<div key={key}><h3>Sender address</h3><div className="toolrow">{['name','street1','city','state','zip','country','phone'].map(k=><label key={k}>{k==='country'?'Country code':k}<input value={sender[k]||''} onChange={e=>set({...sender,[k]:k==='country'?e.target.value.toUpperCase():e.target.value})}/></label>)}</div></div>:
 <label key={key}>{key}{key.endsWith('_JSON')?<textarea autoComplete="off" spellCheck={false} value={values[key]||''} onChange={e=>edit({...values,[key]:e.target.value})}/>:<input autoComplete="new-password" type={/TOKEN|SECRET|API_KEY|REFRESH/.test(key)?'password':'text'} value={values[key]||''} onChange={e=>edit({...values,[key]:e.target.value})}/>}</label>)}
 <p>Stored encrypted in the private vault. Saving replaces the complete credential set.</p>
 <button type="button" className="primary" onClick={save}>Save credentials</button>
 </div>}
 </div>
}

export function ShippingAddons({status,run}){
 const manual=status.shipping==='manual'
 return <section className="box toolkit">
 <div className="bar"><h2>Shipping add-ons</h2><span className="chip">{manual?'Manual tracking':status.shipping}</span></div>
 <p>{manual?'Enter carrier, tracking number and tracking link on each order. No external shipping requests are made.':'Disable the active add-on to stop provider requests and return to manual tracking.'}</p>
 {status.addons.map(a=>{
 const link=status.connections[a.id],active=status.shipping===a.id
 const change=mode=>run('configure',{mode,provider:a.id})
 return <div key={a.id} className="box toolkit">
 <div className="bar"><h3>{a.name}</h3><small>{active?'Enabled':link.installed?'Installed · off':'Optional'}</small></div>
 <p>Live rates, label purchase and automatic tracking on shipped orders. Arrange COD collection separately.</p>
 {!link.installed?<button onClick={()=>change('install')}>Install {a.name}</button>:<>
 {link.saved&&!active&&<p>Credentials saved. Verify and enable to start tracking.</p>}{link.unavailable&&<p role="alert">Unable to read saved credentials. Manual mode is active.</p>}
 {!active&&<Credentials provider={a.id} connection={link} run={run}/>}
 <div className="bar">
 {active?<button className="danger" onClick={()=>change('disable')}>Disable {a.name}</button>:<button className="primary" disabled={!link.saved&&!!status.missing[a.id].length} onClick={()=>change('enable')}>Verify & enable {a.name}</button>}
 <button className="danger" onClick={()=>confirm('Remove this add-on and its saved credentials? Existing tracking details will remain.')&&change('remove')}>Uninstall</button>
 </div></>}
 </div>
 })}
 </section>
}
function ShippoPanel({order,api,refresh}){
 const [box,set]=useState({length:'',width:'',height:'',weight:'',state:'',postal:''}),[r,show]=useState({}),[busy,wait]=useState(false)
 const d=order.details
 async function run(action,extra={}){
 wait(true)
 try{
 const result=await api('integrations/manage',{id:order.id,action,provider:'shippo',...extra})
 if(action==='label'){alert(result.message);refresh()}else show(result)
 }catch(e){show({message:e.message})}finally{wait(false)}
 }
 return <details className="toolkit noPrint"><summary>Shippo · rates, labels & tracking</summary><fieldset disabled={busy}>
 {d.shippo?.state&&<p>Carrier status · {d.shippo.state}</p>}{d.shippo?<button onClick={()=>run('tracking')}>Refresh tracking & label</button>:order.status==='Confirmed'&&<>
 <p>Dimensions in cm, weight in kg. Shippo labels do not collect COD automatically.</p>
 <div className="toolrow">{Object.keys(box).map(k=><label key={k}>{k}<input value={box[k]} onChange={e=>{show({});set({...box,[k]:e.target.value})}}/></label>)}</div>
 <button onClick={()=>run('rates',box)}>Get shipping rates</button>
 {r.rates?.map(x=><button key={x.id} onClick={()=>confirm('Purchase shipping label for '+x.name+'?')&&run('label',{rate:x.id})}>{x.name} · Buy label</button>)}</>}
 {r.message&&<p>{r.message}</p>}
 {['url','label'].map(k=>/^https:\/\//.test(r[k]||'')&&<a key={k} target="_blank" rel="noreferrer" href={r[k]}>{k==='label'?'Download shipping label':'Track shipment'}</a>)}
 </fieldset></details>
}
const panels={shippo:ShippoPanel}
export function ShippingPanel({order,api,refresh}){
 const [provider,set]=useState('manual')
 useEffect(()=>{let live=true;api('integrations/shipping').then(d=>{if(live)set(d.shipping)}).catch(()=>{});return ()=>{live=false}},[api])
 const Panel=panels[provider]
 return Panel?<Panel {...{order,api,refresh}}/>:null
}
