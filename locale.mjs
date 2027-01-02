import {markets} from './world.mjs'
const names=['en','ar'].map(l=>new Intl.DisplayNames([l],{type:'currency'}))
export const currencies={...Object.fromEntries(Object.entries(markets).map(([m,c])=>[m,names.map(n=>n.of(c)||c)])),
 AE:['UAE Dirham','درهم إماراتي'],
 SA:['Saudi Riyal','ريال سعودي'],
 QA:['Qatari Riyal','ريال قطري'],
 KW:['Kuwaiti Dinar','دينار كويتي'],
 BH:['Bahraini Dinar','دينار بحريني'],
 OM:['Omani Rial','ريال عماني']
}
