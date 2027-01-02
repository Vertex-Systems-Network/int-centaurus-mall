import {Blocks,Discussion} from './EditorialTools'
import {Regional} from './Languages'
import {stamp,canTranslate,wallTime} from '../../regional.mjs'
import {Schedule} from './Workspace'
import React,{useState} from 'react'
import {UiSelect,ImageField} from './runtime'
import {formatArticle,languages,sourceProduct,pathFor} from '../../publishing.mjs'
import {Bold,Italic,List,Heading2,Globe,Plus,Languages,FileText,Trash2,ArrowLeft,ExternalLink} from 'lucide-react'
const slugify=s=>s.toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'').slice(0,80)
const choices=list=>list.map(value=>({value,label:languages[value]}))
export async function translate(api,d,target){
 const fields=['title','body','summary','seo','category'].filter(k=>d[k])
 const marks=[]
 const valuesIn=fields.map(k=>d[k].replace(/\{\{[^{}]+\}\}|https?:\/\/[^\s]+/g,v=>'__ICM_'+(marks.push(v)-1)+'__'))
 const {values}=await api('integrations/translate',{source:d.lang,target,values:valuesIn})
 if(!values||values.length!==fields.length)throw Error('Translation unavailable')
 const copy={...d,sourceStamp:stamp(d),id:crypto.randomUUID(),lang:target,status:'Draft',revisions:[],publishAt:''}
 fields.forEach((k,i)=>{
 for(const token of valuesIn[i].match(/__ICM_\d+__/g)||[])if(!values[i].includes(token))throw Error('Check translated placeholders')
 copy[k]=values[i].replace(/__ICM_(\d+)__/g,(v,n)=>marks[+n]??v)
 })
 return copy
}
export async function autoTranslate(api,c,rows,prior,old){
 if(!c.auto.length)return
 const sources=[...c.docs.filter(d=>d.lang===c.defaultLanguage&&d.group===d.id&&!old.docs.some(x=>x.id===d.id)),...rows.filter(r=>!prior.some(x=>x.sku===r.sku)).map(sourceProduct)]
 for(const d of sources)for(const target of c.auto){
 if(d.lang!==c.defaultLanguage||!canTranslate(c,d.lang,target)||c.docs.some(x=>x.group===d.group&&x.lang===target))continue
 c.docs.push(await translate(api,d,target))
 }
}
export function Publishing({region,regions,update,initial,section,c,rows,api,onChange,save}){
 const [doc,set]=useState(()=>c.docs.find(x=>x.id===initial&&c.languages.includes(x.lang))||null),[term,search]=useState(''),[status,filter]=useState('All'),[language,choose]=useState('All'),[chosen,to]=useState(''),[busy,wait]=useState(false),[error,notice]=useState(''),[preview,show]=useState(false)
 const [width,size]=useState('100%')
 const kind=section==='Pages'?'page':section==='Blog'?'post':'product'
 const sources=[...rows.map(sourceProduct),...c.docs.filter(x=>x.id===x.group)]
 const base=sources.find(x=>x.group===doc?.group&&x.lang!==doc?.lang&&c.languages.includes(x.lang))
 const targets=c.languages.filter(l=>l!==(doc?.lang||c.defaultLanguage))
 const target=targets.includes(chosen)?chosen:targets[0]
 const change=patch=>onChange({...c,...patch})
 const [original]=useState(()=>c.docs)
 const saveDoc=d=>{if(base)d={...d,sourceStamp:stamp(base)};const old=original.find(x=>x.id===d.id)
 if(old&&(d.title!==old.title||d.body!==old.body))d={...d,revisions:[{body:old.body,title:old.title,at:new Date().toISOString()},...old.revisions||[]].slice(0,5)}
 const docs=[d,...c.docs.filter(x=>x.id!==d.id)];save({...c,docs})}
 const patch=part=>{const next={...doc,...part};set(next);change({docs:[next,...c.docs.filter(x=>x.id!==doc.id)]})}
 function edit(d){set(d);show(false);notice('')}
 async function createTranslation(d,auto,targetLanguage=target){
 const target=targetLanguage
 if(!canTranslate(c,d.lang,target))return notice('Choose an active target language')
 const found=c.docs.find(x=>x.group===d.group&&x.lang===target)
 if(found)return edit(found)
 wait(true);notice('')
 try{
 const next=auto?await translate(api,d,target):{...d,sourceStamp:stamp(d),id:crypto.randomUUID(),lang:target,status:'Draft',revisions:[],publishAt:''}
 edit(next);change({docs:[next,...c.docs]})
 }catch(e){notice(e.message)}finally{wait(false)}
 }
 const matches=d=>[d.title,d.slug,d.sku,d.category].join(' ').toLowerCase().includes(term.toLowerCase())&&(status==='All'||d.status===status)&&(language==='All'||d.lang===language)
 const list=c.docs.filter(d=>d.kind===kind&&c.languages.includes(d.lang)&&matches(d))
 const button=<button className="primary" onClick={()=>save(c)}>Save settings</button>
 if(section==='Permalinks')return <section className="box stack"><h2>URL structure</h2><p>Use one lowercase base per type. Original default links redirect to the current base.</p>{Object.entries(c.paths).map(([key,value]:any)=><label key={key}>{key} base<input value={value} onChange={e=>change({paths:{...c.paths,[key]:e.target.value}})}/><small>{location.origin}/{value}/example</small></label>)}{button}</section>
 const err=error&&<p role="alert">{error}</p>
 const select=<label>Translate into<UiSelect items={choices(targets)} value={target} onValueChange={to}/></label>
 if(doc){
 const url=doc.kind==='product'?'/'+c.paths.product+'/'+encodeURIComponent(rows.find(x=>x.sku===doc.sku)?.handle||doc.sku)+'?lang='+doc.lang:pathFor(c,doc)
 const apply=(start,end='')=>{
 const el=document.querySelector('#articleText'),a=el.selectionStart,b=el.selectionEnd
 const prefix=start.endsWith(' ')&&a&&doc.body[a-1]!=='\n'?'\n'+start:start
 const text=doc.body.slice(a,b)||'Text'
 patch({body:doc.body.slice(0,a)+prefix+text+end+doc.body.slice(b)})
 requestAnimationFrame(()=>{el.focus();el.setSelectionRange(a+prefix.length,a+prefix.length+text.length)})
 }
 const actions=<div className="bar editActions"><button onClick={()=>edit(null)}><ArrowLeft/> List</button><div className="toolrow"><button onClick={()=>show(!preview)}>{preview?'Edit':'Preview'}</button><button className="primary" onClick={()=>saveDoc(doc)}>Save {doc.status==='Draft'?'draft':'& publish'}</button></div></div>
 return <div className="workColumn">{actions}{err}
 {base&&<section className="box workCard"><h2>Translation review</h2><strong>{languages[base.lang]} → {languages[doc.lang]}</strong>
 {base&&doc.sourceStamp!==stamp(base)&&<p>Review source changes</p>}
 <details open><summary>Original content</summary><h3 translate="no" dir="auto">{base.title}</h3><p translate="no" dir="auto" style={{whiteSpace:'pre-wrap'}}>{base.body}</p><p translate="no">{base.seo} · {base.summary}</p></details>
 <button disabled={busy} onClick={async()=>{if(!confirm('Replace translated text with a new Google draft?'))return
 wait(true);notice('')
 try{const t=await translate(api,base,doc.lang);patch({title:t.title,body:t.body,seo:t.seo,summary:t.summary,category:t.category,status:'Draft',publishAt:'',sourceStamp:stamp(base)})}catch(e){notice(e.message)}finally{wait(false)}
 }}>Refresh with Google</button></section>}
 {preview?<><div className="toolrow">{['390px','768px','100%'].map((w,i)=><button key={w} aria-pressed={width===w} onClick={()=>size(w)}>{['Mobile','Tablet','Desktop'][i]}</button>)}</div><article style={{width,maxWidth:'100%',margin:'auto'}} dir="auto"  className="box workCard storyPreview"><h2 translate="no">{doc.title}</h2>{doc.image&&<img src={doc.image} alt=""/>}<div dangerouslySetInnerHTML={{__html:formatArticle(doc.body)}}/></article></>:
 <div className="workGrid"><div className="workColumn">
 <section className="box workCard"><label>Title<input dir="auto" maxLength={180} value={doc.title} onChange={e=>patch({title:e.target.value,...(!doc.slug||doc.slug===slugify(doc.title)?{slug:slugify(e.target.value)||doc.group.slice(0,12)}:{})})}/></label>
 <label htmlFor="articleText">Content</label>
 <div className="writingArea">
 {doc.kind!=='product'&&<div className="formatBar">{[[Bold,'Bold','**','**'],[Italic,'Italic','*','*'],[Heading2,'Heading','## ',''],[List,'List item','- ','']].map(([Icon,label,start,end]:any)=><button type="button" key={label} title={label} aria-label={label} onClick={()=>apply(start,end)}><Icon size={16}/></button>)}</div>}
 <textarea id="articleText" aria-label="Content" dir="auto" rows={12} value={doc.body} onChange={e=>patch({body:e.target.value})}/></div>
 <small>{doc.body.trim()?doc.body.trim().split(/\s+/).length:0} words · {doc.body.length.toLocaleString()} characters</small>
 {doc.kind!=='product'&&<Blocks doc={doc} patch={patch}/>}
 {doc.body.includes('[')&&<small>Replace bracketed instructions and review legal wording before publishing.</small>}</section>
 <section className="box workCard"><h2><Globe/>Search engine listing</h2>
 <div className="searchSample"><small>{location.origin+url}</small><strong translate="no">{doc.seo||doc.title||'Page title'}</strong><p translate="no">{(doc.summary||doc.body).slice(0,160)}</p></div>
 <label>SEO title<input dir="auto" maxLength={180} value={doc.seo||''} onChange={e=>patch({seo:e.target.value})}/></label>
 <label>Search description and excerpt<textarea rows={3} dir="auto" maxLength={500} value={doc.summary||''} onChange={e=>patch({summary:e.target.value})}/></label>
 {kind!=='product'&&<label>Permalink slug<input value={doc.slug} onChange={e=>patch({slug:e.target.value})}/></label>}</section></div>
 <div className="workColumn"><section className="box workCard"><h2>Visibility</h2>{doc.status==='Draft'&&<Schedule zone={c.timeZone} value={doc.publishAt} set={publishAt=>patch({publishAt})}/>}<label>Status<UiSelect items={['Draft','Published']} value={doc.status} onValueChange={status=>patch({status})}/></label><small>{doc.status==='Published'?'Visible in the store after saving.':'Only your team can see this draft.'}</small></section>
 {kind!=='product'&&<section className="box workCard"><ImageField label="Cover image" value={doc.image||''} onValueChange={image=>patch({image})}/></section>}
 {doc.kind==='post'&&<section className="box workCard"><h2>Post details</h2>{['author','date','category'].map((k,i)=><label key={k}>{['Author','Display date','Blog category'][i]}<input type={k==='date'?'date':'text'} value={doc[k]||''} onChange={e=>patch({[k]:e.target.value})}/></label>)}</section>}
 <section className="box workCard"><h2><Languages/>Language</h2><strong>{languages[doc.lang]}</strong>{doc.group===doc.id&&target&&<>{select}<button disabled={busy||!doc.title} onClick={()=>createTranslation(doc,true)}>{busy?'Translating…':'Google Translate'}</button><button onClick={()=>createTranslation(doc,false)}>Manual translation</button></>}</section>
 {doc.kind==='post'&&<Discussion key={doc.id} doc={doc} patch={patch} api={api}/>}
 {!!doc.revisions?.length&&<section className="box workCard"><h2>Revision history</h2>{doc.revisions.map(r=><button key={r.at} onClick={()=>patch({title:r.title,body:r.body,status:'Draft',publishAt:''})}>Restore · {new Date(r.at).toLocaleString()}</button>)}</section>}
 <button className="danger" onClick={()=>{if(confirm('Delete this entry?'))save({...c,docs:c.docs.filter(x=>x.id!==doc.id)})}}><Trash2/> Delete entry</button></div></div>}</div>

 }
 return <div className="stack">{kind==='product'&&<Regional {...{c,change,region,regions,update,button,api,rows,start:createTranslation,edit,busy}}/>}
 <section className="box stack"><div className="bar"><h2>{kind==='product'?'Product translations':section} · {list.length}</h2>
 {kind!=='product'&&<button className="primary" onClick={()=>{const id=crypto.randomUUID();edit({id,group:id,title:'',slug:'',body:'',status:'Draft',lang:c.defaultLanguage,kind,date:wallTime(Date.now(),c.timeZone).slice(0,10)})}}><Plus/> New {kind}</button>}</div>
 {err}<div className="toolrow"><input type="search" aria-label="Search content" placeholder="Title, category, SKU or slug" value={term} onChange={e=>search(e.target.value)}/><UiSelect items={['All','Draft','Published']} value={status} onValueChange={filter}/><UiSelect items={[{label:'All languages',value:'All'},...choices(c.languages)]} value={language} onValueChange={choose}/></div>
 {list.map(d=><div className="bar" key={d.id}><button onClick={()=>edit(d)}><FileText/>{d.title?<bdi>{d.title}</bdi>:'Untitled'}</button><small>{languages[d.lang]} · {d.status}</small>{d.status==='Published'&&d.kind!=='product'&&<a href={pathFor(c,d)} target="_blank" rel="noreferrer"><ExternalLink size={16}/> View</a>}</div>)}
 {!list.length&&<p>No matching {kind} entries yet.</p>}</section></div>
}
export function Alerts({api,c,save}){
 const [report,set]=useState(''),[busy,wait]=useState(false)
 return <section className="box stack"><h2>Store notifications</h2>
 <p>Offer browser alerts in the storefront footer. Only visitors who opt in can receive updates. Publishing a page, article or active product, or changing product content or prices, queues one notification per save. Stock changes from purchases are excluded.</p>
 <div className="bar"><strong>{c.alerts?'Enabled':'Off'}</strong><button className={c.alerts?'danger':'primary'} onClick={()=>save({...c,alerts:!c.alerts})}>{c.alerts?'Disable browser alerts':'Enable browser alerts'}</button></div>
 <small>Delivery depends on the scheduled worker, browser permission and supported push services. Multiple changes may be grouped into the latest update.</small>
 <button disabled={busy} onClick={async()=>{wait(true);try{const {result,queued}=await api('integrations/alerts');set(queued?'Sending in batches':result?result.at+' · '+result.sent+' accepted · '+result.failed+' failed':'No deliveries yet')}catch(e){set(e.message)}finally{wait(false)}}}>Check delivery status</button><p role="status">{report}</p></section>
}
