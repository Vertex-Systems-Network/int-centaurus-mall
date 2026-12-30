import {seal,unseal} from './vault.mjs'
import {serviceEnv} from './addons/registry.mjs'
export async function renew(req,env,sql,data,user){
 const id=data.id,key='drive-owner/'+id,kv=env.ICM_VAULT
 if(!kv)return null
 const cfg=await serviceEnv(sql,env)
 const secret=cfg.DRIVE_OAUTH_SECRET
 if(!secret)return null
 const saved=await unseal(env,key)
 const redirect_uri=new URL(req.url).origin+'/api/drive-return'
 if(data.action==='authorize'){
 const state=crypto.randomUUID()
 await seal(env,'drive-state/'+state,{hash:user.hash,id},600)
 const q=new URLSearchParams({client_id:id,redirect_uri,response_type:'code',state,access_type:'offline',prompt:'consent select_account',scope:'https://www.googleapis.com/auth/drive.file'})
 return {url:'https://accounts.google.com/o/oauth2/v2/auth?'+q}
 }
 if(data.action==='exchange'){
 if(!/^[a-f0-9-]{36}$/.test(data.state))throw Error()
 const state=await unseal(env,'drive-state/'+data.state)
 if(state?.hash!==user.hash||state.id!==id)throw Error()
 await kv.delete('drive-state/'+data.state)
 }else if(data.action!=='restore'||!saved)return {offline:true,connected:false}
 if(data.action==='restore'&&saved.until>Date.now()+60000&&!data.force)return {offline:true,connected:true,token:saved.token,until:saved.until}
 const body=new URLSearchParams({client_id:id,client_secret:secret,...(data.action==='exchange'?{code:data.code,redirect_uri,grant_type:'authorization_code'}:{refresh_token:saved.refresh,grant_type:'refresh_token'})})
 const res=await fetch('https://oauth2.googleapis.com/token',{method:'POST',body,redirect:'error'})
 const r=await res.json()
 if(!res.ok||!r.access_token||data.action==='exchange'&&!r.refresh_token)return {offline:true,connected:false,error:'Google Drive · '+(r.error||'Offline access not granted')+' · Check the callback URL and reconnect.'}
 const until=Date.now()+(Number(r.expires_in)-30)*1000
 await seal(env,key,{refresh:r.refresh_token||saved.refresh,token:r.access_token,until})
 return {offline:true,connected:true,token:r.access_token,until}
}
