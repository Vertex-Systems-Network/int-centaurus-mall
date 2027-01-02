export function wallTime(value,zone){
 const parts=new Intl.DateTimeFormat('en-GB',{timeZone:zone,year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).formatToParts(new Date(value))
 const p=Object.fromEntries(parts.map(x=>[x.type,x.value]))
 return p.year+'-'+p.month+'-'+p.day+'T'+p.hour+':'+p.minute
}
export function utcTime(value,zone){
 const target=Date.parse(value+'Z')
 let guess=target
 for(let i=0;i<5;i++){
 const local=wallTime(guess,zone)
 if(local===value)return new Date(guess).toISOString()
 guess+=target-Date.parse(local+'Z')
 }
 throw Error('Choose a valid time in this time zone')
}
export function stamp(d){
 let n=0
 for(const s of JSON.stringify([d.title,d.body,d.summary||'',d.seo||'',d.category||'',d.lang]))n=(Math.imul(n,31)+s.charCodeAt(0))|0
 return String(n)
}
export function canTranslate(c,source,target){
 return source!==target&&c.languages.includes(source)&&c.languages.includes(target)
}
export function guardLanguages(old,next){
 for(const d of next.docs){
 if(!next.languages.includes(d.lang)&&!old.docs.some(x=>x.id===d.id&&JSON.stringify(x)===JSON.stringify(d)))throw Error('Activate this language before editing')
 }
 for(const d of old.docs)if(!next.languages.includes(d.lang)&&!next.docs.some(x=>x.id===d.id))throw Error('Activate this language before deleting')
}
