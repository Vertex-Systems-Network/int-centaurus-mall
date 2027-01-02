import React,{useEffect,useRef,useState} from 'react'
import {UiSelect} from './runtime'
export function Studio({read,upload,busy,drive,name}){
 const [source,set]=useState(null),[degrees,turn]=useState(0),[ratio,crop]=useState('Original'),[message,say]=useState(''),[x,panX]=useState(50),[y,panY]=useState(50)
 const [cut,key]=useState(false),[tolerance,level]=useState(28)
 const [working,work]=useState(false)
 async function segment(){
 work(true);say('Downloading model and isolating subject…')
 const frame=document.createElement('iframe')
 frame.sandbox='allow-scripts';frame.hidden=true;frame.src='/admin/cutout.html'
 let listener,timer
 try{
 const input=await new Promise(resolve=>preview.current.toBlob(resolve))
 const output=await new Promise((resolve,reject)=>{
 timer=setTimeout(reject,240000)
 listener=e=>{if(e.source===frame.contentWindow)e.data instanceof Blob?resolve(e.data):reject()}
 window.addEventListener('message',listener)
 frame.onload=()=>frame.contentWindow.postMessage(input,'*')
 document.body.append(frame)
 })
 const result=await createImageBitmap(output)
 turn(0);crop('Original');key(false);set(result);say('Review edges before saving a copy.')
 }catch{say('Model unavailable. Check browser storage, memory and network access.')}finally{clearTimeout(timer);window.removeEventListener('message',listener);frame.remove();work(false)}
 }
 const preview=useRef(null)
 useEffect(()=>()=>source?.close(),[source])
 useEffect(()=>{
 if(!source)return
 const c=preview.current,ctx=c.getContext('2d')
 const target=ratio==='Original'?source.width/source.height:ratio==='Square'?1:ratio==='Portrait'?4/5:16/9
 const w=Math.min(source.width,source.height*target),h=w/target
 const scale=Math.min(1,2400/Math.max(w,h)),a=Math.max(1,Math.round(w*scale)),b=Math.max(1,Math.round(h*scale))
 c.width=degrees%180?b:a;c.height=degrees%180?a:b
 ctx.translate(c.width/2,c.height/2);ctx.rotate(degrees*Math.PI/180)
 ctx.drawImage(source,(source.width-w)*x/100,(source.height-h)*y/100,w,h,-a/2,-b/2,a,b)
 if(cut){
 const data=ctx.getImageData(0,0,c.width,c.height),a=data.data
 for(let i=0;i<a.length;i+=4)if(Math.max(Math.abs(a[i]-a[0]),Math.abs(a[i+1]-a[1]),Math.abs(a[i+2]-a[2]))<=tolerance)a[i+3]=0
 ctx.putImageData(data,0,0)
 }
 },[source,ratio,degrees,x,y,cut,tolerance])
 async function open(file){
 say('Loading…')
 try{set(await createImageBitmap(file||await read()));say('')}catch{say('Choose the original photo below or reconnect Drive.')}
 }
 return <details className="toolkit"><summary>Crop & rotate</summary>
 <button type="button" disabled={!drive||busy} onClick={()=>open(null)}>Load Drive original</button>
 <label>Or open a local photo<input type="file" accept="image/png,image/jpeg,image/webp" onChange={e=>{if(e.target.files[0])open(e.target.files[0])}}/></label>
 {message&&<small>{message}</small>}
 {source&&<><canvas ref={preview} style={{width:'100%',maxHeight:310,objectFit:'contain'}}/>
 <button type="button" disabled={working} aria-busy={working} onClick={segment}>AI background removal</button><small>ISNet · 44 MB model download from Hugging Face. Runs in this browser.</small>
 <label className="check"><input type="checkbox" checked={cut} onChange={e=>key(e.target.checked)}/>Remove solid background</label>{cut&&<label>Top-left colour tolerance<input type="range" min={0} max={130} value={tolerance} onChange={e=>level(+e.target.value)}/></label>}
 <UiSelect value={ratio} items={['Original','Square','Portrait','Landscape']} onValueChange={crop}/>
 {ratio!=='Original'&&<><label>Horizontal<input type="range" value={x} onChange={e=>panX(+e.target.value)}/></label><label>Vertical<input type="range" value={y} onChange={e=>panY(+e.target.value)}/></label></>}
 <button type="button" onClick={()=>turn((degrees+90)%360)}>Rotate 90°</button>
 <button type="button" disabled={!drive||busy} onClick={()=>preview.current.toBlob(blob=>{
 if(!blob||blob.type!=='image/webp'||blob.size>5000000)return say('Choose a smaller crop or use a WebP-compatible browser.')
 upload([new File([blob],name.slice(0,90)+'-edit.webp',{type:blob.type})])
 },'image/webp',0.88)}>Upload edited copy</button>
 <small>New shared still image · up to 2400 px. Original stays unchanged.</small></>}
 </details>
}
