import {countries} from '../../world.mjs'
import {flagRegion,rtl} from '../../world.mjs'
import {locale} from './locale-runtime'
import {CheckoutTest,Finder,Summary,Schedule,Rates,Stock,Recovery} from './Workspace'
import {SalesOrder,Contact,Top} from './Sales'
import {Publishing,Alerts,autoTranslate} from './Publishing'
import {FileText,Newspaper,Languages as LanguagesIcon,Link2,Mail as MailIcon,Bell,Send} from 'lucide-react'
import {Journeys} from './Journeys'
import {Desk} from './OperationsDesk'
import {ClipboardList} from 'lucide-react'
import {X as IconX,ArrowUpRight as IconOut,Plus as IconPlus,Minus as IconMinus,ArrowLeftRight as IconSwap,Check as IconDone,Circle as IconCircle} from 'lucide-react'
import {Visitors} from './Marketplace'
import {Connections} from './Connections'
import {Business,snapshot} from './Business'
import {Pricing,Specifications,Rules,Locations} from './Advanced'
import {reconcile} from '../../advanced.mjs'
import {Facet,Listing} from './CatalogTools'
import {Team,Campaigns} from './Operations'
import {Megaphone,Shield} from 'lucide-react'
import {LayoutDashboard,Package,Layers,Boxes,Image,Globe,ShoppingBag,TicketPercent,Users,Settings,Workflow,LogOut,Search,Plus,Menu,ExternalLink,ChevronRight,Download,Upload,Check,Trash2,RefreshCw,Store,ArrowLeft,Copy,PanelLeft} from 'lucide-react'
import Exchange from './Exchange'
import MediaPicker from './MediaPicker'
import Guide from './Guide'
import {demoStore} from './demo.mjs'
import OrderDesk from './Orders'
import {ChartColumn} from 'lucide-react'
import Designer from './Designer'
import {currencies} from '../../locale.mjs'
import {arabic} from './arabic'
import {markets,digits,validate} from '../../shared.mjs'
import {settings,stages} from '../../commerce.mjs'
import {React,screen,Dynamic,each,classes,computed,ref,reactive,Library,UiSelect,UiSuggest,ImageField,ReactPanel,TabsRoot,TabsList,TabsTrigger,TabsContent} from "./runtime"
export default screen((props,{emit,expose,onMounted,onBeforeUnmount,watch,watchEffect})=>{


















const businessTab=ref('Alerts'),actions=ref([])
const nav={Home:LayoutDashboard,Operations:ClipboardList,Business:Boxes,Marketplace:Workflow,Visitors:Users,Storefront:PanelLeft,Pages:FileText,Blog:Newspaper,Orders:ShoppingBag,Analytics:ChartColumn,Products:Package,Collections:Layers,Inventory:Boxes,Customers:Users,Discounts:TicketPercent,Media:Image,Markets:Globe,Marketing:Megaphone,Campaigns:Send,"Email builder":MailIcon,Alerts:Bell,Languages:LanguagesIcon,Permalinks:Link2,Team:Shield,Settings}
const role=ref('Owner'),report=ref<any[]>([])
const features=ref<any>({}),facet=ref(''),salesMarket=ref(''),salesStatus=ref('')
const groups=[
 ['Overview','نظرة عامة',['Home','Analytics','Visitors']],
 ['Sales','المبيعات',['Orders','Customers','Discounts']],
 ['Catalog','الكتالوج',['Products','Collections','Inventory']],
 ['Online store','المتجر',['Storefront','Pages','Blog','Media']],
 ['Marketing tools','التسويق',['Marketing','Campaigns','Email builder','Alerts']],
 ['Management','الإدارة',['Business','Operations','Marketplace','Team']],
 ['Configuration','الإعدادات',['Markets','Languages','Permalinks','Settings']]
]
const arNav={Pages:'الصفحات',Blog:'المدونة',Permalinks:'الروابط الدائمة',Languages:'اللغات',Alerts:'إشعارات المتجر',Campaigns:'الحملات','Email builder':'مصمم البريد',Business:'إدارة الأعمال',Operations:'عمليات المتجر',Team:'فريق العمل',Marketplace:'متجر الإضافات'}
const friendly={Home:'Dashboard',Business:'Business tools',Operations:'Store operations',Marketplace:'Add-on marketplace',Alerts:'Browser alerts',Visitors:'Visitor activity',Team:'Staff & permissions',Markets:'Markets & currencies',Permalinks:'Permalinks',Storefront:'Store designer'}
const finding=ref(false),article=ref(''),repeatOrder=ref<any>(null)
const shortcut=(e:KeyboardEvent)=>{if(logged.value&&role.value==='Owner'&&(e.metaKey||e.ctrlKey)&&e.key.toLowerCase()==='k'){e.preventDefault();finding.value=true}}
window.addEventListener('keydown',shortcut)
onBeforeUnmount(()=>window.removeEventListener('keydown',shortcut))
const sales=ref(''),contact=ref<any>(null)
function startSale(mode,person=null){
 if(role.value!=='Owner'||!clean())return
 designDirty.value=false;open(mode==='order'?'Orders':'Customers')
 sales.value=mode;contact.value=person;scrollTo(0,0)
}
const allowed=computed(()=>Object.fromEntries(Object.entries(role.value==='Owner'?nav:{Orders:ShoppingBag,Customers:Users,Analytics:ChartColumn}).filter(([k])=>k==='Analytics'?features.value.analytics:k==='Visitors'?features.value.visitors:true)))
const txt=ref(''),logged=ref(false),busy=ref(false),error=ref(''),notice=ref(''),menu=ref(false),page=ref('Home'),market=ref('AE'),query=ref(''),filter=ref(''),selected=ref<string[]>([]),rows=ref<any[]>([]),config=ref<any>(settings()),orders=ref<any[]>([]),rev=ref(0),draft=ref<any>(null),idx=ref(-1),images=ref(''),tags=ref(''),group=ref(''),groupName=ref(''),members=ref<string[]>([]),stock=ref<any>({}),file=ref(),mode=ref('Merge'),summary=ref(''),editing=ref(false),offset=ref(0),bulk=ref('Draft'),focused=ref<any>(null),pageNo=ref(0),drive=ref<any>(null),upload=ref(),signal=ref(''),mediaTarget=ref(0)
const origin=location.origin,copy=(x:any)=>JSON.parse(JSON.stringify(x)),uniq=(a:any[])=>[...new Set(a.filter(Boolean))],lower=(s:any)=>String(s||'').toLowerCase()
let initial='',initialConfig='',timer:any
function flash(s:string){notice.value=s;clearTimeout(timer);timer=setTimeout(()=>notice.value='',3500)}
const demo=ref(false),picker=ref<any>()
let simulate:any
function warn(e:any){error.value=e.message||String(e)}
function enterDemo(){
 if(!clean())return
 if(demo.value){window.onbeforeunload=null;location.reload();return}
 simulate=demoStore();demo.value=true;drive.value=null;queue.value=[];designDirty.value=false
 open('Home');task(reloadData)
}
function pick(fn:Function){if(!demo.value&&config.value.driveClient)prepareGoogle().catch(()=>{});picker.value.open(fn)}
function addGallery(){pick((u:string)=>{
 if(u===draft.value.image||pics.value.includes(u))return warn('This image is already selected.')
 images.value=[...pics.value,u].join('\n')
})}
function syncMarket(){
 if(!config.value.activeMarkets.includes(market.value))market.value=config.value.defaultMarket
}

async function api(path:string,data?:any,method=data?'POST':'GET',key?:string){
 if(demo.value&&path!=='session'&&path!=='catalog?view=rates'){
 await new Promise(resolve=>setTimeout(resolve,160))
 return simulate(path,data?copy(data):undefined)
 }
 const r=await fetch('/api/'+path,{method,credentials:'same-origin',cache:'no-store',headers:{...(key?{Authorization:'Bearer '+key}:{}),'Content-Type':'application/json'},body:data?JSON.stringify(data):undefined})
 const a=await r.json().catch(()=>({}));if(!r.ok){
 if(r.status===401&&path!=='session'){reset();throw Error('Your session ended. Sign in again.')}
 throw Error(a.error||(r.status===401?'Check your admin key.':r.status===409?'Changes found. Refresh before saving.':'Request failed. Check your connection.'))
 }
 return a
}
async function task(fn:Function){
 if(busy.value)return
 const btn=trigger||document.querySelector<HTMLButtonElement>('button:focus')
 btn?.setAttribute('aria-busy','true');busy.value=true;error.value=''
 try{await fn()}catch(e){warn(e)}finally{busy.value=false;btn?.removeAttribute('aria-busy')}
}
const coupons=ref<any[]>([]),totals=ref<any[]>([])
async function load(){
 const [d,o]=await Promise.all([role.value==='Owner'?api('catalog'):{rev:0,rows:[],config:{}},api('orders?view=summary')])
 features.value=o.features||{};if(!features.value.analytics&&businessTab.value==='Reports')businessTab.value='Alerts';if(['Analytics','Visitors'].includes(page.value)&&!allowed.value[page.value])open(role.value==='Owner'?'Home':'Orders')
 report.value=o.campaigns||[]
 if(role.value==='Owner'&&!demo.value)snapshot(d.rows,d.rev)
 rows.value=d.rows;rev.value=d.rev;config.value=settings(d.config);applyLanguage(config.value.publishing);syncMarket();initialConfig=JSON.stringify(config.value);coupons.value=o.coupons;totals.value=o.totals;orders.value=o.recent;stock.value={};focused.value=null;selected.value=[]
}
const restoring=ref(true),reloading=ref(false),lang=ref(localStorage.getItem('admin-language')==='ar'?'ar':'en')
const isAr=computed(()=>lang.value==='ar')
const L=(label:any)=>demo.value&&label==='Saved to Neon'?(isAr.value?'تم الحفظ مؤقتاً':'Demo saved'):isAr.value&&Object.hasOwn(arabic,label)?arabic[label]:label
watchEffect(()=>{document.documentElement.dir=rtl(lang.value)?'rtl':'ltr';document.documentElement.lang=lang.value})
function applyLanguage(c){
 const saved=localStorage.getItem('admin-language')
 lang.value=c.languages.includes(saved)?saved:c.defaultLanguage
 locale(lang.value==='ar',c.strings?.[lang.value])
}
function switchLanguage(){
 const c=config.value.publishing
 const code=c.languages[(c.languages.indexOf(lang.value)+1)%c.languages.length]
 localStorage.setItem('admin-language',code);applyLanguage(c)
}
const sessionChannel=typeof BroadcastChannel!=='undefined'?new BroadcastChannel('store-admin'):null
const designerVersion=ref(0)

const settingsTabs=['Store identity','Customer care','Channels','Social profiles','Inventory feeds','Infrastructure','API setup guide']
const settingsTab=ref(sessionStorage.getItem('settings-tab')||settingsTabs[0])
if(!settingsTabs.includes(settingsTab.value))settingsTab.value=settingsTabs[0]
watch(settingsTab,v=>sessionStorage.setItem('settings-tab',v))
const flag=(code:string)=>'/flags/'+code.toLowerCase()+'.svg'
const reloadData=async()=>{reloading.value=true;try{await load()}finally{reloading.value=false}}
watch(()=>config.value.driveClient,()=>{drive.value=null;renewal.value=false})
watch(()=>config.value.mark,mark=>{const el=document.querySelector('link[rel=icon]') as HTMLLinkElement;if(el)el.href=mark||'/store-icon'})

function reset(){
 demo.value=false;simulate=null;queue.value=[];
 designDirty.value=false;
 logged.value=false;drive.value=null;txt.value='';rows.value=[];orders.value=[];totals.value=[];coupons.value=[];offset.value=0;config.value=settings();initialConfig=JSON.stringify(config.value)
 summary.value='';notice.value='';members.value=[];images.value='';tags.value='';open('Home')
}
if(sessionChannel)sessionChannel.onmessage=()=>{if(logged.value){reset();location.replace('/admin/')}}
function restoreView(){
 const remembered=sessionStorage.getItem('store-market')||''
 market.value=config.value.activeMarkets.includes(remembered)?remembered:config.value.defaultMarket
 const section=sessionStorage.getItem('store-section')||''
 logged.value=true;open(Object.hasOwn(allowed.value,section)?section:role.value==='Owner'?'Home':'Orders')
}
function lock(){
 if(!clean())return
 task(async()=>{await api('session',undefined,'DELETE');reset();sessionChannel?.postMessage('logout');sessionStorage.removeItem('store-section')})
}
function login(){
 task(async()=>{
 const key=txt.value.trim();txt.value=''
 await api('session',undefined,'POST',key)
 const me=await api('session');role.value=me.role||'Owner';actions.value=me.actions||[];await load();restoreView();await restoreDrive()
 })
}
let trigger:HTMLButtonElement|null=null
function capture(e:MouseEvent){
 const btn=(e.target as Element)?.closest('button')
 if(!btn||btn.disabled)return
 trigger=btn
 setTimeout(()=>{if(trigger===btn)trigger=null},0)
}
function checkTab(e:PageTransitionEvent){if(e.persisted)location.reload()}
onMounted(async()=>{
 document.addEventListener('click',capture,true)
 window.addEventListener('pageshow',checkTab)
 try{
 const r=await fetch('/api/session',{cache:'no-store'})
 if(r.ok){const me=await r.json();role.value=me.role||'Owner';actions.value=me.actions||[];await load();restoreView();await restoreDrive()}else if(r.status!==401)throw Error('Could not check session. Refresh to retry.')
 }catch(e){warn(e)}finally{restoring.value=false}
})
onBeforeUnmount(()=>{document.removeEventListener('click',capture,true);window.removeEventListener('pageshow',checkTab);sessionChannel?.close()})
const active=computed(()=>rows.value.filter(r=>r.status==='Active'&&r.prices[market.value])),units=computed(()=>active.value.reduce((s,r)=>s+r.prices[market.value].stock,0)),low=computed(()=>active.value.filter(x=>x.prices[market.value].stock<=(config.value.theme?.low??5))),collections=computed(()=>uniq(rows.value.flatMap(r=>r.collections||[])).sort()),gallery=computed(()=>uniq(rows.value.flatMap(r=>[r.image,...r.gallery||[]]))),pending=computed(()=>totals.value.reduce((n,x)=>n+(x.status==='Pending'?x.n:0),0))
const choices=['Status','Price','Stock','Category']
const columns=ref([...choices]),level=ref('All'),size=ref(25),sort=ref('Default')
const views=computed(()=>config.value.views.filter((v:any)=>v.scope===page.value&&config.value.activeMarkets.includes(v.market)))
function useView(v:any){
 if(!clean())return
 open(page.value)
 market.value=v.market
 if(!demo.value)sessionStorage.setItem('store-market',v.market)
 facet.value=v.category||"";query.value=v.q;filter.value=v.status;columns.value=[...v.columns];level.value=v.level;size.value=v.size;sort.value=v.sort
}
function storeView(remove?:any){
 if(dirty.value||busy.value)return
 const name=remove?.name??prompt(isAr.value?'اسم العرض':'View name')?.trim()
 if(!name)return
 const same=(v:any)=>v.scope===page.value&&v.name===name
 if(config.value.views.some(same)&&!confirm((remove?L('Delete'):L('Replace'))+' '+name+'?'))return
 const list=config.value.views.filter((v:any)=>!same(v))
 const v={name,category:facet.value,scope:page.value,market:market.value,status:filter.value,q:query.value,level:level.value,size:size.value,columns:[...columns.value],sort:sort.value}
 if(!remove)list.push(v)
 write(rows.value,page.value,{...config.value,views:list},'Saved to Neon',v)
}
const filtered=computed(()=>{
 const price=(r:any)=>r.prices[market.value]
 const result=rows.value.filter(r=>{
 const n=price(r)?.stock
 return (!facet.value||facet.value===r.category)&&(!filter.value||filter.value===r.status)&&lower([r.title,r.sku,r.arabic,r.brand,r.category,r.kind,r.barcode,r.variant,...r.collections||[],...r.tags||[]].join(' ')).includes(lower(query.value))&&(page.value!=='Inventory'||price(r))&&(level.value==='All'||(level.value==='Sold out'?n===0:level.value==='In stock'?n>0:n<=(config.value.theme?.low??5)))
 })
 if(sort.value==='Default')return result
 if(sort.value==='Title')return result.sort((a,b)=>a.title.localeCompare(b.title))
 const val=(r:any)=>sort.value.startsWith('Stock')?price(r)?.stock:price(r)?.sale??price(r)?.price
 return result.sort((a,b)=>!price(a)||!price(b)?Number(!!price(b))-Number(!!price(a)):(val(a)-val(b))*(sort.value.endsWith('↓')?-1:1))
})
const visible=computed(()=>filtered.value.slice(pageNo.value*size.value,(pageNo.value+1)*size.value))
watch([level,size,sort,facet,filter,query],()=>{pageNo.value=0;selected.value=[]})

const designDirty=ref(false)
const dirty=computed(()=>!!(draft.value&&options.value.some(x=>x.trim()))||designDirty.value||JSON.stringify(config.value)!==initialConfig||Object.keys(stock.value).length>0||editing.value||draft.value&&initial!==JSON.stringify([draft.value,images.value,tags.value]))
function clean(){return !busy.value&&(!dirty.value||confirm(L('Discard unsaved changes?')))}
window.onbeforeunload=e=>{if(logged.value&&dirty.value){e.preventDefault();e.returnValue=true}}
function open(p:string){
 notice.value='';article.value='';repeatOrder.value=null
 sales.value='';contact.value=null
 facet.value="";overrides.value={};excluded.value=[];options.value=['',''];adjust.value=null;columns.value=[...choices];level.value='All';size.value=25;sort.value='Default'

 if(logged.value&&!demo.value)sessionStorage.setItem('store-section',p);page.value=p;menu.value=false;query.value='';filter.value='';draft.value=null;focused.value=null;editing.value=false;selected.value=[];stock.value={};pageNo.value=0;error.value='';scrollTo(0,0)
}
function go(p:string){if(['Analytics','Visitors'].includes(p)&&!allowed.value[p])return;if(role.value!=='Owner'&&!Object.hasOwn(allowed.value,p))return;if(!clean())return;if(p==='Channels'){settingsTab.value='Channels';p='Settings'}designDirty.value=false;config.value=JSON.parse(initialConfig);open(p);offset.value=0;task(reloadData)}
function refresh(){if(clean()){designDirty.value=false;open(page.value);task(reloadData)}}
function changeMarket(e:any){if(!clean()){e.target.value=market.value;return}designDirty.value=false;market.value=e.target.value;if(!demo.value)sessionStorage.setItem('store-market',market.value);config.value=JSON.parse(initialConfig);open(page.value)}
function write(next:any[],to='Products',conf=config.value,message='Changes saved',view?:any){task(async()=>{
 next=reconcile(copy(next),rows.value);validate(next);let checked=settings(conf)
 if(!demo.value&&checked.publishing.auto.length){
 await autoTranslate(api,checked.publishing,next,rows.value,JSON.parse(initialConfig).publishing)
 checked=settings(checked)
 }
 const d=await api('catalog',{rev:rev.value,rows:next,config:checked},'PUT')
 if(!demo.value)snapshot(next,d.rev)
 rev.value=d.rev;designerVersion.value++;rows.value=next;config.value=checked;applyLanguage(checked.publishing);syncMarket();initialConfig=JSON.stringify(checked);designDirty.value=false;if(!view)open(to);flash(demo.value?'Demo saved':message)
})}
function money(v:number,m=market.value){return markets[m]+' '+Number(v).toFixed(digits(m))}
function thumb(u:string){
 if(demo.value&&u.startsWith('https://'+location.host+'/admin/demo-assets/'))return origin+new URL(u).pathname
 let id=u?.match(/^https:\/\/drive\.google\.com\/file\/d\/([\w-]+)/);return id?'https://drive.google.com/thumbnail?id='+id[1]+'&sz=w600':u}
function edit(r?:any,duplicate=false){
 if(!clean())return
 open('Products');idx.value=r&&!duplicate?rows.value.indexOf(r):-1
 let a=r?copy(r):{sourceLang:config.value.publishing.defaultLanguage,title:'',sku:'',category:'',status:'Draft',image:'',brand:'',variant:'',arabic:'',description:'',arDescription:'',prices:{[market.value]:{price:'',sale:null,stock:0}}}
 a.family=a.family||a.sku
 if(duplicate){delete a.publishAt;Object.assign(a,{sku:'',handle:'',aliases:[],barcode:'',variant:'',status:'Draft',featured:false,seoTitle:'',seoDescription:'',arSeoTitle:'',arSeoDescription:''});Object.values(a.prices).forEach((x:any)=>Object.assign(x,{stock:0,reserved:0,damaged:0,transit:[],locations:[],movements:[]}))}
 draft.value=a;images.value=(a.gallery||[]).join('\n');tags.value=(a.collections||[]).join(', ');initial=JSON.stringify([a,images.value,tags.value])
}
const pics=computed(()=>images.value.split('\n').map(u=>u.trim()).filter(Boolean))
function setCover(j:number){let a=pics.value.slice(),old=draft.value.image;draft.value.image=a[j];a[j]=old;images.value=a.filter(Boolean).join('\n')}
function submit(){try{
 const a=copy(draft.value);if(a.status!=='Draft')delete a.publishAt;a.sku=a.sku.trim().toUpperCase();a.family=(a.family||a.sku).trim().toUpperCase();a.gallery=pics.value;a.collections=uniq(tags.value.split(',').map(t=>t.trim()));for(let p of Object.values(a.prices) as any[])if(p.sale==='')p.sale=null
 const next=rows.value.slice();if(idx.value<0)next.unshift(a);else next[idx.value]=a;write(next)
}catch(e){warn(e)}}
function remove(){if(confirm('Delete this SKU from every market?'))write(rows.value.filter((_,i)=>i!==idx.value))}
function selectAll(){const a=visible.value.map(r=>r.sku);selected.value=a.every(s=>selected.value.includes(s))?selected.value.filter(s=>!a.includes(s)):uniq([...selected.value,...a])}
function applyBulk(){if(confirm('Set '+selected.value.length+' SKUs to '+bulk.value+'?'))write(rows.value.map(r=>selected.value.includes(r.sku)?{...r,status:bulk.value}:r))}
const adjust=ref<number|null>(null)
function adjustPage(){
 if(!Number.isSafeInteger(adjust.value)||!adjust.value)return
 const changes={...stock.value}
 for(const r of visible.value){
 const n=(changes[r.sku]??r.prices[market.value].stock)+adjust.value
 if(!Number.isInteger(n)||n<0||n>9999999){warn(Error(r.sku+' · '+L('Check stock')));return}
 changes[r.sku]=n
 }
 stock.value=changes;adjust.value=null;error.value=''
}
const overrides=ref<any>({})
function override(v,k,value){overrides.value['v:'+v]={...overrides.value['v:'+v],[k]:value}}
const excluded=ref<string[]>([]),options=ref(['',''])
const matrix=computed(()=>{
 let combos=['']
 for(const line of options.value){
 const values=uniq(line.split(/[,،]/).map(x=>x.trim()).filter(Boolean))
 if(values.length){
 if(combos.length*values.length>100)return null
 combos=combos.flatMap(a=>values.map(v=>[a,v].filter(Boolean).join(' / ')))
 }}
 const family=(draft.value?.family||draft.value?.sku||'').trim().toUpperCase()
 const existing=new Set(rows.value.filter(r=>(r.family||r.sku)===family).map(r=>lower(r.variant)))
 return [...new Map(combos.filter(v=>v&&!existing.has(lower(v))).map(v=>[lower(v),v])).values()]
})
function createVariants(){
 if(!matrix.value?.length||!draft.value.sku.trim())return
 try{
 const source=copy(draft.value)
 source.gallery=pics.value;source.collections=uniq(tags.value.split(',').map(x=>x.trim()))
 const prefix=source.sku.trim().toUpperCase()
 const used=new Set(rows.value.map(r=>r.sku.toUpperCase()))
 let n=0
 const batch=matrix.value.filter(v=>!excluded.value.includes(v)).map(variant=>{
 let sku
 do{sku=prefix+'-'+String(++n).padStart(2,'0')}while(used.has(sku))
 const custom=overrides.value['v:'+variant]||{}
 if(custom.sku?.trim())sku=custom.sku.trim().toUpperCase()
 if(used.has(sku))throw Error('Duplicate SKU '+sku)
 used.add(sku)
 const prices=copy(source.prices)
 for(const p of Object.values(prices) as any[]){p.stock=0;p.reserved=0;p.damaged=0;p.transit=[];p.locations=[];p.movements=[];if(p.sale==='')p.sale=null}
 const price=prices[market.value]
 if(price&&custom.price){price.price=Number(custom.price);price.sale=null}
 if(price&&custom.stock)price.stock=Number(custom.stock)
 const image=custom.image||source.image
 return {...source,image,gallery:source.gallery.filter(u=>u!==image),publishAt:'',handle:'',aliases:[],barcode:'',sku,family:(source.family||prefix).trim().toUpperCase(),prices,status:'Draft',featured:false,variant}
 })
 if(!batch.length)return warn('Select a combination.')
 const next=[...batch,...rows.value]
 validate(next)
 if(confirm(batch.length+(isAr.value?' متغيرات جديدة كمسودات بدون تغيير المنتج الأصلي؟':' new drafts with the selected inventory. The source SKU will remain unchanged. Continue?')))write(next)
 }catch(e){warn(e)}
}
function saveStock(){const next=copy(rows.value);for(let r of next)if(Object.hasOwn(stock.value,r.sku))r.prices[market.value].stock=stock.value[r.sku];write(next,'Inventory')}
function groupEdit(n=''){group.value=n;groupName.value=n;members.value=rows.value.filter(r=>r.collections?.includes(n)).map(r=>r.sku);editing.value=true}
function saveGroup(remove=false){
 let name=groupName.value.trim()
 if(remove&&!confirm('Remove collection and keep all products?'))return
 if(!remove&&(!members.value.length||!name||collections.value.some(t=>t!==group.value&&lower(t)===lower(name))))return warn('Choose products and a unique name.')
 write(rows.value.map(r=>({...r,collections:(r.collections||[]).filter((t:string)=>t!==group.value).concat(!remove&&members.value.includes(r.sku)?[name]:[])})),'Collections')
}
function backup(csv=false){
 const encode=(s:any)=>'"'+String(s??'').replace(/^[=+@\t\r-]/,"'$&").replaceAll('"','""')+'"'
 const body=csv?'\ufeff'+[['SKU','Title','Category','Variant','Status','Market','Currency','Price','Sale','Stock'],...rows.value.flatMap(r=>(Object.keys(r.prices).length?Object.keys(r.prices):['']).map(m=>[r.sku,r.title,r.category,r.variant,r.status,m,markets[m],r.prices[m]?.price,r.prices[m]?.sale,r.prices[m]?.stock]))].map(a=>a.map(encode).join(',')).join('\r\n'):JSON.stringify({version:1,rows:rows.value},null,2)
 let a=document.createElement('a');a.href=URL.createObjectURL(new Blob([body]));a.download='catalog-'+Date.now()+(csv?'.csv':'.json');a.click();setTimeout(()=>URL.revokeObjectURL(a.href),3000)
}
async function restore(e:any){const btn=document.getElementById("importBtn");try{const f=e.target.files[0];if(!f)return;btn?.setAttribute("aria-busy","true");const data=JSON.parse(await f.text());validate(data.rows);if(confirm(mode.value+' · '+data.rows.length+' SKUs?'))write(mode.value==='Merge'?[...rows.value,...data.rows]:data.rows)}catch(e){warn(e)}finally{e.target.value='';btn?.removeAttribute('aria-busy')}}
function saveSettings(){write(rows.value,page.value)}
const libraryContext={pick,thumb,ar:isAr}
let loadingGoogle:Promise<void>|null=null
function prepareGoogle(){
 if((window as any).google?.accounts?.oauth2)return Promise.resolve()
 if(!loadingGoogle)loadingGoogle=new Promise<void>((resolve,reject)=>{
 const script=document.createElement('script')
 script.src='https://accounts.google.com/gsi/client'
 script.onload=()=>resolve()
 script.onerror=()=>{loadingGoogle=null;script.remove();reject(Error('Google could not load. Check your connection or content blocker.'))}
 document.head.append(script)
 })
 return loadingGoogle
}
watch(()=>[page.value,config.value.driveClient],()=>{
 if(!demo.value&&config.value.driveClient&&['Settings','Media'].includes(page.value)){prepareGoogle().catch(()=>{});if(logged.value&&!drive.value&&!location.hash.includes('driveCode')&&JSON.parse(initialConfig||'{}').driveClient===config.value.driveClient)restoreDrive()}
})
let tokenTimer:any
const renewal=ref(false)
function rememberDrive(token:string,until:number){
 clearTimeout(tokenTimer)
 drive.value=token
 tokenTimer=setTimeout(()=>{if(drive.value===token){if(renewal.value)restoreDrive(true);else drive.value=null}},Math.max(1,until-Date.now()-(renewal.value?60000:0)))
}
async function restoreDrive(force=false){
 const id=config.value.driveClient
 if(!id||demo.value||role.value!=='Owner')return
 try{
 const callback=new URLSearchParams(location.hash.slice(1))
 const code=callback.get('driveCode')
 if(code)history.replaceState({},'',location.pathname+location.search)
 const result=await api('drive',code?{action:'exchange',id,code,state:callback.get('state')}:{action:'restore',id,force})
 renewal.value=!!result.offline
 if(result.error){drive.value=null;warn(result.error)}
 if(code&&result.connected)flash('Drive connected · automatic renewal enabled')
 if(!result.connected&&result.offline)drive.value=null
 if(result.connected&&logged.value&&id===config.value.driveClient){
 rememberDrive(result.token,result.until)
 prepareGoogle().catch(()=>{})
 }
 }catch(e){warn(e)}
}
watch(drive,v=>{if(!v)clearTimeout(tokenTimer)})
onBeforeUnmount(()=>clearTimeout(tokenTimer))
function disconnectDrive(){
 const token=drive.value
 if(!token||busy.value||demo.value)return
 if(!confirm(isAr.value?'إلغاء جميع أذونات Google لهذا التطبيق؟ ستبقى الملفات والروابط المشتركة.':'Revoke all Google permissions granted to this app for this account? Files and shared links will remain.'))return
 task(async()=>{
 await prepareGoogle()
 const result=await new Promise<any>((resolve,reject)=>{
 const timeout=setTimeout(()=>reject(Error('Google did not confirm disconnection. Please retry.')),15000)
 try{(window as any).google.accounts.oauth2.revoke(token,(r:any)=>{clearTimeout(timeout);resolve(r)})}catch(e){clearTimeout(timeout);reject(e)}
 })
 if(!result?.successful&&result?.error!=='invalid_token')throw Error('Google could not confirm disconnection. Please retry.')
 if(drive.value===token)drive.value=null
 await api('drive',{action:'clear'})
 flash(result.successful?(isAr.value?'تم قطع اتصال درايف':'Google Drive disconnected'):'Session expired or already revoked. Check Google Account permissions.')
 })
}
const channelData=computed(()=>({ar:isAr.value,id:config.value.driveClient,connected:!!drive.value,demo:demo.value,busy:busy.value,origin,connect:driveConnect,disconnect:disconnectDrive,onId:(id:string)=>{config.value.driveClient=id}}))
const discountData=computed(()=>({analytics:features.value.analytics,ar:isAr.value,initial:copy(config.value.deals),market:market.value,active:[...config.value.activeMarkets],products:rows.value,report:coupons.value,update:(deals:any[])=>{config.value.deals=copy(deals)},money}))
function driveConnect(){
 if(drive.value)return
 if(demo.value)return
 const id=config.value.driveClient
 if(!id)return warn(isAr.value?'افتح القنوات ثم دليل إعداد الخدمات واربط Google Drive.':'Open Settings → API setup guide → Google Drive. Save the web client ID first.')
 if(id!==JSON.parse(initialConfig).driveClient)return warn(isAr.value?'احفظ التغييرات أولاً':'Click Save changes before connecting Google Drive.')
 if(renewal.value){if(!dirty.value)task(async()=>{const result=await api('drive',{action:'authorize',id});location.assign(result.url)});else warn('Save your changes before connecting Drive.');return}
 const connectBtn=trigger
 connectBtn?.setAttribute('aria-busy','true')
 const stop=()=>connectBtn?.removeAttribute('aria-busy')
 error.value=''
 if(!(window as any).google?.accounts?.oauth2){
 prepareGoogle().then(()=>flash(isAr.value?'اضغط على الربط مرة أخرى':'Google is ready. Click Connect Drive again.')).catch(warn).finally(stop)
 return
 }
 try{
 const client=(window as any).google.accounts.oauth2.initTokenClient({
 client_id:id,scope:'https://www.googleapis.com/auth/drive.file',
 callback:async(r:any)=>{
 stop()
 if(!logged.value||demo.value||id!==config.value.driveClient)return
 if(r.error||!r.access_token)return warn('Google Drive · '+(r.error||'No token')+' · Check the selected Google account and test users.')
 const seconds=Math.max(1,(Number(r.expires_in)||3600)-30)
 rememberDrive(r.access_token,Date.now()+seconds*1000)
 try{
 await api('drive',{action:'save',id,token:r.access_token,seconds})
 flash('Drive connected for this session')
 }catch(e){warn('Connected for this page only. Could not save Drive session.')}
 },
 error_callback:(e:any)=>{
 stop()
 if(e?.type==='popup_failed_to_open')return warn(isAr.value?'اسمح بالنوافذ المنبثقة ثم أعد المحاولة.':'Popup blocked. Allow pop-ups for '+location.origin+' and retry.')
 if(e?.type==='popup_closed')return warn(isAr.value?'أغلقت نافذة Google قبل إتمام الربط.':'Google window closed before authorization finished. Select the registered test account and complete consent. If Google shows an error, note its code before closing.')
 warn('Google Drive · '+(e?.type||'Unknown popup error'))
 }
 })
 client.requestAccessToken({prompt:'select_account'})
 }catch(e){stop();warn(e)}
}
const mediaPage=ref<any>(),queue=ref<any[]>([])
const used=computed(()=>uniq([...config.value.publishing.docs.map(x=>x.image),config.value.logo,config.value.mark,...gallery.value,...(draft.value?pics.value:[]),draft.value?.image,...[config.value.theme,config.value.themeDraft,config.value.previousTheme].flatMap(t=>t?[t.emptyImage,...t.sections.map((s:any)=>s.image),...t.pages.map((p:any)=>p.image)]:[])]).filter(u=>u.startsWith('https://')))
const library=computed(()=>uniq([...config.value.media,...used.value]))
async function original(u){
 const id=u.match(/^https:\/\/drive\.google\.com\/file\/d\/([a-zA-Z0-9_-]+)/)?.[1]
 if(!id||!drive.value)throw Error()
 const res=await fetch('https://www.googleapis.com/drive/v3/files/'+id+'?alt=media',{headers:{Authorization:'Bearer '+drive.value}})
 if(!res.ok||!['image/jpeg','image/png','image/webp'].includes(res.headers.get('content-type')||''))throw Error()
 return res.blob()
}
function batchMedia(urls,folder,remove){
 const chosen=urls.filter(u=>library.value.includes(u)&&(!remove||!used.value.includes(u)&&config.value.media.includes(u)))
 if(!chosen.length)return warn('All selected images are still in use.')
 if(remove&&!confirm('Delete '+chosen.length+' unused entries from the library? Files stay on Drive.'))return
 task(async()=>{await saveLibrary(c=>{
 if(remove)c.media=c.media.filter(u=>!chosen.includes(u))
 else c.media=uniq([...c.media,...chosen])
 for(const u of chosen){
 if(remove)delete c.mediaMeta[u]
 else c.mediaMeta[u]={name:rows.value.find(p=>p.image===u)?.title.slice(0,120)||'Image',...c.mediaMeta[u],folder}
 }
 });flash('Updated '+chosen.length+' images')})
}
const mediaProps=computed(()=>({renewal:renewal.value,read:original,onBatch:batchMedia,ar:isAr.value,links:library.value,rows:rows.value,thumb,error:error.value,drive:!!drive.value,busy:busy.value,demo:demo.value,meta:config.value.mediaMeta,stored:config.value.media,used:used.value,queue:queue.value}))
// Only commit library changes. A product, settings tab or design may still have unsaved edits.
async function saveLibrary(change:Function){
 const baseline=JSON.parse(initialConfig)
 change(baseline)
 const checked=settings(baseline)
 const saved=await api('catalog',{rev:rev.value,rows:rows.value,config:checked},'PUT')
 rev.value=saved.rev
 initialConfig=JSON.stringify(checked)
 config.value.media=checked.media
 config.value.mediaMeta=checked.mediaMeta
}
function removeMedia(u:string){
 if(used.value.includes(u)||!confirm(isAr.value?'إزالة من المكتبة فقط؟ يبقى الملف في درايف.':'Remove this link from the library? The Drive file and sharing permissions will stay unchanged.'))return
 task(async()=>{await saveLibrary((cfg:any)=>{cfg.media=cfg.media.filter((v:string)=>v!==u);delete cfg.mediaMeta[u]})})
}
function replaceMedia(u:string,v:string){
 if(u===v||!library.value.includes(v)||!confirm(isAr.value?'استبدال الصورة في جميع المنتجات والتصاميم؟':'Replace this image in all products and designs? Both files will stay in the library.'))return
 const c=copy(config.value), swap=x=>x===u?v:x
 c.media=uniq([...c.media,u,v])
 c.publishing.docs.forEach(x=>x.image=swap(x.image));c.logo=swap(c.logo);c.mark=swap(c.mark)
 for(const t of [c.theme,c.previousTheme,c.themeDraft])if(t){
 t.emptyImage=swap(t.emptyImage)
 for(const row of [...t.sections,...t.pages])if(row.image===u)row.image=v
 }
 write(rows.value.map(r=>({...r,image:swap(r.image),gallery:uniq((r.gallery||[]).map(swap)).filter(x=>x!==swap(r.image))})),'Media',c,isAr.value?'تم الاستبدال':'Image references updated')
}
function renameMedia(u:string,name:string,alt:string,arAlt:string,caption:string){
 task(async()=>{await saveLibrary((cfg:any)=>{
 cfg.media=uniq([...cfg.media,u]);cfg.mediaMeta[u]={...cfg.mediaMeta[u],name,alt,arAlt,caption}
 });flash(isAr.value?'تم الحفظ':'Library updated')})
}
async function uploadOne(q:any){
 if(q.optimize&&!q.id){
 q.state='Optimizing…'
 const image=await createImageBitmap(q.file)
 try{
 const ratio=Math.min(1,1600/Math.max(image.width,image.height))
 const canvas=document.createElement('canvas')
 canvas.width=Math.max(1,Math.round(image.width*ratio));canvas.height=Math.max(1,Math.round(image.height*ratio))
 canvas.getContext('2d')!.drawImage(image,0,0,canvas.width,canvas.height)
 const result=await new Promise<Blob|null>(resolve=>canvas.toBlob(resolve,'image/webp',0.84))
 if(!result||result.type!=='image/webp'||result.size>5000000)throw Error('WebP conversion failed. Try original format.')
 if(ratio<1||result.size<q.file.size)q.file=new File([result],q.file.name.replace(/\.[^.]+$/,'').slice(0,115)+'.webp',{type:result.type})
 q.optimize=false
 }finally{image.close()}
 }
 const f=q.file
 const headers={Authorization:'Bearer '+drive.value}
 if(!q.id){
 q.state='Uploading…'
 const boundary='icm'+crypto.randomUUID()
 const body=new Blob(['--'+boundary+'\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n',JSON.stringify({name:f.name}),'\r\n--'+boundary+'\r\nContent-Type: '+f.type+'\r\n\r\n',f,'\r\n--'+boundary+'--'])
 const r=await fetch('https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart&fields=id',{method:'POST',headers:{...headers,'Content-Type':'multipart/related; boundary='+boundary},body})
 if(r.status===401){if(renewal.value)await restoreDrive(true);else drive.value=null}
 if(!r.ok)throw Error('Upload failed · '+r.status)
 q.id=(await r.json()).id
 }
 if(!q.shared){
 q.state='Sharing…'
 const a=await fetch('https://www.googleapis.com/drive/v3/files/'+q.id+'/permissions',{method:'POST',headers:{...headers,'Content-Type':'application/json'},body:JSON.stringify({role:'reader',type:'anyone',allowFileDiscovery:false})})
 if(a.status===401){if(renewal.value)await restoreDrive(true);else drive.value=null}
 if(!a.ok)throw Error('Private file · sharing failed '+a.status)
 q.shared=true
 }
 q.state='Saving…'
 const u='https://drive.google.com/file/d/'+q.id+'/view'
 await saveLibrary((cfg:any)=>{
 cfg.media=uniq([u,...cfg.media])
 cfg.mediaMeta[u]={name:f.name.slice(0,120),bytes:f.size}
 })
 q.state=isAr.value?'تم الرفع':'Saved'
 ;(page.value==='Media'?mediaPage:picker).value?.uploaded(u)
}
function processQueue(batch:any[]){
 task(async()=>{
 for(const q of batch){
 q.retry=false;q.done=false
 try{
 if(!drive.value)throw Error('Reconnect Drive to retry')
 await uploadOne(q)
 }catch(e:any){q.state=e.message;q.retry=true}
 q.done=true
 }
 })
}
function sendImages(files:File[],optimize=false){
 if(queue.value.some(q=>q.retry)&&!confirm(isAr.value?'تجاهل محاولات الرفع السابقة؟':'Replace the current retry list? Existing Drive files will remain.'))return
 if(demo.value||busy.value)return
 if(!drive.value)return warn(isAr.value?'اربط درايف أولاً':'Connect Drive first, then drop your images.')
 if(files.length>20||files.length+config.value.media.length>500)return warn('Limit 20 files per upload and 500 library items.')
 queue.value=files.map(file=>{
 const valid=['image/jpeg','image/png','image/webp'].includes(file.type)&&file.size>0&&file.size<=5000000
 return {file,optimize,state:valid?'Waiting':'Invalid format or size',done:!valid}
 })
 const valid=queue.value.filter(q=>!q.done)
 if(!valid.length)return
 if(!confirm(valid.length+(isAr.value?' صورة متاحة لأي شخص لديه الرابط. متابعة؟':' image(s) will be uploaded to Drive and viewable by anyone with the link. Continue?'))){queue.value=[];return}
 processQueue(valid)
}
const feed=(channel:string)=>origin+'/feeds/'+channel+'.csv?market='+market.value

return function draw() {
  return <Library.Provider value={libraryContext}>{restoring.value ? <div role="status" aria-label={L('Loading')} className={classes("welcome")}><div className={classes("login box bones")}><i className={classes("sk-icon")} /><i className={classes("sk-heading")} /><i /><i className={classes("sk-field")} /><i className={classes("sk-field")} /></div></div> : !logged.value ? <div className={classes("welcome")}><form className={classes("login box")} onSubmit={($event: any) => {
        $event.preventDefault();
        login($event);
      }}><div className={classes("bar")}><div className={classes("badge")}><Store /></div><button type="button" aria-label={L('Language')} className={classes("langSwitch")} onClick={($event: any) => {
            switchLanguage($event);
          }}>{flagRegion(lang.value)&&<img src={flag(flagRegion(lang.value))} alt="" />}<bdi>{lang.value.toUpperCase()}</bdi><IconSwap size={15} aria-hidden="true"/></button></div><small>{L('Commerce workspace')}</small><h1>{L('Store admin')}</h1><p>{L('Sign in to manage your catalogue, orders and channels.')}</p><label>{L('Admin key')}<input value={txt.value ?? ""} required type="password" autoComplete="current-password" placeholder={L('Enter your private key')} onChange={($event: any) => {
            txt.value = $event.target.value;
          }} /></label>{error.value ? <div className={classes("error")}>{L(error.value)}</div> : null}<button disabled={busy.value} className={classes("primary")}>{L(busy.value ? 'Connecting…' : 'Unlock workspace')}<ChevronRight /></button><a href="/">{L('View storefront ↗').replace('↗','')}<IconOut size={15}/></a></form></div> : <div className={classes("shell")}><header><button className={classes("mobile")} onClick={($event: any) => {
          menu.value = !menu.value;
        }}><Menu /></button><strong className={classes("brand")}><Store />{config.value.name}</strong><div hidden={role.value!=='Owner'} style={role.value==='Owner'?{}:{display:'none'}} className={classes("search")}><Search /><button className="findTrigger" onClick={()=>finding.value=true}>{isAr.value?'بحث في المتجر':'Search store'} <kbd>Ctrl K</kbd></button>{finding.value&&role.value==='Owner'&&<Finder api={api} rows={rows.value} cfg={config.value} ar={isAr.value} close={()=>finding.value=false} edit={r=>edit(r)} order={o=>{if(clean()){open('Orders');focused.value=o}}} customer={p=>startSale('customer',p)} open={(k,id)=>{if(clean()){open(k);article.value=id}}}/>}</div>{config.value.publishing.languages.length>2?<UiSelect aria-label={L('Language')} className="langSwitch" items={config.value.publishing.languages.map(value=>({value,label:value.toUpperCase(),flag:flagRegion(value)?flag(flagRegion(value)):undefined}))} value={lang.value} onValueChange={v=>{localStorage.setItem('admin-language',v);applyLanguage(config.value.publishing)}}/>:<button disabled={config.value.publishing.languages.length===1} type="button" aria-label={L('Language')} className={classes("langSwitch")} onClick={($event: any) => {
          switchLanguage($event);
        }}>{flagRegion(lang.value)&&<img src={flag(flagRegion(lang.value))} alt="" />}<bdi>{lang.value.toUpperCase()}</bdi><IconSwap size={15} aria-hidden="true"/></button>}<a href="/" target="_blank" rel="noopener">{L('View store')}<ExternalLink /></a><button title={L('Refresh data')} onClick={($event: any) => {
          refresh($event);
        }}><RefreshCw /></button><button title={L('Sign out')} id="lock" onClick={($event: any) => {
          lock();
        }}><LogOut /></button></header><aside className={classes({
        show: menu.value
      })}>{!demo.value && role.value==='Owner' ? <button style={Object.assign({}, {
          "marginBottom": "12px"
        })} onClick={($event: any) => {
          enterDemo($event);
        }}>{isAr.value ? 'تجربة البيانات' : 'Explore demo'}</button> : null}<nav className="storeMenu">{groups.map(([name,arab,items]:any)=>{
 const keys=items.filter(k=>Object.hasOwn(allowed.value,k))
 return keys.length?<div className="menuGroup" key={name}><strong>{isAr.value?arab:name}</strong>{keys.map(k=><button key={k} title={k} className={classes({current:k===page.value})} aria-current={k===page.value?'page':undefined} onClick={()=>go(k)}><Dynamic as={allowed.value[k]}/>{isAr.value?arNav[k]||L(k):friendly[k]||k}{k==='Orders'&&pending.value?<span className="chip">{pending.value}</span>:null}</button>)}</div>:null
 })}</nav><div className={classes("note")}><b><IconCircle size={8} fill="currentColor"/> {demo.value ? 'Demo' : isAr.value?'متصل بقاعدة Neon':'Neon connected'}</b><p>{isAr.value ? 'إصدار الكتالوج' : 'Catalogue revision'}{rev.value}</p></div></aside><main>{page.value !== 'Media' ? <MediaPicker ref={el => {
          picker.value = el;
        }} {...mediaProps.value} onConnect={($event: any) => {
          driveConnect($event);
        }} onUpload={sendImages} onClear={($event: any) => {
          error.value = '';
        }} onRetry={($event: any) => {
          processQueue([$event]);
        }} /> : null}{demo.value ? <div className={classes("demoBar")}><strong>{isAr.value ? 'عرض تجريبي · التغييرات مؤقتة فقط' : 'Demo workspace · Changes are temporary. Refresh to exit.'}</strong><button onClick={($event: any) => {
            enterDemo($event);
          }}>{isAr.value ? 'خروج' : 'Exit demo'}</button></div> : null}<Top ar={isAr.value}/><div className={classes("bar")}><h1>{draft.value || sales.value || editing.value ? <button onClick={($event: any) => {
              go(page.value);
            }}><ArrowLeft /></button> : null}{sales.value?(sales.value==='order'?(isAr.value?'إنشاء طلب':'Create order'):contact.value?'Edit customer':isAr.value?'إضافة عميل':'Add customer'):L(draft.value ? idx.value < 0 ? 'Add product' : 'Edit product' : page.value === 'Home' ? 'Store overview' : (isAr.value?arNav[page.value]:friendly[page.value])||page.value)}</h1><div inert={busy.value} className={classes("actions")}>{!sales.value&&role.value==='Owner'&&['Orders','Customers'].includes(page.value)&&<button className="primary" onClick={()=>startSale(page.value==='Orders'?'order':'customer')}><Plus/>{page.value==='Orders'?(isAr.value?'إنشاء طلب':'Create order'):(isAr.value?'إضافة عميل':'Add customer')}</button>}{!['Storefront', 'Orders', 'Customers', 'Analytics','Visitors','Team','Media','Pages','Blog','Permalinks','Alerts','Languages','Marketplace'].includes(page.value) ? <div className={classes("curr")}><UiSelect value={market.value} disabled={busy.value} aria-label={L('Market')} items={config.value.activeMarkets.map(value => ({
                value,
                label: countries[value]+' · '+currencies[value][isAr.value ? 1 : 0] + ' · ' + markets[value],
                flag: flag(value)
              }))} onValueChange={($event: any) => {
                changeMarket({
                  target: {
                    value: $event
                  }
                });
              }} /></div> : null}{['Products', 'Home'].includes(page.value) && !draft.value ? <button className={classes("primary")} onClick={($event: any) => {
              edit();
            }}><Plus />{L('Add product')}</button> : null}{draft.value ? <button form="editor" disabled={busy.value} className={classes("primary")}><Check />{L('Save product')}</button> : null}{['Settings', 'Markets', 'Discounts','Marketing','Email builder','Campaigns'].includes(page.value) ? <button disabled={busy.value} className={classes("primary")} onClick={($event: any) => {
              saveSettings($event);
            }}>{L('Save changes')}</button> : null}</div></div>{error.value ? <div role="alert" className={classes("error")}>{L(error.value)}<button aria-label={L("Close")} onClick={($event: any) => {
            error.value = '';
          }}><IconX size={16} aria-hidden="true"/></button></div> : null}{notice.value ? <div className={classes("notice")}>{L(notice.value)}</div> : null}{reloading.value ? <div role="status" aria-label={L('Loading')} className={classes("stack")}>{page.value === 'Home' ? <div className={classes("stats")}>{each(4, i => <div className={classes("bones box")}><i /><i className={classes("sk-heading")} /></div>)}</div> : null}{['Settings', 'Discounts', 'Markets'].includes(page.value) ? <div className={classes("split")}>{each(2, n => <div className={classes("bones box")}><i className={classes("sk-heading")} />{each(3, j => <React.Fragment><i /><i className={classes("sk-field")} /></React.Fragment>)}<i className={classes("sk-button")} /></div>)}</div> : <div className={classes("bones box")}><i className={classes("sk-heading")} /><i className={classes("sk-field")} />{each(6, n => <div className={classes("sk-row")}><i className={classes("sk-icon")} /><i /><i /><i className={classes("sk-button")} /></div>)}</div>}</div> : <fieldset disabled={busy.value}>{page.value==='Operations'?<Desk key={market.value+'-'+rev.value} cfg={copy(config.value)} rows={copy(rows.value)} m={market.value} api={api} save={c=>write(rows.value,'Operations',c)} demo={demo.value} refresh={refresh}/>:page.value==='Visitors'&&features.value.visitors?<Visitors api={api}/>:page.value==='Marketplace'?<Connections apps={<Desk apps key={market.value+'-'+rev.value} cfg={copy(config.value)} rows={[]} m={market.value} api={api} save={c=>write(rows.value,'Marketplace',c)} demo={demo.value} refresh={refresh}/>} go={go} onFeatures={s=>features.value=s} onRevision={n=>rev.value=n} key={market.value} rev={rev.value} market={market.value} refresh={refresh} demo={demo.value} api={api}/>:page.value==='Business'?<Business analytics={features.value.analytics} key={market.value+'-'+rev.value} tab={businessTab.value} setTab={k=>businessTab.value=k} market={market.value} cfg={copy(config.value)} rows={copy(rows.value)} demo={demo.value} api={api} refresh={refresh} commit={(cfg,items=rows.value)=>write(items,'Business',cfg)}/>:page.value === 'Storefront' ? <Designer key={designerVersion.value} config={config.value} rows={rows.value} market={market.value} ar={isAr.value} onCommit={(cfg, action) => write(rows.value, 'Storefront', cfg, action === 'draft' ? 'Draft saved' : 'Storefront published')} onChanged={($event: any) => {
            designDirty.value = $event;
          }} /> : page.value === 'Home' ? <React.Fragment><Summary api={api} cfg={config.value} rows={rows.value} m={market.value} go={go} demo={demo.value}/><div className={classes("stats")}>{each([['Active SKUs', active.value.length, 'Products'], ['Available units', units.value, 'Inventory'], ['Low or sold out', low.value.length, 'Inventory'], ['Pending orders', pending.value, 'Orders']], x => <button onClick={($event: any) => {
                go(String(x[2]));
              }}><span>{L(x[0])}<ChevronRight /></span><strong>{x[1]}</strong></button>)}</div><div className={classes("split")}><div className={classes("stack")}><div className={classes("hero")}><small>{L(countries[market.value])} · {markets[market.value]}</small><h2>{L(active.value.length ? 'Your catalogue is live' : 'Prepare your catalogue')}</h2><p>{L(active.value.length ? 'Manage prices, variants and stock for this market.' : 'Add your first product, choose a market and set its status to Active.')}</p><button onClick={($event: any) => {
                    go('Products');
                  }}>{L('Manage products')}<ChevronRight /></button></div><div className={classes("box")}><div className={classes("bar")}><h2>{L('Stock by market')}</h2><button onClick={($event: any) => {
                      go('Markets');
                    }}>{L('Manage')}</button></div>{each(config.value.activeMarkets, m => <div className={classes("region")}><span>{L(countries[m])}</span><div className={classes("meter")}><i style={Object.assign({}, {
                        width: rows.value.filter(r => r.status === 'Active' && r.prices[m]).length / Math.max(1, rows.value.length) * 100 + '%'
                      })} /></div><b>{rows.value.filter(r => r.status === 'Active' && r.prices[m]).length}{isAr.value ? 'منتج' : 'SKUs'}</b></div>)}</div></div><div className={classes("stack")}><div className={classes("box")}><h2>{L('Store setup')}</h2>{each([['Brand & policies', config.value.email, 'Settings'], ['Product catalogue', rows.value.length, 'Products'], ['Google Drive client', config.value.driveClient, 'Channels'], ['COD shipping', Object.keys(config.value.shipping).length, 'Markets']], x => <button className={classes("line")} onClick={($event: any) => {
                    go(String(x[2]));
                  }}><span className={classes(x[1] ? 'done' : 'circle')}>{x[1] ? <IconDone size={16}/> : <IconCircle size={16}/>}</span>{L(x[0])}<ChevronRight /></button>)}</div><div className={classes("box")}><h2>{L('Needs restocking')}</h2>{!low.value.length ? <p>{isAr.value ? 'لا توجد منتجات منخفضة المخزون' : 'No active SKUs at or below the stock threshold.'}</p> : null}{each(low.value.slice(0, 6), r => <button className={classes("line")} onClick={($event: any) => {
                    edit(r);
                  }}>{r.sku}<b>{r.prices[market.value].stock}{isAr.value ? 'متبقية' : 'left'}</b></button>)}</div><div className={classes("box")}><h2>{L('Recent orders')}</h2>{!orders.value.length ? <p>{L('Orders will appear here after checkout opens.')}</p> : null}{each(orders.value.slice(0, 5), o => <button className={classes("line")} onClick={($event: any) => {
                    open('Orders');
                    focused.value = o;
                  }}>{o.id.slice(0, 8)}<b>{L(o.status)}</b></button>)}<p>{L('Order counts include all orders.')}</p></div></div></div></React.Fragment> : draft.value ? <form id="editor" className="split productEditor" onSubmit={($event: any) => {
            $event.preventDefault();
            submit($event);
          }}><div className={classes("stack")}><section className={classes("box")}><h2>{L('Product information')}</h2><label>{L('Title')}<input value={draft.value.title ?? ""} required maxLength="180" onChange={($event: any) => {
                    draft.value.title = $event.target.value;
                  }} onBlur={($event: any) => {
                    draft.value.title = draft.value.title.trim();
                  }} /></label>{config.value.publishing.languages.includes('ar')&&draft.value.sourceLang!=='ar'&&<label>{L('Arabic title')}<input dir="rtl" value={draft.value.arabic ?? ""} onChange={($event: any) => {
                    draft.value.arabic = $event.target.value;
                  }} /></label>}<label>{L('Description')}<textarea value={draft.value.description ?? ""} onChange={($event: any) => {
                    draft.value.description = $event.target.value;
                  }} /></label>{config.value.publishing.languages.includes('ar')&&draft.value.sourceLang!=='ar'&&<label>{L('Arabic description')}<textarea dir="rtl" value={draft.value.arDescription ?? ""} onChange={($event: any) => {
                    draft.value.arDescription = $event.target.value;
                  }} /></label>}</section><section className={classes("box")}><h2>{L('Media')}</h2><ImageField label={isAr.value ? 'صورة الغلاف' : 'Cover image'} value={draft.value.image ?? ""} onValueChange={($event: any) => {
                  draft.value.image = $event;
                }} /><button type="button" disabled={pics.value.length >= 7} onClick={($event: any) => {
                  addGallery($event);
                }}>{isAr.value ? 'إضافة للمعرض' : 'Add gallery image'} · {pics.value.length}/7</button>{each(pics.value, (u, j) => <div className={classes("row")} style={Object.assign({}, {
                  "flexWrap": "wrap"
                })}><img src={thumb(u)} className={classes("preview")} /><button type="button" onClick={($event: any) => {
                    setCover(j);
                  }}>{L('Use as cover')}</button><button type="button" onClick={($event: any) => {
                    images.value = pics.value.filter((_, i) => i !== j).join('\n');
                  }}>{L('Remove')}</button></div>)}</section><Exchange cfg={config.value} api={api} ar={isAr.value} product={draft.value} /><section className={classes("box")}><h2>{L('Prices & inventory')}</h2><p>{L('Unchecking a market removes its price and stock after saving.')}</p>{each(config.value.activeMarkets, m => <div className={classes("market")}><label className={classes("check")}><input type="checkbox" checked={!!draft.value.prices[m]} onChange={($event: any) => {
                      draft.value.prices[m] ? delete draft.value.prices[m] : draft.value.prices[m] = {
                        price: '',
                        sale: null,
                        stock: 0
                      };
                    }} />{markets[m]}</label>{draft.value.prices[m] ? <React.Fragment><label>{L('Price')}<input required type="number" min="0" step={digits(m) === 2 ? '0.01' : '0.001'} value={draft.value.prices[m].price ?? ""} onChange={($event: any) => {
                        draft.value.prices[m].price = $event.target.value === "" ? "" : Number($event.target.value);
                      }} /></label><label>{L('Sale')}<input type="number" min="0" step="any" value={draft.value.prices[m].sale ?? ""} onChange={($event: any) => {
                        draft.value.prices[m].sale = $event.target.value === "" ? "" : Number($event.target.value);
                      }} /></label><label>{L('Stock')}<input required type="number" min="0" value={draft.value.prices[m].stock ?? ""} onChange={($event: any) => {
                        draft.value.prices[m].stock = $event.target.value === "" ? "" : Number($event.target.value);
                      }} /></label></React.Fragment> : null}</div>)}</section>{idx.value >= 0 ? <section className={classes("box")}><h2>{isAr.value ? 'إنشاء متغيرات' : 'Generate variants'}</h2><p>{isAr.value ? 'افصل القيم بفواصل. الحد الأقصى 100.' : 'Enter comma-separated values for each option. Up to 100 drafts per batch.'}</p>{each(options.value, (_, i) => <label>{isAr.value ? 'الخيار' : 'Option'}{i + 1}<input value={options.value[i] ?? ""} maxLength="500" onChange={($event: any) => {
                    options.value[i] = $event.target.value;
                  }} /></label>)}<div className={classes("row")}>{options.value.length < 6 ? <button type="button" onClick={($event: any) => {
                    options.value.push('');
                  }}><IconPlus size={16} aria-hidden="true"/> {isAr.value ? 'خيار' : 'Option'}</button> : null}{options.value.length > 1 ? <button type="button" onClick={($event: any) => {
                    options.value.pop();
                  }}><IconMinus size={16} aria-hidden="true"/> {isAr.value ? 'خيار' : 'Option'}</button> : null}</div><details className="toolkit"><summary>Choose combinations · existing family variants excluded</summary>
 {matrix.value?<div style={{maxHeight:260,overflow:'auto'}}><button type="button" onClick={()=>excluded.value=matrix.value}>Deselect all</button><button type="button" onClick={()=>excluded.value=[]}>Select all</button>{matrix.value.map(v=><div key={v}><label className="check"><input type="checkbox" checked={!excluded.value.includes(v)} onChange={e=>excluded.value=e.target.checked?excluded.value.filter(x=>x!==v):[...excluded.value,v]}/>{v}</label>
 {!excluded.value.includes(v)&&<details><summary>Customize variant</summary><div className="toolrow">
 {['sku',...(draft.value.prices[market.value]?['price','stock']:[])].map(k=><label key={k}>{k} {k==='sku'?'':market.value}<input type={k==='sku'?'text':'number'} min="0" step={k==='price'?'any':1} value={overrides.value['v:'+v]?.[k]??''} onChange={e=>override(v,k,e.target.value)}/></label>)}
 <ImageField label="Variant image" value={overrides.value['v:'+v]?.image||''} onValueChange={u=>override(v,'image',u)}/></div></details>}</div>)}</div>:<p>Reduce options to 100 combinations.</p>}</details><button type="button" disabled={!matrix.value?.length || busy.value} onClick={($event: any) => {
                  createVariants($event);
                }}>{isAr.value ? 'إنشاء مسودات' : 'Create drafts'} · {matrix.value?.filter(v=>!excluded.value.includes(v)).length ?? '100+'}</button></section> : null}<section className={classes("box")}><h2>{L('Search engine listing')}</h2><label>URL handle<input maxLength={90} value={draft.value.handle||''} placeholder={draft.value.sku} onChange={e=>draft.value.handle=e.target.value.toLowerCase().replace(/[^a-z0-9-]+/g,'-')}/></label><small>Previous handles redirect automatically. Leave empty to use SKU.</small><Listing p={draft.value} cfg={config.value} ar={isAr.value} market={market.value} rows={rows.value}/></section></div><div className={classes("stack")}><section className={classes("box")}><h2>{L('Publishing')}</h2>{draft.value.status==='Draft'&&<Schedule zone={config.value.publishing.timeZone} value={draft.value.publishAt} set={v=>draft.value.publishAt=v}/>}<label>Weight in grams<input type="number" min={0} step={1} value={draft.value.grams??0} onChange={e=>draft.value.grams=Number(e.target.value)}/></label><div className="itemPreview">{draft.value.image&&<img alt="" src={thumb(draft.value.image)}/>}<div><strong>{draft.value.title||'Untitled product'}</strong><small>{draft.value.sku||'No SKU yet'} · {Object.keys(draft.value.prices).length} {Object.keys(draft.value.prices).length===1?'market':'markets'}</small></div></div><label>{L('Status')}<UiSelect value={draft.value.status ?? ""} items={['Draft', 'Active', 'Archived'].map(value => ({
                    value,
                    label: L(value)
                  }))} onValueChange={($event: any) => {
                    draft.value.status = $event;
                  }} /></label><p>{L('Active products are public in their selected markets.')}</p><label className={classes("check")}><input type="checkbox" checked={draft.value.featured ?? false} onChange={($event: any) => {
                    draft.value.featured = $event.target.checked;
                  }} />{L('Feature on homepage')}</label></section><Specifications p={draft.value} ar={isAr.value} rows={rows.value}/><section className={classes("box")}><h2>{isAr.value?'تنظيم المنتج':'Product organization'}</h2><label>{L('SKU')}<input value={draft.value.sku ?? ""} required onChange={($event: any) => {
                    draft.value.sku = $event.target.value;
                  }} onBlur={($event: any) => {
                    draft.value.sku = draft.value.sku.trim();
                  }} /></label>{['category','brand','collections','tags'].map(k=>{
 const one=k==='category'||k==='brand'
 const current=one?[draft.value[k]].filter(Boolean):k==='collections'?tags.value.split(',').map(x=>x.trim()).filter(Boolean):draft.value.tags||[]
 return <Facet key={k} ar={isAr.value} label={k==='tags'?(isAr.value?'الوسوم':'Tags'):L(k[0].toUpperCase()+k.slice(1))} single={one} items={uniq([...rows.value.flatMap(r=>r[k]||[]),...current])} values={current} change={list=>{if(k==='collections')tags.value=list.join(', ');else draft.value[k]=one?list[0]||'':list}}/>
 })}<label>{isAr.value?L('Variant group'):'Product family'}<input value={draft.value.family ?? ""} placeholder={isAr.value?L('Defaults to SKU'):'Uses the SKU if left empty'} onChange={($event: any) => {
                    draft.value.family = $event.target.value;
                  }} /></label><label>{L('Variant')}<input value={draft.value.variant ?? ""} placeholder={L('Black / Large')} onChange={($event: any) => {
                    draft.value.variant = $event.target.value;
                  }} /></label>{idx.value >= 0 ? <button type="button" onClick={($event: any) => {
                  edit(rows.value[idx.value], true);
                }}><Copy />{L('Add variant')}</button> : null}</section><button className={classes("primary")}>{L('Save product')}</button>{idx.value >= 0 ? <button type="button" className={classes("danger")} onClick={($event: any) => {
                remove($event);
              }}><Trash2 />{isAr.value?L('Delete SKU'):'Delete product variant'}</button> : null}</div></form> : page.value === 'Products' || page.value === 'Inventory' ? <React.Fragment>{page.value==='Inventory'&&!Object.keys(stock.value).length?<Stock key={market.value} rows={copy(rows.value)} m={market.value} save={next=>write(next,'Inventory')}/>:null}{page.value==='Inventory'?<Locations key={market.value} ar={isAr.value} market={market.value} rows={rows.value} dirty={!!Object.keys(stock.value).length} save={(sku,list,reason,motion)=>{const next=copy(rows.value);const item=next.find(p=>p.sku===sku).prices[market.value];item.locations=list;
 if(motion){item.stock+=motion.delta;item.transit=motion.transit}
 if(reason)item.transfer=reason;write(next,'Inventory')}}/>:null}<div className={classes("box")}><div className={classes("bar")}><div className="tabs catalogTabs" role="group" aria-label={L("Status")}>{each(['', 'Active', 'Draft', 'Archived'], s => <button aria-pressed={filter.value===s} className={classes({
                    chosen: filter.value === s
                  })} onClick={($event: any) => {
                    filter.value = s;
                    pageNo.value = 0;
                  }}>{L(s || 'All')}</button>)}</div><input type="search" value={query.value ?? ""} placeholder={L('Search catalogue')} className={classes("find")} onChange={($event: any) => {
                  query.value = $event.target.value;
                }} onInput={($event: any) => {
                  pageNo.value = 0;
                }} /></div><div className="catalogFilters" style={Object.assign({}, {
                "flexWrap": "wrap",
                "marginBlock": "12px"
              })}><UiSelect aria-label="Availability" value={level.value ?? ""} items={['All', 'Low stock', 'Sold out', 'In stock'].map(value => ({
                  value,
                  label: L(value)
                }))} style={Object.assign({}, {
                  "width": "auto"
                })} onValueChange={($event: any) => {
                  level.value = $event;
                }} /><UiSelect aria-label="Category filter" value={facet.value} items={[{value:'',label:'All categories'},...uniq(rows.value.map(r=>r.category))]} onValueChange={v=>{facet.value=v;pageNo.value=0}}/><UiSelect aria-label="Sort"  value={sort.value ?? ""} items={['Default', 'Title', 'Stock ↑', 'Stock ↓', 'Price ↑', 'Price ↓'].map(value => ({
                  value,
                  label: L(value)
                }))} style={Object.assign({}, {
                  "width": "auto"
                })} onValueChange={($event: any) => {
                  sort.value = $event;
                }} /><UiSelect aria-label="Rows per page" value={size.value ?? ""} items={[10, 25, 50, 100].map(value => ({
                  value,
                  label: value + ' / ' + (isAr.value ? 'صفحة' : 'page')
                }))} style={Object.assign({}, {
                  "width": "auto"
                })} onValueChange={($event: any) => {
                  size.value = $event;
                }} /><details><summary style={Object.assign({}, {
                    "cursor": "pointer"
                  })}>{isAr.value ? 'الأعمدة' : 'Columns'}</summary>{each(choices, c => <label><input type="checkbox" checked={columns.value.includes(c) ?? false} value={c} disabled={c === 'Stock' && page.value === 'Inventory'} onChange={($event: any) => {
                      columns.value = $event.target.checked ? [...columns.value, c] : columns.value.filter(item => item !== c);
                    }} />{L(c)}</label>)}</details><button disabled={dirty.value || busy.value} onClick={($event: any) => {
                  storeView();
                }}>{isAr.value ? 'حفظ العرض' : 'Save view'}</button><button disabled={dirty.value || busy.value} onClick={($event: any) => {
                  open(page.value);
                }}>{isAr.value ? 'إعادة ضبط' : 'Reset'}</button></div>{views.value.length ? <div className={classes("row")} style={Object.assign({}, {
                "flexWrap": "wrap",
                "marginBottom": "12px"
              })}>{each(views.value, v => <span key={v.name}><button onClick={($event: any) => {
                    useView(v);
                  }}>{v.name} · {v.market}</button><button aria-label={L('Delete') + ' ' + v.name} disabled={dirty.value || busy.value} onClick={($event: any) => {
                    storeView(v);
                  }}><IconX size={16} aria-hidden="true"/></button></span>)}</div> : null}{page.value === 'Inventory' && visible.value.length ? <div className={classes("row")} style={Object.assign({}, {
                "flexWrap": "wrap"
              })}><input type="number" value={adjust.value ?? ""} placeholder={isAr.value ? 'الكمية ±' : 'Units ±'} style={Object.assign({}, {
                  "maxWidth": "160px"
                })} onChange={($event: any) => {
                  adjust.value = $event.target.value === "" ? "" : Number($event.target.value);
                }} /><button disabled={!adjust.value} onClick={($event: any) => {
                  adjustPage($event);
                }}>{isAr.value ? 'تعديل الصفحة' : 'Adjust this page'} · {visible.value.length}</button><button disabled={!Object.keys(stock.value).length} onClick={($event: any) => {
                  stock.value = {};
                  adjust.value = null;
                }}>{isAr.value ? 'إلغاء التعديلات' : 'Discard edits'}</button></div> : null}{page.value === 'Inventory' ? <div className={classes("bar")}><p>{Object.keys(stock.value).length}{isAr.value ? 'تعديلات' : 'edits'} · {L(countries[market.value])}</p><button disabled={!Object.keys(stock.value).length} className={classes("primary")} onClick={($event: any) => {
                  saveStock($event);
                }}>{L('Save stock')}</button></div> : selected.value.length ? <><button onClick={()=>pick(u=>{if(confirm('Replace cover images on the selected products?'))write(rows.value.map(r=>selected.value.includes(r.sku)?{...r,image:u,gallery:(r.gallery||[]).filter(x=>x!==u)}:r))})}>Set selected cover images</button><Pricing key={market.value} rows={rows.value} market={market.value} selected={selected.value} save={write}/><div className={classes("row")}><b>{selected.value.length}{isAr.value ? 'محدد' : 'selected'}</b><UiSelect value={bulk.value ?? ""} items={['Draft', 'Active', 'Archived'].map(value => ({
                  value,
                  label: L(value)
                }))} onValueChange={($event: any) => {
                  bulk.value = $event;
                }} /><button onClick={($event: any) => {
                  applyBulk($event);
                }}>{L('Apply status')}</button><button onClick={($event: any) => {
                  selected.value = [];
                }}>{L('Clear')}</button></div></> : null}<div className="scroll productsTable"><table><thead><tr>{page.value === 'Products' ? <th><input aria-label={L('Select all')} type="checkbox" checked={!!visible.value.length && visible.value.every(r => selected.value.includes(r.sku))} onChange={($event: any) => {
                          selectAll($event);
                        }} /></th> : null}<th>{L('Product / SKU')}</th>{columns.value.includes('Status') ? <th>{L('Status')}</th> : null}{columns.value.includes('Price') ? <th>{L('Price')}</th> : null}{columns.value.includes('Stock') || page.value === 'Inventory' ? <th>{L('Stock')}</th> : null}{columns.value.includes('Category') ? <th>{L('Category')}</th> : null}<th /></tr></thead><tbody>{each(visible.value, r => <tr key={r.sku}>{page.value === 'Products' ? <td className="pickSku"><input aria-label={r.sku} type="checkbox" checked={selected.value.includes(r.sku) ?? false} value={r.sku} onChange={($event: any) => {
                          selected.value = $event.target.checked ? [...selected.value, r.sku] : selected.value.filter(item => item !== r.sku);
                        }} /></td> : null}<td className="productName"><button className={classes("plain")} onClick={($event: any) => {
                          edit(r);
                        }}>{r.image ? <img src={thumb(r.image)} /> : null}<span><bdi>{r.title}</bdi><p>{r.sku} · {r.variant}</p></span></button></td>{columns.value.includes('Status') ? <td data-field={L("Status")}><span className={classes(['chip', r.status])}>{L(r.status)}</span></td> : null}{columns.value.includes('Price') ? <td data-field={L("Price")}>{r.prices[market.value] ? money(r.prices[market.value].sale ?? r.prices[market.value].price) : '—'}</td> : null}{columns.value.includes('Stock') || page.value === 'Inventory' ? <td data-field={L("Stock")}>{page.value === 'Inventory' ? <input aria-label={L("Stock")+" "+r.sku} type="number" min="0" value={stock.value[r.sku] ?? r.prices[market.value].stock} className={classes("stock")} onChange={($event: any) => {
                          stock.value[r.sku] = ($event.target as HTMLInputElement).valueAsNumber;
                        }} /> : <span>{r.prices[market.value]?.stock ?? '—'}</span>}</td> : null}{columns.value.includes('Category') ? <td data-field={L("Category")}>{r.category}</td> : null}<td><button onClick={($event: any) => {
                          edit(r, true);
                        }}>{L('Add variant')}</button></td></tr>)}</tbody></table></div>{!visible.value.length ? <div className={classes("empty")}><Package /><h2>{L(rows.value.length ? 'No matching SKUs' : 'Your catalogue is empty')}</h2><button onClick={($event: any) => {
                  edit();
                }}>{L('Add product')}</button></div> : null}<div className={classes("bar")}><p>{filtered.value.length} {isAr.value ? 'منتج · صفحة' : 'SKUs · Page'}{pageNo.value + 1}</p><div className={classes("row")}><button disabled={!pageNo.value} onClick={($event: any) => {
                    pageNo.value--;
                  }}>{L('Previous')}</button><button disabled={filtered.value.length <= (pageNo.value + 1) * size.value} onClick={($event: any) => {
                    pageNo.value++;
                  }}>{L('Next')}</button></div></div></div>{page.value === 'Products' ? <div className={classes("box row")}><button onClick={($event: any) => {
                backup(false);
              }}><Download />{L('JSON backup')}</button><button onClick={($event: any) => {
                backup(true);
              }}>{L('Export CSV')}</button><UiSelect value={mode.value ?? ""} items={['Merge', 'Replace'].map(value => ({
                value,
                label: L(value)
              }))} onValueChange={($event: any) => {
                mode.value = $event;
              }} /><button id="importBtn" onClick={($event: any) => {
                file.value.click();
              }}>{L('Import JSON')}</button><input ref={el => {
                file.value = el;
              }} type="file" accept=".json" hidden onChange={($event: any) => {
                restore($event);
              }} /></div> : null}</React.Fragment> : page.value === 'Collections' ? <section className={classes("box")}>{!editing.value?<Rules ar={isAr.value} market={market.value} rows={rows.value} cfg={config.value} save={rules=>write(rows.value,'Collections',{...config.value,rules})}/>:null}{editing.value ? <React.Fragment><label>{L('Name')}<input maxLength="70" value={groupName.value ?? ""} onChange={($event: any) => {
                  groupName.value = $event.target.value;
                }} /></label><input value={query.value ?? ""} placeholder={L('Filter products')} onChange={($event: any) => {
                query.value = $event.target.value;
              }} />{each(filtered.value, r => <label className={classes("check")}><input type="checkbox" value={r.sku} checked={members.value.includes(r.sku) ?? false} onChange={($event: any) => {
                  members.value = $event.target.checked ? [...members.value, r.sku] : members.value.filter(item => item !== r.sku);
                }} /><bdi>{r.title}</bdi> · {r.sku}</label>)}<div className={classes("row")}><button className={classes("primary")} onClick={($event: any) => {
                  saveGroup();
                }}>{L('Save collection')}</button>{group.value ? <button className={classes("danger")} onClick={($event: any) => {
                  saveGroup(true);
                }}>{L('Remove collection')}</button> : null}</div></React.Fragment> : <React.Fragment><button disabled={!rows.value.length} onClick={($event: any) => {
                groupEdit();
              }}><Plus />{L('Create collection')}</button>{!rows.value.length ? <p>{L('Add products to start a collection.')}</p> : null}<input type="search" placeholder="Search collections" value={query.value} onChange={e=>query.value=e.target.value}/>{each(collections.value.filter(n=>lower(n).includes(lower(query.value))), n => <button className={classes("line")} onClick={($event: any) => {
                groupEdit(n);
              }}>{n}<b>{rows.value.filter(r => r.collections?.includes(n)).length}{isAr.value ? 'منتج' : 'SKUs'}</b><ChevronRight /></button>)}</React.Fragment>}</section> : page.value === 'Media' ? <MediaPicker ref={el => {
            mediaPage.value = el;
          }} inline {...mediaProps.value} onConnect={($event: any) => {
            driveConnect($event);
          }} onUpload={sendImages} onClear={($event: any) => {
            error.value = '';
          }} onRetry={($event: any) => {
            processQueue([$event]);
          }} onRemove={($event: any) => {
            removeMedia($event);
          }} onRename={renameMedia} onReplace={replaceMedia} /> : page.value === 'Markets' ? <React.Fragment><CheckoutTest key={market.value} rows={copy(rows.value)} cfg={copy(config.value)} m={market.value}/><Rates key={market.value+rev.value} cfg={copy(config.value)} m={market.value} rows={rows.value} update={rules=>config.value.deliveryRules=rules}/><Exchange cfg={config.value} api={api} ar={isAr.value} /><section className={classes("box")}><h2>{L('Cash on delivery')}</h2><p>{L('Enable only where you can deliver. Set your fee per order. A zero fee means free delivery. Save contact and policy links in Settings first.')}</p>{each(config.value.activeMarkets, m => <div className={classes("bar")}><label className={classes("check")}><input type="checkbox" checked={Object.hasOwn(config.value.shipping, m)} onChange={($event: any) => {
                    Object.hasOwn(config.value.shipping, m) ? delete config.value.shipping[m] : config.value.shipping[m] = 0;
                  }} />{L(countries[m])}</label>{Object.hasOwn(config.value.shipping, m) ? <label>{isAr.value ? 'التوصيل' : 'Delivery'} · {markets[m]}<input type="number" min="0" step="any" value={config.value.shipping[m] ?? ""} onChange={($event: any) => {
                    config.value.shipping[m] = $event.target.value === "" ? "" : Number($event.target.value);
                  }} /></label> : <span className={classes("chip")}>{L('Browse only')}</span>}</div>)}</section></React.Fragment> : sales.value==='customer'?<Contact profiles={copy(config.value.profiles)} market={market.value} initial={contact.value} api={api} demo={demo.value} dirty={v=>designDirty.value=v} save={profiles=>write(rows.value,'Customers',{...copy(config.value),profiles},'Customer saved')}/>:sales.value==='order'?<SalesOrder repeatOrder={repeatOrder.value} active={copy(config.value.activeMarkets)} key={rev.value} initial={contact.value} thumb={thumb} profiles={copy(config.value.profiles)} dirty={v=>designDirty.value=v} market={market.value} rows={copy(rows.value)} api={api} demo={demo.value} b={copy(config.value.business)} save={updates=>write(rows.value,'Orders',{...copy(config.value),business:{...copy(config.value.business),...updates}},'Draft orders updated')} refresh={id=>task(async()=>{designDirty.value=false;open('Orders');await reloadData();flash('Order created · '+id.slice(0,8))})}/>:page.value === 'Orders' || page.value === 'Customers' ? <OrderDesk duplicate={o=>{if(clean()){open('Orders');sales.value='order';contact.value=o.buyer;repeatOrder.value=copy(o)}}} editContact={p=>startSale('customer',p)} orderFor={p=>startSale('order',p)} actions={actions.value} products={rows.value} cfg={config.value} saveProfile={profiles=>write(rows.value,'Customers',{...config.value,profiles},'Profile saved',true)} role={role.value} demo={demo.value} key={page.value} page={page.value} ar={isAr.value} api={api} l={L} money={money} initial={focused.value} onChanged={($event: any) => {
            designDirty.value = $event;
          }} onRefresh={($event: any) => {
            go(page.value);
          }} /> : page.value === 'Analytics' && features.value.analytics ? <section className={classes("stack")}><div className={classes("box")}><h2>{isAr.value ? 'تحليل الطلبات' : 'Order analytics'}</h2><div className="toolrow"><UiSelect items={[{value:'',label:'All markets'},...config.value.activeMarkets]} value={salesMarket.value} onValueChange={v=>salesMarket.value=v}/><UiSelect items={[{value:'',label:'All statuses'},...uniq(totals.value.map(x=>x.status))]} value={salesStatus.value} onValueChange={v=>salesStatus.value=v}/></div><p>{isAr.value ? 'كل الفترات حسب السوق وحالة الطلب. القيم تشمل الشحن والخصومات.' : 'All time by market and status. Order values include shipping and discounts.'}</p></div><div className={classes("split")}>{each(config.value.activeMarkets.filter(m=>!salesMarket.value||salesMarket.value===m), m => <section className={classes("box")}><small>{L(countries[m])}</small><h2>{money(totals.value.find(x => x.market === m && x.status === 'Delivered')?.amount || 0, m)}</h2><p>{isAr.value ? 'قيمة الطلبات المسلّمة' : 'Delivered order value'}</p>{each(totals.value.filter(x => x.market === m&&(!salesStatus.value||x.status===salesStatus.value)), x => <div className={classes("line")}><span>{L(x.status)} · {x.n}</span><b>{money(x.amount, m)}</b></div>)}</section>)}</div></section> : page.value==='Team'?<Team permissions={config.value.business.permissions} save={permissions=>write(rows.value,'Team',{...config.value,business:{...config.value.business,permissions}})} api={api} demo={demo.value} ar={isAr.value}/>:['Pages','Blog','Languages','Permalinks'].includes(page.value)?<Publishing region={config.value.defaultMarket} regions={copy(config.value.activeMarkets)} update={m=>{if(!config.value.activeMarkets.includes(m))config.value.activeMarkets=[...config.value.activeMarkets,m];config.value.defaultMarket=m}} initial={article.value} key={page.value+rev.value} section={page.value} c={copy(config.value.publishing)} rows={copy(rows.value)} api={api} onChange={v=>config.value.publishing=v} save={v=>write(rows.value,page.value,{...copy(config.value),publishing:v})}/>:page.value==='Alerts'?<Alerts api={api} c={copy(config.value.publishing)} save={v=>write(rows.value,'Alerts',{...copy(config.value),publishing:v})}/>:page.value==='Campaigns'?<Campaigns analytics={features.value.analytics} key={rev.value+'-'+market.value} ar={isAr.value} initial={copy(config.value.campaigns)} active={config.value.activeMarkets} market={market.value} update={next=>config.value.campaigns=copy(next)} report={report.value} money={money}/>:page.value==='Email builder'?<Journeys builder api={api} key={rev.value+'-'+market.value} m={market.value} ar={isAr.value} data={copy(config.value.marketing||{})} update={v=>config.value.marketing=v}/>:page.value==='Marketing'?<><Recovery api={api}/><div className="toolrow"><button onClick={()=>go('Email builder')}><MailIcon/> Open email builder</button><button onClick={()=>go('Campaigns')}><Send/> View campaigns</button></div><Journeys api={api} key={rev.value+'-'+market.value} m={market.value} ar={isAr.value} data={copy(config.value.marketing||{})} update={v=>config.value.marketing=v}/><section className="box"><h2>Customer follow-up</h2><label>Days since last order<input type="number" min={1} max={730} value={config.value.followDays} onChange={e=>config.value.followDays=Number(e.target.value)}/></label><p>Customers → Follow-up due automatically lists inactive customers. No messages are sent.</p></section><button onClick={()=>go('Campaigns')}>Campaign links</button></>:page.value === 'Discounts' ? <ReactPanel panel="discounts" key={rev.value + '-' + market.value} data={discountData.value} /> : page.value === 'Settings' ? <TabsRoot value={settingsTab.value ?? ""} orientation="vertical" dir={isAr.value ? 'rtl' : 'ltr'} activationMode="manual" className={classes("settingsShell")} onValueChange={($event: any) => {
            settingsTab.value = $event;
          }}><div className="compactSettings"><label>{L('Settings')}<UiSelect aria-label={L('Settings')} items={settingsTabs.map((value,i)=>({value,label:isAr.value?['هوية المتجر','خدمة العملاء','القنوات','التواصل الاجتماعي','خلاصات المخزون','البنية التحتية','دليل الإعداد'][i]:value}))} value={settingsTab.value} onValueChange={v=>settingsTab.value=v}/></label></div><TabsList aria-label="Settings"  className={classes("settingsSide")}>{each(settingsTabs, (label, i) => <TabsTrigger value={label} key={label}><Dynamic as={[Store, Users, Workflow, Globe, Boxes, Settings, Layers][i]} />{isAr.value ? ['هوية المتجر', 'خدمة العملاء', 'القنوات', 'التواصل الاجتماعي', 'خلاصات المخزون', 'البنية التحتية', 'دليل الإعداد'][i] : label}</TabsTrigger>)}</TabsList><TabsContent value={settingsTabs[0]} className={classes("settingsPanel")}><section className={classes("box")}><h2>{L('Store identity')}</h2><label>{L('Store name')}<input value={config.value.name ?? ""} onChange={($event: any) => {
                    config.value.name = $event.target.value;
                  }} onBlur={($event: any) => {
                    config.value.name = config.value.name.trim();
                  }} /></label><label>{L('Default market')}<UiSelect value={config.value.defaultMarket ?? ""} items={config.value.activeMarkets.map(value => ({
                    value,
                    label: L(countries[value])
                  }))} onValueChange={($event: any) => {
                    config.value.defaultMarket = $event;
                  }} /></label><ImageField value={config.value.logo ?? ""} label={isAr.value ? 'الشعار' : 'Horizontal logo'} onValueChange={($event: any) => {
                  config.value.logo = $event;
                }} /><ImageField value={config.value.mark ?? ""} label={isAr.value ? 'الأيقونة' : 'Icon'} onValueChange={($event: any) => {
                  config.value.mark = $event;
                }} /><label>{L('Brand colour')}<input type="color" value={config.value.accent ?? ""} onChange={($event: any) => {
                    config.value.accent = $event.target.value;
                  }} /></label><label>{L('Homepage title')}<input value={config.value.headline ?? ""} onChange={($event: any) => {
                    config.value.headline = $event.target.value;
                  }} /></label><label>{L('Arabic title')}<input dir="rtl" value={config.value.arabicHeadline ?? ""} onChange={($event: any) => {
                    config.value.arabicHeadline = $event.target.value;
                  }} /></label></section></TabsContent><TabsContent value={settingsTabs[1]} className={classes("settingsPanel")}><section className={classes("box")}><h2>{L('Customer care')}</h2><label>{L('Contact email')}<input type="email" value={config.value.email ?? ""} onChange={($event: any) => {
                    config.value.email = $event.target.value;
                  }} /></label>{each(['privacy', 'shippingPolicy', 'returns'], k => <label>{isAr.value?L(k):({privacy:"Privacy policy",shippingPolicy:"Shipping policy",returns:"Returns policy"})[k]} URL<input type="url" placeholder="https://" value={config.value[k] ?? ""} onChange={($event: any) => {
                    config.value[k] = $event.target.value;
                  }} onBlur={($event: any) => {
                    config.value[k] = config.value[k].trim();
                  }} /></label>)}<p>{L('These links appear in the storefront footer. Keep checkout closed until delivery terms and customer data practices are ready.')}</p></section></TabsContent><TabsContent value={settingsTabs[2]} className={classes("settingsPanel")}><ReactPanel panel="channels" key={rev.value} data={channelData.value} /></TabsContent><TabsContent value={settingsTabs[3]} className={classes("settingsPanel")}><section className={classes("box")}><h2>{L('Social profiles')}</h2>{each(['facebook', 'instagram', 'tiktok', 'youtube'], k => <label>{isAr.value?L(k):({facebook:"Facebook",instagram:"Instagram",tiktok:"TikTok",youtube:"YouTube"})[k]}<input value={config.value[k] ?? ""} type="url" placeholder="https://" onChange={($event: any) => {
                    config.value[k] = $event.target.value;
                  }} onBlur={($event: any) => {
                    config.value[k] = config.value[k].trim();
                  }} /></label>)}</section></TabsContent><TabsContent value={settingsTabs[4]} className={classes("settingsPanel")}><section className={classes("box")}><h2>{isAr.value ? 'ملفات المخزون' : 'Inventory feeds'} · {market.value}</h2><p>{L('Register a URL in the corresponding catalogue manager. Feeds include public products only. This does not authorize an ads account.')}</p>{each(['meta', 'google', 'tiktok'], k => <React.Fragment><label>{({google:"Google Merchant",meta:"Meta",tiktok:"TikTok"})[k]}<input readOnly value={feed(k)} onFocus={($event: any) => {
                      ($event.target as HTMLInputElement).select();
                    }} /></label>{!demo.value ? <a href={feed(k)}>{L('Download CSV ↗').replace('↗','')}<IconOut size={15}/></a> : null}</React.Fragment>)}</section></TabsContent><TabsContent value={settingsTabs[5]} className={classes("settingsPanel")}><section className={classes("box")}><h2>{L('Infrastructure')}</h2><p>{L('Database · Neon PostgreSQL')}</p><p>{isAr.value ? 'الاستضافة' : 'Hosting'} · {origin}</p><p>{L('Use the project setup command to provision a separate deployment. Credentials stay on the server.')}</p></section></TabsContent><TabsContent value={settingsTabs[6]} className={classes("settingsPanel")}><Guide ar={isAr.value} origin={origin} /></TabsContent></TabsRoot> : null}</fieldset>}</main></div>}</Library.Provider>;}
})
