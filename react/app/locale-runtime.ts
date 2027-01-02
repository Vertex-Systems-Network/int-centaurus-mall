import {jsx as single,jsxs as many,Fragment} from 'react/jsx-runtime'
import {arabic} from './arabic'
import more from './translations.json'
export {Fragment}
const table=new Map(Object.entries({...arabic,...more}).map(([k,v])=>[k.toLowerCase(),v]))
export const labels=Array.from(new Set([...Object.keys(arabic),...Object.keys(more)])).sort()
let overrides=new Map()
let active=localStorage.getItem('admin-language')==='ar'
export function locale(ar,map={}){
 overrides=new Map(Object.entries(map).filter(([,v])=>v).map(([k,v])=>[k.toLowerCase(),v]))
 active=ar
}
export function translateUI(x){
 if((!active&&!overrides.size)||typeof x!=='string'||!/[A-Za-z]/.test(x))return x
 const key=x.trim(),value=overrides.get(key.toLowerCase())||(active&&table.get(key.toLowerCase()))
 if(active&&/^\d+\+ orders · /.test(key))return x.replace('orders','طلبات')
 if(active&&/^\d+h$/.test(key))return x.replace('h',' ساعة')
 return value?x.replace(key,()=>value):x
}
function wrap(make){
 return (type,props,key)=>{
 if((active||overrides.size)&&typeof type==='string'&&props.translate!=='no'){
 const out={...props}
 for(const k of ['aria-label','title','placeholder','aria-description'])if(typeof out[k]==='string')out[k]=translateUI(out[k])
 if(!['input','textarea','code','pre','kbd','bdi','option'].includes(type)&&out.children!=null){
 out.children=Array.isArray(out.children)?out.children.map(translateUI):translateUI(out.children)
 }
 props=out
 }
 return make(type,props,key)
 }
}
export const jsx=wrap(single),jsxs=wrap(many)
