<script setup lang="ts">
import {TabsRoot,TabsList,TabsTrigger,TabsContent} from 'reka-ui'
import UiSuggest from "./UiSuggest.vue"
import UiSelect from "./UiSelect.vue"
import {LayoutDashboard,Package,Layers,Boxes,Image,Globe,ShoppingBag,TicketPercent,Users,Settings,Workflow,LogOut,Search,Plus,Menu,ExternalLink,ChevronRight,Download,Upload,Check,Trash2,RefreshCw,Store,ArrowLeft,Copy,PanelLeft} from '@lucide/vue'
import Exchange from './Exchange.vue'
import MediaPicker from './MediaPicker.vue'
import ImageField from './ImageField.vue'
import Guide from './Guide.vue'
import {demoStore} from './demo.mjs'
import OrderDesk from './Orders.vue'
import {ChartColumn} from '@lucide/vue'
import Designer from './Designer.vue'
import {currencies} from '../../locale.mjs'
import {arabic} from './arabic'
import {markets,digits,validate} from '../../shared.mjs'
import {settings,stages} from '../../commerce.mjs'
const nav={Home:LayoutDashboard,Storefront:PanelLeft,Orders:ShoppingBag,Analytics:ChartColumn,Products:Package,Collections:Layers,Inventory:Boxes,Customers:Users,Discounts:TicketPercent,Media:Image,Markets:Globe,Settings}
const codes=Object.keys(markets),countries={AE:'United Arab Emirates',SA:'Saudi Arabia',QA:'Qatar',KW:'Kuwait',BH:'Bahrain',OM:'Oman'}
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
 const [d,o]=await Promise.all([api('catalog'),api('orders?view=summary')])
 rows.value=d.rows;rev.value=d.rev;config.value=settings(d.config);syncMarket();initialConfig=JSON.stringify(config.value);coupons.value=o.coupons;totals.value=o.totals;orders.value=o.recent;stock.value={};focused.value=null;selected.value=[]
}
const restoring=ref(true),reloading=ref(false),lang=ref(localStorage.getItem('admin-language')==='ar'?'ar':'en')
const isAr=computed(()=>lang.value==='ar')
const L=(label:any)=>demo.value&&label==='Saved to Neon'?(isAr.value?'تم الحفظ مؤقتاً':'Demo saved'):isAr.value&&Object.hasOwn(arabic,label)?arabic[label]:label
watchEffect(()=>{document.documentElement.dir=isAr.value?'rtl':'ltr';document.documentElement.lang=lang.value})
function switchLanguage(){lang.value=isAr.value?'en':'ar';localStorage.setItem('admin-language',lang.value)}
const sessionChannel=typeof BroadcastChannel!=='undefined'?new BroadcastChannel('store-admin'):null
const designerVersion=ref(0)
provide('adminArabic',isAr)
const settingsTabs=['Store identity','Customer care','Channels','Social profiles','Inventory feeds','Infrastructure','API setup guide']
const settingsTab=ref(sessionStorage.getItem('settings-tab')||settingsTabs[0])
if(!settingsTabs.includes(settingsTab.value))settingsTab.value=settingsTabs[0]
watch(settingsTab,v=>sessionStorage.setItem('settings-tab',v))
const flag=(code:string)=>'/flags/'+code.toLowerCase()+'.svg'
const reloadData=async()=>{reloading.value=true;try{await load()}finally{reloading.value=false}}
watch(()=>config.value.driveClient,()=>{drive.value=null})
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
 logged.value=true;open(Object.hasOwn(nav,section)?section:'Home')
}
function lock(){
 if(!clean())return
 task(async()=>{await api('session',undefined,'DELETE');reset();sessionChannel?.postMessage('logout');sessionStorage.removeItem('store-section')})
}
function login(){
 task(async()=>{
 const key=txt.value.trim();txt.value=''
 await api('session',undefined,'POST',key)
 await load();restoreView()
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
 if(r.ok){await load();restoreView()}else if(r.status!==401)throw Error('Could not check session. Refresh to retry.')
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
 query.value=v.q;filter.value=v.status;columns.value=[...v.columns];level.value=v.level;size.value=v.size;sort.value=v.sort
}
function storeView(remove?:any){
 if(dirty.value||busy.value)return
 const name=remove?.name??prompt(isAr.value?'اسم العرض':'View name')?.trim()
 if(!name)return
 const same=(v:any)=>v.scope===page.value&&v.name===name
 if(config.value.views.some(same)&&!confirm((remove?L('Delete'):L('Replace'))+' '+name+'?'))return
 const list=config.value.views.filter((v:any)=>!same(v))
 const v={name,scope:page.value,market:market.value,status:filter.value,q:query.value,level:level.value,size:size.value,columns:[...columns.value],sort:sort.value}
 if(!remove)list.push(v)
 write(rows.value,page.value,{...config.value,views:list},'Saved to Neon',v)
}
const filtered=computed(()=>{
 const price=(r:any)=>r.prices[market.value]
 const result=rows.value.filter(r=>{
 const n=price(r)?.stock
 return (!filter.value||filter.value===r.status)&&lower([r.title,r.sku,r.arabic,r.brand,r.category,r.variant,...r.collections||[]].join(' ')).includes(lower(query.value))&&(page.value!=='Inventory'||price(r))&&(level.value==='All'||(level.value==='Sold out'?n===0:level.value==='In stock'?n>0:n<=(config.value.theme?.low??5)))
 })
 if(sort.value==='Default')return result
 if(sort.value==='Title')return result.sort((a,b)=>a.title.localeCompare(b.title))
 const val=(r:any)=>sort.value.startsWith('Stock')?price(r)?.stock:price(r)?.sale??price(r)?.price
 return result.sort((a,b)=>!price(a)||!price(b)?Number(!!price(b))-Number(!!price(a)):(val(a)-val(b))*(sort.value.endsWith('↓')?-1:1))
})
const visible=computed(()=>filtered.value.slice(pageNo.value*size.value,(pageNo.value+1)*size.value))
watch([level,size,sort],()=>{pageNo.value=0;selected.value=[]})

const designDirty=ref(false)
const dirty=computed(()=>!!(draft.value&&options.value.some(x=>x.trim()))||designDirty.value||JSON.stringify(config.value)!==initialConfig||Object.keys(stock.value).length>0||editing.value||draft.value&&initial!==JSON.stringify([draft.value,images.value,tags.value]))
function clean(){return !busy.value&&(!dirty.value||confirm(L('Discard unsaved changes?')))}
window.onbeforeunload=e=>{if(logged.value&&dirty.value){e.preventDefault();e.returnValue=true}}
function open(p:string){
 options.value=['',''];adjust.value=null;columns.value=[...choices];level.value='All';size.value=25;sort.value='Default'

 if(logged.value&&!demo.value)sessionStorage.setItem('store-section',p);page.value=p;menu.value=false;query.value='';filter.value='';draft.value=null;focused.value=null;editing.value=false;selected.value=[];stock.value={};pageNo.value=0;error.value='';scrollTo(0,0)
}
function go(p:string){if(!clean())return;if(p==='Channels'){settingsTab.value='Channels';p='Settings'}designDirty.value=false;config.value=JSON.parse(initialConfig);open(p);offset.value=0;task(reloadData)}
function refresh(){if(clean()){designDirty.value=false;open(page.value);task(reloadData)}}
function changeMarket(e:any){if(!clean()){e.target.value=market.value;return}designDirty.value=false;market.value=e.target.value;if(!demo.value)sessionStorage.setItem('store-market',market.value);config.value=JSON.parse(initialConfig);open(page.value)}
function write(next:any[],to='Products',conf=config.value,message='Saved to Neon',view?:any){task(async()=>{
 validate(next);const checked=settings(conf)
 const d=await api('catalog',{rev:rev.value,rows:next,config:checked},'PUT')
 rev.value=d.rev;designerVersion.value++;rows.value=next;config.value=checked;syncMarket();initialConfig=JSON.stringify(checked);designDirty.value=false;if(!view)open(to);flash(demo.value?'Demo saved':message)
})}
function money(v:number,m=market.value){return markets[m]+' '+Number(v).toFixed(digits(m))}
function thumb(u:string){
 if(demo.value&&u.startsWith('https://'+location.host+'/admin/demo-assets/'))return origin+new URL(u).pathname
 let id=u?.match(/^https:\/\/drive\.google\.com\/file\/d\/([\w-]+)/);return id?'https://drive.google.com/thumbnail?id='+id[1]+'&sz=w600':u}
function edit(r?:any,duplicate=false){
 if(!clean())return
 open('Products');idx.value=r&&!duplicate?rows.value.indexOf(r):-1
 let a=r?copy(r):{title:'',sku:'',category:'',status:'Draft',image:'',brand:'',variant:'',arabic:'',description:'',arDescription:'',prices:{[market.value]:{price:'',sale:null,stock:0}}}
 a.family=a.family||a.sku
 if(duplicate){Object.assign(a,{sku:'',variant:'',status:'Draft',featured:false,seoTitle:'',seoDescription:''});Object.values(a.prices).forEach((x:any)=>x.stock=0)}
 draft.value=a;images.value=(a.gallery||[]).join('\n');tags.value=(a.collections||[]).join(', ');initial=JSON.stringify([a,images.value,tags.value])
}
const pics=computed(()=>images.value.split('\n').map(u=>u.trim()).filter(Boolean))
function setCover(j:number){let a=pics.value.slice(),old=draft.value.image;draft.value.image=a[j];a[j]=old;images.value=a.filter(Boolean).join('\n')}
function submit(){try{
 const a=copy(draft.value);a.sku=a.sku.trim().toUpperCase();a.family=(a.family||a.sku).trim().toUpperCase();a.gallery=pics.value;a.collections=uniq(tags.value.split(',').map(t=>t.trim()));for(let p of Object.values(a.prices) as any[])if(p.sale==='')p.sale=null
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
const options=ref(['',''])
const matrix=computed(()=>{
 let combos=['']
 for(const line of options.value){
 const values=uniq(line.split(/[,،]/).map(x=>x.trim()).filter(Boolean))
 if(values.length){
 if(combos.length*values.length>100)return null
 combos=combos.flatMap(a=>values.map(v=>[a,v].filter(Boolean).join(' / ')))
 }}
 return combos.filter(Boolean)
})
function createVariants(){
 if(!matrix.value?.length||!draft.value.sku.trim())return
 try{
 const source=copy(draft.value)
 source.gallery=pics.value;source.collections=uniq(tags.value.split(',').map(x=>x.trim()))
 const prefix=source.sku.trim().toUpperCase()
 const used=new Set(rows.value.map(r=>r.sku.toUpperCase()))
 let n=0
 const batch=matrix.value.map(variant=>{
 let sku
 do{sku=prefix+'-'+String(++n).padStart(2,'0')}while(used.has(sku))
 const prices=copy(source.prices)
 for(const p of Object.values(prices) as any[]){p.stock=0;if(p.sale==='')p.sale=null}
 return {...source,sku,family:(source.family||prefix).trim().toUpperCase(),prices,status:'Draft',featured:false,variant}
 })
 const next=[...batch,...rows.value]
 validate(next)
 if(confirm(batch.length+(isAr.value?' متغيرات جديدة كمسودات بدون تغيير المنتج الأصلي؟':' new drafts with zero stock. The source SKU will remain unchanged. Continue?')))write(next)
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
function removeDiscount(j:number){if(confirm(L('Remove')+' '+config.value.deals[j].code+'?'))config.value.deals.splice(j,1)}
function saveSettings(){write(rows.value,page.value)}
provide('library',{pick,thumb,ar:isAr})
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
 if(!demo.value&&config.value.driveClient&&['Settings','Media'].includes(page.value))prepareGoogle().catch(()=>{})
})
function driveConnect(){
 if(demo.value)return
 const id=config.value.driveClient
 if(!id)return warn(isAr.value?'افتح القنوات ثم دليل إعداد الخدمات واربط Google Drive.':'Open Settings → Channels → API setup guide → Google Drive. Save the web client ID first.')
 if(id!==JSON.parse(initialConfig).driveClient)return warn(isAr.value?'احفظ التغييرات أولاً':'Click Save changes before connecting Google Drive.')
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
 callback:(r:any)=>{
 stop()
 if(!logged.value||demo.value||id!==config.value.driveClient)return
 if(r.error||!r.access_token)return warn('Google Drive · '+(r.error||'No token')+' · Check the selected Google account and test users.')
 drive.value=r.access_token
 flash('Drive connected for this session')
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
const used=computed(()=>uniq([config.value.logo,config.value.mark,...gallery.value,...(draft.value?pics.value:[]),draft.value?.image,...[config.value.theme,config.value.themeDraft,config.value.previousTheme].flatMap(t=>t?[t.emptyImage,...t.sections.map((s:any)=>s.image),...t.pages.map((p:any)=>p.image)]:[])]).filter(u=>u.startsWith('https://')))
const library=computed(()=>uniq([...config.value.media,...used.value]))
const mediaProps=computed(()=>({ar:isAr.value,links:library.value,rows:rows.value,thumb,error:error.value,drive:!!drive.value,busy:busy.value,demo:demo.value,meta:config.value.mediaMeta,stored:config.value.media,used:used.value,queue:queue.value}))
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
function renameMedia(u:string,name:string){
 task(async()=>{await saveLibrary((cfg:any)=>{
 cfg.media=uniq([...cfg.media,u]);cfg.mediaMeta[u]={...cfg.mediaMeta[u],name}
 });flash(isAr.value?'تم الحفظ':'Library updated')})
}
async function uploadOne(q:any){
 const f=q.file
 const headers={Authorization:'Bearer '+drive.value}
 if(!q.id){
 q.state='Uploading…'
 const boundary='icm'+crypto.randomUUID()
 const body=new Blob(['--'+boundary+'\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n',JSON.stringify({name:f.name}),'\r\n--'+boundary+'\r\nContent-Type: '+f.type+'\r\n\r\n',f,'\r\n--'+boundary+'--'])
 const r=await fetch('https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart&fields=id',{method:'POST',headers:{...headers,'Content-Type':'multipart/related; boundary='+boundary},body})
 if(r.status===401)drive.value=null
 if(!r.ok)throw Error('Upload failed · '+r.status)
 q.id=(await r.json()).id
 }
 if(!q.shared){
 q.state='Sharing…'
 const a=await fetch('https://www.googleapis.com/drive/v3/files/'+q.id+'/permissions',{method:'POST',headers:{...headers,'Content-Type':'application/json'},body:JSON.stringify({role:'reader',type:'anyone',allowFileDiscovery:false})})
 if(a.status===401)drive.value=null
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
function sendImages(files:File[]){
 if(queue.value.some(q=>q.retry)&&!confirm(isAr.value?'تجاهل محاولات الرفع السابقة؟':'Replace the current retry list? Existing Drive files will remain.'))return
 if(demo.value||busy.value)return
 if(!drive.value)return warn(isAr.value?'اربط درايف أولاً':'Connect Drive first, then drop your images.')
 if(files.length>20||files.length+config.value.media.length>500)return warn('Limit 20 files per upload and 500 library items.')
 queue.value=files.map(file=>{
 const valid=['image/jpeg','image/png','image/webp'].includes(file.type)&&file.size>0&&file.size<=5000000
 return {file,state:valid?'Waiting':'Invalid format or size',done:!valid}
 })
 const valid=queue.value.filter(q=>!q.done)
 if(!valid.length)return
 if(!confirm(valid.length+(isAr.value?' صورة متاحة لأي شخص لديه الرابط. متابعة؟':' image(s) will be uploaded to Drive and viewable by anyone with the link. Continue?'))){queue.value=[];return}
 processQueue(valid)
}
const feed=(channel:string)=>origin+'/feeds/'+channel+'.csv?market='+market.value
</script>
<template>
<div v-if="restoring" class="welcome" role="status" :aria-label="L('Loading')"><div class="login box bones"><i class="sk-icon"/><i class="sk-heading"/><i/><i class="sk-field"/><i class="sk-field"/></div></div>
<div v-else-if="!logged" class="welcome"><form class="login box" @submit.prevent="login"><div class="bar"><div class="badge"><Store/></div><button class="langSwitch" type="button" :aria-label="L('Language')" @click="switchLanguage"><img :src="flag(isAr?'SA':'GB')" alt=""><bdi>{{isAr?'AR':'EN'}}</bdi><span>⇄</span></button></div><small>{{L('Commerce workspace')}}</small><h1>{{L('Store admin')}}</h1><p>{{L('Sign in to manage your catalogue, orders and channels.')}}</p><label>{{L('Admin key')}}<input v-model="txt" required type="password" autocomplete="current-password" :placeholder="L('Enter your private key')"></label><div v-if="error" class="error">{{L(error)}}</div><button class="primary" :disabled="busy">{{L(busy?'Connecting…':'Unlock workspace')}} <ChevronRight/></button><a href="/">{{L('View storefront ↗')}}</a></form></div>
<div v-else class="shell">
<header><button class="mobile" @click="menu=!menu"><Menu/></button><strong class="brand"><Store/> {{config.name}}</strong><div class="search"><Search/><input v-model="summary" :placeholder="L('Search products by name or SKU')" @keyup.enter="go('Products');query=summary;summary=''" /></div><button class="langSwitch" type="button" :aria-label="L('Language')" @click="switchLanguage"><img :src="flag(isAr?'SA':'GB')" alt=""><bdi>{{isAr?'AR':'EN'}}</bdi><span>⇄</span></button><a href="/" target="_blank" rel="noopener">{{L('View store')}} <ExternalLink/></a><button :title="L('Refresh data')" @click="refresh"><RefreshCw/></button><button :title="L('Sign out')" @click="lock()" id="lock"><LogOut/></button></header>
<aside :class="{show:menu}"><button v-if="!demo" style="margin-bottom:12px" @click="enterDemo">{{isAr?'تجربة البيانات':'Explore demo'}}</button><nav><button v-for="(icon,k) in nav" :key="k" @click="go(String(k))" :class="{current:k===page}"><component :is="icon"/>{{L(k)}}<span v-if="k==='Orders'&&pending" class="chip">{{pending}}</span></button></nav><div class="note"><b>{{demo?'● Demo':L('● Neon connected')}}</b><p>{{isAr?'إصدار الكتالوج':'Catalogue revision'}} {{rev}}</p></div></aside>
<main>
<MediaPicker v-if="page!=='Media'" ref="picker"  v-bind="mediaProps" @connect="driveConnect" @upload="sendImages" @clear="error=''" @retry="processQueue([$event])" /> 
<div class="demoBar" v-if="demo"><strong>{{isAr?'عرض تجريبي · التغييرات مؤقتة فقط':'Demo workspace · Changes are temporary. Refresh to exit.'}}</strong><button @click="enterDemo">{{isAr?'خروج':'Exit demo'}}</button></div>
<div class="bar"><h1><button v-if="draft||editing" @click="go(page)"><ArrowLeft/></button>{{L(draft?(idx<0?'Add product':'Edit product'):page==='Home'?'Store overview':page)}}</h1>
<div class="actions" :inert="busy"><div v-if="!['Storefront','Orders','Customers','Analytics'].includes(page)" class="curr"><UiSelect :model-value="market" :disabled="busy" :aria-label="L('Market')" :items="config.activeMarkets.map(value=>({value,label:currencies[value][isAr?1:0]+' · '+markets[value],flag:flag(value)}))" @update:model-value="changeMarket({target:{value:$event}})"/></div>
<button v-if="['Products','Home'].includes(page)&&!draft" class="primary" @click="edit()"><Plus/> {{L('Add product')}}</button>
<button v-if="draft" class="primary" form="editor" :disabled="busy"><Check/> {{L('Save product')}}</button>
<button v-if="['Settings','Markets','Discounts'].includes(page)" class="primary" :disabled="busy" @click="saveSettings">{{L('Save changes')}}</button></div></div>
<div v-if="error" class="error" role="alert">{{L(error)}} <button @click="error=''">×</button></div>
<div v-if="notice" class="notice">{{L(notice)}}</div>
<div v-if="reloading" class="stack" role="status" :aria-label="L('Loading')">
<div v-if="page==='Home'" class="stats"><div v-for="i in 4" class="bones box"><i/><i class="sk-heading"/></div></div>
<div v-if="['Settings','Discounts','Markets'].includes(page)" class="split"><div class="bones box" v-for="n in 2"><i class="sk-heading"/><template v-for="j in 3"><i/><i class="sk-field"/></template><i class="sk-button"/></div></div>
<div v-else class="bones box"><i class="sk-heading"/><i class="sk-field"/><div v-for="n in 6" class="sk-row"><i class="sk-icon"/><i/><i/><i class="sk-button"/></div></div>
</div>
<fieldset v-else :disabled="busy">
<Designer v-if="page==='Storefront'" :key="designerVersion" :config="config" :rows="rows" :market="market" :ar="isAr" @changed="designDirty=$event" @commit="(cfg,action)=>write(rows,'Storefront',cfg,action==='draft'?'Draft saved':'Storefront published')"/>
<template v-else-if="page==='Home'">
<div class="stats"><button v-for="x in [['Active SKUs',active.length,'Products'],['Available units',units,'Inventory'],['Low or sold out',low.length,'Inventory'],['Pending orders',pending,'Orders']]" @click="go(String(x[2]))"><span>{{L(x[0])}} <ChevronRight/></span><strong>{{x[1]}}</strong></button></div>
<div class="split">
<div class="stack"><div class="hero"><small>{{L(countries[market])}} · {{markets[market]}}</small><h2>{{L(active.length?'Your catalogue is live':'Prepare your catalogue')}}</h2><p>{{L(active.length?'Manage prices, variants and stock for this market.':'Add your first product, choose a market and set its status to Active.')}}</p><button @click="go('Products')">{{L('Manage products')}} <ChevronRight/></button></div>
<div class="box"><div class="bar"><h2>{{L('Stock by market')}}</h2><button @click="go('Markets')">{{L('Manage')}}</button></div><div class="region" v-for="m in config.activeMarkets"><span>{{L(countries[m])}}</span><div class="meter"><i :style="{width:(rows.filter(r=>r.status==='Active'&&r.prices[m]).length/Math.max(1,rows.length)*100)+'%'}"></i></div><b>{{rows.filter(r=>r.status==='Active'&&r.prices[m]).length}} {{isAr?'منتج':'SKUs'}}</b></div></div></div>
<div class="stack"><div class="box"><h2>{{L('Store setup')}}</h2><button class="line" v-for="x in [['Brand & policies',config.email,'Settings'],['Product catalogue',rows.length,'Products'],['Google Drive client',config.driveClient,'Channels'],['COD shipping',Object.keys(config.shipping).length,'Markets']]" @click="go(String(x[2]))"><span :class="x[1]?'done':'circle'">{{x[1]?'✓':'○'}}</span>{{L(x[0])}} <ChevronRight/></button></div>
<div class="box"><h2>{{L('Needs restocking')}}</h2><p v-if="!low.length">{{isAr?'لا توجد منتجات منخفضة المخزون':'No active SKUs at or below the stock threshold.'}}</p><button class="line" v-for="r in low.slice(0,6)" @click="edit(r)">{{r.sku}} <b>{{r.prices[market].stock}} {{isAr?'متبقية':'left'}}</b></button></div>
<div class="box"><h2>{{L('Recent orders')}}</h2><p v-if="!orders.length">{{L('Orders will appear here after checkout opens.')}}</p><button class="line" v-for="o in orders.slice(0,5)" @click="open('Orders');focused=o">{{o.id.slice(0,8)}} <b>{{L(o.status)}}</b></button><p>{{L('Order counts cover the latest 100 orders.')}}</p></div></div></div>
</template>
<form v-else-if="draft" class="split" id="editor" @submit.prevent="submit">
<div class="stack">
<section class="box"><h2>{{L('Product information')}}</h2><label>{{L('Title')}}<input v-model.trim="draft.title" required maxlength="180"></label><label>{{L('Arabic title')}}<input dir="rtl" v-model="draft.arabic"></label><label>{{L('Description')}}<textarea v-model="draft.description"/></label><label>{{L('Arabic description')}}<textarea dir="rtl" v-model="draft.arDescription"/></label></section>
<section class="box"><h2>{{L('Media')}}</h2><ImageField :label="isAr?'صورة الغلاف':'Cover image'" v-model="draft.image"/>
<button type="button" :disabled="pics.length>=7" @click="addGallery">{{isAr?'إضافة للمعرض':'Add gallery image'}} · {{pics.length}}/7</button>
<div class="row" style="flex-wrap:wrap" v-for="(u,j) in pics"><img :src="thumb(u)" class="preview"><button type="button" @click="setCover(j)">{{L('Use as cover')}}</button><button type="button" @click="images=pics.filter((_,i)=>i!==j).join('\n')">{{L('Remove')}}</button></div></section>
<Exchange :cfg="config" :api="api" :ar="isAr" :product="draft"/><section class="box"><h2>{{L('Prices & inventory')}}</h2><p>{{L('Unchecking a market removes its price and stock after saving.')}}</p><div class="market" v-for="m in config.activeMarkets"><label class="check"><input type="checkbox" :checked="!!draft.prices[m]" @change="draft.prices[m]?delete draft.prices[m]:draft.prices[m]={price:'',sale:null,stock:0}">{{markets[m]}}</label><template v-if="draft.prices[m]"><label>{{L('Price')}}<input required type="number" min="0" :step="digits(m)===2?'0.01':'0.001'" v-model.number="draft.prices[m].price"></label><label>{{L('Sale')}}<input type="number" min="0" step="any" v-model.number="draft.prices[m].sale"></label><label>{{L('Stock')}}<input required type="number" min="0" v-model.number="draft.prices[m].stock"></label></template></div></section>
<section class="box" v-if="idx>=0"><h2>{{isAr?'إنشاء متغيرات':'Generate variants'}}</h2><p>{{isAr?'افصل القيم بفواصل. الحد الأقصى 100.':'Enter comma-separated values for each option. Up to 100 drafts per batch.'}}</p>
<label v-for="(_,i) in options">{{isAr?'الخيار':'Option'}} {{i+1}}<input v-model="options[i]" maxlength="500"></label>
<div class="row"><button type="button" v-if="options.length<6" @click="options.push('')">+ {{isAr?'خيار':'Option'}}</button><button type="button" v-if="options.length>1" @click="options.pop()">− {{isAr?'خيار':'Option'}}</button></div><p>{{matrix?.slice(0,6).join(' · ')}}{{(matrix?.length||0)>6?' …':''}}</p>
<button type="button" :disabled="!matrix?.length||busy" @click="createVariants">{{isAr?'إنشاء مسودات':'Create drafts'}} · {{matrix?.length??'100+'}}</button></section>
<section class="box"><h2>{{L('Search engine listing')}}</h2><label>{{L('Page title')}}<input maxlength="70" v-model="draft.seoTitle"></label><label>{{L('Meta description')}}<textarea maxlength="180" v-model="draft.seoDescription"/></label></section></div>
<div class="stack"><section class="box"><h2>{{L('Publishing')}}</h2><label>{{L('Status')}}<UiSelect v-model="draft.status" :items="['Draft','Active','Archived'].map(value=>({value,label:L(value)}))"/></label><p>{{L('Active products are public in their selected markets.')}}</p><label class="check"><input type="checkbox" v-model="draft.featured"> {{L('Feature on homepage')}}</label></section>
<section class="box"><h2>{{L('Organization')}}</h2><label>{{L('SKU')}}<input v-model.trim="draft.sku" required></label><label>{{L('Category')}}<UiSuggest required v-model="draft.category" :items="uniq(rows.map(r=>r.category))"/></label><label>{{L('Brand')}}<input v-model="draft.brand"></label><label>{{L('Collections · comma separated')}}<UiSuggest v-model="tags" tags :items="collections"/></label><label>{{L('Variant group')}}<input v-model="draft.family" :placeholder="L('Defaults to SKU')"></label><label>{{L('Variant')}}<input v-model="draft.variant" :placeholder="L('Black / Large')"></label><button v-if="idx>=0" type="button" @click="edit(rows[idx],true)"><Copy/> {{L('Add variant')}}</button></section>
<button class="primary">{{L('Save product')}}</button><button v-if="idx>=0" class="danger" type="button" @click="remove"><Trash2/> {{L('Delete SKU')}}</button></div></form>
<template v-else-if="page==='Products'||page==='Inventory'">
<div class="box"><div class="bar"><div class="tabs"><button v-for="s in ['','Active','Draft','Archived']" :class="{chosen:filter===s}" @click="filter=s;pageNo=0">{{L(s||'All')}}</button></div><input class="find" type="search" v-model="query" :placeholder="L('Search catalogue')" @input="pageNo=0"></div>
<div class="row" style="flex-wrap:wrap;margin-block:12px">
<UiSelect aria-label="Availability" v-model="level" style="width:auto" :items="['All','Low stock','Sold out','In stock'].map(value=>({value,label:L(value)}))"/>
<UiSelect aria-label="Sort" v-model="sort" style="width:auto" :items="['Default','Title','Stock ↑','Stock ↓','Price ↑','Price ↓'].map(value=>({value,label:L(value)}))"/>
<UiSelect aria-label="Rows per page" v-model="size" style="width:auto" :items="[10,25,50,100].map(value=>({value,label:value+' / '+(isAr?'صفحة':'page')}))"/>
<details><summary style="cursor:pointer">{{isAr?'الأعمدة':'Columns'}}</summary><label v-for="c in choices"><input type="checkbox" v-model="columns" :value="c" :disabled="c==='Stock'&&page==='Inventory'">{{L(c)}}</label></details>
<button :disabled="dirty||busy" @click="storeView()">{{isAr?'حفظ العرض':'Save view'}}</button>
<button :disabled="dirty||busy" @click="open(page)">{{isAr?'إعادة ضبط':'Reset'}}</button>
</div>
<div v-if="views.length" class="row" style="flex-wrap:wrap;margin-bottom:12px"><span v-for="v in views" :key="v.name"><button @click="useView(v)">{{v.name}} · {{v.market}}</button><button :aria-label="L('Delete')+' '+v.name" :disabled="dirty||busy" @click="storeView(v)">×</button></span></div>
<div v-if="page==='Inventory'&&visible.length" class="row" style="flex-wrap:wrap"><input style="max-width:160px" type="number" v-model.number="adjust" :placeholder="isAr?'الكمية ±':'Units ±'"><button @click="adjustPage" :disabled="!adjust">{{isAr?'تعديل الصفحة':'Adjust this page'}} · {{visible.length}}</button><button @click="stock={};adjust=null" :disabled="!Object.keys(stock).length">{{isAr?'إلغاء التعديلات':'Discard edits'}}</button></div>
<div v-if="page==='Inventory'" class="bar"><p>{{Object.keys(stock).length}} {{isAr?'تعديلات':'edits'}} · {{L(countries[market])}}</p><button class="primary" @click="saveStock" :disabled="!Object.keys(stock).length">{{L('Save stock')}}</button></div>
<div v-else-if="selected.length" class="row"><b>{{selected.length}} {{isAr?'محدد':'selected'}}</b><UiSelect v-model="bulk" :items="['Draft','Active','Archived'].map(value=>({value,label:L(value)}))"/><button @click="applyBulk">{{L('Apply status')}}</button><button @click="selected=[]">{{L('Clear')}}</button></div>
<div class="scroll"><table><thead><tr><th v-if="page==='Products'"><input type="checkbox" :checked="!!visible.length&&visible.every(r=>selected.includes(r.sku))" @change="selectAll"></th><th>{{L('Product / SKU')}}</th><th v-if="columns.includes('Status')">{{L('Status')}}</th><th v-if="columns.includes('Price')">{{L('Price')}}</th><th v-if="columns.includes('Stock')||page==='Inventory'">{{L('Stock')}}</th><th v-if="columns.includes('Category')">{{L('Category')}}</th><th></th></tr></thead><tbody><tr v-for="r in visible" :key="r.sku"><td v-if="page==='Products'"><input type="checkbox" v-model="selected" :value="r.sku"></td><td><button class="plain" @click="edit(r)"><img v-if="r.image" :src="thumb(r.image)"><span>{{r.title}}<p>{{r.sku}} · {{r.variant}}</p></span></button></td><td v-if="columns.includes('Status')"><span :class="['chip',r.status]">{{L(r.status)}}</span></td><td v-if="columns.includes('Price')">{{r.prices[market]?money(r.prices[market].sale??r.prices[market].price):'—'}}</td><td v-if="columns.includes('Stock')||page==='Inventory'"><input class="stock" v-if="page==='Inventory'" type="number" min="0" :value="stock[r.sku]??r.prices[market].stock" @input="stock[r.sku]=($event.target as HTMLInputElement).valueAsNumber"><span v-else>{{r.prices[market]?.stock??'—'}}</span></td><td v-if="columns.includes('Category')">{{r.category}}</td><td><button @click="edit(r,true)">{{L('Add variant')}}</button></td></tr></tbody></table></div>
<div v-if="!visible.length" class="empty"><Package/><h2>{{L(rows.length?'No matching SKUs':'Your catalogue is empty')}}</h2><button @click="edit()">{{L('Add product')}}</button></div>
<div class="bar"><p>{{filtered.length}} {{isAr?'منتج · صفحة':'SKUs · Page'}} {{pageNo+1}}</p><div class="row"><button :disabled="!pageNo" @click="pageNo--">{{L('Previous')}}</button><button :disabled="filtered.length<=(pageNo+1)*size" @click="pageNo++">{{L('Next')}}</button></div></div></div>
<div class="box row" v-if="page==='Products'"><button @click="backup(false)"><Download/> {{L('JSON backup')}}</button><button @click="backup(true)">{{L('Export CSV')}}</button><UiSelect v-model="mode" :items="['Merge','Replace'].map(value=>({value,label:L(value)}))"/><button id="importBtn" @click="file.click()">{{L('Import JSON')}}</button><input ref="file" type="file" accept=".json" hidden @change="restore"></div></template>
<section class="box" v-else-if="page==='Collections'">
<template v-if="editing"><label>{{L('Name')}}<input maxlength="70" v-model="groupName"></label><input v-model="query" :placeholder="L('Filter products')"><label class="check" v-for="r in filtered"><input type="checkbox" :value="r.sku" v-model="members">{{r.title}} · {{r.sku}}</label><div class="row"><button class="primary" @click="saveGroup()">{{L('Save collection')}}</button><button v-if="group" class="danger" @click="saveGroup(true)">{{L('Remove collection')}}</button></div></template>
<template v-else><button @click="groupEdit()" :disabled="!rows.length"><Plus/> {{L('Create collection')}}</button><p v-if="!rows.length">{{L('Add products to start a collection.')}}</p><button class="line" v-for="n in collections" @click="groupEdit(n)">{{n}}<b>{{rows.filter(r=>r.collections?.includes(n)).length}} {{isAr?'منتج':'SKUs'}}</b><ChevronRight/></button></template></section>
<MediaPicker v-else-if="page==='Media'" ref="mediaPage" inline v-bind="mediaProps" @connect="driveConnect" @upload="sendImages" @clear="error=''" @retry="processQueue([$event])"  @remove="removeMedia" @rename="renameMedia"/>
<template v-else-if="page==='Markets'"><Exchange :cfg="config" :api="api" :ar="isAr"/><section class="box"><h2>{{L('Cash on delivery')}}</h2><p>{{L('Enable only where you can deliver. Set your fee per order. A zero fee means free delivery. Save contact and policy links in Settings first.')}}</p><div v-for="m in config.activeMarkets" class="bar"><label class="check"><input type="checkbox" :checked="Object.hasOwn(config.shipping,m)" @change="Object.hasOwn(config.shipping,m)?delete config.shipping[m]:config.shipping[m]=0">{{L(countries[m])}}</label><label v-if="Object.hasOwn(config.shipping,m)">{{isAr?'التوصيل':'Delivery'}} · {{markets[m]}}<input type="number" min="0" step="any" v-model.number="config.shipping[m]"></label><span class="chip" v-else>{{L('Browse only')}}</span></div></section></template>
<OrderDesk v-else-if="page==='Orders'||page==='Customers'" :key="page" :page="page" :ar="isAr" :api="api" :l="L" :money="money" :initial="focused" @changed="designDirty=$event" @refresh="go(page)"/>
<section v-else-if="page==='Analytics'" class="stack">
<div class="box"><h2>{{isAr?'تحليل الطلبات':'Order analytics'}}</h2><p>{{isAr?'كل الفترات حسب السوق وحالة الطلب. القيم تشمل الشحن والخصومات.':'All time by market and status. Order values include shipping and discounts.'}}</p></div>
<div class="split"><section class="box" v-for="m in codes"><small>{{L(countries[m])}}</small><h2>{{money(totals.find(x=>x.market===m&&x.status==='Delivered')?.amount||0,m)}}</h2><p>{{isAr?'قيمة الطلبات المسلّمة':'Delivered order value'}}</p>
<div class="line" v-for="x in totals.filter(x=>x.market===m)"><span>{{L(x.status)}} · {{x.n}}</span><b>{{money(x.amount,m)}}</b></div></section></div>
</section>
<section v-else-if="page==='Discounts'" class="box">
<details style="margin-bottom:20px"><summary style="cursor:pointer">{{isAr?'تقرير استخدام القسائم':'Discount performance'}} · {{coupons.length}}</summary>
<p>{{isAr?'باستثناء الطلبات الملغاة والمرتجعة':'All time, excluding cancellations and returns'}}</p>
<div class="scroll"><table><thead><tr><th>{{L('Code')}}</th><th>{{L('Orders')}}</th><th>{{L('Discount')}}</th><th>{{isAr?'قيمة الطلبات':'Order value'}}</th></tr></thead>
<tbody><tr v-for="c in coupons"><td>{{c.code}}</td><td>{{c.uses}}</td><td>{{money(c.discount,c.market)}}</td><td>{{money(c.value,c.market)}}</td></tr></tbody></table></div></details><button @click="config.deals.push({code:'',market,type:'Percent',min:0,value:10,expiry:'',enabled:true})"><Plus/> {{L('New discount')}}</button><p>{{L('One code per checkout. Expiry is inclusive through midnight UTC.')}}</p>
<div class="deal" v-for="(d,j) in config.deals"><label>{{L('Code')}}<input maxlength="32" v-model.trim="d.code"></label><label>{{L('Market')}}<UiSelect v-model="d.market" :items="codes.filter(c=>config.activeMarkets.includes(c)||c===d.market)"/></label><label>{{L('Type')}}<UiSelect v-model="d.type" :items="['Percent','Fixed','Shipping'].map(value=>({value,label:L(value)}))"/></label><label>{{L('Value')}}<input type="number" min="0" :disabled="d.type==='Shipping'" v-model.number="d.value"></label><label>{{L('Min. subtotal')}}<input type="number" min="0" v-model.number="d.min"></label><label>{{L('Expires')}}<input type="date" v-model="d.expiry"></label><label class="check"><input type="checkbox" v-model="d.enabled">{{L('Active')}}</label><button class="danger" @click="removeDiscount(j)"><Trash2/> {{L('Remove')}}</button></div></section>
<TabsRoot v-else-if="page==='Settings'" v-model="settingsTab" orientation="vertical" class="settingsShell" :dir="isAr?'rtl':'ltr'" activation-mode="manual">
<TabsList class="settingsSide" aria-label="Settings"><TabsTrigger v-for="(label,i) in settingsTabs" :value="label" :key="label"><component :is="[Store,Users,Workflow,Globe,Boxes,Settings,Layers][i]"/>{{isAr?['هوية المتجر','خدمة العملاء','القنوات','التواصل الاجتماعي','خلاصات المخزون','البنية التحتية','دليل الإعداد'][i]:label}}</TabsTrigger></TabsList>
<TabsContent class="settingsPanel" :value="settingsTabs[0]"><section class="box"><h2>{{L('Store identity')}}</h2><label>{{L('Store name')}}<input v-model.trim="config.name"></label><label>{{L('Default market')}}<UiSelect v-model="config.defaultMarket" :items="config.activeMarkets.map(value=>({value,label:L(countries[value])}))"/></label><ImageField v-model="config.logo" :label="isAr?'الشعار':'Horizontal logo'"/><ImageField v-model="config.mark" :label="isAr?'الأيقونة':'Icon'"/><label>{{L('Brand colour')}}<input type="color" v-model="config.accent"></label><label>{{L('Homepage title')}}<input v-model="config.headline"></label><label>{{L('Arabic title')}}<input dir="rtl" v-model="config.arabicHeadline"></label></section></TabsContent>
<TabsContent class="settingsPanel" :value="settingsTabs[1]"><section class="box"><h2>{{L('Customer care')}}</h2><label>{{L('Contact email')}}<input type="email" v-model="config.email"></label><label v-for="k in ['privacy','shippingPolicy','returns']">{{L(k)}} URL<input type="url" placeholder="https://" v-model.trim="config[k]"></label><p>{{L('These links appear in the storefront footer. Keep checkout closed until delivery terms and customer data practices are ready.')}}</p></section></TabsContent>
<TabsContent class="settingsPanel" :value="settingsTabs[2]"><section class="box"><h2>Google Drive</h2><label>{{L('Web OAuth client ID')}}<input v-model.trim="config.driveClient" placeholder="…apps.googleusercontent.com"></label><p>{{L('Enable Drive API and register this JavaScript origin in Google Cloud. Use a client ID only, never a secret.')}}</p><code>{{origin}}</code><button :disabled="demo" @click="driveConnect">{{L(drive?'Connected for this session':'Connect Google Drive')}}</button></section></TabsContent>
<TabsContent class="settingsPanel" :value="settingsTabs[3]"><section class="box"><h2>{{L('Social profiles')}}</h2><label v-for="k in ['facebook','instagram','tiktok','youtube']">{{L(k)}}<input v-model.trim="config[k]" type="url" placeholder="https://"></label></section></TabsContent>
<TabsContent class="settingsPanel" :value="settingsTabs[4]"><section class="box"><h2>{{isAr?'ملفات المخزون':'Inventory feeds'}} · {{market}}</h2><p>{{L('Register a URL in the corresponding catalogue manager. Feeds include public products only. This does not authorize an ads account.')}}</p><template v-for="k in ['meta','google','tiktok']"><label>{{L(k)}}<input readonly :value="feed(k)" @focus="($event.target as HTMLInputElement).select()"></label><a v-if="!demo" :href="feed(k)">{{L('Download CSV ↗')}}</a></template></section></TabsContent>
<TabsContent class="settingsPanel" :value="settingsTabs[5]"><section class="box"><h2>{{L('Infrastructure')}}</h2><p>{{L('Database · Neon PostgreSQL')}}</p><p>{{isAr?'الاستضافة':'Hosting'}} · {{origin}}</p><p>{{L('Use the project setup command to provision a separate deployment. Credentials stay on the server.')}}</p></section></TabsContent>
<TabsContent class="settingsPanel" :value="settingsTabs[6]"><Guide :ar="isAr" :origin="origin"/></TabsContent>
</TabsRoot>
</fieldset></main></div></template>
