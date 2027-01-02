import {countries} from '../../world.mjs'
import React from 'react'
const steps=['page_view','view_item','add_to_cart','begin_checkout','purchase']
function sessions(events){
 const groups=new Map()
 for(const r of [...events].sort((a,b)=>a.at-b.at)){
  const s=groups.get(r.session)||{stage:0,source:r.source,last:r.source,bought:false}
  if(r.event===steps[s.stage])s.stage++
  if(!s.bought&&r.source!=='Direct')s.last=r.source
  if(r.event==='purchase')s.bought=true
  groups.set(r.session,s)
 }
 return [...groups.values()]
}
export function Traffic({events,days,truncated}){
 const now=Date.now(),period=Math.min(15,parseInt(days))*86400000
 const live=events.filter(r=>now-r.at<=300000)
 const active=code=>new Set(live.filter(r=>(r.country||'Other')===code).map(r=>r.session)).size
 const current=sessions(events.filter(r=>now-r.at<period)),past=sessions(events.filter(r=>now-r.at>=period&&now-r.at<period*2))
 const sources=[...new Set(current.flatMap(s=>[s.source,s.last]))]
 return <div className="stack">
 {truncated&&<p className="notice">The latest 1,000 events omit earlier activity. Comparisons may be incomplete.</p>}
 <div className="split">
 <section className="box"><h2>Worldwide activity · 5 minutes</h2><p>Approximate connection country · active sessions</p>
 {[...new Set(live.map(r=>r.country||'Other'))].sort((a,b)=>active(b)-active(a)).map(k=><div className="line" key={k}><bdi>{countries[k]||k}</bdi><b>{active(k)}</b></div>)}
 {!live.length&&<p>No recent visits</p>}</section>
 <section className="box"><h2>Ordered funnel</h2><p>Last {period/86400000} days compared with the preceding {period/86400000}. Each session must complete the steps in order.</p>
 {steps.map((k,i)=><div className="line" key={k}><span>{k.replaceAll('_',' ')}</span><b>{current.filter(s=>s.stage>i).length} vs {past.filter(s=>s.stage>i).length}</b></div>)}
 <p>One event filter applies to the timeline only. Whole sessions use the other filters.</p></section></div>
 <section className="box"><h2>Purchase attribution · {period/86400000} days</h2>
 <p>Purchasing sessions by first source and last non-direct source before the first purchase signal.</p>
 {!sources.length&&<p>No sessions in this period.</p>}
 {sources.map(k=><div className="line" key={k}><b>{k}</b><span>First · {current.filter(s=>s.bought&&s.source===k).length}</span><span>Last · {current.filter(s=>s.bought&&s.last===k).length}</span></div>)}
 </section></div>
}
