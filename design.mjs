import {markets} from './shared.mjs'

export const sectionTypes = ['Hero','Catalogue','Product shelf','Collections','Banner','Text','FAQ','Markets']
export const shelfSources = ['All','Featured','Sale','Collection','Category','Manual']
export const productBlocks = ['Brand','Name','Price','Description','Variants','Buy controls','Delivery']
export const words = {
 announcement:['',''],footer:['',''],emptyTitle:['',''],emptyText:['',''],markets:['',''],
 search:['Search products or brands','بحث عن منتج أو علامة'],all:['All categories','كل الفئات'],
 add:['Add to bag','أضف للحقيبة'],options:['View options','عرض الخيارات'],sold:['Sold out','نفدت الكمية'],
 related:['You may also like','قد يعجبك أيضاً'],back:['← All products','كل المنتجات →'],
 bag:['Shopping bag','حقيبة التسوق'],emptyBag:['Nothing here yet','لا توجد منتجات بعد'],
 wishlist:['Wishlist','المفضلة'],checkout:['Checkout','إتمام الشراء'],browse:['Continue browsing','متابعة التصفح'],
 closed:['Browsing is open. Checkout is coming soon.','التصفح متاح. الطلبات قريباً.'],
 cod:['Cash on delivery','الدفع عند الاستلام'],place:['Place COD order','تأكيد الطلب'],
 received:['Order received','تم استلام الطلب'],cartNote:['',''],orderNote:['',''],
 homeTitle:['',''],homeMeta:['','']
}
export const features = {announcement:true,search:true,sort:true,category:true,collections:true,wishlist:true,quickAdd:true,brand:true,showSold:true,stock:false,related:false,showGallery:true,footerLinks:true,showCode:true,emptyMarkets:true}
export function section(type='Text'){
 return {type,visible:true,markets:[],title:['',''],copy:['',''],button:['',''],image:'',href:'',source:'All',filter:'',limit:4,reverse:false}
}
export function defaults(){
 return {sections:[section('Hero'),section('Catalogue')],links:[],pages:[],labels:structuredClone(words),features:{...features},blocks:[...productBlocks],columns:4,mobile:2,radius:15,font:'Serif',sort:'Featured',ratio:'Square',background:'#ffffff',ink:'#192c23',tint:'#fbf7ef',emptyImage:'',heroColor:'#f1e4ce',low:5,menuEnabled:true}
}
function check(ok,msg){if(!ok)throw Error(msg)}
const str=(value,n=200)=>{check(typeof value==='string'&&value.length<=n,'Check text length (max '+n+').');return value.trim()}
function pair(v,max=200){check(Array.isArray(v)&&v.length===2,'Enter English and Arabic text fields.');return v.map(s=>str(s,max))}
function list(v,n){check(Array.isArray(v)&&v.length<=n,'Too many entries (max '+n+').');return v}
function integer(v,min,max){check(Number.isInteger(v)&&v>=min&&v<=max,'Use a whole number between '+min+' and '+max+'.');return v}
function choice(v,opts){check(opts.includes(v),'Invalid layout option.');return v}
export function safeLink(raw,image=false){
 const v=str(raw,1500)
 if(!v)return ''
 if(!image&&/^(?:#[a-zA-Z0-9_-]+|\/(?!\/)[a-zA-Z0-9_?%=.&#+\/-]*)$/.test(v))return v
 check(/^https:\/\//i.test(v),'Use an HTTPS URL, /path or #section.')
 const u=new URL(v);check(!u.username&&!u.password&&u.protocol==='https:','Invalid URL');return u.href
}
export function design(input,strict=false){
 const d=defaults();if(input==null)return d
 check(typeof input==='object'&&!Array.isArray(input),'Invalid theme.')
 for(const k of Object.keys(words))d.labels[k]=pair(input.labels?.[k]??words[k],700)
 for(const k of Object.keys(features))d.features[k]=!!(input.features?.[k]??features[k])
 for(const k of ['background','ink','tint','heroColor']){
 const v=input[k]??d[k];check(typeof v==='string'&&/^#[0-9a-f]{6}$/i.test(v),'Choose a valid colour.');d[k]=v
 }
 d.columns=integer(input.columns??4,2,5);d.mobile=integer(input.mobile??2,1,2);d.radius=integer(input.radius??15,0,36)
 d.low=integer(input.low??5,0,9999)
 d.sort=choice(input.sort??'Featured',['Featured','Lowest price','Highest price'])
 d.font=choice(input.font??'Serif',['Serif','Sans']);d.ratio=choice(input.ratio??'Square',['Square','Portrait','Landscape'])
 d.emptyImage=safeLink(input.emptyImage??'',true);d.menuEnabled=input.menuEnabled!==false
 const b=input.blocks??productBlocks
 check(Array.isArray(b)&&b.length===productBlocks.length&&productBlocks.every(k=>b.includes(k)),'Check product blocks.');d.blocks=b.slice()
 d.sections=list(input.sections??d.sections,32).map(raw=>{
 const v={...section(),...raw},type=choice(v.type,sectionTypes)
 const mk=list(v.markets,Object.keys(markets).length).map(k=>choice(k,Object.keys(markets)))
 const out={type,visible:!!v.visible,markets:[...new Set(mk)],title:pair(v.title),copy:pair(v.copy,4000),button:pair(v.button),image:safeLink(v.image,true),href:safeLink(v.href),source:choice(v.source,shelfSources),filter:str(v.filter,1300),limit:integer(v.limit,1,48),reverse:!!v.reverse}
 if(strict&&out.visible){
 if(['Text','FAQ','Banner'].includes(type))check([...out.title,...out.copy,out.image].some(Boolean),'Complete or hide empty sections.')
 if(type==='Product shelf'&&['Collection','Category','Manual'].includes(out.source))check(out.filter,'Select a source for this product shelf.')
 if(out.button.some(Boolean)&&type!=='Hero')check(out.href,'Enter a destination for the button.')
 }
 return out
 })
 check(d.sections.filter(s=>s.type==='Catalogue').length<=1,'Only one searchable catalogue is allowed.')
 d.links=list(input.links??[],32).map(l=>{
 const link={title:pair(l.title),href:safeLink(l.href),area:choice(l.area,['Header','Footer']),visible:!!l.visible}
 if(strict&&link.visible)check(link.title.some(Boolean)&&link.href,'Complete or hide empty menu links.')
 return link
 })
 const slugs=new Set()
 d.pages=list(input.pages??[],24).map(p=>{
 const slug=str(p.slug,80).toLowerCase()
 if(slug||strict&&p.visible){check(/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)&&!slugs.has(slug),'Use a unique page address with letters, digits and dashes.');slugs.add(slug)}
 const page={slug,title:pair(p.title),copy:pair(p.copy,12000),image:safeLink(p.image,true),visible:!!p.visible,area:choice(p.area,['Header','Footer','Unlisted'])}
 if(strict&&page.visible)check(page.title.some(Boolean),'A published page needs a title.')
 return page
 })
 check(JSON.stringify(d).length<180000,'Reduce the size of the design.')
 return d
}
export function publicDesign(d,market,slug){
 const out=design(d)
 out.sections=out.sections.filter(s=>s.visible&&(!s.markets.length||s.markets.includes(market)))
 out.links=out.links.filter(l=>l.visible)
 out.pages=out.pages.filter(p=>p.visible&&p.slug&&(p.area!=='Unlisted'||p.slug===slug)).map(p=>p.slug===slug?p:{slug:p.slug,title:p.title,area:p.area})
 return out
}
