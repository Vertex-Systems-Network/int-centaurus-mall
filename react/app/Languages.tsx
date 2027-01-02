import React,{useState} from 'react'
import {UiSelect} from './runtime'
import {languages,sourceProduct} from '../../publishing.mjs'
import {stamp} from '../../regional.mjs'
import {labels} from './locale-runtime'
import {WorldSelect} from './WorldSelect'
import {countries,markets} from '../../world.mjs'
import timeZones from '../../zones.json'
const zones=Array.from(new Set(['UTC',...timeZones,...Intl.supportedValuesOf('timeZone')])).sort().map(value=>({value,label:value.replaceAll('_',' ')}))
const names=new Intl.DisplayNames(['en'],{type:'language',fallback:'none'})
const all=Object.entries(languages).map(([value,name])=>{
 let english
 try{english=names.of(value)}catch{}
 return {value,label:name+' · '+value,search:english}
}).sort((a,b)=>a.label.localeCompare(b.label))
const regionsList=Object.entries(countries).map(([value,name])=>({value,label:name+' · '+value+' · '+markets[value],flag:'/flags/'+value.toLowerCase()+'.svg'})).sort((a,b)=>a.label.localeCompare(b.label))
const options=a=>a.map(value=>({value,label:languages[value]}))
export function Regional({c,change,region,regions,update,button,api,rows,start,edit,busy}){
 const [term,search]=useState(''),[filter,show]=useState('All'),[err,msg]=useState(''),[loading,wait]=useState(false)
 const [target,to]=useState(c.languages.find(l=>l!==c.defaultLanguage))
 const dest=c.languages.includes(target)?target:c.languages[0]
 const data=c.strings?.[dest]||{}
 const write=patch=>change({strings:{...c.strings,[dest]:{...data,...patch}}})
 const [page,turn]=useState(0),[progress,report]=useState('')
 const stop=React.useRef(false)
 React.useEffect(()=>()=>{stop.current=true},[])
 const filtered=labels.filter(k=>k.toLowerCase().includes(term.toLowerCase()))
 const keys=filtered.slice(page,page+10)
 const missingLabels=filtered.filter(k=>!data[k])
 async function batch(){
 if(!missingLabels.length||!confirm('Send '+missingLabels.length+' missing labels to Google for '+dest+'? Google charges may apply.'))return
 const updates={}
 wait(true);msg('');stop.current=false
 try{
 for(let i=0;i<missingLabels.length&&!stop.current;i+=10){
 const values=missingLabels.slice(i,i+10)
 const response=await api('integrations/translate',{source:'en',target:dest,values})
 if(response.values?.length!==values.length)throw Error('Incomplete response')
 values.forEach((k,j)=>updates[k]=response.values[j])
 report(Object.keys(updates).length+' / '+missingLabels.length)
 }
 }catch(e){msg(e.message)}finally{if(Object.keys(updates).length)write(updates);wait(false)}
 }
 const sources=[...rows.map(sourceProduct),...c.docs.filter(d=>d.group===d.id&&d.kind!=='product')]
 const queue=sources.filter(d=>c.languages.includes(d.lang)&&d.lang!==dest).map(d=>{
 const found=c.docs.find(v=>v.group===d.group&&v.lang===dest)
 const status=!found?'Missing':found.sourceStamp&&found.sourceStamp!==stamp(d)?'Needs update':found.status==='Published'?'Published':'Review draft'
 return {d,found,status}
 }).filter(v=>filter==='All'||filter===v.status)
 const [limit,more]=useState(20)
 return <>
 {loading&&<button onClick={()=>stop.current=true}>Stop after this batch</button>}
 <fieldset disabled={loading} style={{border:0,minWidth:0,padding:0,margin:0,display:"grid",gap:16}}><section className="box stack"><h2>Regional settings</h2>
 <div className="toolrow">
 <WorldSelect title="Default language" items={all} value={c.defaultLanguage} choose={defaultLanguage=>change({defaultLanguage,languages:Array.from(new Set([...c.languages,defaultLanguage])),auto:c.auto.filter(l=>l!==defaultLanguage)})}/>
 <WorldSelect title="Default region" items={regionsList} value={region} choose={update}/>
 <WorldSelect title="Store time zone" items={zones} value={c.timeZone} choose={timeZone=>change({timeZone})}/></div>
 <small>Choosing a default also activates it. Set shipping and product prices before accepting orders.</small>
 <h3>Active languages</h3><small>Inactive translations are kept and hidden. Save changes before using Google.</small>
 <WorldSelect title="Add language" items={all.filter(x=>!c.languages.includes(x.value))} value="" choose={v=>{change({languages:[...c.languages,v]});to(v)}}/>
 <div className="toolrow">{c.languages.map(l=><label className="check" key={l}><input type="checkbox" disabled={l===c.defaultLanguage} checked onChange={()=>change({languages:c.languages.filter(v=>v!==l),auto:c.auto.filter(v=>v!==l)})}/><bdi>{languages[l]}</bdi></label>)}</div>
 <small>Manual translation is available for all listed languages. Google support depends on the language pair.</small>
 <h3>Google auto-translation</h3><p>New products, pages and posts in the default language create review drafts. Google Cloud charges may apply. Existing translations are never overwritten automatically.</p>
 <div className="toolrow">{c.languages.filter(l=>l!==c.defaultLanguage).map(l=><label className="check" key={l}><input type="checkbox" checked={c.auto.includes(l)} onChange={e=>change({auto:e.target.checked?[...c.auto,l]:c.auto.filter(v=>v!==l)})}/><bdi>{languages[l]}</bdi></label>)}{button}</div></section>
 <section className="box stack"><h2>Translation dashboard</h2>
 <div className="toolrow"><label>Target language<UiSelect items={options(c.languages)} value={dest} onValueChange={to}/></label><label>Translation status<UiSelect items={['All','Missing','Review draft','Needs update','Published']} value={filter} onValueChange={show}/></label><strong>{queue.length}</strong></div>
 {queue.slice(0,limit).map(({d,found,status})=><div className="bar" key={d.group}><div><bdi>{d.title}</bdi><small style={{display:"block",marginTop:5}}>{d.kind} · {languages[d.lang]} → {languages[dest]} · {status}</small></div><div className="toolrow">{found?<button onClick={()=>edit(found)}>Review translation</button>:<><button disabled={busy} onClick={()=>start(d,false,dest)}>Manual translation</button><button disabled={busy} onClick={()=>start(d,true,dest)}>Google Translate</button></>}</div></div>)}
 {limit<queue.length&&<button onClick={()=>more(limit+20)}>Load more</button>}
 <details><summary>Admin interface translations</summary>
 <input type="search" placeholder="Search English labels" value={term} onChange={e=>{turn(0);search(e.target.value)}}/>
 <div className="toolrow"><button disabled={!page} onClick={()=>turn(page-10)}>Previous</button>
 <strong>{filtered.length?page+1:0}–{Math.min(page+10,filtered.length)} / {filtered.length}</strong>
 <button disabled={page+10>=filtered.length} onClick={()=>turn(page+10)}>Next</button>
 {dest!=='en'&&c.languages.includes('en')&&<button disabled={loading||!missingLabels.length} onClick={batch}>Translate all missing labels ({missingLabels.length})</button>}
 <span role="status">{progress}</span></div>
 {keys.map(k=><label key={k} translate="no">{k}<input dir="auto" maxLength={1000} value={data[k]||''} onChange={e=>write({[k]:e.target.value})}/></label>)}
 {err&&<p role="alert">{err}</p>}
 <div className="toolrow">{dest!=='en'&&c.languages.includes('en')&&<button disabled={loading} aria-busy={loading} onClick={async()=>{
 const missing=keys.filter(k=>!data[k])
 if(!missing.length)return
 wait(true);msg('')
 try{const r=await api('integrations/translate',{source:'en',target:dest,values:missing});write(Object.fromEntries(missing.map((k,i)=>[k,r.values[i]])))}catch(e){msg(e.message)}finally{wait(false)}
 }}>Translate empty labels</button>}{button}</div></details></section></fieldset></>
}
