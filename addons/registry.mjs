import {smtp} from '../smtp.mjs'
import {change} from './community.mjs'
import {shipping,requirements} from './providers.mjs'
export {shipping}
const release=2
import {seal,unseal} from '../vault.mjs'

// Register independently packaged shipping providers here. No credential enables a courier implicitly.

const addon=id=>shipping.find(p=>p.id===id)
const scope=(id,ref)=>'services/'+id+'/'+ref
const configured=(env,fields)=>fields.every(k=>!!env[k])
export function activeShipping(env){
 const p=addon(env.links?.shipping)
 return p&&!env.unavailable?.includes(p.id)&&env.links[p.id]?.enabled&&configured(env,p.fields)&&env.ICM_VAULT?p:null
}
export async function serviceEnv(sql,original,config){
 const state=config?config._connections||{}:(await sql`SELECT config->'_connections' AS links FROM icm_catalog WHERE id=1`)[0]?.links||{}
 const env={...original,links:state,unavailable:[],shipDefaults:Object.fromEntries(shipping.flatMap(p=>p.fields.map(k=>[k,original[k]])))}
 for(const [id,keys] of Object.entries(requirements))if(id!=='backups'&&(!state[id]?.enabled||state[id].ref))for(const k of keys)delete env[k]
 for(const [id,entry] of Object.entries(state)){
 if(!entry?.ref||!entry.enabled||config&&!['payments','mail','smtp'].includes(id))continue
 try{
 const fields=await unseal(original,scope(id,entry.ref))
 if(!fields)throw Error()
 Object.assign(env,fields)
 }catch{env.unavailable.push(id)}
 }

 return env
}
export function publicState(env,requirements){
 return {packs:env.links.community||[],shipping:activeShipping(env)?.id||'manual',addons:shipping.map(({id,name})=>({id,name})),
 connections:Object.fromEntries(Object.entries(requirements).filter(([id])=>id!=='backups').map(([id,fields])=>{
 const link=env.links[id]
 return [id,{fields:link?.enabled?fields:[],version:link?(link.version||1):0,latest:release,installedAt:link?.installedAt,changedAt:link?.changedAt,changes:link?.changes||0,events:link?.events||[],saved:!!link?.ref,installed:!!link,enabled:!!link?.enabled,unavailable:env.unavailable.includes(id)}]
 }))}
}
export async function configure({env,sql,input,requirements,request}){
 const {provider:id,mode}=input
 if(id==='community'&&mode==='community'){
 const packs=change(env.links.community,input.report)
 const [row]=await sql`UPDATE icm_catalog SET config=jsonb_set(config,'{_connections}',${JSON.stringify({...env.links,community:packs})}::jsonb),rev=rev+1,updated_at=now() WHERE id=1 AND coalesce(config->'_connections','{}'::jsonb)=${JSON.stringify(env.links)}::jsonb RETURNING rev`
 if(!row)throw Error('Reload before changing reports')
 return {rev:row.rev,message:'Community reports updated'}
 }
 if(!Object.hasOwn(requirements,id)||id==='backups'||!['install','enable','disable','remove','save','update','preferences'].includes(mode))throw Error('Invalid service')
 const fields=requirements[id],p=addon(id),links={...env.links},prev=links[id]

 const next={...prev,enabled:!!prev?.enabled}
 if(mode==='install'&&prev)throw Error('Already installed')
 if(!prev&&mode!=='install')throw Error('Install this add-on first')
 const now=new Date().toISOString()
 if(mode==='update'&&prev.version>=release)throw Error('Already up to date')
 if(['install','update'].includes(mode)){next.version=release;if(mode==="install")next.installedAt=now}
 next.changedAt=now;next.changes=(prev?.changes||0)+1
 if(mode==='preferences'){
 if(id!=='visitors'||!Array.isArray(input.events)||input.events.length>20||input.events.some(x=>typeof x!=='string'||!/^custom_[a-z0-9_]{1,32}$/.test(x)))throw Error('Use up to 20 names starting with custom_ and lowercase letters, numbers or underscores')
 next.events=[...new Set(input.events)]
 }
 if(mode==='save'&&(!prev.enabled||!fields.length))throw Error('Activate the provider first')
 if(mode==='enable'&&prev.enabled)throw Error('Already active')
 if(mode==='enable'&&id==='visitors'&&!env.ICM_VAULT)throw Error('Connect private storage first')
 const kv=env.ICM_VAULT
 if(mode==='save'){
 if(!kv)throw Error('Connect private storage first')
 const values={}
 for(const key of fields){
 const s=input.values?.[key]
 if(typeof s!=='string'||!s.trim()||s.length>50000)throw Error('Complete '+key)
 values[key]=s.trim()
 if(key.endsWith('_JSON')){
 try{const obj=JSON.parse(s);if(!obj||Array.isArray(obj)||typeof obj!=='object')throw Error()}catch{throw Error('Invalid JSON for '+key)}
 }
 }
 if(id==='smtp')await smtp(values)
 if(id==='twilio'){
 const {TWILIO_ACCOUNT_SID:sid,TWILIO_SMS_FROM:sms,TWILIO_WA_FROM:wa,TWILIO_WA_TEMPLATE:template}=values
 if(!/^AC[a-f0-9]{32}$/i.test(sid)||![sms,wa].every(x=>x==='-'||/^\+[1-9]\d{7,14}$/.test(x))||sms==='-'&&wa==='-'||(wa==='-'?template!=='-':!/^HX[a-f0-9]{32}$/i.test(template)))throw Error('Check account SID, sender numbers and content SID')
 }
 if(id==='invoice'&&!/^https:\/\/[^\s]+$/.test(values.EINVOICE_ENDPOINT))throw Error('HTTPS required')
 if(id==='payments'&&!/^sk_(test|live)_/.test(values.STRIPE_SECRET_KEY))throw Error('Use a Stripe secret key')
 if(p){p.validate(values);await p.verify(values,request);links.shipping=id;next.activation=crypto.randomUUID();await kv.put('frequent','shipping',{expirationTtl:172800})}
 next.ref=crypto.randomUUID()
 next.enabled=true
 await seal(env,scope(id,next.ref),values)
 }
 if(mode==='enable')next.enabled=true
 if(mode==='enable'&&p&&(next.ref||configured(env.shipDefaults||{},fields))){
 const values=next.ref&&kv?await unseal(env,scope(id,next.ref)):env.shipDefaults
 if(!values||!configured(values,fields)||!kv)throw Error('Credentials unavailable. Complete setup or retry after the vault has synchronized.')
 await p.verify(values,request)
 for(const other of shipping)if(links[other.id])links[other.id]={...links[other.id],enabled:false}
 next.enabled=true;next.activation=crypto.randomUUID();links.shipping=id
 await kv.put('frequent','shipping',{expirationTtl:172800})
 }
 if(mode==='disable'){next.enabled=false;delete next.activation}
 if(mode==='remove')delete links[id]
 else links[id]=next
 if(links.shipping===id&&(mode==='remove'||!next.enabled))delete links.shipping
 const [row]=await sql`UPDATE icm_catalog SET config=jsonb_set(config,'{_connections}',${JSON.stringify(links)}::jsonb),rev=rev+1,updated_at=now() WHERE id=1 AND coalesce(config->'_connections','{}'::jsonb)=${JSON.stringify(env.links)}::jsonb RETURNING rev`
 if(!row){
 if(mode==='save')await kv.delete(scope(id,next.ref))
 throw Error('Settings changed. Reload before saving.')
 }
 if(prev?.ref&&(mode==='remove'||mode==='save'))await kv.delete(scope(id,prev.ref))
 return {message:mode==='enable'?'Activated':mode==='remove'?'Removed from this store':mode==='save'?'Credentials saved':mode==='disable'?'Disabled':mode==='install'?'Installation complete':mode==='update'?'Updated':'Preferences saved',rev:row.rev}
}
