<script setup lang="ts">
import {LayoutDashboard,Package,Layers,Boxes,Image,Globe,ShoppingBag,TicketPercent,Users,Settings,Workflow,LogOut,Search,Plus,Menu,ExternalLink,ChevronRight,Download,Upload,Check,Trash2,RefreshCw,Store,ArrowLeft,Copy,PanelLeft} from '@lucide/vue'
import {markets,digits,validate} from '../../shared.mjs'
import {settings,stages} from '../../commerce.mjs'
const nav={Home:LayoutDashboard,Orders:ShoppingBag,Products:Package,Collections:Layers,Inventory:Boxes,Customers:Users,Discounts:TicketPercent,Media:Image,Markets:Globe,Channels:Workflow,Settings}
const codes=Object.keys(markets),countries={AE:'United Arab Emirates',SA:'Saudi Arabia',QA:'Qatar',KW:'Kuwait',BH:'Bahrain',OM:'Oman'}
const txt=ref(''),auth=ref(''),logged=ref(false),busy=ref(false),error=ref(''),notice=ref(''),menu=ref(false),page=ref('Home'),market=ref('AE'),query=ref(''),filter=ref(''),selected=ref<string[]>([]),rows=ref<any[]>([]),config=ref<any>(settings()),orders=ref<any[]>([]),rev=ref(0),draft=ref<any>(null),idx=ref(-1),images=ref(''),tags=ref(''),group=ref(''),groupName=ref(''),members=ref<string[]>([]),stock=ref<any>({}),file=ref(),mode=ref('Merge'),summary=ref(''),editing=ref(false),offset=ref(0),bulk=ref('Draft'),focused=ref<any>(null),pageNo=ref(0),drive=ref<any>(null),upload=ref(),signal=ref(''),mediaTarget=ref(0)
const origin=location.origin,copy=(x:any)=>JSON.parse(JSON.stringify(x)),uniq=(a:any[])=>[...new Set(a.filter(Boolean))],lower=(s:any)=>String(s||'').toLowerCase()
let initial='',initialConfig='',timer:any
function flash(s:string){notice.value=s;clearTimeout(timer);timer=setTimeout(()=>notice.value='',3500)}
function warn(e:any){error.value=e.message||String(e)}
async function api(path:string,data?:any,method='POST'){
 const r=await fetch('/api/'+path,{method:data?method:'GET',headers:{Authorization:'Bearer '+auth.value,'Content-Type':'application/json'},body:data?JSON.stringify(data):undefined})
 const a=await r.json().catch(()=>({}));if(!r.ok)throw Error(a.error||(r.status===401?'Check your admin key.':r.status===409?'Changes found. Refresh before saving.':'Request failed. Check your connection.'));return a
}
async function task(fn:Function){if(busy.value)return;busy.value=true;error.value='';try{await fn()}catch(e){warn(e)}finally{busy.value=false}}
async function load(){
 const [d,o]=await Promise.all([api('catalog'),api('orders?offset='+offset.value)])
 rows.value=d.rows;rev.value=d.rev;config.value=settings(d.config);initialConfig=JSON.stringify(config.value);orders.value=o;stock.value={};focused.value=null;selected.value=[]
}
function lock(){if(clean())location.reload()}
function login(){task(async()=>{auth.value=txt.value.trim();await load();txt.value='';logged.value=true;market.value=config.value.defaultMarket;open('Home')})}
const active=computed(()=>rows.value.filter(r=>r.status==='Active'&&r.prices[market.value])),units=computed(()=>active.value.reduce((s,r)=>s+r.prices[market.value].stock,0)),low=computed(()=>active.value.filter(x=>x.prices[market.value].stock<=5)),collections=computed(()=>uniq(rows.value.flatMap(r=>r.collections||[])).sort()),gallery=computed(()=>uniq(rows.value.flatMap(r=>[r.image,...r.gallery||[]]))),pending=computed(()=>orders.value.filter(o=>o.status==='Pending'))
const filtered=computed(()=>rows.value.filter(r=>(!filter.value||filter.value===r.status)&&lower([r.title,r.sku,r.arabic,r.brand,r.category,r.variant,...r.collections||[]].join(' ')).includes(lower(query.value))&&(page.value!=='Inventory'||r.prices[market.value])))
const visible=computed(()=>filtered.value.slice(pageNo.value*25,pageNo.value*25+25))
const customers=computed(()=>{let map=new Map();for(let o of orders.value){let b=o.details.buyer,k=lower(b.email);if(!map.has(k))map.set(k,{...b,count:0});map.get(k).count++}return [...map.values()]})
const displayOrders=computed(()=>orders.value.filter(o=>(!filter.value||filter.value===o.status)&&lower(JSON.stringify(o)).includes(lower(query.value))))
const dirty=computed(()=>JSON.stringify(config.value)!==initialConfig||Object.keys(stock.value).length>0||editing.value||draft.value&&initial!==JSON.stringify([draft.value,images.value,tags.value]))
function clean(){return !busy.value&&(!dirty.value||confirm('Discard unsaved changes?'))}
window.onbeforeunload=e=>{if(logged.value&&dirty.value){e.preventDefault();e.returnValue=true}}
function open(p:string){
 page.value=p;menu.value=false;query.value='';filter.value='';draft.value=null;focused.value=null;editing.value=false;selected.value=[];stock.value={};pageNo.value=0;error.value='';scrollTo(0,0)
}
function go(p:string){if(!clean())return;config.value=JSON.parse(initialConfig);open(p);if(['Orders','Customers','Home'].includes(p)){offset.value=0;task(load)}}
function refresh(){if(clean()){open(page.value);task(load)}}
function changeMarket(e:any){if(!clean()){e.target.value=market.value;return}market.value=e.target.value;config.value=JSON.parse(initialConfig);open(page.value)}
function write(next:any[],to='Products',conf=config.value){task(async()=>{
 validate(next);const checked=settings(conf)
 const d=await api('catalog',{rev:rev.value,rows:next,config:checked},'PUT')
 rev.value=d.rev;rows.value=next;config.value=checked;initialConfig=JSON.stringify(checked);open(to);flash('Saved to Neon')
})}
function money(v:number,m=market.value){return markets[m]+' '+Number(v).toFixed(digits(m))}
function thumb(u:string){let id=u?.match(/^https:\/\/drive\.google\.com\/file\/d\/([\w-]+)/);return id?'https://drive.google.com/thumbnail?id='+id[1]+'&sz=w600':u}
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
async function restore(e:any){try{const f=e.target.files[0];if(!f)return;const data=JSON.parse(await f.text());validate(data.rows);if(confirm(mode.value+' · '+data.rows.length+' SKUs?'))write(mode.value==='Merge'?[...rows.value,...data.rows]:data.rows)}catch(e){warn(e)}finally{e.target.value=''}}
function orderPage(delta:number){task(async()=>{let off=offset.value+delta;orders.value=await api('orders?offset='+off);offset.value=off;focused.value=null})}
function transition(status:string){if(confirm('Change to '+status+'?'+(['Cancelled','Returned'].includes(status)?' Stock will be restored.':'')))task(async()=>{await api('orders',{id:focused.value.id,status});await load();flash('Order updated')})}
function saveSettings(){write(rows.value,page.value)}
function driveConnect(){
 if(!config.value.driveClient)return warn('Save your Google OAuth client ID in Channels.')
 const start=()=>{try{(window as any).google.accounts.oauth2.initTokenClient({client_id:config.value.driveClient,scope:'https://www.googleapis.com/auth/drive.file',callback:(r:any)=>{if(r.error)return warn('Drive authorization failed');drive.value=r.access_token;flash('Drive connected for this session')},error_callback:()=>warn('Google authorization was closed or blocked')}).requestAccessToken()}catch(e){warn(e)}}
 if((window as any).google)return start()
 const script=document.createElement('script');script.src='https://accounts.google.com/gsi/client';script.onload=start;script.onerror=()=>warn('Google could not load');document.head.append(script)
}
async function sendImage(e:any){
 const f=e.target.files[0];e.target.value='';if(!f)return
 if(!['image/jpeg','image/png','image/webp'].includes(f.type)||f.size>5000000)return warn('Choose JPG, PNG or WebP under 5 MB.')
 if(!confirm('Upload this image to your Drive and allow anyone with its link to view it?'))return
 task(async()=>{
 const boundary='icm'+crypto.randomUUID(),headers={Authorization:'Bearer '+drive.value}
 const body=new Blob(['--'+boundary+'\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n',JSON.stringify({name:f.name}),'\r\n--'+boundary+'\r\nContent-Type: '+f.type+'\r\n\r\n',f,'\r\n--'+boundary+'--'])
 const r=await fetch('https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart&fields=id',{method:'POST',headers:{...headers,'Content-Type':'multipart/related; boundary='+boundary},body})
 if(!r.ok){drive.value=null;throw Error('Upload failed. Reconnect Google Drive.')}
 const {id}=await r.json()
 const a=await fetch('https://www.googleapis.com/drive/v3/files/'+id+'/permissions',{method:'POST',headers:{...headers,'Content-Type':'application/json'},body:JSON.stringify({role:'reader',type:'anyone',allowFileDiscovery:false})})
 if(!a.ok)throw Error('File uploaded privately. Drive did not allow public viewing.')
 const u='https://drive.google.com/file/d/'+id+'/view'
 if(!draft.value.image)draft.value.image=u;else images.value=[...pics.value,u].join('\n')
 flash('Image uploaded. Save the product to keep the link.')
 })
}
const feed=(channel:string)=>origin+'/feeds/'+channel+'.csv?market='+market.value
</script>
<template>
<div v-if="!logged" class="welcome"><form class="login box" @submit.prevent="login"><div class="badge"><Store/></div><small>Commerce workspace</small><h1>Store admin</h1><p>Sign in to manage your catalogue, orders and channels.</p><label>Admin key<input v-model="txt" required type="password" autocomplete="current-password" placeholder="Enter your private key"></label><div v-if="error" class="error">{{error}}</div><button class="primary" :disabled="busy">{{busy?'Connecting…':'Unlock workspace'}} <ChevronRight/></button><a href="/">View storefront ↗</a></form></div>
<div v-else class="shell">
<header><button class="mobile" @click="menu=!menu"><Menu/></button><strong class="brand"><Store/> {{config.name}}</strong><div class="search"><Search/><input v-model="summary" placeholder="Search products by name or SKU" @keyup.enter="go('Products');query=summary;summary=''" /></div><a href="/" target="_blank" rel="noopener">View store <ExternalLink/></a><button title="Refresh data" @click="refresh"><RefreshCw/></button><button title="Lock" @click="lock()" id="lock"><LogOut/></button></header>
<aside :class="{show:menu}"><nav><button v-for="(icon,k) in nav" :key="k" @click="go(String(k))" :class="{current:k===page}"><component :is="icon"/>{{k}}<span v-if="k==='Orders'&&pending.length" class="chip">{{pending.length}}</span></button></nav><div class="note"><b>● Neon connected</b><p>Catalogue revision {{rev}}</p></div></aside>
<main>
<div class="bar"><h1><button v-if="draft||focused||editing" @click="go(page)"><ArrowLeft/></button>{{draft?(idx<0?'Add product':'Edit product'):focused?'Order details':page==='Home'?'Store overview':page}}</h1>
<div class="actions"><select :value="market" aria-label="Market" @change="changeMarket"><option v-for="m in codes" :value="m">{{m}} · {{markets[m]}}</option></select>
<button v-if="['Products','Home'].includes(page)&&!draft" class="primary" @click="edit()"><Plus/> Add product</button>
<button v-if="draft" class="primary" form="editor" :disabled="busy"><Check/> Save product</button>
<button v-if="['Settings','Markets','Channels','Discounts'].includes(page)" class="primary" :disabled="busy" @click="saveSettings">Save changes</button></div></div>
<div v-if="error" class="error" role="alert">{{error}} <button @click="error=''">×</button></div>
<div v-if="notice" class="notice">{{notice}}</div>
<fieldset :disabled="busy">
<template v-if="page==='Home'">
<div class="stats"><button v-for="x in [['Active SKUs',active.length,'Products'],['Available units',units,'Inventory'],['Low or sold out',low.length,'Inventory'],['Pending orders',pending.length,'Orders']]" @click="go(String(x[2]))"><span>{{x[0]}} <ChevronRight/></span><strong>{{x[1]}}</strong></button></div>
<div class="split">
<div class="stack"><div class="hero"><small>{{countries[market]}} · {{markets[market]}}</small><h2>{{active.length?'Your catalogue is live':'Prepare your catalogue'}}</h2><p>{{active.length?'Manage prices, variants and stock for this market.':'Add your first product, choose a market and set its status to Active.'}}</p><button @click="go('Products')">Manage products <ChevronRight/></button></div>
<div class="box"><div class="bar"><h2>Stock by market</h2><button @click="go('Markets')">Manage</button></div><div class="region" v-for="m in codes"><span>{{countries[m]}}</span><div class="meter"><i :style="{width:(rows.filter(r=>r.status==='Active'&&r.prices[m]).length/Math.max(1,rows.length)*100)+'%'}"></i></div><b>{{rows.filter(r=>r.status==='Active'&&r.prices[m]).length}} SKUs</b></div></div></div>
<div class="stack"><div class="box"><h2>Store setup</h2><button class="line" v-for="x in [['Brand & policies',config.email,'Settings'],['Product catalogue',rows.length,'Products'],['Google Drive client',config.driveClient,'Channels'],['COD shipping',Object.keys(config.shipping).length,'Markets']]" @click="go(String(x[2]))"><span :class="x[1]?'done':'circle'">{{x[1]?'✓':'○'}}</span>{{x[0]}} <ChevronRight/></button></div>
<div class="box"><h2>Needs restocking</h2><p v-if="!low.length">No products below six units.</p><button class="line" v-for="r in low.slice(0,6)" @click="edit(r)">{{r.sku}} <b>{{r.prices[market].stock}} left</b></button></div>
<div class="box"><h2>Recent orders</h2><p v-if="!orders.length">Orders will appear here after checkout opens.</p><button class="line" v-for="o in orders.slice(0,5)" @click="open('Orders');focused=o">{{o.id.slice(0,8)}} <b>{{o.status}}</b></button><p>Order counts cover the latest 100 orders.</p></div></div></div>
</template>
<form v-else-if="draft" class="split" id="editor" @submit.prevent="submit">
<div class="stack">
<section class="box"><h2>Product information</h2><label>Title<input v-model.trim="draft.title" required maxlength="180"></label><label>Arabic title<input dir="rtl" v-model="draft.arabic"></label><label>Description<textarea v-model="draft.description"/></label><label>Arabic description<textarea dir="rtl" v-model="draft.arDescription"/></label></section>
<section class="box"><div class="bar"><h2>Media</h2><button v-if="!drive" type="button" @click="driveConnect">Connect Drive</button><button type="button" v-else :disabled="pics.length>=7" @click="upload.click()"><Upload/> Upload</button></div><input ref="upload" hidden type="file" accept="image/png,image/jpeg,image/webp" @change="sendImage"><label>Cover image · HTTPS or Drive link<input type="url" v-model.trim="draft.image"></label><label>Gallery · one link per line, up to seven<textarea v-model="images"/></label><div class="row"><img v-if="draft.image.startsWith('https://')" :src="thumb(draft.image)" class="preview"><button type="button" v-for="(u,j) in pics" @click="setCover(j)"><img v-if="u.startsWith('https://')" :src="thumb(u)" class="preview">Use as cover</button></div></section>
<section class="box"><h2>Prices & inventory</h2><p>Unchecking a market removes its price and stock after saving.</p><div class="market" v-for="m in codes"><label class="check"><input type="checkbox" :checked="!!draft.prices[m]" @change="draft.prices[m]?delete draft.prices[m]:draft.prices[m]={price:'',sale:null,stock:0}">{{markets[m]}}</label><template v-if="draft.prices[m]"><label>Price<input required type="number" min="0" :step="digits(m)===2?'0.01':'0.001'" v-model.number="draft.prices[m].price"></label><label>Sale<input type="number" min="0" step="any" v-model.number="draft.prices[m].sale"></label><label>Stock<input required type="number" min="0" v-model.number="draft.prices[m].stock"></label></template></div></section>
<section class="box"><h2>Search engine listing</h2><label>Page title<input maxlength="70" v-model="draft.seoTitle"></label><label>Meta description<textarea maxlength="180" v-model="draft.seoDescription"/></label></section></div>
<div class="stack"><section class="box"><h2>Publishing</h2><label>Status<select v-model="draft.status"><option>Draft</option><option>Active</option><option>Archived</option></select></label><p>Active products are public in their selected markets.</p><label class="check"><input type="checkbox" v-model="draft.featured"> Feature on homepage</label></section>
<section class="box"><h2>Organization</h2><label>SKU<input v-model.trim="draft.sku" required></label><label>Category<input list="categories" required v-model.trim="draft.category"></label><datalist id="categories"><option v-for="c in uniq(rows.map(r=>r.category))">{{c}}</option></datalist><label>Brand<input v-model="draft.brand"></label><label>Collections · comma separated<input v-model="tags" list="sets"></label><datalist id="sets"><option v-for="n in collections">{{n}}</option></datalist><label>Variant group<input v-model="draft.family" placeholder="Defaults to SKU"></label><label>Variant<input v-model="draft.variant" placeholder="Black / Large"></label><button v-if="idx>=0" type="button" @click="edit(rows[idx],true)"><Copy/> Add variant</button></section>
<button class="primary">Save product</button><button v-if="idx>=0" class="danger" type="button" @click="remove"><Trash2/> Delete SKU</button></div></form>
<template v-else-if="page==='Products'||page==='Inventory'">
<div class="box"><div class="bar"><div class="tabs"><button v-for="s in ['','Active','Draft','Archived']" :class="{chosen:filter===s}" @click="filter=s;pageNo=0">{{s||'All'}}</button></div><input class="find" type="search" v-model="query" placeholder="Search catalogue" @input="pageNo=0"></div>
<div v-if="page==='Inventory'" class="bar"><p>{{Object.keys(stock).length}} edits · {{countries[market]}}</p><button class="primary" @click="saveStock" :disabled="!Object.keys(stock).length">Save stock</button></div>
<div v-else-if="selected.length" class="row"><b>{{selected.length}} selected</b><select v-model="bulk"><option>Draft</option><option>Active</option><option>Archived</option></select><button @click="applyBulk">Apply status</button><button @click="selected=[]">Clear</button></div>
<div class="scroll"><table><thead><tr><th v-if="page==='Products'"><input type="checkbox" :checked="!!visible.length&&visible.every(r=>selected.includes(r.sku))" @change="selectAll"></th><th>Product / SKU</th><th>Status</th><th>Price</th><th>Stock</th><th>Category</th><th></th></tr></thead><tbody><tr v-for="r in visible" :key="r.sku"><td v-if="page==='Products'"><input type="checkbox" v-model="selected" :value="r.sku"></td><td><button class="plain" @click="edit(r)"><img v-if="r.image" :src="thumb(r.image)"><span>{{r.title}}<p>{{r.sku}} · {{r.variant}}</p></span></button></td><td><span :class="['chip',r.status]">{{r.status}}</span></td><td>{{r.prices[market]?money(r.prices[market].sale??r.prices[market].price):'—'}}</td><td><input class="stock" v-if="page==='Inventory'" type="number" min="0" :value="stock[r.sku]??r.prices[market].stock" @input="stock[r.sku]=($event.target as HTMLInputElement).valueAsNumber"><span v-else>{{r.prices[market]?.stock??'—'}}</span></td><td>{{r.category}}</td><td><button @click="edit(r,true)">Add variant</button></td></tr></tbody></table></div>
<div v-if="!visible.length" class="empty"><Package/><h2>{{rows.length?'No matching SKUs':'Your catalogue is empty'}}</h2><button @click="edit()">Add product</button></div>
<div class="bar"><p>{{filtered.length}} SKUs · Page {{pageNo+1}}</p><div class="row"><button :disabled="!pageNo" @click="pageNo--">Previous</button><button :disabled="filtered.length<=(pageNo+1)*25" @click="pageNo++">Next</button></div></div></div>
<div class="box row" v-if="page==='Products'"><button @click="backup(false)"><Download/> JSON backup</button><button @click="backup(true)">Export CSV</button><select v-model="mode"><option>Merge</option><option>Replace</option></select><button @click="file.click()">Import JSON</button><input ref="file" type="file" accept=".json" hidden @change="restore"></div></template>
<section class="box" v-else-if="page==='Collections'">
<template v-if="editing"><label>Name<input maxlength="70" v-model="groupName"></label><input v-model="query" placeholder="Filter products"><label class="check" v-for="r in filtered"><input type="checkbox" :value="r.sku" v-model="members">{{r.title}} · {{r.sku}}</label><div class="row"><button class="primary" @click="saveGroup()">Save collection</button><button v-if="group" class="danger" @click="saveGroup(true)">Remove collection</button></div></template>
<template v-else><button @click="groupEdit()" :disabled="!rows.length"><Plus/> Create collection</button><p v-if="!rows.length">Add products to start a collection.</p><button class="line" v-for="n in collections" @click="groupEdit(n)">{{n}}<b>{{rows.filter(r=>r.collections?.includes(n)).length}} SKUs</b><ChevronRight/></button></template></section>
<section v-else-if="page==='Media'" class="box"><div class="bar"><h2>{{gallery.length}} image links</h2><button @click="driveConnect">{{drive?'Reconnect Drive':'Connect Drive'}}</button></div><p>Upload from the product editor. Only images you approve are shared publicly.</p><div class="gallery"><div v-for="u in gallery"><a :href="u" target="_blank" rel="noreferrer"><img :src="thumb(u)" alt="Open original"></a><button v-for="r in rows.filter(x=>x.image===u||x.gallery?.includes(u))" @click="edit(r)">{{r.sku}}</button></div></div></section>
<section v-else-if="page==='Markets'" class="box"><h2>Cash on delivery</h2><p>Enable only where you can deliver. Set your fee per order. A zero fee means free delivery. Save contact and policy links in Settings first.</p><div v-for="m in codes" class="bar"><label class="check"><input type="checkbox" :checked="Object.hasOwn(config.shipping,m)" @change="Object.hasOwn(config.shipping,m)?delete config.shipping[m]:config.shipping[m]=0">{{countries[m]}}</label><label v-if="Object.hasOwn(config.shipping,m)">Delivery · {{markets[m]}}<input type="number" min="0" step="any" v-model.number="config.shipping[m]"></label><span class="chip" v-else>Browse only</span></div></section>
<template v-else-if="page==='Orders'||page==='Customers'">
<div v-if="focused" class="split"><section class="box"><small>{{focused.status}}</small><h2>#{{focused.id.slice(0,8)}}</h2><p>{{new Date(focused.created_at).toLocaleString()}}</p><div class="line" v-for="l in focused.details.lines">{{l.title}} · {{l.sku}} × {{l.n}}<b>{{money(l.n*l.price,focused.details.market)}}</b></div><p>Shipping {{focused.details.shipping}} · Discount {{focused.details.discount}} {{focused.details.code}}</p><h2>COD · {{money(focused.details.total,focused.details.market)}}</h2><div class="row"><button v-for="s in stages[focused.status]" @click="transition(s)">{{s}}</button></div></section><section class="box"><h2>Delivery details</h2><p v-for="(v,k) in focused.details.buyer">{{k}} · {{v}}</p><strong>{{countries[focused.details.market]}}</strong></section></div>
<div v-else class="box"><div class="bar"><input v-model="query" class="find" placeholder="Search this page"><select v-if="page==='Orders'" v-model="filter"><option value="">All statuses</option><option v-for="s in Object.keys(stages)">{{s}}</option></select></div>
<p>Based on orders {{offset+1}}–{{offset+100}}. Newest first.</p><p class="empty" v-if="!orders.length">No orders on this page.</p>
<template v-if="page==='Orders'"><button class="line" v-for="o in displayOrders" @click="focused=o">#{{o.id.slice(0,8)}} · {{o.details.buyer.name}} <span class="chip">{{o.status}}</span><b>{{money(o.details.total,o.details.market)}}</b></button></template>
<template v-else><div class="line" v-for="c in customers.filter(x=>lower(JSON.stringify(x)).includes(lower(query)))">{{c.name}} · {{c.email}} · {{c.phone}}<b>{{c.count}} orders</b></div></template>
<div class="row"><button :disabled="!offset" @click="orderPage(-100)">Previous</button><button :disabled="orders.length<100" @click="orderPage(100)">Next</button></div></div></template>
<section v-else-if="page==='Discounts'" class="box"><button @click="config.deals.push({code:'',market,type:'Percent',min:0,value:10,expiry:'',enabled:true})"><Plus/> New discount</button><p>One code per checkout. Expiry is inclusive through midnight UTC.</p>
<div class="deal" v-for="(d,j) in config.deals"><label>Code<input v-model.trim="d.code"></label><label>Market<select v-model="d.market"><option v-for="m in codes">{{m}}</option></select></label><label>Type<select v-model="d.type"><option>Percent</option><option>Fixed</option><option>Shipping</option></select></label><label>Value<input type="number" min="0" :disabled="d.type==='Shipping'" v-model.number="d.value"></label><label>Min. subtotal<input type="number" min="0" v-model.number="d.min"></label><label>Expires<input type="date" v-model="d.expiry"></label><label class="check"><input type="checkbox" v-model="d.enabled">Active</label><button class="danger" @click="config.deals.splice(j,1)"><Trash2/> Remove</button></div></section>
<div v-else-if="page==='Channels'" class="split"><div class="stack"><section class="box"><h2>Google Drive</h2><label>Web OAuth client ID<input v-model.trim="config.driveClient" placeholder="…apps.googleusercontent.com"></label><p>Enable Drive API and register this JavaScript origin in Google Cloud. Use a client ID only, never a secret.</p><code>{{origin}}</code><button @click="driveConnect">{{drive?'Connected for this session':'Connect Google Drive'}}</button></section>
<section class="box"><h2>Social profiles</h2><label v-for="k in ['facebook','instagram','tiktok','youtube']">{{k}}<input v-model.trim="config[k]" type="url" placeholder="https://"></label></section></div>
<div class="stack"><section class="box"><h2>Inventory feeds · {{market}}</h2><p>Register a URL in the corresponding catalogue manager. Feeds include public products only. This does not authorize an ads account.</p><template v-for="k in ['meta','google','tiktok']"><label>{{k}}<input readonly :value="feed(k)" @focus="($event.target as HTMLInputElement).select()"></label><a :href="feed(k)">Download CSV ↗</a></template></section><section class="box"><h2>Infrastructure</h2><p>Database · Neon PostgreSQL</p><p>Hosting · {{origin}}</p><p>Use the project setup command to provision a separate deployment. Credentials stay on the server.</p></section></div></div>
<div v-else-if="page==='Settings'" class="split"><section class="box"><h2>Store identity</h2><label>Store name<input v-model.trim="config.name"></label><label>Default market<select v-model="config.defaultMarket"><option v-for="m in codes" :value="m">{{countries[m]}}</option></select></label><label>Horizontal logo URL<input type="url" v-model.trim="config.logo"></label><label>Icon URL<input type="url" v-model.trim="config.mark"></label><label>Brand colour<input type="color" v-model="config.accent"></label><label>Homepage title<input v-model="config.headline"></label><label>Arabic title<input dir="rtl" v-model="config.arabicHeadline"></label></section><section class="box"><h2>Customer care</h2><label>Contact email<input type="email" v-model="config.email"></label><label v-for="k in ['privacy','shippingPolicy','returns']">{{k}} URL<input type="url" placeholder="https://" v-model.trim="config[k]"></label><p>These links appear in the storefront footer. Keep checkout closed until delivery terms and customer data practices are ready.</p></section></div>
</fieldset></main></div></template>
