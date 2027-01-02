import {markets,digits} from './shared.mjs'
export const presets={
 birthday:['Birthday','GIFT15',15,1,'Happy birthday!','Enjoy a birthday treat from our team.'],
 anniversary:['First order anniversary','YEAR10',10,1,'One year together','Thank you for being part of our store.'],
 stock:['Back in stock','',0,1,'Your favourite is back','The item you follow is available again.'],
 drop:['Price drop','',0,1,'A lower price on your pick','Check today’s price before ordering.'],
 referral:['Refer a friend','FRIEND10',10,168,'Share a first-order gift','Share the code below with a friend for their first purchase.'],
 cross:['Complementary products','PAIR8',8,240,'Complete your set','Explore these suggestions alongside your last purchase.'],
 rescue:['90-day reactivation','HELLO15',15,2160,'Ready for another look?','Come back and explore the latest collection.'],
 loyal:['Fifth order milestone','FIVE15',15,96,'Thank you for five orders','A special reward for your loyalty.'],
 second:['Two orders milestone','TWICE8',8,192,'Thanks for coming back','Find your next favourite.'],
 early:['Early repeat purchase','AGAIN5',5,120,'Ready for your next order?','Take a look at our recommendations.'],
 dormant:['Six-month reactivation','BACK20',20,4320,'Rediscover the store','Explore new arrivals and rediscover your favourites.'],

 welcome:['First purchase','WELCOME10',10,1,'Welcome to our store','Explore the collection and save on your first order.'],
 cart:['Saved cart','BAG5',5,4,'Still considering these picks?','Your bag is ready to revisit. Prices and availability may change.'],
 checkout:['Unfinished checkout','FINISH7',7,1,'Continue your checkout','Review delivery and payment before placing your order.'],
 repeat:['Second purchase','NEXT10',10,24*14,'Thank you for your first purchase','Find something to complement your last order.'],
 refill:['Replenishment','REFILL8',8,24*30,'Time to restock?','Revisit your everyday favourites when you are ready.'],
 winback:['Inactive customer','RETURN15',15,24*60,'See what’s new','It has been a while. Explore our latest selection.'],
 vip:['Loyalty · 3+ orders','VIP12',12,24*7,'A thank you for shopping with us','Enjoy a reward on your next order.'],
 review:['Post-purchase feedback','',0,24*5,'How was your order?','Reply with your honest feedback. We would love to hear from you.']
}
export function plan(input={},m){
 const threshold=Number(input.threshold??0)
 if(!Number.isFinite(threshold)||threshold<0||threshold>999999||+threshold.toFixed(digits(m))!==threshold)throw Error('Check delivery threshold · '+m)
 const out={threshold}
 for(const [k,[label,code,percent,hours,subject,body]] of Object.entries(presets)){
 const r=input[k]||{},p=out[k]={enabled:r.enabled===true,code:String(r.code??code).trim().toUpperCase(),percent:Number(r.percent??percent),hours:Number(r.hours??hours),subject:String(r.subject??subject).trim(),body:String(r.body??body).trim(),min:Number(r.min??0)}
 Object.assign(p,{follow:String(r.follow||'').trim(),delay:Number(r.delay??48),private:k==='referral'||(r.private??['cart','checkout','birthday','anniversary'].includes(k))===true,ab:String(r.ab||'').trim(),channel:r.channel||'Email',orders:Number(r.orders||0),spend:Number(r.spend||0),budget:Number(r.budget||0),sku:String(r.sku||''),blocks:r.blocks??['Message','Offer','Recommendations','Button']})
 p.autoWinner=r.autoWinner===true
 p.cta=String(r.cta||'Visit store').trim()||'Visit store'
 p.color=r.color||'#123f2c'
 if(p.cta.length>50||!/^#[a-f0-9]{6}$/i.test(p.color)||!Array.isArray(r.steps??[])||r.steps?.length>4)throw Error('Check email design and steps')
 p.steps=(r.steps??[]).map(({hours,condition,subject,body})=>{
 if(!Number.isInteger(hours)||hours<24||hours>120||!['Always','Clicked','No click'].includes(condition)||typeof subject!=='string'||!subject.trim()||subject.length>150||/[\r\n]/.test(subject)||typeof body!=='string'||body.length>2000)throw Error('Check follow-up message')
 return {hours,condition,subject,body}
 })
 if(['cart','checkout'].includes(k)&&p.channel!=='Email'||p.follow.length>150||/[\r\n]/.test(p.follow)||!Number.isInteger(p.delay)||p.delay<24||p.delay>120||!['Email','SMS','WhatsApp'].includes(p.channel)||p.ab.length>150||/[\r\n]/.test(p.ab)||![p.orders,p.spend,p.budget].every(v=>Number.isFinite(v)&&v>=0)||!Number.isInteger(p.orders)||p.sku.length>64||!Array.isArray(p.blocks)||[...p.blocks].sort().join()!=='Button,Message,Offer,Recommendations')throw Error('Check workflow · '+label)
 if(!Number.isInteger(p.hours)||p.hours<1||p.hours>(['checkout','cart'].includes(k)?72:8760)||!Number.isFinite(p.min)||p.min<0||p.min>999999||!Number.isInteger(p.percent)||p.percent<0||p.percent>100||p.percent&&!/^[A-Z0-9_-]{2,24}$/.test(p.code)||!p.subject||/[\r\n]/.test(p.subject)||p.subject.length>150||!p.body||p.body.length>2000)throw Error('Check marketing settings · '+label)
 }
 return out
}
export function marketing(raw={},deals=[]){
 const out={}
 for(const m of Object.keys(markets))if(raw[m]){
 const p=out[m]=plan(raw[m],m),used=new Set(deals.filter(x=>x.market===m).map(x=>x.code))
 for(const k of Object.keys(presets)){
 const r=p[k]
 if(!r.enabled||!r.percent)continue
 if(used.has(r.code))throw Error('Duplicate offer · '+m+' '+r.code)
 used.add(r.code)
 }
 }
 return out
}
export const message=(r,m,url)=>r.body+(r.percent?'\n\n'+r.code+' · '+r.percent+'% off'+(r.min?' · minimum '+r.min+' '+markets[m]:''):'')+'\n\n'+url
export function qualifies(k,count){
 return ['stock','drop','birthday'].includes(k)?true:k==='loyal'?count===5:k==='second'?count===2:k==='welcome'?count===0:k==='repeat'?count===1:k==='vip'?count>=3:['cart','checkout'].includes(k)||count>0
}
export async function offers(sql,cfg,input,id='',lookup){
 const m=input.market,p=cfg.marketing?.[m],codes=String(input.code||'').toUpperCase().split(',').map(x=>x.trim())
 if(!p)return cfg
 const privateCode=codes.find(x=>/^J[A-F0-9]{24}$/.test(x))
 const token=privateCode?await lookup?.(privateCode):null
 for(const k of Object.keys(presets)){
 const r=p[k]
 if(!r.enabled||!r.percent)continue
 const code=r.private?codes.find(x=>/^J[A-F0-9]{24}$/.test(x)):r.code
 if(!code||!codes.includes(code))continue
 const email=String(input.buyer?.email||'').trim().toLowerCase()
 if(!/^\S+@\S+\.\S+$/.test(email))throw Error('Enter your email before applying this offer.')
 if(r.private){

 if(!token||token.market!==m||token.flow!==k||token.prefix!==r.code||token.percent!==r.percent||token.min!==r.min||(k==='referral'?token.email===email:token.email!==email))continue
 }
 const [history]=await sql`SELECT count(*)::int AS n,bool_or(${code}=ANY(string_to_array(details->>'code',',')) AND details->>'market'=${m}) AS used FROM icm_orders WHERE status<>'Cancelled' AND id::text<>${id} AND lower(trim(details#>>'{buyer,email}'))=${email}`
 if(!history.used&&(k==='referral'?history.n===0:qualifies(k,history.n)))cfg.deals.push({market:m,code,value:r.percent,type:'Percent',min:r.min,enabled:true})
 }
 return cfg
}
export function campaignLibrary(active){
 return active.flatMap(m=>Object.entries(presets).map(([key,[name]])=>({market:m,slug:'icm-'+m.toLowerCase()+'-'+key,name,source:'Email',enabled:false})))
}

export function sequence(r={}){
 return [...(r.follow?[{hours:r.delay,condition:'Always',subject:r.follow}]:[]),...(r.steps||[])]
}
