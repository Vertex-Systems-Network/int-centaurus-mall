import {X as IconX} from 'lucide-react'
import React,{useState} from 'react'
import {observer} from 'mobx-react-lite'
import * as Popover from '@radix-ui/react-popover'
import {Search,Check,Plus} from 'lucide-react'

export function Facet({label,items,values,change,single=false,ar}){
 const [q,search]=useState(''),[open,toggle]=useState(false)
 const clean=q.trim(),key=s=>s.toLowerCase()
 const options=[...new Set<string>(items.filter(Boolean))].sort()
 const matches=options.filter(s=>key(s).includes(key(clean)))
 const canAdd=clean&&!clean.includes(',')&&!options.some(s=>key(s)===key(clean))
 function choose(s){
  const next=values.includes(s)?values.filter(x=>x!==s):single?[s]:[...values,s]
  change(next);search('');if(single)toggle(false)
 }
 return <div className="facet"><strong>{label}</strong>
 <div>{values.map(v=><button type="button" key={v} onClick={()=>choose(v)}>{v} <IconX size={16} aria-hidden="true"/></button>)}</div>
 <Popover.Root open={open} onOpenChange={v=>{toggle(v);search('')}}><Popover.Trigger type="button"><Search size={15}/>{ar?'بحث أو إضافة':'Search or add'} · {label}</Popover.Trigger>
 <Popover.Portal><Popover.Content className="choicesICM" sideOffset={4} collisionPadding={10}>
 <input aria-label={label} maxLength={single?180:70} placeholder={label} value={q} onChange={e=>search(e.target.value)} onKeyDown={e=>{if(e.key==='Enter'){e.preventDefault();const v=matches.find(s=>key(s)===key(clean))||(canAdd?clean:matches[0]);if(v)choose(v)}}}/>
 <div>{canAdd&&<button type="button" onClick={()=>choose(clean)}><Plus size={15}/>{clean}</button>}
 {matches.map(s=><button type="button" key={s} aria-pressed={values.includes(s)} onClick={()=>choose(s)}>{values.includes(s)&&<Check size={15}/>}{s}</button>)}
 {!matches.length&&!canAdd&&<small>{ar?'اكتب اسماً جديداً':'Type a new name to create it'}</small>}</div>
 </Popover.Content></Popover.Portal></Popover.Root></div>
}

export const Listing=observer(function Listing({p,cfg,market,ar,rows}){
 const [arabic,set]=useState(false)
 const tr=(a,b)=>ar?b:a
 const t=arabic?'arSeoTitle':'seoTitle',d=arabic?'arSeoDescription':'seoDescription'
 const name=arabic&&p.arabic||p.title, title=p[t]||name&&name+' · '+cfg.name||cfg.name
 const desc=p[d]||(arabic&&p.arDescription||p.description||name).slice(0,180)
 const duplicate=rows.some(x=>x!==p&&x.sku!==p.sku&&x[t]&&x[t]===title)
 return <div className="listing">
 <div className="bar">{[false,true].map(v=><button key={String(v)} type="button" aria-pressed={arabic===v} onClick={()=>set(v)}>{v?'العربية':'English'}</button>)}</div>
 <div className="snippet" dir={arabic?'rtl':'ltr'}><small dir="ltr">{location.host} › products › {p.handle||p.sku.trim().toUpperCase()}?market={market}&lang={arabic?'ar':'en'}</small><div>{title}</div>{desc}</div>
 <small>{tr('Google preview · Actual results may vary','معاينة تقريبية لنتائج Google')}</small>
 <label>{tr('Page title','عنوان الصفحة')} · {title.length}/70<input dir="auto" maxLength={70} value={p[t]||''} placeholder={title} onChange={e=>p[t]=e.target.value}/></label>
 <label>{tr('Meta description','وصف الصفحة')} · {desc.length}/180<textarea dir="auto" maxLength={180} value={p[d]||''} placeholder={desc} onChange={e=>p[d]=e.target.value}/></label>
 {duplicate&&<p>{tr('Another product uses this title','عنوان مكرر')}</p>}
 {title.length>60&&<p>{tr('Long titles may be shortened','قد يتم اختصار العنوان')}</p>}
 {(!desc||desc===name||desc.length>160)&&<p>{tr('Write a concise description with a product benefit.','اكتب وصفاً موجزاً يوضح فائدة المنتج')}</p>}
 {p.image&&!cfg.mediaMeta[p.image]?.[arabic?'arAlt':'alt']&&<p>{tr('Add descriptive alt text in Media.','أضف نصاً بديلاً في الوسائط')}</p>}
 </div>
})
