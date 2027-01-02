import {seal,unseal,sign} from './vault.mjs'
export async function discuss(req,env,sql,owner=false){
 const url=new URL(req.url),kv=env.ICM_VAULT,id=url.searchParams.get('post')
 const fail=(error,status=400)=>Response.json({error},{status})
 if(!kv||!id||!/^[a-z0-9-]{1,180}$/.test(id))return fail('Missing post or storage')
 const [row]=await sql`SELECT config->'publishing' AS pub FROM icm_catalog WHERE id=1`
 const p=row?.pub,d=p?.docs.find(x=>x.id===id&&x.kind==='post')
 if(!d||!owner&&(!d.comments||d.status!=='Published'||!p.languages.includes(d.lang)))return fail('Comments closed',404)
 const prefix='discussion/'+id+'/'
 if(req.method==='GET'){
 const cursor=url.searchParams.get('cursor')
 const list=await kv.list({prefix,limit:25,...(cursor?{cursor}:{})})
 const entries=[]
 for(const {name} of list.keys){
 const v=await unseal(env,name)
 if(v&&(owner||v.approved))entries.push(v)
 }
 return Response.json({entries,cursor:list.list_complete?'':list.cursor},{headers:{'Cache-Control':'no-store'}})
 }
 if(req.method!=='POST'||req.headers.get('origin')!==url.origin||!req.headers.get('content-type')?.startsWith('application/json'))return fail('Invalid request')
 const body=await req.json().catch(()=>null)
 if(owner){
 if(!/^[0-9a-f-]{36}$/.test(body?.key))return fail('Invalid comment')
 const name=prefix+body.key,entry=await unseal(env,name)
 if(!entry)return fail('Missing comment',404)
 if(body.action==='delete')await kv.delete(name)
 else if(['approve','hide'].includes(body.action))await seal(env,name,{...entry,approved:body.action==='approve'})
 else return fail('Invalid action')
 }else{
 const name=body?.name?.trim?.(),text=body?.text?.trim?.()
 if(!name||name.length>60||!text||text.length>1000)return fail('Check name and comment')
 const rate='comment-limit/'+await sign(env.ADMIN_KEY,req.headers.get('cf-connecting-ip')||'local')
 if(await kv.get(rate))return fail('Please wait a minute',429)
 await kv.put(rate,'1',{expirationTtl:60})
 const key=crypto.randomUUID()
 await seal(env,prefix+key,{key,name,text,approved:false,at:Date.now()},2592000)
 }
 return Response.json({ok:true})
}
export function discussionView(d){
 if(!d?.comments||d.kind!=='post')return ''
 const ar=d.lang==='ar'
 return `<section><h2>${ar?'التعليقات':'Comments'}</h2><div id="responses"></div><button id="moreNotes" hidden>${ar?'المزيد':'More'}</button>
 <form id="postNote"><label>${ar?'الاسم':'Public name'}<input name="author" required maxlength="60"></label>
 <label>${ar?'تعليق':'Comment'}<textarea name="note" required maxlength="1000"></textarea></label><button>${ar?'إرسال للمراجعة':'Submit for review'}</button><p role="status"></p></form>
 <style>#postNote{display:grid;gap:14px;margin:24px 0}#postNote :is(textarea,input){display:block;width:95%;padding:10px;border:1px solid #ccc}#postNote button{background:#103d30;color:white;padding:12px;border:0}</style>
 <script>(()=>{const url='/api/integrations/comments?post=${encodeURIComponent(d.id)}',form=document.getElementById('postNote'),more=document.getElementById('moreNotes'),status=form.querySelector('p')
 async function load(cursor=''){const r=await fetch(url+'&cursor='+encodeURIComponent(cursor));if(!r.ok)return;const data=await r.json();for(const v of data.entries){const el=document.createElement('p');el.textContent=v.name+' · '+v.text;document.getElementById('responses').append(el)}more.hidden=!data.cursor;more.onclick=()=>load(data.cursor)}
 load();form.onsubmit=async e=>{e.preventDefault();try{const r=await fetch(url,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({name:form.elements.author.value,text:form.elements.note.value})});if(!r.ok)throw Error();form.reset();status.textContent='${ar?'بانتظار الموافقة':'Awaiting approval'}'}catch{status.textContent='${ar?'حاول لاحقاً':'Please try again later'}'}}})()</script></section>`
}
