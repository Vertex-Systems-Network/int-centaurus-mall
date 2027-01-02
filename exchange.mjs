import {markets,digits} from './shared.mjs'
export function rateTable(data){
 if(data?.result!=='success'||data.base_code!=='USD'||!Number.isFinite(data.time_last_update_unix))throw Error('Invalid rate response')
 const rates={}
 for(const [m,c] of Object.entries(markets)){
 const n=data.rates?.[c]
 if(!Number.isFinite(n)||n<=0)continue
 rates[m]=n
 }
 if(!Object.keys(rates).length)throw Error("Missing rates")
 return {rates,at:data.time_last_update_unix*1000}
}
export function convert(n,source,target,table){
 if(!Number.isFinite(n)||n<0||!table?.rates[source]||!table.rates[target])throw Error('Check amount and currencies')
 return +(n*table.rates[target]/table.rates[source]).toFixed(digits(target))
}
