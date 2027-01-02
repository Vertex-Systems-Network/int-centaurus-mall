import {seal,unseal} from '../vault.mjs'
export const providers=['metaSpend','googleSpend','tiktokSpend']
export function period(now){
 const day=n=>new Date(now-n*86400000).toISOString().slice(0,10)
 return {since:day(30),until:day(1)}
}
export async function readSpend(id,e,request,now=Date.now()){
 const range=period(now)
 let amount,currency
 const account=e[id==='metaSpend'?'META_AD_ACCOUNT':id==='googleSpend'?'ADS_CUSTOMER_ID':'TIKTOK_ADVERTISER_ID']
 if(!/^\d{3,30}$/.test(account))throw Error('Enter numeric account ID')
 if(id==='metaSpend'){
 const query=new URLSearchParams({fields:'account_currency,spend',level:'account',time_range:JSON.stringify(range)})
 const r=await request('https://graph.facebook.com/v24.0/act_'+account+'/insights?'+query,{headers:{Authorization:'Bearer '+e.META_ADS_TOKEN}})
 amount=r.data?.[0]?.spend;currency=r.data?.[0]?.account_currency
 }else if(id==='googleSpend'){
 const token=await request('https://oauth2.googleapis.com/token',{method:'POST',body:new URLSearchParams({grant_type:'refresh_token',client_id:e.ADS_CLIENT_ID,client_secret:e.ADS_CLIENT_SECRET,refresh_token:e.ADS_REFRESH_TOKEN})})
 if(!token.access_token)throw Error('Google OAuth failed')
 const query="SELECT customer.currency_code, metrics.cost_micros FROM customer WHERE segments.date BETWEEN '"+range.since+"' AND '"+range.until+"'"
 const headers={'Content-Type':'application/json',Authorization:'Bearer '+token.access_token,'developer-token':e.ADS_DEVELOPER_TOKEN}
 if(e.ADS_MANAGER_ID!=='-')headers['login-customer-id']=e.ADS_MANAGER_ID
 const r=await request('https://googleads.googleapis.com/v23/customers/'+account+'/googleAds:search',{method:'POST',headers,body:JSON.stringify({query})})
 const row=r.results?.[0];currency=row?.customer?.currencyCode;amount=Number(row?.metrics?.costMicros)/1e6
 }else if(id==='tiktokSpend'){
 const query=new URLSearchParams({advertiser_id:account,report_type:'BASIC',data_level:'AUCTION_ADVERTISER',dimensions:'["advertiser_id"]',metrics:'["spend","currency"]',start_date:range.since,end_date:range.until})
 const r=await request('https://business-api.tiktok.com/open_api/v1.3/report/integrated/get/?'+query,{headers:{'Access-Token':e.TIKTOK_ADS_TOKEN}})
 if(r.code!==0)throw Error('Check TikTok reporting permission')
 const row=r.data?.list?.[0]?.metrics;currency=row?.currency;amount=row?.spend
 }else throw Error('Unknown provider')
 if(!/^[A-Z]{3}$/.test(currency)||amount==null||amount===''||!Number.isFinite(+amount)||+amount<0)throw Error('No valid spend report. Check access and account activity.')
 return {...range,currency,amount:+amount,at:now}
}
export async function report(id,env,request,refresh=false){
 const link=env.links?.[id]
 if(!providers.includes(id)||!link?.enabled||!link.ref||env.unavailable?.includes(id))throw Error('Connect the reporting account first')
 const key='spend/'+id+'/'+link.ref
 const saved=await unseal(env,key)
 if(!refresh)return saved||{pending:true}
 if(saved&&Date.now()-saved.at<60000)return saved
 const fresh=await readSpend(id,env,request)
 await seal(env,key,fresh,86400*35)
 return fresh
}
