import React,{useState} from 'react'
import * as Popover from '@radix-ui/react-popover'
import {ChevronDown,Check} from 'lucide-react'
import {translateUI} from './locale-runtime'
const normalize=s=>s.normalize('NFKD').replace(/\p{M}/gu,'').toLowerCase().replaceAll('_',' ')
export function WorldSelect({title,items,value,choose}){
 const [open,toggle]=useState(false),[q,set]=useState(''),[limit,count]=useState(50)
 const term=normalize(q.trim())
 const hits=open?items.filter(x=>!term||normalize(x.label+' '+x.value+' '+(x.search||'')).includes(term)):[]
 const exact=hits.find(x=>x.value.toLowerCase()===term)
 const shown=(exact?[exact,...hits.filter(x=>x!==exact)]:hits).slice(0,limit)
 function select(v){choose(v);toggle(false)}
 return <div style={{minWidth:0,flex:'1 1 215px'}}><strong>{title}</strong>
 <Popover.Root open={open} onOpenChange={v=>{toggle(v);set('');count(50)}}>
 <Popover.Trigger type="button" className="uiSelect" aria-label={translateUI(title)} style={{width:'100%',marginTop:6}}><bdi>{items.find(x=>x.value===value)?.label||translateUI('Choose language')}</bdi><ChevronDown size={15}/></Popover.Trigger>
 <Popover.Portal><Popover.Content className="uiOptions" collisionPadding={10} sideOffset={5} style={{width:'min(390px,92vw)',padding:10,background:'white',maxHeight:'var(--radix-popover-content-available-height)',overflow:'auto',zIndex:9999}}>
 <input autoFocus type="search" placeholder="Search by name or code" aria-label={translateUI('Search by name or code')} style={{width:'100%'}} value={q} onChange={e=>{set(e.target.value);count(50)}} onKeyDown={e=>{if(e.key==='Enter'&&shown.length){e.preventDefault();select(shown[0].value)}}}/>
 <small>{shown.length} / {hits.length}</small>
 <div role="listbox" style={{maxHeight:'38vh',overflow:'auto'}} key={term}>
 {shown.map(x=><button type="button" role="option" aria-selected={x.value===value} key={x.value} style={{width:'100%',justifyContent:'flex-start',border:'none',textAlign:'start',height:'auto'}} onClick={()=>select(x.value)}>{x.flag&&<img src={x.flag} width="22" alt=""/>}<bdi>{x.label}</bdi>{value===x.value&&<Check size={15}/>}</button>)}
 {limit<hits.length&&<button onClick={()=>count(limit+100)}>Load more</button>}</div>
 </Popover.Content></Popover.Portal></Popover.Root></div>
}
