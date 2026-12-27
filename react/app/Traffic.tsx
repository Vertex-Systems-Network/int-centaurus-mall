import React from 'react'
const positions={KW:[118,36],SA:[72,134],BH:[173,86],QA:[202,122],AE:[272,162],OM:[312,221]}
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
 <section className="box"><h2>GCC activity · 5 minutes</h2><p>Approximate connection country · active sessions</p>
 <svg viewBox="0 0 380 268" role="img" aria-label="Gulf country activity diagram" style={{width:'100%',background:'#edf5f1',borderRadius:14}}>
 <path d="M0 0H120L130 46 102 61 142 88 150 124 180 147 202 131 220 158 277 166 310 132 324 176 380 204V268H0Z" fill="#eee5d4"/>
 {Object.entries(positions).map(([c,[x,y]])=><g key={c} transform={'translate('+x+' '+y+')'}><circle r={active(c)?23:17} fill={active(c)?'#114431':'#fff'} stroke="#b8aa8a"/><text textAnchor="middle" fontSize="12" fill={active(c)?'white':'#17442f'} y="-1">{c}</text><text textAnchor="middle" fontSize="12" fill={active(c)?'white':'#17442f'} y="12">{active(c)}</text></g>)}</svg>
 <p>Other or unknown · {active('Other')} · schematic view</p></section>
 <section className="box"><h2>Ordered funnel</h2><p>Last {period/86400000} days compared with the preceding {period/86400000}. Each session must complete the steps in order.</p>
 {steps.map((k,i)=><div className="line" key={k}><span>{k.replaceAll('_',' ')}</span><b>{current.filter(s=>s.stage>i).length} vs {past.filter(s=>s.stage>i).length}</b></div>)}
 <p>One event filter applies to the timeline only. Whole sessions use the other filters.</p></section></div>
 <section className="box"><h2>Purchase attribution · {period/86400000} days</h2>
 <p>Purchasing sessions by first source and last non-direct source before the first purchase signal.</p>
 {!sources.length&&<p>No sessions in this period.</p>}
 {sources.map(k=><div className="line" key={k}><b>{k}</b><span>First · {current.filter(s=>s.bought&&s.source===k).length}</span><span>Last · {current.filter(s=>s.bought&&s.last===k).length}</span></div>)}
 </section></div>
}
