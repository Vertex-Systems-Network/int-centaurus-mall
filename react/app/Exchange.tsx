import {countries} from '../../world.mjs'
import {ArrowUpRight as IconOut} from 'lucide-react'
import {markets} from '../../shared.mjs'
import {currencies} from '../../locale.mjs'
import {convert} from '../../exchange.mjs'
import {React,screen,Dynamic,each,classes,computed,ref,reactive,Library,UiSelect,UiSuggest,ImageField,ReactPanel,TabsRoot,TabsList,TabsTrigger,TabsContent} from "./runtime"
export default screen((props,{emit,expose,onMounted,onBeforeUnmount,watch,watchEffect})=>{






const tr=(en:string,ar:string)=>props.ar?ar:en
const active=computed<string[]>(()=>props.cfg.activeMarkets)
const base=ref(props.cfg.defaultMarket),amount=ref(100),table=ref<any>(),error=ref(''),loading=ref(false)
const value=computed(()=>props.product?props.product.prices[base.value]?.price:amount.value)
const valid=computed(()=>Number.isFinite(value.value)&&value.value>0&&table.value&&Date.now()-table.value.at<72*3600000)
const query=ref('')
const targets=computed(()=>active.value.filter(m=>m!==base.value&&table.value?.rates[m]&&table.value?.rates[base.value]))
function toggle(m:string){
 const list=active.value
 if(list.includes(m)&&list.length===1)return
 props.cfg.activeMarkets=list.includes(m)?list.filter(x=>x!==m):[...list,m]
 if(!active.value.includes(props.cfg.defaultMarket))props.cfg.defaultMarket=active.value[0]
 if(!active.value.includes(base.value))base.value=props.cfg.defaultMarket
}
async function update(){
 loading.value=true;error.value=''
 try{
 const next=await props.api('catalog?view=rates')
 table.value=next
 try{localStorage.setItem('icm-rate-cache',JSON.stringify({...next,checked:Date.now()}))}catch{}
 }catch(e:any){error.value=e.message}finally{loading.value=false}
}
onMounted(()=>{
 try{
 const t=JSON.parse(localStorage.getItem('icm-rate-cache')||'null')
 if(t&&Object.keys(t.rates||{}).every(m=>Number.isFinite(t.rates[m])&&t.rates[m]>0))table.value=t
 }catch{}
 if(!table.value||Date.now()-table.value.checked>86400000)update()
})
function apply(m:string){
 if(!valid.value)return
 const existing=props.product.prices[m]
 const price=convert(value.value,base.value,m,table.value)
 if(!price||existing?.sale&&existing.sale>=price){error.value=tr('Check the converted price and existing sale price.','تحقق من السعر وسعر التخفيض.');return}
 if(existing&&!confirm(markets[m]+' '+existing.price+' → '+price+'?'))return
 props.product.prices[m]={price,sale:existing?.sale??null,stock:existing?.stock??0}
 error.value=''
}

return function draw() {
  const {
    cfg,
    ar,
    api,
    product
  } = props;
  return <><section className={classes("box")}><h2>{product ? tr('Convert regular price', 'تحويل السعر الأساسي') : tr('Active currencies', 'العملات النشطة')}</h2>{!product ? <React.Fragment><p>{tr('Controls market menus, checkout and feeds. Turning a market off keeps its stock, shipping settings and prices. Save changes to publish.', 'يتحكم في القوائم والدفع والخلاصات. يتم الاحتفاظ بالأسعار والمخزون عند التعطيل. احفظ للتطبيق.')}</p><input type="search" placeholder="Find country or currency" value={query.value} onChange={e=>query.value=e.target.value}/><small>Missing exchange rates require manual prices.</small><div className={classes("fxGrid")} style={{maxHeight:360,overflow:'auto'}}>{each(Object.fromEntries(Object.entries(markets).filter(([m,c])=>[m,c,countries[m],...currencies[m]].join(' ').toLowerCase().includes(query.value.trim().toLowerCase()))), (c, m) => <label className={classes("check")}><input type="checkbox" disabled={active.value.length === 1 && active.value.includes(m)} checked={active.value.includes(m)} onChange={($event: any) => {
              toggle(m);
            }} /><img width="24" src={'/flags/' + m.toLowerCase() + '.svg'} alt="" />{countries[m]} · {currencies[m][ar ? 1 : 0]} · {c}</label>)}</div><label>{tr('Default currency', 'العملة الافتراضية')}<UiSelect value={cfg.defaultMarket ?? ""} items={active.value.map(value => ({
            value,
            label: countries[value]+' · '+markets[value]
          }))} onValueChange={($event: any) => {
            cfg.defaultMarket = $event;
          }} /></label><h2>{tr('Exchange calculator', 'حاسبة الصرف')}</h2></React.Fragment> : null}<div className={classes("fxGrid")}><label>{tr('From', 'من')}<UiSelect value={base.value ?? ""} items={active.value.map(value => ({
            value,
            label: countries[value]+' · '+markets[value]
          }))} onValueChange={($event: any) => {
            base.value = $event;
          }} /></label>{!product ? <label>{tr('Amount', 'المبلغ')}<input type="number" min="0" value={amount.value ?? ""} onChange={($event: any) => {
            amount.value = $event.target.value === "" ? "" : Number($event.target.value);
          }} /></label> : <strong>{markets[base.value]}{value.value || '—'}</strong>}</div>{product ? <p>{tr('Apply a rate to one market, then save the product. Existing sale prices and stock stay unchanged. New markets start at zero stock.', 'طبّق السعر ثم احفظ المنتج. لا تتغير أسعار التخفيض أو المخزون.')}</p> : null}{loading.value ? <div className={classes("bones")}><i className={classes("sk-field")} /></div> : null}{error.value ? <p className={classes("error")}>{error.value}</p> : null}{table.value ? <p>{new Date(table.value.at).toLocaleString()} · {tr('Daily rates', 'أسعار يومية')}</p> : null}{table.value && !valid.value ? <p>{tr('Enter a positive amount and use rates less than 72 hours old.', 'أدخل مبلغًا موجبًا واستخدم أسعار آخر 72 ساعة.')}</p> : null}{valid.value ? <React.Fragment>{each(targets.value, m => <div className={classes("line")}><span>{currencies[m][ar ? 1 : 0]}</span><b>{markets[m]}{convert(value.value, base.value, m, table.value)}</b>{product ? <button type="button" onClick={($event: any) => {
            apply(m);
          }}>{tr('Apply', 'تطبيق')}</button> : null}</div>)}</React.Fragment> : null}<div className={classes("bar")}><a href="https://www.exchangerate-api.com" target="_blank" rel="noreferrer">Rates By Exchange Rate API <IconOut size={15} aria-hidden="true"/></a><button type="button" disabled={loading.value} aria-busy={loading.value} onClick={($event: any) => {
          update($event);
        }}>{tr('Refresh rates', 'تحديث الأسعار')}</button></div></section></>;
}
})
