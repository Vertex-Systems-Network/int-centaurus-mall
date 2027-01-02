import iso from './regions.json' with {type:'json'}
export const markets={AE:'AED',SA:'SAR',QA:'QAR',KW:'KWD',BH:'BHD',OM:'OMR',...iso,BG:'EUR',XK:'EUR'}
export const legacy=['AE','SA','QA','KW','BH','OM']
const names=new Intl.DisplayNames(['en'],{type:'region'})
export const countries=Object.fromEntries(Object.keys(markets).map(m=>[m,names.of(m)||m]))
const precision={}
export function digits(m){
 const currency=markets[m]||'USD'
 return precision[currency]??=new Intl.NumberFormat('en',{style:'currency',currency}).resolvedOptions().maximumFractionDigits
}
export function rtl(l){try{return ['Arab','Hebr','Thaa','Syrc','Nkoo','Adlm','Rohg'].includes(new Intl.Locale(l).maximize().script)}catch{return false}}
export function flagRegion(code){
 if(code==='en')return 'GB'
 if(code==='ar')return 'SA'
 try{const r=new Intl.Locale(code).maximize().region;return Object.hasOwn(markets,r)?r:null}catch{return null}
}
