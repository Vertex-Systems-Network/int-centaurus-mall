import {campaignLibrary} from '../../marketing.mjs'
import React,{useEffect,useState} from 'react'
import {markets,digits} from '../../shared.mjs'
import {UiSelect} from './runtime'
export function Team({api,ar,demo,permissions,save}){
 const [term,find]=useState('')
 const t=(en,arabic)=>ar?arabic:en
 const [staff,setStaff]=useState([]),[events,setEvents]=useState([]),[name,setName]=useState(''),[role,setRole]=useState('Viewer'),[secret,setSecret]=useState(''),[busy,setBusy]=useState(false),[error,setError]=useState('')
 const [offset,page]=useState(0)
 const [available,setAvailable]=useState(false)
 async function run(action?,start=0){
 setBusy(true);setError('')
 try{
 if(demo){
 setStaff([{name:'Noor Demo',role:'Viewer',enabled:true}])
 setEvents([{actor:'Owner',action:'Created Viewer · Noor Demo',created_at:new Date().toISOString()}])
 return
 }
 if(action){
 const d=await api('team',action)
 setSecret(d.key||'');setName('')
 }
 const data=await api('team?offset='+start);page(start)
 setAvailable(true);setStaff(data.people);setEvents(data.events)
 }catch(e){setError(e.message)}finally{setBusy(false)}
 }
 useEffect(()=>{run()},[])
 return <div className="stack">
 <section className="box"><h2>{t('Staff access','صلاحيات الموظفين')}</h2>
 <p>{t('Both roles can read orders, buyer contact details and reports. Fulfillment can also edit delivery notes and change order status, including returns. Only the owner records refunds and manages store settings.','يمكن للدورين قراءة الطلبات وبيانات العملاء والتقارير. يمكن لموظف التنفيذ تعديل الشحن والحالة والمرتجعات. المالك وحده يسجل المبالغ المستردة.')}</p>
 <form className="row choices" onSubmit={e=>{e.preventDefault();run({action:'create',role,name})}}>
 <input required maxLength={70} placeholder={t('Staff name','اسم الموظف')} value={name} onChange={e=>setName(e.target.value)}/>
 <UiSelect aria-label="Role" value={role} items={['Viewer','Fulfillment']} onValueChange={setRole}/>
 <button className="primary" disabled={!available||busy||demo||!!secret} aria-busy={busy}>{t('Create staff key','إنشاء مفتاح')}</button></form>
 {secret&&<div className="notice"><strong>{t('Copy once. Share privately. Use this key on the admin login page.','انسخ المفتاح الآن وشاركه بأمان.')}</strong><input readOnly value={secret} onFocus={e=>e.target.select()}/><button onClick={()=>setSecret('')}>{t('Hide key','إخفاء المفتاح')}</button></div>}
 {error&&<p className="error">{error}</p>}
 {staff.map((s,i)=><div className="line" key={i}>{s.name} · {s.role}{s.enabled&&!demo&&<Permissions staff={s} list={permissions} save={save}/>}{s.enabled?<button className="danger" disabled={busy||demo} onClick={()=>confirm(t('Disable access and end all sessions for ','إلغاء الوصول وإنهاء الجلسات لـ ')+s.name+'?')&&run({action:'disable',id:s.id})}>{t('Disable','تعطيل')}</button>:t('Disabled','معطل')}</div>)}
 </section>
 <section className="box"><h2>{t('Activity · 100 per page','آخر 100 نشاط')}</h2><div className="bar"><button disabled={busy||!offset} onClick={()=>run(null,offset-100)}>Newer</button><button disabled={busy||events.length<100} onClick={()=>run(null,offset+100)}>Older</button></div><input type="search" placeholder="Actor or action on this page" value={term} onChange={e=>find(e.target.value)}/>{events.filter(e=>(e.actor+" "+e.action).toLowerCase().includes(term.toLowerCase())).map((e,i)=><div className="line" key={i}><span>{e.actor} · {e.action}</span><p>{new Date(e.created_at).toLocaleString()}</p></div>)}</section></div>
}
export function Campaigns({analytics,initial,active,market,update,report,money,ar}){
 const [term,find]=useState('')
 const [list,setList]=useState(initial),[copied,setCopied]=useState('')
 const t=(a,b)=>ar?b:a
 const save=next=>{setList(next);update(next)}
 return <div className="stack"><section className="box"><div className="bar"><h2>{t('Campaign links','روابط الحملات')}</h2><button onClick={()=>save([...list,...campaignLibrary([market]).filter(c=>!list.some(x=>x.slug===c.slug))])}>Add missing presets · {market}</button><button onClick={()=>save([{slug:crypto.randomUUID().slice(0,10),name:'',source:'Instagram',market,enabled:true},...list])}>{t('New campaign','حملة جديدة')}</button></div>
 <p>{t('Showing selected market. Search across all markets. These links track visits to checkout. Enable messages separately in Marketing. Save before sharing. Reports count orders from the last campaign link opened in the same browser tab, excluding cancellations and returns.','احفظ قبل المشاركة. تُنسب الطلبات لآخر رابط في نفس التبويب باستثناء المرتجعات والإلغاءات.')}</p></section>
 <input type="search" placeholder="Campaign, market or source" value={term} onChange={e=>find(e.target.value)}/>{list.filter(c=>(term||c.market===market)&&[c.name,c.market,c.source].join(" ").toLowerCase().includes(term.toLowerCase())).map((c,i)=>{
 const patch=item=>save(list.map(x=>x===c?{...x,...item}:x))
 const link=location.origin+'/?'+new URLSearchParams({market:c.market,utm_campaign:c.slug,utm_source:c.source,utm_medium:c.source.toLowerCase()==='email'?'email':'social'})
 const stats=report.find(r=>r.market===c.market&&r.slug===c.slug)
 return <section className="box rule" key={c.slug}>
 <div className="ruleFields"><label>{t('Campaign name','اسم الحملة')}<input maxLength={100} value={c.name} onChange={e=>patch({name:e.target.value})}/></label>
 <label>{t('Source','المصدر')}<input maxLength={60} value={c.source} onChange={e=>patch({source:e.target.value})}/></label>
 <label>{t('Market','السوق')}<UiSelect value={c.market} items={[...new Set([...active,c.market])]} disabled={!!stats} onValueChange={market=>patch({market})}/></label></div>
 <label className="check"><input type="checkbox" checked={c.enabled} onChange={e=>patch({enabled:e.target.checked})}/>{t('Track orders','تتبع الطلبات')}</label>
 <input readOnly value={link} onFocus={e=>e.target.select()}/><div className="bar">{analytics&&<b>{stats?.n||0} {t('orders','طلبات')} · {money(stats?.amount||0,c.market)}</b>}<button disabled={!c.enabled||!c.name.trim()} onClick={async()=>{try{await navigator.clipboard.writeText(link);setCopied(c.slug)}catch{setCopied('')}}}>{copied===c.slug?t('Copied','تم النسخ'):t('Copy link','نسخ الرابط')}</button></div>
 </section>})}</div>
}
export function Refund({order,api,ar,owner,refresh,demo}){
 const d=order.details
 const [amount,setAmount]=useState(d.total),[reference,setReference]=useState(''),[error,setError]=useState(''),[busy,setBusy]=useState(false)
 if(order.status!=='Returned')return null
 if(d.refund)return <p>{ar?'مبلغ مسترد':'Refund recorded'} · {markets[d.market]} {d.refund.amount} · {d.refund.reference}</p>
 if(!owner)return null
 return <form className="box noPrint" onSubmit={async e=>{
 e.preventDefault()
 if(!confirm(ar?'تأكيد تسجيل المبلغ المدفوع يدوياً؟':'Confirm this refund was already paid manually?'))return
 setBusy(true)
 try{await api('orders',{id:order.id,action:'refund',amount:Number(amount),reference});refresh()}catch(e){setError(e.message)}finally{setBusy(false)}
 }}>
 <h3>{ar?'تسجيل استرداد يدوي':'Record manual refund'}</h3>
 <p>{ar?'تسجيل واحد فقط. لا يتم تحويل المال.':'One entry per returned order. This records a payment you made separately. No money is sent.'}</p>
 <label>{markets[d.market]}<input required type="number" value={amount} min={10**-digits(d.market)} max={d.total} step={10**-digits(d.market)} onChange={e=>setAmount(e.target.value)}/></label>
 <label>{ar?'مرجع الدفعة':'Payment reference'}<input required maxLength={120} value={reference} onChange={e=>setReference(e.target.value)}/></label>
 <button className="primary" disabled={busy||demo}>{ar?'تسجيل':'Record refund'}</button>{error&&<p className="error">{error}</p>}</form>
}
function Permissions({staff,list,save}){
 const [p,set]=useState(()=>list.find(x=>x.id===staff.id)||{id:staff.id,name:staff.role,actions:staff.role==='Fulfillment'?['status','ship','fulfillment']:[]})
 return <details className="toolkit"><summary>Customize permissions</summary>
 <p>Every staff member can read order, customer and analytics data.</p>
 <label>Role name<input maxLength={60} value={p.name} onChange={e=>set({...p,name:e.target.value})}/></label>
 {['status','ship','fulfillment','address'].map((k,i)=><label key={k} className="check"><input type="checkbox" checked={p.actions.includes(k)} onChange={e=>set({...p,actions:e.target.checked?[...p.actions,k]:p.actions.filter(x=>x!==k)})}/>{['Change order status','Record partial shipment','Edit notes and tracking','Edit delivery address'][i]}</label>)}
 <button disabled={!p.name.trim()} onClick={()=>save([...list.filter(x=>x.id!==p.id),p])}>Save permissions</button></details>
}
