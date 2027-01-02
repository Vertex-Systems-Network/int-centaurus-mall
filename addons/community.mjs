// Data-only report definitions. Never evaluate package code or fetch remote assets.
export function manifest(value){
 if(!value||typeof value!=='object'||Array.isArray(value)||Object.keys(value).some(k=>!['id','name','author','version','events'].includes(k)))throw Error('Only report manifest fields are allowed')
 const {id,name,author,version,events}=value
 if(typeof id!=='string'||!/^report-[a-z0-9-]{2,40}$/.test(id)||![name,author].every(x=>typeof x==='string'&&x.trim()&&x.length<=70&&!/[<>\x00-\x1f]/.test(x))||!Number.isSafeInteger(version)||version<1)throw Error('Check report ID, name, author and positive integer version')
 if(!Array.isArray(events)||!events.length||events.length>10||events.some(x=>typeof x!=='string'||! /^(page_view|view_item|add_to_cart|begin_checkout|purchase|custom_[a-z0-9_]{1,32})$/.test(x)))throw Error('Choose 1–10 valid event names')
 return {id,name:name.trim(),author:author.trim(),version,events:[...new Set(events)]}
}
export function change(packs=[],input){
 const {mode}=input
 const item=mode==='publish'?manifest(input.package):null
 const id=item?.id||input.provider
 const existing=packs.find(x=>x.listing.id===id)
 const next={...existing,changedAt:new Date().toISOString(),changes:(existing?.changes||0)+1}
 if(item){
 if(existing&&(item.version<=existing.listing.version||item.author!==existing.listing.author))throw Error('Use the original author and increase the version')
 if(!existing&&packs.length>=25)throw Error('Maximum 25 reports')
 next.listing=item
 }else{
 if(!existing)throw Error('Listing not found')
 if(mode==='withdraw'&&!existing.installed)return packs.filter(p=>p!==existing)
 if(mode==='install'&&!existing.installed){next.installed=next.listing;next.enabled=false}
 else if(!existing.installed)throw Error('Install first')
 else if(mode==='remove'){delete next.installed;next.enabled=false}
 else if(mode==='update'&&existing.installed.version<existing.listing.version)next.installed=existing.listing
 else if(mode==='enable'||mode==='disable')next.enabled=mode==='enable'
 else throw Error('Invalid report action')
 }
 return [...packs.filter(p=>p!==existing),next]
}
