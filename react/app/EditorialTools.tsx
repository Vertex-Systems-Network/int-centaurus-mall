import React,{useState} from 'react'
export function Blocks({doc,patch}){
 const a=doc.body.split(/\n\n/),[drag,set]=useState(-1)
 const save=blocks=>patch({body:blocks.join('\n\n')})
 function move(i,j){
 if(i<0||j<0||j>=a.length)return
 const next=[...a];next.splice(j,0,...next.splice(i,1));save(next);set(-1)
 }
 return <details><summary>Arrange content blocks</summary>
 {a.map((text,i)=><section className="box stack" key={i} draggable onDragStart={()=>set(i)} onDragEnd={()=>set(-1)} onDragOver={e=>e.preventDefault()} onDrop={e=>{e.preventDefault();move(drag,i)}}>
 <textarea aria-label={'Block '+(i+1)} dir="auto" value={text} onChange={e=>save(a.map((v,n)=>n===i?e.target.value:v))}/>
 <div className="toolrow"><button disabled={!i} onClick={()=>move(i,i-1)}>Move up</button><button disabled={i===a.length-1} onClick={()=>move(i,i+1)}>Move down</button><button onClick={()=>save(a.filter((_,j)=>j!==i))}>Remove block</button></div></section>)}
 <div className="toolrow"><button onClick={()=>save([...a,''])}>Add paragraph</button><button onClick={()=>save([...a,'## '])}>Add heading</button><button onClick={()=>save([...a,'- '])}>Add list</button></div></details>
}
export function Discussion({doc,patch,api}){
 const [rows,set]=useState([]),[error,warn]=useState(''),[cursor,next]=useState(''),[busy,wait]=useState(false)
 const url='integrations/moderation?post='+encodeURIComponent(doc.id)
 async function run(action='',key='',more=false){
 wait(true);warn('')
 try{
 if(action){await api(url,{action,key});set(rows.filter(x=>x.key!==key));return}
 const r=await api(url+(more?'&cursor='+encodeURIComponent(cursor):''));set([...(more?rows:[]),...r.entries]);next(r.cursor)
 }catch(e){warn(e.message)}finally{wait(false)}
 }
 return <section className="box workCard"><h2>Blog comments</h2>
 <label className="check"><input type="checkbox" checked={!!doc.comments} onChange={e=>patch({comments:e.target.checked})}/>Allow moderated comments</label>
 <small>Unapproved comments expire after 30 days.</small>
 <button disabled={busy} onClick={()=>run()}>Load comments</button>
 {error&&<p role="alert">{error}</p>}
 {rows.map(v=><article key={v.key}><bdi>{v.name}</bdi><p translate="no">{v.text}</p>
 <button disabled={busy} onClick={()=>run(v.approved?'hide':'approve',v.key)}>{v.approved?'Hide':'Approve'}</button>
 <button disabled={busy} onClick={()=>confirm('Delete comment?')&&run('delete',v.key)}>Delete</button></article>)}
 {cursor&&<button disabled={busy} onClick={()=>run('','',true)}>Load more</button>}</section>
}
