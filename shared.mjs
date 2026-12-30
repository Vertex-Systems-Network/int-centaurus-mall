import {checkExtra} from './advanced.mjs'
export const markets={AE:'AED',SA:'SAR',QA:'QAR',KW:'KWD',BH:'BHD',OM:'OMR'}
export const digits=m=>['KW','BH','OM'].includes(m)?3:2
export function validate(rows){
 if(!Array.isArray(rows)||rows.length>2000)throw Error('Limit 2,000 SKUs per catalogue.')
 const seen=new Set(),paths=new Set()
 for(const r of rows){
 if(!r||typeof r!=='object')throw Error('Invalid row')
 for(let k of ['sku','title','arabic','category','brand','variant','description','arDescription','image','status']){
 if(typeof r[k]!=='string'||r[k].length>(['description','arDescription'].includes(k)?5000:k==='image'?1500:180))throw Error('Check field '+k)}
 if(!r.title.trim()||!r.category.trim()||!(/^[A-Za-z0-9][A-Za-z0-9._-]{0,63}$/).test(r.sku))throw Error('Enter a title, category and SKU using letters, numbers, dot, dash or underscore.')
 let id=r.sku.toUpperCase()
 if(seen.has(id))throw Error('Duplicate SKU · '+id)
 seen.add(id);checkExtra(r,paths)
 for(const [k,n] of [['seoTitle',70],['seoDescription',180],['arSeoTitle',70],['arSeoDescription',180]])if(r[k]!==undefined&&(typeof r[k]!=='string'||r[k].length>n))throw Error('Invalid SEO field '+k)
 if(r.featured!==undefined&&typeof r.featured!=='boolean')throw Error('Invalid featured setting')
 if(r.family!==undefined&&(typeof r.family!=='string'||!/^[A-Za-z0-9][A-Za-z0-9._-]{0,63}$/.test(r.family)))throw Error('Product group must use SKU format.')
 if(r.tags!==undefined&&(!Array.isArray(r.tags)||r.tags.length>50||r.tags.some(v=>typeof v!=='string'||!v.trim()||v.length>70||v.includes(','))||new Set(r.tags.map(v=>v.trim().toLowerCase())).size!==r.tags.length))throw Error('Use up to 50 unique product tags of 70 characters each.')
 const links=r.gallery??[], tags=r.collections??[]
 if(!Array.isArray(links)||links.length>7||links.some(u=>typeof u!=='string'||u.length>1500||new URL(u).protocol!=='https:')||new Set([r.image,...links]).size!==1+links.length)throw Error('Enter up to seven unique additional HTTPS images.')
 if(!Array.isArray(tags)||tags.length>30||tags.some(t=>typeof t!=='string'||!t.trim()||t.includes(',')||t.length>70)||new Set(tags.map(t=>t.toLowerCase())).size!==tags.length)throw Error('Use unique collection names, up to 70 characters each.')
 if(r.grams!=null&&(!Number.isInteger(r.grams)||r.grams<0||r.grams>9999999))throw Error('Check product weight')
 if(r.publishAt&&(!Number.isFinite(Date.parse(r.publishAt))||!r.image||!Object.keys(r.prices||{}).length))throw Error('Scheduled products require a date, media and a market.')
 if(!['Draft','Active','Archived'].includes(r.status))throw Error('Invalid status')
 if(r.image && new URL(r.image).protocol!=='https:')throw Error('Use an HTTPS image URL.')
 if(!r.prices||Object.keys(r.prices).some(m=>!(Object.hasOwn(markets,m))))throw Error('Invalid market')
 if(r.status==='Active'&&(!r.image||!Object.keys(r.prices).length))throw Error('Active items need an image URL and at least one market.')
 for(let [m,p] of Object.entries(r.prices)){
 if(p&&![p.reserved??0,p.damaged??0].every(n=>Number.isInteger(n)&&n>=0&&n<=9999999))throw Error('Check reserved and damaged units')
 if(!p||!Number.isInteger(p.stock)||p.stock<0||p.stock>9999999)throw Error(id+' · '+m+' stock must be a non-negative whole number.')
 for(let n of [p.price,p.sale].filter(x=>x!==null)){
 if(!Number.isFinite(n)||n<=0||n>=1e9||Number(n.toFixed(digits(m)))!==n)throw Error(id+' · Check '+markets[m]+' price and decimals.')}
 if(!p.price||p.sale!==null&&!(p.sale<p.price))throw Error(id+' · Sale price must be below the regular price.')
 }}
}
