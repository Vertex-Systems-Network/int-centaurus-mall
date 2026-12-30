import {translateUI} from './locale-runtime'
import {ArrowUp as Asc,ArrowDown as Desc} from 'lucide-react'
import {X as IconX} from 'lucide-react'
import React,{useRef,useState,useEffect,useLayoutEffect,useImperativeHandle,useContext} from 'react'
import {observable,configure,autorun,reaction} from 'mobx'
import {observer} from 'mobx-react-lite'
import * as Select from '@radix-ui/react-select'
import * as Popover from '@radix-ui/react-popover'
import {Root as TabsRoot,List as TabsList,Trigger as TabsTrigger,Content as TabsContent} from '@radix-ui/react-tabs'
import {ChevronDown,Check} from 'lucide-react'
import {Channels,Discounts} from './panels.react.js'
export {React,TabsRoot,TabsList,TabsTrigger,TabsContent}
configure({enforceActions:'never'})
export const Library=React.createContext<any>(null)
export function ref<T>(initial?:T){return observable({value:initial})}
export const reactive=observable
export const computed=(get:Function)=>({get value(){return get()}})
export const Dynamic=({as:Tag,...attrs})=><Tag {...attrs}/>
export const classes=(...items)=>items.flatMap(x=>typeof x==='string'?x:Array.isArray(x)?x:Object.keys(x||{}).filter(k=>x[k])).join(' ')
export function each(source,render){
 const data=typeof source==='number'?Array.from({length:source},(_,i)=>i+1):source||[]
 return Object.keys(data).map(k=>{
 const element=render(data[k],Array.isArray(data)?Number(k):k)
 return element?.key!=null?element:<React.Fragment key={k}>{element}</React.Fragment>
 })
}
export function screen(setup){
 return observer(function AdminScreen(input:any){
 const latest=useRef(input);latest.current=input
 const [model]=useState(()=>{
 const props=new Proxy({},{get:(_,key)=>latest.current[key]})
 const mount=[],cleanup=[],api={}
 const listen=(source,handler,options:any={})=>{
 const read=x=>typeof x==='function'?x():x.value
 const get=()=>Array.isArray(source)?source.map(read):read(source)
 mount.push(()=>cleanup.push(reaction(()=>options.deep?JSON.stringify(get()):get(),()=>handler(get()))))
 }
 const draw=setup(props,{
 onMounted:f=>mount.push(f),onBeforeUnmount:f=>cleanup.push(f),
 watch:listen,watchEffect:f=>mount.push(()=>cleanup.push(autorun(f))),
 expose:members=>Object.assign(api,members),
 emit:(name,...args)=>latest.current['on'+name[0].toUpperCase()+name.slice(1)]?.(...args)
 })
 return {api,mount,cleanup,draw}
 })
 useImperativeHandle(input.ref,()=>model.api,[model])
 useLayoutEffect(()=>{model.mount.forEach(f=>f());return ()=>model.cleanup.forEach(f=>f())},[model])
 return model.draw()
 })
}
export function ReactPanel({panel,data}){
 const Panel=panel==='channels'?Channels:Discounts
 return <div data-react-panel={panel}><Panel {...data}/></div>
}
export const ImageField=observer(function ImageField({value,label,onValueChange}){
 const {pick,thumb,ar}=useContext(Library)
 return <div><strong>{label}</strong><div className="row" style={{flexWrap:'wrap',marginBlock:8}}>
 {value&&<img src={thumb(value)} alt={label} style={{width:70,height:60,objectFit:'contain'}}/>}
 <button type="button" onClick={()=>pick(onValueChange)}>{ar.value?'اختيار صورة':'Choose image'}</button>
 {value&&<button type="button" onClick={()=>onValueChange('')} aria-label="Remove"><IconX size={16} aria-hidden="true"/></button>}</div></div>
})
export const UiSelect=observer(function UiSelect({items,value,onValueChange,onChange,disabled,...attrs}:any){
 const list=Array.from(new Map(items.map(x=>typeof x==='object'?x:{label:String(x),value:x}).map(x=>[String(x.value),x])).values())
 const labelFor=x=>typeof x.label==='string'&&['Stock ↑','Stock ↓','Price ↑','Price ↓'].includes(x.value)?x.label.replace(/[↑↓]/g,'').trim():x.label
 const trigger=useRef<HTMLButtonElement>(null)
 const [target,setTarget]=useState(null)
 useLayoutEffect(()=>setTarget(trigger.current?.closest('dialog')||document.body),[])
 return <Select.Root dir={document.documentElement.dir==='rtl'?'rtl':'ltr'} value={'v:'+value} disabled={disabled} onValueChange={v=>{
 const x=list.find(o=>'v:'+o.value===v)
 if(x){onValueChange(x.value);onChange?.(x.value)}
 }}>
 <Select.Trigger className="uiSelect" ref={trigger} {...attrs} aria-label={translateUI(attrs['aria-label'])}><Select.Value placeholder="—"/><ChevronDown size={15}/></Select.Trigger>
 {target&&<Select.Portal container={target}><Select.Content position="popper" sideOffset={5} collisionPadding={10} className="uiOptions"><Select.Viewport>
 {list.map(x=><Select.Item key={x.value} className="uiOption" value={'v:'+x.value} disabled={x.disabled}><Select.ItemText>{x.flag&&<img src={x.flag} alt=""/>} {translateUI(labelFor(x))}{['Stock ↑','Price ↑'].includes(x.value)?<Asc size={15} aria-label="Ascending"/>:['Stock ↓','Price ↓'].includes(x.value)?<Desc size={15} aria-label="Descending"/>:null}</Select.ItemText><Select.ItemIndicator><Check size={16}/></Select.ItemIndicator></Select.Item>)}
 </Select.Viewport></Select.Content></Select.Portal>}
 </Select.Root>
})
export const UiSuggest=observer(function UiSuggest({value,items,tags,onValueChange,...attrs}:any){
 const [open,setOpen]=useState(false),[index,setIndex]=useState(0)
 const tokens=tags?value.split(','):[value]
 const query=tokens.pop().trim().toLowerCase()
 const choices=Array.from(new Set<string>(items)).filter(x=>x&&!tokens.includes(x)&&x.toLowerCase().includes(query)).slice(0,60)
 function choose(v){onValueChange([...tokens,v].join(', '));setOpen(false)}
 return <Popover.Root open={open&&!!choices.length} onOpenChange={setOpen}><Popover.Anchor asChild>
 <input {...attrs} role="combobox" autoComplete="off" value={value} aria-expanded={open&&!!choices.length} onFocus={()=>setOpen(true)} onClick={()=>setOpen(true)} onChange={e=>{onValueChange(e.target.value);setOpen(true);setIndex(0)}} onKeyDown={e=>{
 if(e.key==='ArrowDown'||e.key==='ArrowUp'){e.preventDefault();setOpen(true);setIndex(Math.max(0,Math.min(choices.length-1,index+(e.key==='ArrowDown'?1:-1))))}
 if(e.key==='Enter'&&open&&choices[index]){e.preventDefault();choose(choices[index])}
 if(e.key==='Escape'||e.key==='Tab')setOpen(false)
 }}/>
 </Popover.Anchor><Popover.Portal><Popover.Content className="uiOptions suggestOptions" onOpenAutoFocus={e=>e.preventDefault()} onCloseAutoFocus={e=>e.preventDefault()}>
 {choices.map((x,i)=><div role="option" key={x} className="uiOption" aria-selected={i===index} onMouseEnter={()=>setIndex(i)} onMouseDown={e=>e.preventDefault()} onClick={()=>choose(x)}>{x}</div>)}
 </Popover.Content></Popover.Portal></Popover.Root>
})
