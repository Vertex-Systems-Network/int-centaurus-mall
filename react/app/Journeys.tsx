import {Builder,Growth} from './Growth'
import React,{useState} from 'react'
import {UiSelect} from './runtime'
import {plan,presets,message} from '../../marketing.mjs'
import {markets} from '../../shared.mjs'
import {Mail,Truck} from 'lucide-react'
export function Journeys({m,data,update,ar,api,builder=false}){
 const [key,select]=useState('welcome'),[all,set]=useState(()=>plan(data[m]||{},m))
 const t=(a,b)=>ar?b:a
 const change=patch=>{const next={...all,...patch};set(next);update({...data,[m]:next})}
 const r=all[key],edit=patch=>change({[key]:{...r,...patch}})
 const titles=['عيد الميلاد','ذكرى الطلب','عودة المخزون','انخفاض السعر','إحالة','منتجات مكملة','استعادة 90 يوم','خمسة طلبات','طلبان','شراء مبكر','ستة أشهر','أول طلب','السلة المتروكة','إتمام الطلب','الطلب الثاني','إعادة الشراء','استعادة العملاء','الولاء','تقييم الطلب']
 const recovery=['cart','checkout'].includes(key)
 return <><section className="box stack">
 <h2><Mail size={19}/> {builder?t('Email builder','تصميم البريد'):t('Marketing automations','أتمتة التسويق')} · {m}</h2>
 <p>{t('Use Save changes to publish this market. Enabling a flow activates its coupon and schedules email for consenting subscribers when SMTP or Resend is connected.','احفظ التغييرات لنشر إعدادات السوق. تفعيل المسار يفعّل القسيمة ويرسل للمشتركين عند ربط Resend.')}</p>
 <div className="toolrow"><label>{t('Flow','المسار')}<UiSelect value={key} onValueChange={select} items={Object.keys(presets).map((k,i)=>({value:k,label:(ar?titles[i]:presets[k][0])+(all[k].enabled?t(' · On',' · مفعّل'):'')}))}/></label>
 <label><input type="checkbox" checked={r.enabled} onChange={e=>edit({enabled:e.target.checked})}/> {t('Enable flow','تفعيل المسار')}</label>
 <label>{t('Delay in hours','التأخير بالساعات')}<input type="number" min="1" max={recovery?72:8760} value={r.hours} onChange={e=>edit({hours:e.target.value})}/></label></div>
 <small>{recovery?t('Requested reminders only. Checkout replaces a pending cart reminder. A new order stops recovery.','للتذكيرات المطلوبة فقط. يتوقف التذكير عند الشراء.'):key==='welcome'?t('From subscriber registration with no prior order.','من التسجيل دون طلب سابق.'):t('From the latest order date, only if delivered. Send window is 72 hours after the delay.','من تاريخ آخر طلب بشرط التسليم خلال نافذة الإرسال.')}</small>
 <div className="toolrow">{[['code',t('Coupon','القسيمة')],['percent',t('Discount %','الخصم %')],['min',t('Minimum','الحد الأدنى')+' '+markets[m]]].map(([k,label])=><label key={k}>{label}<input type={k==='code'?'text':'number'} value={r[k]} onChange={e=>edit({[k]:k==='code'?e.target.value.toUpperCase():Number(e.target.value)})}/></label>)}</div>
 <small>{t('0% sends email only. Codes work once per email per market, subject to purchase count. Choose unique codes for recipient-only redemption.','صفر لإرسال البريد فقط. القسائم مشتركة وتستخدم مرة لكل بريد في السوق حسب عدد الطلبات.')}</small>
 <label>{t('Email subject','عنوان الرسالة')}<input dir="auto" maxLength={150} value={r.subject} onChange={e=>edit({subject:e.target.value})}/></label>
 <label>{t('Email body','نص الرسالة')}<textarea dir="auto" rows={4} maxLength={2000} value={r.body} onChange={e=>edit({body:e.target.value})}/></label>
 <Builder builder={builder} r={r} k={key} edit={edit} m={m}/>
 <details><summary>{t('Preview email','معاينة البريد')}</summary><strong>{r.subject}</strong><p style={{whiteSpace:'pre-wrap',overflowWrap:'anywhere'}}>{message({...r,code:r.private?'[Unique code]':r.code},m,recovery?'[Resume bag]':'[Store link]')}</p>Unsubscribe</details>
 <label><span><Truck size={17}/> {t('Free delivery from','توصيل مجاني من')} · {markets[m]}</span><input type="number" min="0" step="any" value={all.threshold} onChange={e=>change({threshold:e.target.value})}/></label>
 <small>{t('0 disables free delivery. Based on subtotal before discounts.','صفر للتعطيل. يحسب قبل الخصومات.')}</small>
 </section>{!builder&&<Growth api={api} m={m} all={all}/>}</>
}
