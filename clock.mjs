export default {
 async scheduled(event,env){
 const kv=env.ICM_VAULT
 const today=new Date(event.scheduledTime).toISOString().slice(0,10)
 if(await kv.get('daily/'+today)&&!await kv.get('frequent'))return
 let token=await kv.get('job-token')
 if(!token){
 token=crypto.randomUUID()+crypto.randomUUID()
 await kv.put('job-token',token)
 return
 }
 const res=await fetch(env.STORE_ORIGIN+'/api/integrations/run',{method:'POST',headers:{'x-icm-job':token},redirect:'error'})
 if(!res.ok)throw Error('Operations job HTTP '+res.status)
 const state=await res.json()
 if(state.errors.length)throw Error(state.errors.join(', '))
 }
}
