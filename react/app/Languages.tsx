import React,{useState} from 'react'
import {UiSelect} from './runtime'
import {languages,sourceProduct} from '../../publishing.mjs'
import {stamp} from '../../regional.mjs'
import {labels} from './locale-runtime'
const zones=Array.from(new Set(['UTC','Asia/Dubai','Asia/Riyadh','Asia/Qatar','Asia/Bahrain','Asia/Kuwait','Asia/Muscat',...Intl.supportedValuesOf('timeZone')]))
const options=a=>a.map(value=>({value,label:languages[value]}))
export function Regional({c,change,region,regions,update,button,api,rows,start,edit,busy}){
 const [term,search]=useState(''),[filter,show]=useState('All'),[err,msg]=useState(''),[loading,wait]=useState(false)
 const [target,to]=useState(c.languages.find(l=>l!==c.defaultLanguage))
 const dest=c.languages.includes(target)?target:c.languages[0]
 const data=c.strings?.[dest]||{}
 const write=patch=>change({strings:{...c.strings,[dest]:{...data,...patch}}})
 const keys=labels.filter(k=>k.toLowerCase().includes(term.toLowerCase())).slice(0,10)
 const sources=[...rows.map(sourceProduct),...c.docs.filter(d=>d.group===d.id&&d.kind!=='product')]
 const queue=sources.filter(d=>c.languages.includes(d.lang)&&d.lang!==dest).map(d=>{
 const found=c.docs.find(v=>v.group===d.group&&v.lang===dest)
 const status=!found?'Missing':found.sourceStamp&&found.sourceStamp!==stamp(d)?'Needs update':found.status==='Published'?'Published':'Review draft'
 return {d,found,status}
 }).filter(v=>filter==='All'||filter===v.status)
 const [limit,more]=useState(20)
 return <>
 <section className="box stack"><h2>Regional settings</h2>
 <div className="toolrow"><label>Default language<UiSelect items={options(c.languages)} value={c.defaultLanguage} onValueChange={defaultLanguage=>change({defaultLanguage,auto:c.auto.filter(l=>l!==defaultLanguage)})}/></label>
 <label>Default region<UiSelect items={regions} value={region} onValueChange={update}/></label>
 <label>Store time zone<UiSelect items={zones} value={c.timeZone} onValueChange={timeZone=>change({timeZone})}/></label></div>
 <h3>Active languages</h3><small>Inactive translations are kept and hidden. Save changes before using Google.</small>
 <div className="toolrow">{Object.keys(languages).map(l=><label className="check" key={l}><input type="checkbox" disabled={l===c.defaultLanguage} checked={c.languages.includes(l)} onChange={e=>change({languages:e.target.checked?[...c.languages,l]:c.languages.filter(v=>v!==l),auto:c.auto.filter(v=>v!==l)})}/><bdi>{languages[l]}</bdi></label>)}</div>
 <h3>Google auto-translation</h3><p>New products, pages and posts in the default language create review drafts. Google Cloud charges may apply. Existing translations are never overwritten automatically.</p>
 <div className="toolrow">{c.languages.filter(l=>l!==c.defaultLanguage).map(l=><label className="check" key={l}><input type="checkbox" checked={c.auto.includes(l)} onChange={e=>change({auto:e.target.checked?[...c.auto,l]:c.auto.filter(v=>v!==l)})}/><bdi>{languages[l]}</bdi></label>)}{button}</div></section>
 <section className="box stack"><h2>Translation dashboard</h2>
 <div className="toolrow"><label>Target language<UiSelect items={options(c.languages)} value={dest} onValueChange={to}/></label><label>Translation status<UiSelect items={['All','Missing','Review draft','Needs update','Published']} value={filter} onValueChange={show}/></label><strong>{queue.length}</strong></div>
 {queue.slice(0,limit).map(({d,found,status})=><div className="bar" key={d.group}><div><bdi>{d.title}</bdi><small style={{display:"block",marginTop:5}}>{d.kind} · {languages[d.lang]} → {languages[dest]} · {status}</small></div><div className="toolrow">{found?<button onClick={()=>edit(found)}>Review translation</button>:<><button disabled={busy} onClick={()=>start(d,false,dest)}>Manual translation</button><button disabled={busy} onClick={()=>start(d,true,dest)}>Google Translate</button></>}</div></div>)}
 {limit<queue.length&&<button onClick={()=>more(limit+20)}>Load more</button>}
 <details><summary>Admin interface translations</summary>
 <input type="search" placeholder="Search English labels" value={term} onChange={e=>search(e.target.value)}/>
 <p>Showing up to ten labels. Google fills empty fields only.</p>
 {keys.map(k=><label key={k} translate="no">{k}<input dir="auto" maxLength={1000} value={data[k]||''} onChange={e=>write({[k]:e.target.value})}/></label>)}
 {err&&<p role="alert">{err}</p>}
 <div className="toolrow">{dest!=='en'&&c.languages.includes('en')&&<button disabled={loading} aria-busy={loading} onClick={async()=>{
 const missing=keys.filter(k=>!data[k])
 if(!missing.length)return
 wait(true);msg('')
 try{const r=await api('integrations/translate',{source:'en',target:dest,values:missing});write(Object.fromEntries(missing.map((k,i)=>[k,r.values[i]])))}catch(e){msg(e.message)}finally{wait(false)}
 }}>Translate empty labels</button>}{button}</div></details></section></>
}
