const b64=s=>btoa(Array.from(new TextEncoder().encode(s),n=>String.fromCharCode(n)).join(''))
export const smtpOn=e=>!!(e.SMTP_HOST&&e.SMTP_USER&&e.SMTP_PASSWORD&&e.SMTP_FROM&&e.SMTP_PORT)
export function smtpCheck(e){
 if(!/^(?:[a-z0-9][a-z0-9-]*\.)+[a-z]{2,}$/i.test(e.SMTP_HOST)||!['465','587'].includes(e.SMTP_PORT)||!/^[^\s<>@]+@[^\s<>@]+$/.test(e.SMTP_FROM))throw Error('Check SMTP hostname, secure port and sender email.')
}
export async function smtp(e,to,subject,text,html='',connectFn){
 smtpCheck(e)
 if(to&&!/^[^\s<>@]+@[^\s<>@]+$/.test(to))throw Error('Invalid recipient')
 const connect=connectFn||(typeof __ICM_CF__!=='undefined'?__icmSocket:null)
 const upgrade=e.SMTP_PORT==='587'
 let socket=connect({hostname:e.SMTP_HOST,port:+e.SMTP_PORT},{secureTransport:upgrade?'starttls':'on'})
 const timeout=setTimeout(()=>socket.close().catch(()=>{}),18000)
 let reader,writer,buf=''
 const init=()=>{reader=socket.readable.getReader();writer=socket.writable.getWriter()}
 const release=()=>{reader.releaseLock();writer.releaseLock()}
 const cmd=async(line,code)=>{
 if(line)await writer.write(new TextEncoder().encode(line+'\r\n'))
 let response=''
 for(;;){
 while(!buf.includes('\n')){
 const {done,value}=await reader.read()
 if(done||buf.length>65536)throw Error('SMTP disconnected')
 buf+=new TextDecoder().decode(value)
 }
 const i=buf.indexOf('\n'),s=buf.slice(0,i).trim();buf=buf.slice(i+1)
 if(Number(s.slice(0,3))!==code)throw Error('SMTP response '+s.slice(0,3))
 response+=s+'\n'
 if(s[3]!=='-')return response
 }
 }
 try{
 init();await cmd('',220)
 const hello='EHLO '+e.SMTP_FROM.split('@')[1]
 await cmd(hello,250)
 if(upgrade){
 await cmd('STARTTLS',220);release();buf='';socket=socket.startTls();init();await cmd(hello,250)
 }
 await cmd('AUTH LOGIN',334);await cmd(b64(e.SMTP_USER),334);await cmd(b64(e.SMTP_PASSWORD),235)
 if(to){
 await cmd('MAIL FROM:<'+e.SMTP_FROM+'>',250);await cmd('RCPT TO:<'+to+'>',250);await cmd('DATA',354)
 const boundary='icm'+crypto.randomUUID()
 const part=(kind,value)=>['--'+boundary,'Content-Type: text/'+kind+'; charset=utf-8','Content-Transfer-Encoding: base64','',b64(value).match(/.{1,76}/g)?.join('\r\n')||'']
 const lines=['From: '+e.SMTP_FROM,'To: '+to,'Date: '+new Date().toUTCString(),'Message-ID: <'+boundary+'@'+e.SMTP_FROM.split('@')[1]+'>','Subject: =?UTF-8?B?'+b64(subject)+'?=','MIME-Version: 1.0','Content-Type: multipart/alternative; boundary="'+boundary+'"','',...part('plain',text),...(html?part('html',html):[]),'--'+boundary+'--','.']
 await cmd(lines.join('\r\n'),250)
 }
 await cmd('QUIT',221).catch(()=>{})
 }finally{clearTimeout(timeout);release();await socket.close().catch(()=>{})}
}
