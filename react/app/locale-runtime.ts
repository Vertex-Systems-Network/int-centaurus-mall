import {jsx as single,jsxs as many,Fragment} from 'react/jsx-runtime'
import {arabic} from './arabic'
import more from './translations.json'
export {Fragment}
const table=new Map(Object.entries({...arabic,...more}).map(([k,v])=>[k.toLowerCase(),v]))
let active=localStorage.getItem('admin-language')==='ar'
export function locale(ar){active=ar}
export function translateUI(x){
 if(!active||typeof x!=='string'||!/[A-Za-z]/.test(x))return x
 const key=x.trim(),value=table.get(key.toLowerCase())
 if(/^\d+\+ orders · /.test(key))return x.replace('orders','طلبات')
 if(/^\d+h$/.test(key))return x.replace('h',' ساعة')
 return value?x.replace(key,()=>value):x
}
function wrap(make){
 return (type,props,key)=>{
 if(active&&typeof type==='string'&&props.translate!=='no'){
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
