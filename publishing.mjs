import isoLanguages from './languages.json' with {type:'json'}
export const languages={...isoLanguages,'zh-Hans':'Chinese (Simplified)','zh-Hant':'Chinese (Traditional)','pt-BR':'Português (Brasil)','pt-PT':'Português (Portugal)','es-419':'Spanish (Latin America)','en-US':'English (United States)','en-GB':'English (United Kingdom)','fr-CA':'Français (Canada)','pa-Arab':'Punjabi (Shahmukhi)','sr-Latn':'Serbian (Latin)',en:'English',ar:'العربية',ur:'اردو',hi:'हिन्दी',fr:'Français',es:'Español',de:'Deutsch',tr:'Türkçe',bn:'বাংলা',fa:'فارسی',id:'Indonesia',tl:'Filipino',ml:'മലയാളം',ta:'தமிழ்',ru:'Русский',zh:'中文'}
export const legal=[
 ['contact','Contact us','Need help with an order? Email {{email}} with your order reference, country and a short description. Please do not include passwords or payment details.\n\nSupport hours: [hours and time zone]\nBusiness address: [registered address]\nTelephone: [support number]'],
 ['privacy','Privacy policy','{{store}} processes contact details, shipping addresses and order information to manage purchases and support requests.\n\nData sharing and international transfers\n[List providers, purposes and destinations.]\n\nRetention and rights\n[Set retention periods and local rights for each market.] Contact {{email}} for privacy requests.'],
 ['terms','Terms of service','These terms cover orders placed with {{store}}. Please check the delivery address, currency, order total and payment method before submitting an order.\n\n[Describe order acceptance, pricing errors, availability, age limits and dispute resolution.]\n\nSeller: [legal name, registration and tax details]\nContact: {{email}}'],
 ['returns','Returns and refunds','Contact {{email}} with your order number and reason for return. For damaged items, include photographs if available.\n\n[Specify country-specific deadlines, exclusions, return fees and return address.]\n\n[Explain inspection, cash-on-delivery refunds and payment timelines.]'],
 ['shipping','Shipping and delivery','Review the delivery fee and total at checkout. Please include a phone number and complete delivery address.\n\n[Describe covered areas, handling time, estimated transit, courier delays, import charges and delivery attempts for each market.]\n\nFor tracking support, email {{email}}.'],
 ['cancellation','Order cancellation','To request a change or cancellation, contact {{email}} with your order number.\n\n[Specify when cancellation is available, what happens after dispatch and how prepaid amounts are refunded.]'],
 ['cookies','Cookie policy','This store remembers shopping preferences and cart information on your device.\n\n[Identify necessary storage, optional analytics and advertising providers, expiry periods and how to withdraw consent.]\n\nQuestions: {{email}}'],
 ['payments','Payment and cash on delivery','Review available payment methods at checkout.\n\n[Describe supported currencies, cash-on-delivery eligibility, payment fees, receipts, unsuccessful payments and failed deliveries.]\n\nFor billing support contact {{email}}.'],
 ['warranty','Warranty and damaged items','Please contact {{email}} with your order number, product name and details of the issue.\n\n[Set out coverage, remedies, timelines and manufacturer procedures for each product category and market.]']
]
export const defaults=()=>({paths:{page:'pages',post:'blog',product:'products'},languages:['en','ar'],auto:[],alerts:false,docs:legal.map(([id,title,body])=>({id,slug:id,kind:'page',lang:'en',title,body,status:'Draft',group:id}))})
export const safeSlug=s=>/^[a-z0-9]+(-[a-z0-9]+)*$/.test(s)&&s.length<=165
export function publishing(raw){
 const c=raw??defaults(),paths=['page','post','product'].map(k=>c.paths[k])
 if(new Set(paths).size!==3||paths.some(x=>typeof x!=='string'||!safeSlug(x)||['admin','api','feeds','receipt','flags','store-icon','wholesale','assets','bag'].includes(x))||paths.some((x,i)=>['pages','blog','products'].includes(x)&&x!==['pages','blog','products'][i]))throw Error('Use three different URL bases made of lowercase letters, digits and hyphens.')
 const defaultLanguage=c.defaultLanguage??'en',timeZone=c.timeZone??'Asia/Dubai'
 if(typeof timeZone!=='string'||timeZone.length>70)throw Error('Check time zone')
 new Intl.DateTimeFormat('en',{timeZone})
 const strings={}
 for(const [l,map] of Object.entries(c.strings||{})){
 if(!Object.hasOwn(languages,l)||!map||Object.keys(map).length>2500||Object.entries(map).some(([key,v])=>!key||key.length>500||typeof v!=='string'||v.length>1000))throw Error('Check interface translations')
 strings[l]=map
 }
 if(!Array.isArray(c.languages)||!c.languages.length||!c.languages.includes(defaultLanguage)||!Array.isArray(c.auto)||c.auto.some(x=>x===defaultLanguage||!c.languages.includes(x))||c.languages.some(x=>!Object.hasOwn(languages,x)))throw Error('Check content languages.')
 if(!Array.isArray(c.docs)||c.docs.length>600)throw Error('Limit 600 entries.')
 const seen=new Set()
 const docs=c.docs.map(x=>{
 const d={}
 for(const k of ['id','group','kind','slug','lang','title','body','summary','seo','image','status','author','date','publishAt','sku','category','sourceStamp']){
 const v=x[k]??''
 if(typeof v!=='string'||v.length>(k==='body'?30000:k==='image'?1500:k==='summary'?500:180))throw Error('Check '+k)
 d[k]=v
 }
 if(!safeSlug(d.id)||!safeSlug(d.group)||!safeSlug(d.slug)||!['post','page','product'].includes(d.kind)||!Object.hasOwn(languages,d.lang)||!['Draft','Published'].includes(d.status)||!d.title.trim()||d.image&&!/^https:\/\//i.test(d.image)||d.kind==='product'&&!d.sku)throw Error('Check title, language, status and permalink.')
 if(d.kind==='post')d.comments=x.comments===true
 if(d.publishAt&&!Number.isFinite(Date.parse(d.publishAt)))throw Error('Check publishing date')
 if(d.status!=='Draft')d.publishAt=''
 d.revisions=(x.revisions||[]).slice(0,5).map(r=>({title:String(r.title).slice(0,180),body:String(r.body).slice(0,30000),at:String(r.at).slice(0,30)}))
 if((d.publishAt||d.status==='Published')&&(!d.body.trim()||/\[[^\]]+\]/.test(d.body)&&legal.some(([id])=>id===d.group)))throw Error('Complete the draft and replace bracketed instructions first.')
 for(const key of ['id:'+d.id,d.kind+':'+d.lang+':'+(d.kind==='product'?d.sku:d.slug),'group:'+d.group+':'+d.lang]){
 if(seen.has(key))throw Error('Duplicate translation or URL · '+d.title)
 seen.add(key)
 }
 return d
 })
 return {defaultLanguage,timeZone,strings,docs,paths:Object.fromEntries(['page','post','product'].map(k=>[k,c.paths[k]])),languages:[...new Set(c.languages)],auto:[...new Set(c.auto)],alerts:c.alerts===true}
}
export const pathFor=(c,d)=>'/'+c.paths[d.kind]+'/'+d.slug+'?lang='+d.lang
export function visible(c,lang){
 const list=c.docs.filter(d=>d.status==='Published'&&c.languages.includes(d.lang))
 return list.filter(d=>d.lang===lang||d.lang===(c.defaultLanguage||'en')&&!list.some(v=>v.group===d.group&&v.lang===lang))
}
export function sourceProduct(x){
 return {kind:'product',group:'sku-'+Array.from(new TextEncoder().encode(x.sku),v=>v.toString(16).padStart(2,'0')).join(''),sku:x.sku,title:x.title,slug:(x.handle||x.sku).toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'')||'product',body:x.description||x.title,summary:x.seoDescription||'',seo:x.seoTitle||'',lang:x.sourceLang||'en'}
}
export function formatArticle(value){
 const text=String(value).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';')
 const inline=x=>x.replace(/\*\*([^*\n]+)\*\*/g,'<strong>$1</strong>').replace(/\*([^*\n]+)\*/g,'<em>$1</em>')
 return text.split('\n').map(line=>{
 const image=line.match(/^!\[([^\]]*)\]\((https:\/\/[^\s]+)\)$/)
 if(image)return '<figure><img style="max-width:100%;height:auto" loading="lazy" src="'+image[2]+'" alt="'+image[1]+'"></figure>'
 const link=line.match(/^\[([^\]]+)\]\((https:\/\/[^\s]+)\)$/)
 if(link)return '<p><a style="display:inline-block;padding:12px 18px;background:#123f2c;color:white;border-radius:6px" href="'+link[2]+'">'+link[1]+'</a></p>'
 return line.startsWith('## ')?'<h2>'+inline(line.slice(3))+'</h2>':line.startsWith('- ')?'<div>• '+inline(line.slice(2))+'</div>':'<div>'+inline(line||'&nbsp;')+'</div>'}).join('')
}
