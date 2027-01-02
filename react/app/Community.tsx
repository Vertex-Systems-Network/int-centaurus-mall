import {ArrowUpRight as IconOut} from 'lucide-react'
import React,{useState} from 'react'
import {manifest} from '../../addons/community.mjs'
export function Community({status,run}){
 const [raw,edit]=useState(''),[query,find]=useState('')
 let pkg,err
 try{pkg=manifest(JSON.parse(raw))}catch(e){err=e.message}
 const packs=status.packs||[]
 const update=(mode,provider='')=>run('configure',{provider:'community',mode:'community',report:{mode,provider,package:mode==='publish'?pkg:null}})
 return <details className="box addon-guide"><summary>Community reports · {packs.length} listings</summary>
 <p>Authors can share a JSON report with a store owner. Publishing makes its definition public. No scripts, customer data, keys or URLs are required. Author labels are self-declared.</p>
 <a target="_blank" rel="noreferrer" href="/api/integrations/community">Public catalog JSON <IconOut size={15} aria-hidden="true"/></a>
 <details><summary>Developer guide & package review</summary>
 <p>Use a unique report- ID and a positive integer version. Choose 1–10 built-in or custom event names. To update, keep the ID and author and increase the version. Reports use existing Visitor tracking events. Configure any custom names there first.</p>
 <pre>{JSON.stringify({id:'report-cart',author:'Store team',name:'Cart actions',version:1,events:['add_to_cart','begin_checkout','purchase']},null,2)}</pre>
 <label>Paste package JSON<textarea maxLength={3000} value={raw} onChange={e=>edit(e.target.value)}/></label>
 {raw&&(pkg?<><pre>{JSON.stringify(pkg,null,2)}</pre><button className="primary" onClick={async()=>{if(confirm('Publish this definition to the public catalog?')&&await update('publish'))edit('')}}>Publish report</button></>:<p role="alert">{err}</p>)}</details>
 <input placeholder="Search community reports" value={query} onChange={e=>find(e.target.value)}/>
 {packs.filter(p=>(p.listing.name+' '+p.listing.author).toLowerCase().includes(query.toLowerCase())).map(({listing:l,installed:i,enabled,changes,changedAt})=><section className="box" key={l.id}>
 <h3>{l.name} · v{l.version}</h3><p>{l.author} · {l.events.join(', ')} · {changes} changes · {new Date(changedAt).toLocaleDateString()}</p>
 <div className="bar">{i?<><b>Installed v{i.version}</b><button onClick={()=>update(enabled?'disable':'enable',l.id)}>{enabled?'Disable':'Activate'}</button>
 <button disabled={i.version>=l.version} onClick={()=>update('update',l.id)}>Update</button>
 <button className="danger" onClick={()=>update('remove',l.id)}>Uninstall</button></>:<><button onClick={()=>update('install',l.id)}>Install</button><button className="danger" onClick={()=>confirm('Remove public listing?')&&update('withdraw',l.id)}>Withdraw</button></>}</div>
 {enabled&&<p>{status.connections.visitors.enabled?'Open Visitors to view this report.':'Activate Visitor tracking to view this report.'}</p>}</section>)}
 </details>
}
