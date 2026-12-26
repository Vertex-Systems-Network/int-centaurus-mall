<script setup lang="ts">
import {ArrowDown,ArrowUp,Copy,Eye,EyeOff,GripVertical,Monitor,Plus,Smartphone,Trash2,Undo2,Redo2,RotateCcw,Check,PanelsTopLeft} from '@lucide/vue'
import {design,defaults,section,sectionTypes,shelfSources} from '../../design.mjs'
import {storefront} from '../../live/catalog.mjs'
import {markets} from '../../shared.mjs'
import template from '../../live/shop.html?raw'
const props=defineProps<{config:any,rows:any[],market:string,ar:boolean}>()
const emit=defineEmits(['commit','changed'])
const tr=(en:string,ar:string)=>props.ar?ar:en
const clone=(v:any)=>JSON.parse(JSON.stringify(v))
const theme=ref<any>(design(props.config.themeDraft??props.config.theme))
const lang=ref(props.ar?1:0),tab=ref('Sections'),panel=ref(''),device=ref('Desktop'),kind=ref('Banner'),view=ref('/'),previewMarket=ref(props.market),frame=ref(''),error=ref(''),issue=ref(''),drag=ref(-1),title=ref(''),canvas=ref<HTMLElement>(),canvasWidth=ref(650)
const start=JSON.stringify(theme.value),history=ref([start]),cursor=ref(0)
const dirty=computed(()=>JSON.stringify(theme.value)!==start)
const published=computed(()=>JSON.stringify(design(props.config.theme))===JSON.stringify(theme.value))
const active=computed(()=>props.rows.filter(r=>r.status==='Active'&&r.prices[previewMarket.value]&&r.image&&(theme.value.features.showSold||r.prices[previewMarket.value].stock)))
const options=computed(()=>[...new Set(props.rows.flatMap(p=>p.collections||[]))].sort())
const categories=computed(()=>[...new Set(props.rows.map(p=>p.category))].sort())
const tabs=['Sections','Layout','Navigation','Pages','Product','Cart','Text']
const names:Record<string,string>={Sections:'الأقسام',Layout:'التصميم',Navigation:'القوائم',Pages:'الصفحات',Product:'المنتج',Cart:'السلة',Text:'النصوص',Hero:'الغلاف',Catalogue:'الكتالوج','Product shelf':'مجموعة منتجات',Collections:'المجموعات',Banner:'لافتة',FAQ:'الأسئلة',Markets:'الأسواق'}
const translate=(n:string)=>props.ar&&names[n]||n
const features:Record<string,string>={announcement:'Announcement bar',search:'Search field',sort:'Sort control',category:'Category filter',collections:'Collection filters',wishlist:'Wishlist',quickAdd:'Quick add to bag',brand:'Brand / category',showSold:'Include sold-out products',stock:'Quantity in stock',related:'Related items',showGallery:'Gallery thumbnails',footerLinks:'Social & policy links',showCode:'Coupon field',emptyMarkets:'Market cards before launch'}
const groups:Record<string,string[]>={Text:['announcement','homeTitle','homeMeta','emptyTitle','emptyText','markets','search','all','footer'],Product:['add','options','sold','related','back','closed','cod'],Cart:['bag','wishlist','emptyBag','checkout','browse','cartNote','orderNote','place','received']}
const labels:Record<string,string>={homeTitle:'Home SEO title',homeMeta:'Home meta description',emptyTitle:'Pre-launch headline',emptyText:'Pre-launch message',markets:'Market heading',all:'Category selector',closed:'Checkout closed',orderNote:'Before placing order',cartNote:'Bag note',place:'Submit order',received:'Confirmation heading',add:'Add to bag',sold:'Sold out',options:'View options',cod:'Cash on delivery',browse:'Continue browsing'}
const rowWidth=computed(()=>device.value==='Mobile'?390:1220)
const scale=computed(()=>Math.min(1,canvasWidth.value/rowWidth.value))
const width=computed(()=>rowWidth.value+'px')
let observer:ResizeObserver,timeout:any,recordTimer:any
function record(){const s=JSON.stringify(theme.value);if(s===history.value[cursor.value])return;history.value.splice(cursor.value+1);history.value.push(s);if(history.value.length>35)history.value.shift();cursor.value=history.value.length-1}
function undo(step:number){record();const n=cursor.value+step;if(n<0||n>=history.value.length)return;cursor.value=n;theme.value=JSON.parse(history.value[n]);panel.value=''}
function preview(){
 try{
 const themeData=design(theme.value)
 const u=new URL(view.value||'/',location.origin);u.searchParams.set('market',previewMarket.value);u.searchParams.set('lang',lang.value?'ar':'en')
 const rows=view.value==='/launch'?[]:props.rows
 const out=storefront(u,rows,template,{...props.config,theme:themeData},true)
 frame.value=out.body
 issue.value=out.status===404?tr('This item is unavailable in the selected market.','غير متوفر في هذا السوق'):''
 }catch(e:any){issue.value=e.message}
}
watch(theme,()=>{emit('changed',dirty.value);clearTimeout(recordTimer);recordTimer=setTimeout(record,500)},{deep:true})
watch([theme,view,lang,previewMarket],()=>{error.value='';clearTimeout(timeout);timeout=setTimeout(preview,260)},{deep:true})
onMounted(()=>{observer=new ResizeObserver(([e])=>canvasWidth.value=e.contentRect.width);observer.observe(canvas.value!);preview()})
onBeforeUnmount(()=>{observer?.disconnect();clearTimeout(timeout);clearTimeout(recordTimer);emit('changed',false)})
function select(name:string){tab.value=name;panel.value='';if(name==='Product'&&active.value.length)view.value='/products/'+active.value[0].sku;else if(name==='Pages'&&theme.value.pages.find((p:any)=>p.visible&&p.slug))view.value='/pages/'+theme.value.pages.find((p:any)=>p.visible&&p.slug).slug;else if(name==='Cart')view.value='/bag';else view.value='/'}
function move(list:any[],from:number,to:number){if(from<0||to<0||to>=list.length||from===to)return;list.splice(to,0,list.splice(from,1)[0]);panel.value='';drag.value=-1}
function toggle(k:string){panel.value=panel.value===k?'':k}
function add(){
 if(tab.value==='Sections'){theme.value.sections.push(section(kind.value));panel.value='s'+(theme.value.sections.length-1)}
 else if(tab.value==='Navigation'){theme.value.links.push({title:['',''],area:'Header',href:'',visible:true});panel.value='m'+(theme.value.links.length-1)}
 else{theme.value.pages.push({title:['',''],copy:['',''],area:'Footer',slug:'',image:'',visible:true});panel.value='m'+(theme.value.pages.length-1)}
}
const list=computed(()=>tab.value==='Navigation'?theme.value.links:theme.value.pages)
function act(action:string){
 try{
 if(action==='reset'){if(confirm('Reset this draft to the current live layout?'))theme.value=design(props.config.theme);return}
 if(action==='revert'){theme.value=design(props.config.previousTheme);preview();return}
 const d=design(theme.value,action==='publish')
 const cfg=clone(props.config)
 if(action==='publish'){
 if(!d.sections.some((s:any)=>s.visible))throw Error('Enable at least one section.')
 if(!confirm(tr('Publish this design for all markets?','نشر التصميم لجميع الأسواق؟')))return
 cfg.previousTheme=design(cfg.theme);cfg.theme=d;delete cfg.themeDraft
 }else cfg.themeDraft=d
 emit('commit',cfg,action)
 }catch(e:any){error.value=e.message}
}
</script>
<template>
<div class="studio">
<div class="studioBar">
<div class="row"><span class="chip" :class="{Active:published}">{{dirty?tr('Unsaved','غير محفوظ'):published?tr('Live','مباشر'):tr('Saved draft','مسودة محفوظة')}}</span>
<button :disabled="!cursor&&!dirty" title="Undo" @click="undo(-1)"><Undo2/></button><button title="Redo" :disabled="cursor>=history.length-1" @click="undo(1)"><Redo2/></button>
<button @click="act('reset')" title="Reset to published"><RotateCcw/>{{tr('Reset','إعادة')}}</button>
<button v-if="config.previousTheme" @click="act('revert')">{{tr('Load previous version','الإصدار السابق')}}</button></div>
<div class="row"><button @click="act('draft')">{{tr('Save draft','حفظ المسودة')}}</button><button class="primary" @click="act('publish')"><Check/>{{tr('Publish','نشر')}}</button></div></div>
<p v-if="error" class="error">{{error}}</p>
<div class="workbench">
<div class="controls box">
<div class="tabs"><button v-for="n in tabs" :class="{chosen:tab===n}" @click="select(n)">{{translate(n)}}</button></div>
<div class="row"><button v-for="(l,i) in ['EN','AR']" :class="{primary:lang===i}" @click="lang=i">{{l}}</button><p>{{tr('Editing language','لغة التحرير')}}</p></div>
<template v-if="tab==='Sections'">
<div class="row"><select v-model="kind" aria-label="Section type"><option v-for="k in sectionTypes" :value="k" :disabled="k==='Catalogue'&&theme.sections.some(s=>s.type===k)">{{translate(k)}}</option></select><button @click="add()" :disabled="kind==='Catalogue'&&theme.sections.some(s=>s.type===kind)"><Plus/>{{tr('Add','إضافة')}}</button></div>
<p>{{tr('Drag or use arrows to reorder. Product sections use your live catalogue.','اسحب أو استخدم الأسهم لترتيب الأقسام.')}}</p>
<div v-for="(s,i) in theme.sections" :key="i" class="entity" @dragover.prevent @drop.prevent="move(theme.sections,drag,i)">
<div class="entityRow" :class="{muted:!s.visible}">
<button class="plain grow" draggable="true" @dragstart="drag=i" @dragend="drag=-1" @click="toggle('s'+i)"><GripVertical/><span>{{s.title[lang]||translate(s.type)}}</span></button>
<button title="Move up" :disabled="!i" @click="move(theme.sections,i,i-1)"><ArrowUp/></button><button title="Move down" :disabled="i===theme.sections.length-1" @click="move(theme.sections,i,i+1)"><ArrowDown/></button>
<button title="Visibility" @click="s.visible=!s.visible"><component :is="s.visible?Eye:EyeOff"/></button>
</div>
<div v-if="panel==='s'+i" class="inside">
<small>{{translate(s.type)}}</small>
<label>{{tr('Heading','العنوان')}}<input :dir="lang?'rtl':'ltr'" v-model="s.title[lang]" maxlength="200" :placeholder="s.type==='Hero'?'Store headline':''"></label>
<label>{{tr('Body','النص')}}<textarea :dir="lang?'rtl':'ltr'" v-model="s.copy[lang]" maxlength="4000"></textarea></label>
<template v-if="['Hero','Text','Banner'].includes(s.type)"><label>{{tr('Image URL','رابط الصورة')}}<input v-model.trim="s.image" type="url" placeholder="https://"></label><label class="check"><input type="checkbox" v-model="s.reverse">{{tr('Image first','الصورة أولاً')}}</label></template>
<template v-if="!['Catalogue','Markets'].includes(s.type)"><label>{{tr('Button label','نص الزر')}}<input v-model="s.button[lang]"></label><label>{{tr('Destination','الوجهة')}}<input v-model.trim="s.href" list="destinations" placeholder="/#catalogue"></label></template>
<template v-if="s.type==='Product shelf'">
<label>Source<select v-model="s.source" @change="s.filter=''"><option v-for="src in shelfSources">{{src}}</option></select></label>
<label v-if="s.source==='Collection'||s.source==='Category'">{{s.source}}<select v-model="s.filter"><option v-for="o in s.source==='Category'?categories:options">{{o}}</option></select></label>
<label v-if="s.source==='Manual'">SKUs · comma separated<input v-model="s.filter"></label>
<label>Maximum products<input type="number" v-model.number="s.limit" min="1" max="48"></label></template>
<p>{{tr('Markets · leave unchecked for all','الأسواق · اتركها فارغة للجميع')}}</p><div class="row"><label v-for="(currency,m) in markets" class="check"><input type="checkbox" :value="m" v-model="s.markets">{{currency}}</label></div>
<div class="row"><button v-if="s.type!=='Catalogue'" @click="theme.sections.splice(i+1,0,clone(s))"><Copy/>{{tr('Duplicate','نسخ')}}</button><button class="danger" @click="theme.sections.splice(i,1);panel=''"><Trash2/>{{tr('Remove','حذف')}}</button></div>
</div></div>
</template>
<template v-if="tab==='Layout'">
<label v-for="k in ['background','ink','tint','heroColor']" class="color">{{k}}<input type="color" v-model="theme[k]"></label>
<label>Heading font<select v-model="theme.font"><option>Serif</option><option>Sans</option></select></label>
<label>Card radius · {{theme.radius}} px<input type="range" v-model.number="theme.radius" min="0" max="36"></label>
<label>Desktop columns · {{theme.columns}}<input type="range" v-model.number="theme.columns" min="2" max="5"></label>
<label>Mobile columns · {{theme.mobile}}<input type="range" v-model.number="theme.mobile" min="1" max="2"></label>
<label>Image format<select v-model="theme.ratio"><option>Square</option><option>Portrait</option><option>Landscape</option></select></label>
<label>Default sort<select v-model="theme.sort"><option>Featured</option><option>Lowest price</option><option>Highest price</option></select></label>
<label v-for="(title,key) in features" class="check"><input type="checkbox" v-model="theme.features[key]">{{title}}</label>
<label>Low stock threshold<input type="number" min="0" max="9999" v-model.number="theme.low"></label>
</template>
<template v-if="tab==='Pages'||tab==='Navigation'">
<label v-if="tab==='Navigation'" class="check"><input type="checkbox" v-model="theme.menuEnabled">Show header links</label>
<button @click="add"><Plus/>{{tab==='Pages'?tr('New page','صفحة جديدة'):tr('New link','رابط جديد')}}</button>
<div v-for="(item,i) in list" class="entity"><div class="entityRow"><button class="grow" @click="toggle('m'+i)"><span>{{item.title[lang]||item.title[0]||'Untitled'}}</span></button><button @click="move(list,i,i-1)" :disabled="!i"><ArrowUp/></button><button @click="move(list,i,i+1)" :disabled="i===list.length-1"><ArrowDown/></button><button @click="item.visible=!item.visible"><component :is="item.visible?Eye:EyeOff"/></button></div>
<div v-if="panel==='m'+i" class="inside"><label>Title<input v-model="item.title[lang]" maxlength="200"></label><label>Show in<select v-model="item.area"><option>Header</option><option>Footer</option><option v-if="tab==='Pages'">Unlisted</option></select></label>
<label v-if="tab==='Navigation'">Link<input list="destinations" v-model.trim="item.href" placeholder="/#catalogue"></label>
<template v-else><label>Page address · /pages/<input v-model.trim="item.slug" placeholder="about-us" @change="item.slug=item.slug.toLowerCase()"></label><label>Content<textarea v-model="item.copy[lang]" maxlength="12000"/></label><label>Image URL<input v-model="item.image"></label><button v-if="item.slug&&item.visible" @click="view='/pages/'+item.slug">Preview page</button></template><button class="danger" @click="list.splice(i,1);panel=''">Remove</button></div></div></template>
<template v-if="groups[tab]">
<template v-if="tab==='Product'"><h2>Product layout</h2><div class="entityRow" v-for="(k,i) in theme.blocks"><span class="grow">{{k}}</span><button :disabled="!i" @click="move(theme.blocks,i,i-1)"><ArrowUp/></button><button :disabled="i===theme.blocks.length-1" @click="move(theme.blocks,i,i+1)"><ArrowDown/></button></div></template>
<label v-if="tab==='Text'">Pre-launch image<input v-model.trim="theme.emptyImage" type="url"></label>
<label v-for="k in groups[tab]">{{labels[k]||k}}<textarea rows="2" :dir="lang?'rtl':'ltr'" maxlength="700" v-model="theme.labels[k][lang]"/></label>
</template>
<datalist id="destinations"><option value="/"/><option value="/#catalogue"/><option v-for="p in theme.pages" :value="'/pages/'+p.slug"/><option v-for="r in rows" :value="'/products/'+r.sku"/></datalist>
</div>
<div class="previewPane">
<div class="previewBar"><select aria-label="Preview screen" v-model="view"><option value="/">Home</option><option value="/launch">Pre-launch</option><option value="/bag">Bag</option><option v-for="p in theme.pages.filter(p=>p.visible&&p.slug)" :value="'/pages/'+p.slug">{{p.title[lang]||p.slug}}</option><option v-for="r in active" :value="'/products/'+r.sku">{{r.sku}} · {{r.title}}</option></select>
<select v-model="previewMarket" aria-label="Preview market"><option v-for="(c,m) in markets" :value="m">{{c}}</option></select>
<button aria-label="Desktop" @click="device='Desktop'" :class="{primary:device==='Desktop'}"><Monitor/></button><button aria-label="Mobile" @click="device='Mobile'" :class="{primary:device==='Mobile'}"><Smartphone/></button></div>
<p v-if="issue" class="error">{{issue}}</p>
<div class="screen" ref="canvas"><div class="stage" :style="{width:rowWidth*scale+'px'}"><iframe sandbox="allow-scripts" title="Store preview" :srcdoc="frame" :style="{width,transform:'scale('+scale+')',height:Math.ceil(635/scale)+'px'}"></iframe></div></div>
<p>{{tr('Preview only · use the toolbar to switch pages. Publishing does not enable checkout.','معاينة فقط · اختر الصفحة من الشريط. النشر لا يفعّل الدفع.')}}</p>
</div>
</div></div>
</template>
<style scoped>
.studio{min-width:0;display:grid;gap:15px}.studioBar,.previewBar,.entityRow,.color{display:flex;align-items:center;gap:7px;justify-content:space-between;flex-wrap:wrap}.workbench{display:grid;grid-template-columns:310px minmax(0,1fr);gap:16px;align-items:start}.controls{padding:14px;max-height:740px;overflow:auto;gap:12px}.controls button,.studioBar button,.previewBar button{padding:7px 9px}.tabs{border-bottom:1px solid var(--line);padding-bottom:10px}.entity{border:1px solid var(--line);border-radius:10px;overflow:hidden}.entityRow{padding:6px;gap:1px;flex-wrap:nowrap}.entityRow button{border:0;box-shadow:none;padding:7px}.entityRow svg{width:15px}.grow{flex:1;min-width:0;justify-content:start}.grow span{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.inside{padding:12px;display:grid;gap:13px;border-top:1px solid var(--line)}.inside label,.controls label{text-transform:capitalize}.controls textarea{min-height:60px}.muted{opacity:.55}.color input{width:90px}.previewPane{min-width:0;border-radius:14px;background:#e5e9e4;padding:12px}.previewBar{justify-content:start;gap:6px;margin-bottom:12px}.previewBar select:first-child{flex:1}.previewBar select{padding:8px;font-size:13px}.screen{overflow:hidden;position:relative;height:635px;direction:ltr}.stage{height:100%;overflow:hidden;margin:auto;border-radius:9px;background:white}iframe{transform-origin:top left;border:0;display:block}.previewPane>p{padding:10px 2px 0}.controls input[type=range]{accent-color:var(--g);padding:3px}.inside select{width:100%}
@media(max-width:1170px){.workbench{grid-template-columns:280px minmax(0,1fr)}}
@media(max-width:980px){.workbench{grid-template-columns:100%}.controls{max-height:540px}.screen{height:530px;overflow-y:auto}.previewBar select:first-child{min-width:106px}}
</style>
