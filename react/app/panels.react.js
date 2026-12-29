import {X as IconX,Plus as IconPlus} from 'lucide-react'
import React,{useState} from 'react'
import {markets} from '../../shared.mjs'
const translate=ar=>(en,arabic)=>ar?arabic:en
export function Channels({ar,id,connected,demo,busy,onId,connect,disconnect,origin}){
 const t=translate(ar)
 return <section className="box">
 <div className="bar"><h2>Google Drive</h2><span className={connected?'chip Active':'chip'}>{connected?t('Connected for this session','متصل لهذه الجلسة'):t('Not connected','غير متصل')}</span></div>
 <label>{t('Web OAuth client ID','معرّف عميل الويب')}<input defaultValue={id} disabled={connected||busy||demo} onChange={e=>onId(e.target.value.trim())} placeholder="…apps.googleusercontent.com"/></label>
 {connected?<><p>{t('Disconnecting revokes this app’s Google permissions. Existing files and shared links are kept.','قطع الاتصال يلغي أذونات التطبيق لدى Google ولا يحذف الملفات أو الروابط المشتركة.')}</p>
 <button type="button" className="danger disconnect" disabled={busy} onClick={disconnect}>{t('Disconnect Google Drive','قطع اتصال Google Drive')}</button></>:<>
 <p>{t('Enable Drive API and register this origin in Google Cloud. Save the client ID before connecting. Never enter a secret.','فعّل واجهة Drive وسجّل المصدر ثم احفظ المعرّف دون السر.')}</p><code>{origin}</code>
 <button type="button" className="primary" disabled={busy||demo} onClick={connect}>{t('Connect Google Drive','ربط Google Drive')}</button></>}
 </section>
}
function Choices({values,selected,label,choose}){
 return <div className="row choices">{values.map(value=><button type="button" key={value} aria-pressed={value===selected} onClick={()=>choose(value)}>{label(value)}</button>)}</div>
}
function Rule({d,active,ar,products,change,remove}){
 const t=translate(ar)
 const [query,search]=useState('')
 const skus=d.skus||[]
 const items=products.filter(p=>p.prices[d.market]&&[p.title,p.arabic,p.sku].join(' ').toLowerCase().includes(query.trim().toLowerCase())).slice(0,30)
 const today=new Date().toISOString().slice(0,10)
 const state=!d.enabled?t('Disabled','معطل'):d.expiry&&d.expiry<today?t('Expired','منتهي'):d.start&&d.start>today?t('Scheduled','مجدول'):t('Active','نشط')
 const patch=(key,value)=>change({...d,[key]:value})
 const input=(key,label,type='text',attrs={})=><label>{label}<input type={type} defaultValue={d[key]??''} {...attrs} onChange={e=>patch(key,type==='number'&&e.target.value!==''?Number(e.target.value):e.target.value)}/></label>
 if(d.credit)return <section className="box"><h3>Gift credit · {d.code}</h3><p>{markets[d.market]} {d.value} · {state}</p><button type="button" onClick={()=>patch('enabled',!d.enabled)}>{d.enabled?'Disable':'Enable'}</button></section>
 return <section className="box rule">
 <div className="bar"><h2>{d.code||t('New discount','خصم جديد')} · {markets[d.market]}</h2><span className="chip">{state}</span></div>
 <div className="ruleFields">
 {input('code',t('Code','الرمز'),'text',{maxLength:32})}
 {input('start',t('Starts · UTC','البداية · UTC'),'date')}
 {input('expiry',t('Expires · UTC','النهاية · UTC'),'date')}
 </div>
 <label className="check"><input type="checkbox" checked={!!d.automatic} onChange={e=>patch('automatic',e.target.checked)}/>{t('Apply automatically without a code','تطبيق تلقائي بدون رمز')}</label>
 <strong>{t('Market','السوق')}</strong>
 <Choices values={[...new Set([...active,d.market])]} selected={d.market} choose={v=>patch('market',v)} label={v=>markets[v]}/>
 <Choices values={['Percent','Fixed','Shipping','BuyGet']} selected={d.type} choose={v=>change({...d,type:v,value:v==='Shipping'?0:d.value||10})} label={v=>({BuyGet:'Buy X get Y',Percent:t('Percentage','نسبة'),Fixed:t('Fixed amount','قيمة ثابتة'),Shipping:t('Free shipping','شحن مجاني')})[v]}/>
 <div className="ruleFields">
 {input('limit','Usage cap · 0 for unlimited','number',{min:0,step:1})}
 {d.type==='BuyGet'&&<>{input('buy','Buy units','number',{min:1,placeholder:'1'})}{input('free','Free units in cart','number',{min:1,placeholder:'1'})}<small>Cheapest eligible units in each offer are free.</small></>}
 {d.type!=='Shipping'&&d.type!=='BuyGet'&&input('value',d.type==='Percent'?'%':markets[d.market],'number',{min:0,step:'any'})}
 {input('min',t('Minimum order subtotal','الحد الأدنى للطلب'),'number',{min:0,step:'any'})}
 {input('minQty',t('Minimum eligible units','الحد الأدنى للكمية'),'number',{min:1,step:1})}
 </div>
 <details><summary>{t('Eligible products','المنتجات المؤهلة')} · {skus.length||t('All products','كل المنتجات')}</summary>
 <p>{t('Leave empty for all products. Only selected units count toward quantity and product discounts. Shipping discounts cover the entire delivery fee.','اتركها فارغة للكل. تحسب الكمية والخصم على المنتجات المختارة فقط. خصم الشحن يغطي الرسوم بالكامل.')}</p>
 <div className="row choices">{skus.map(s=><button key={s} type="button" onClick={()=>patch('skus',skus.filter(k=>k!==s))}>{s} <IconX size={16} aria-hidden="true"/></button>)}</div>
 <input type="search" value={query} placeholder={t('Search product or SKU','بحث بالاسم أو الرمز')} onChange={e=>search(e.target.value)}/>
 <div className="ruleProducts">{items.map(p=><label className="check" key={p.sku}><input type="checkbox" checked={skus.includes(p.sku)} onChange={e=>patch('skus',e.target.checked?[...skus,p.sku]:skus.filter(k=>k!==p.sku))}/>{p.sku} · {ar&&p.arabic||p.title}</label>)}</div>
 </details>
 <div className="bar"><label className="check"><input type="checkbox" checked={d.enabled} onChange={e=>patch('enabled',e.target.checked)}/>{t('Enabled','مفعّل')}</label><button className="danger" type="button" onClick={remove}>{t('Remove','إزالة')}</button></div>
 </section>
}
export function Discounts({analytics,ar,initial,market,active,products,report,update,money}){
 const t=translate(ar)
 const [term,find]=useState('')
 const [rules,setRules]=useState(()=>initial.map(d=>({key:crypto.randomUUID(),d})))
 function save(next){setRules(next);update(next.map(x=>x.d))}
 function add(){find("");save([{key:crypto.randomUUID(),d:{code:'',market,type:'Percent',min:0,minQty:1,value:10,start:'',expiry:'',skus:[],enabled:true}},...rules])}
 return <div className="stack">
 <section className="box"><div className="bar"><strong>{t('A manual code replaces automatic merchandise offers. Manage shipping and multi-code combinations in Operations → Bundles. Dates include the final day in UTC.','رمز واحد لكل طلب. التواريخ شاملة بالتوقيت العالمي.')}</strong><button className="primary" type="button" onClick={add}><IconPlus size={16} aria-hidden="true"/> {t('New discount','خصم جديد')}</button></div>
 {analytics&&<details><summary>{t('Discount performance','أداء الخصومات')} · {report.length}</summary><p>{t('All time, excluding cancellations and returns','باستثناء الإلغاءات والمرتجعات')}</p>
 <div className="scroll"><table><thead><tr>{[t('Code','الرمز'),t('Orders','الطلبات'),t('Discount','الخصم'),t('Order value','قيمة الطلبات')].map(s=><th key={s}>{s}</th>)}</tr></thead>
 <tbody>{report.map(c=><tr key={c.code+c.market}><td>{c.code}</td><td>{c.uses}</td><td>{money(c.discount,c.market)}</td><td>{money(c.value,c.market)}</td></tr>)}</tbody></table></div></details>}</section>
 <input type="search" placeholder="Discount code, market or type" value={term} onChange={e=>find(e.target.value)}/>{rules.filter(({d})=>[d.code,d.type,d.market].join(" ").toLowerCase().includes(term.toLowerCase())).map(({key,d})=><Rule key={key} {...{d,active,ar,products}} change={next=>save(rules.map(x=>x.key===key?{key,d:next}:x))} remove={()=>{if(confirm(t('Remove discount?','إزالة الخصم؟')))save(rules.filter(x=>x.key!==key))}}/>)}
 </div>
}
