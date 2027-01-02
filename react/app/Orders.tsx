import {countries} from '../../world.mjs'
import {ArrowLeft as IconBack,ArrowRight as IconNext} from 'lucide-react'
import {ShippingPanel} from './Shipping'
import {Dispatch} from './Connections'
import {Parts} from './Business'
import {Amend,CustomerFile,Delivery} from './Advanced'
import {Refund} from './Operations'
import {stages} from '../../commerce.mjs'
import {markets} from '../../shared.mjs'
import {React,screen,Dynamic,each,classes,computed,ref,reactive,Library,UiSelect,UiSuggest,ImageField,ReactPanel,TabsRoot,TabsList,TabsTrigger,TabsContent} from "./runtime"
export default screen((props,{emit,expose,onMounted,onBeforeUnmount,watch,watchEffect})=>{






const tr=(en:string,ar:string)=>props.ar?ar:en
const rows=ref<any[]>([]),current=ref<any>(null),q=ref(''),status=ref(''),market=ref(''),email=ref(''),offset=ref(0),total=ref(0),loading=ref(false),saving=ref(''),error=ref(''),saved=ref(false)
const customers=computed(()=>props.page==='Customers'&&!email.value)
const form=reactive<Record<string,string>>({carrier:'',tracking:'',trackingUrl:'',note:''})
const changed=computed(()=>!!current.value&&Object.keys(form).some(k=>form[k]!== (current.value.details[k]||'')))
watch(changed,v=>emit('changed',v))
function focus(o:any){
 invoice.value=false;current.value=o;error.value='';saved.value=false
 for(const k of Object.keys(form))form[k]=o?.details[k]||''
}
const batch=ref<string[]>([])
async function shipBatch(){
 const ids=[...batch.value]
 if(!ids.length||saving.value||!confirm(tr('Mark selected orders as shipped?','هل تريد شحن الطلبات المحددة؟')+' ('+ids.length+')'))return
 saving.value='batch'
 const failed=[]
 try{
 for(const id of ids)try{await props.api('orders',{id,status:'Shipped'})}catch{failed.push(id.slice(0,8))}
 await search(offset.value,false)
 if(failed.length)error.value=tr('Could not ship','تعذر الشحن')+' '+failed.join(', ')
 }finally{saving.value=''}
}
const invoice=ref(false)
const payment=ref(''),tracking=ref(''),from=ref(''),to=ref('')
const segment=ref(''),filters=ref<any>({})
async function search(start=0,fresh=true){
 if(loading.value)return
 batch.value=[];loading.value=true;error.value=''
 if(fresh)filters.value={payment:customers.value?'':payment.value,tracking:customers.value?'':tracking.value,from:from.value,to:to.value,action:'search',segment:segment.value,view:customers.value?'Customers':'Orders',q:q.value,status:status.value,market:market.value,email:email.value}
 try{
 const list=await props.api('orders',{...filters.value,offset:start})
 rows.value=list;total.value=list[0]?.matches||0;offset.value=start
 }catch(e:any){rows.value=[];total.value=0;error.value=e.message}finally{loading.value=false}
}
const contact=ref<any>(null)
function historyFor(value:string){
 contact.value=rows.value.find(x=>x.email===value)?.buyer
 email.value=value;q.value='';status.value='';search()
}
async function save(next=''){
 if(next&&!confirm(props.l(next)+'? '+(['Cancelled','Returned'].includes(next)?tr('Stock will be restored.','سيتم إرجاع المخزون.') :'')))return
 const o=current.value
 saving.value=next||'save';error.value='';saved.value=false
 try{
 const result=await props.api('orders',next?{id:o.id,status:next}:{id:o.id,action:'fulfillment',...form,version:o.details.version||0})
 if(next){emit('refresh');return}
 o.details=result.details;focus(o);saved.value=true
 }catch(e:any){error.value=e.message}finally{saving.value=''}
}
function back(){
 if(changed.value&&!confirm(props.l('Discard unsaved changes?')))return
 focus(null);if(!rows.value.length)search()
}
function printOrder(){window.print()}
onMounted(()=>props.initial?focus(props.initial):search())

return function draw() {
  const {
    page,
    ar,
    api,
    money,
    l,
    initial
  } = props;
  return <>{error.value ? <div role="alert" className={classes("error")}>{l(error.value)}</div> : null}{current.value ? <React.Fragment><div className={classes("bar noPrint")}><button disabled={!!saving.value} onClick={($event: any) => {
          back($event);
        }}><IconBack size={16} aria-hidden="true"/> {l(page)}</button>{props.role==='Owner'&&<button onClick={()=>props.duplicate(current.value.details)}>{tr('Duplicate order','نسخ الطلب')}</button>}<button onClick={($event: any) => {
          invoice.value=false;setTimeout(printOrder,60);
        }}>{tr('Print packing slip', 'طباعة إيصال الشحن')}</button><button onClick={()=>{invoice.value=true;setTimeout(printOrder,60)}}>{tr('Print invoice','طباعة الفاتورة')}</button></div><div className={classes("split slip")}><section className={classes("box")}><h2>{props.cfg.name} · {invoice.value?(current.value.details.payment?'Card invoice':'COD invoice'):'Packing slip'}</h2><small>{current.value.id}</small><br/><small>{l(current.value.status)} · {new Date(current.value.created_at).toLocaleString()}</small><h2>#{current.value.id.slice(0, 8)}</h2>{each(current.value.details.lines, x => <div className={classes("line")}>{x.title} · {x.sku} × {x.n}<b>{money(x.n * x.price, current.value.details.market)}</b></div>)}{each(['subtotal', 'shipping', 'discount'], k => <div className={classes("line")}>{l(k[0].toUpperCase() + k.slice(1))}{k === 'discount' ? current.value.details.code : ''}<b>{money(current.value.details[k], current.value.details.market)}</b></div>)} {current.value.details.vatRate?<p>VAT {current.value.details.vatRate}% · {money(current.value.details.vat,current.value.details.market)} {current.value.details.vatIncluded?'included':''} · {current.value.details.taxNumber}</p>:null}
 {invoice.value?<p style={{whiteSpace:'pre-wrap'}}>{props.cfg.business.invoice}</p>:null}<h2>{current.value.details.payment?.state||'COD'} · {money(current.value.details.total, current.value.details.market)}</h2><div className={classes("row noPrint")} style={Object.assign({}, {
            "flexWrap": "wrap"
          })}>{each(props.role==='Owner'||props.actions.includes('status')?stages[current.value.status]:[], s => <button disabled={changed.value || !!saving.value} aria-busy={saving.value === s} onClick={($event: any) => {
              save(s);
            }}>{l(s)}</button>)}</div><div className={classes("noPrint")}><h3>{tr('Order history', 'سجل الطلب')}</h3>{each([{
              status: 'Pending',
              at: current.value.created_at
            }, ...(current.value.details.history || [])], ev => <p>{l(ev.status)} · {new Date(ev.at).toLocaleString()}</p>)}</div></section><section className={classes("box")}><h2>{l('Delivery details')}</h2>{props.role==='Owner'&&!props.demo&&<><ShippingPanel order={current.value} api={props.api} refresh={()=>emit('refresh')}/><Dispatch key={current.value.id} api={props.api} order={current.value} refresh={()=>emit('refresh')}/></>}{!props.demo&&(props.role==='Owner'||props.actions.includes('ship'))?<Parts key={current.value.id} o={current.value} owner={props.role==='Owner'} api={props.api} disabled={changed.value||!!saving.value} done={()=>emit('refresh')}/>:null}{(props.role==='Owner'||props.actions.includes('address'))&&!props.demo&&['Pending','Confirmed'].includes(current.value.status)&&!current.value.details.lines.some(l=>l.shipped)?<>{props.role==='Owner'&&<Amend key={'items'+current.value.id+'-'+current.value.details.version} order={current.value} api={props.api} products={props.products} cfg={props.cfg} disabled={changed.value||!!saving.value} money={money} done={d=>{current.value.details=d;focus(current.value);emit('refresh')}}/>}<Delivery key={current.value.id+'-'+current.value.details.version} order={current.value} api={props.api} disabled={changed.value||!!saving.value} done={d=>{current.value.details=d;focus(current.value)}}/></>:null}{each(current.value.details.buyer, v => <p>{v}</p>)}<strong>{current.value.details.market} · {current.value.details.carrier} {current.value.details.tracking}</strong>{/^https:\/\//i.test(current.value.details.trackingUrl||'')&&<p><a href={current.value.details.trackingUrl} target="_blank" rel="noopener noreferrer">{tr('Track package','تتبع الشحنة')}</a></p>}<fieldset disabled={!!saving.value||props.role!=='Owner'&&!props.actions.includes('fulfillment')} className={classes("noPrint")}><h3>{tr('Manual tracking','تتبع يدوي')}</h3><label>{tr('Carrier', 'شركة الشحن')}<input maxLength="100" value={form.carrier ?? ""} onChange={($event: any) => {
                form.carrier = $event.target.value;
              }} /></label><label>{tr('Tracking number', 'رقم التتبع')}<input maxLength="150" value={form.tracking ?? ""} onChange={($event: any) => {
                form.tracking = $event.target.value;
              }} /></label><label>{tr('Tracking link (optional)','رابط التتبع (اختياري)')}<input type="url" maxLength={1000} placeholder="https://" value={form.trackingUrl} onChange={e=>form.trackingUrl=e.target.value}/></label>
 <label>{tr('Internal note', 'ملاحظة داخلية')}<textarea maxLength="1500" value={form.note ?? ""} onChange={($event: any) => {
                form.note = $event.target.value;
              }} /></label><button disabled={!changed.value} aria-busy={saving.value === 'save'} className={classes("primary")} onClick={($event: any) => {
              save();
            }}>{l('Save changes')}</button>{saved.value && !changed.value ? <p>{l('Saved to Neon')}</p> : null}</fieldset><div className="noPrint">{!current.value.details.payment?<Refund key={current.value.id} order={current.value} owner={props.role==='Owner'} demo={props.demo} api={props.api} ar={ar} refresh={()=>emit('refresh')}/>:<p>{current.value.details.refund?.status}</p>}</div></section></div></React.Fragment> : <section className={classes("box")}>{email.value&&props.role==='Owner'?<><div className="bar customerHead"><strong>{contact.value?.name} · {email.value}</strong><div className="toolrow"><button onClick={()=>props.editContact(contact.value)}>{tr('Edit customer','تعديل العميل')}</button><button onClick={()=>props.orderFor(contact.value)}>{tr('Create order for customer','إنشاء طلب للعميل')}</button></div></div><CustomerFile buyer={rows.value[0]?.details?.buyer} key={email.value} email={email.value} cfg={props.cfg} save={props.saveProfile}/></>:null}{email.value ? <button disabled={loading.value} onClick={($event: any) => {
        historyFor('');
      }}><IconBack size={16} aria-hidden="true"/> {l('Customers')} · {email.value}</button> : null}<form className="filters orderFilters" onSubmit={($event: any) => {
        $event.preventDefault();
        search();
      }}><input type="search" maxLength="300" value={q.value ?? ""} placeholder={tr('Search full history', 'بحث في كل السجلات')} onChange={($event: any) => {
          q.value = $event.target.value;
        }} /><UiSelect value={market.value ?? ""} aria-label={l('Market')} items={[{
          value: '',
          label: tr('All markets', 'كل الأسواق')
        }, ...(props.cfg?.activeMarkets||Object.keys(markets)).map(value => ({
          value,
          label: countries[value]+' · '+markets[value]
        }))]} onValueChange={($event: any) => {
          market.value = $event;
        }} />{customers.value ? <UiSelect value={segment.value ?? ""} aria-label={l('Customers')} items={[{
          value: '',
          label: tr('All customers', 'كل العملاء')
        }, {
          value: 'none',label:tr('No orders yet','بدون طلبات')},{value: 'first',
          label: tr('One order', 'طلب واحد')
        }, {
          value: 'repeat',
          label: tr('Repeat buyers', 'عملاء متكررون')
 },{value:'recent',label:tr('Ordered in 30 days','آخر ٣٠ يوماً')},{value:'lapsed',label:tr('Inactive 90 days','غير نشط ٩٠ يوماً')},{value:'loyal',label:tr('Repeat and active','متكرر ونشط')},{value:'vip',label:tr('5+ orders','٥ طلبات أو أكثر')},{value:'due',label:tr('Follow-up due','بحاجة للمتابعة')
        }]} onValueChange={($event: any) => {
          segment.value = $event;
        }} /> : null}{!customers.value ? <UiSelect value={status.value ?? ""} aria-label={l('Status')} items={[{
          value: '',
          label: l('All statuses')
        }, ...Object.keys(stages).map(value => ({
          value,
          label: l(value)
        }))]} onValueChange={($event: any) => {
          status.value = $event;
        }} /> : null}{!customers.value&&<><UiSelect aria-label="Payment" value={payment.value} items={[{value:'',label:tr('All payments','كل المدفوعات')},{value:'pos',label:tr('Cash POS','نقطة البيع')},{value:'cod',label:tr('Cash on delivery','الدفع عند الاستلام')},{value:'paid',label:tr('Card paid','دفع بالبطاقة')},{value:'pending',label:tr('Card pending','بانتظار الدفع')},{value:'refund',label:tr('Refund recorded','استرداد مسجل')}]} onValueChange={v=>payment.value=v}/><UiSelect aria-label="Tracking" value={tracking.value} items={[{value:'',label:tr('All tracking','كل الشحنات')},{value:'yes',label:tr('Has tracking','لديه تتبع')},{value:'no',label:tr('No tracking','بدون تتبع')}]} onValueChange={v=>tracking.value=v}/></>}<label>{customers.value?'Last order from':'Ordered from'}<input type="date" max={to.value||undefined} value={from.value} onChange={e=>from.value=e.target.value}/></label><label>Through<input type="date" min={from.value||undefined} value={to.value} onChange={e=>to.value=e.target.value}/></label><button type="button" onClick={()=>{payment.value=tracking.value=from.value=to.value=segment.value=q.value=market.value=status.value='';search()}}>Clear</button><button aria-busy={loading.value} disabled={loading.value} className={classes("primary")}>{tr('Search', 'بحث')}</button></form>{loading.value ? <div className={classes("bones")}>{each(5, n => <i className={classes("sk-field")} />)}</div> : <React.Fragment>{!rows.value.length ? <p className={classes("empty")}>{tr('No matching records', 'لا توجد نتائج')}</p> : <React.Fragment>{customers.value ? <React.Fragment>{each(rows.value, c => <button className={classes("line")} onClick={($event: any) => {
              historyFor(c.email);
            }}><span><bdi>{c.buyer.name}</bdi> · {c.email}<p>{c.buyer.phone} {c.last_order?' · '+new Date(c.last_order).toLocaleDateString():tr('No orders yet','بدون طلبات')}</p></span><b>{c.n} {l('Orders')} <IconNext size={16} aria-hidden="true"/></b></button>)}</React.Fragment> : <React.Fragment>{!!batch.value.length&&<button disabled={!!saving.value} aria-busy={!!saving.value} onClick={shipBatch}>{tr('Mark shipped','تحديد كمشحون')} ({batch.value.length})</button>}
 {each(rows.value, o => <div style={{display:'flex',alignItems:'center',gap:8}}>{props.role==='Owner'&&o.status==='Confirmed'&&!o.details.service&&!o.details.lines?.some(x=>x.shipped)&&<input type="checkbox" style={{width:18}} disabled={!!saving.value} aria-label={tr('Select order','تحديد الطلب')+' '+o.id} checked={batch.value.includes(o.id)} onChange={e=>batch.value=e.target.checked?[...batch.value,o.id]:batch.value.filter(v=>v!==o.id)}/>}<button disabled={!!saving.value} style={{flex:1,minWidth:0}} className={classes("line")} onClick={($event: any) => {
              focus(o);
            }}><span>#{o.id.slice(0, 8)} · <bdi>{o.details.buyer.name}</bdi> {o.details.pos?' · POS':o.details.company?' · '+o.details.company:''}{o.details.service&&' · '+o.details.service.state}{o.details.flags?.length&&!o.details.reviewed?' · Review':''}<p>{new Date(o.created_at).toLocaleString()}</p></span><span className={classes("chip")}>{l(o.status)}</span><b>{money(o.details.total, o.details.market)}</b></button></div>)}</React.Fragment>}<div className={classes("bar")}><p>{offset.value + 1}–{offset.value + rows.value.length} / {total.value}</p><div className={classes("row")}><button disabled={!offset.value} onClick={($event: any) => {
                search(offset.value - 50, false);
              }}>{l('Previous')}</button><button disabled={offset.value + rows.value.length >= total.value} onClick={($event: any) => {
                search(offset.value + 50, false);
              }}>{l('Next')}</button></div></div></React.Fragment>}</React.Fragment>}</section>}</>;
}
})
