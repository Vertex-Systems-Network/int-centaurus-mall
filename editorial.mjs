import {rtl} from './world.mjs'
import {discussionView} from './discussion.mjs'
import {formatArticle,languages,pathFor,visible} from './publishing.mjs'
const esc=s=>String(s||'').replace(/[&<>"']/g,v=>'&#'+v.charCodeAt(0)+';')
export function editorial(url,cfg,c){
 const [,base,slug,extra]=url.pathname.split('/')
 const kind=base===c.paths.page?'page':base===c.paths.post?'post':''
 if(!kind||extra!==undefined)return
 const lang=c.languages.includes(url.searchParams.get('lang'))?url.searchParams.get('lang'):c.defaultLanguage||'en'
 const docs=visible(c,lang).filter(d=>d.kind===kind)
 const d=docs.find(x=>x.slug===slug),blog='/'+c.paths.post+'?lang='+lang
 if(!d&&(kind!=='post'||slug))return
 const title=d?.title||'Blog',name=cfg.name||'Store',header=esc(name)
 const literal=x=>esc(x).replaceAll('{{store}}',()=>header).replaceAll('{{email}}',()=>esc(cfg.email))
 const photo=x=>x.image?'<img src="'+esc(x.image)+'" alt="'+esc(x.title)+'">':''
 const menu=c.docs.filter(v=>v.status==='Published'&&v.group===d?.group&&c.languages.includes(v.lang)).map(v=>'<a hreflang="'+v.lang+'" href="'+pathFor(c,v)+'">'+languages[v.lang]+'</a>').join(' ')
 const posts=docs.filter(x=>x.id!==d?.id).sort((a,b)=>b.date.localeCompare(a.date)).map(x=>'<article><a href="'+pathFor(c,x)+'">'+photo(x)+'<h2>'+esc(x.title)+'</h2></a><small>'+esc(x.date)+' · '+esc(x.category)+'</small><p>'+literal(x.summary||x.body.slice(0,180))+'</p></article>').join('')
 return '<!doctype html><html lang="'+(d?.lang||lang)+'" dir="'+(rtl(d?.lang||lang)?'rtl':'ltr')+'"><meta charset=utf-8><meta name=viewport content="width=device-width,initial-scale=1"><title>'+esc(d?.seo||title)+' · '+header+'</title><meta name=description content="'+esc(d?.summary||d?.body.slice(0,155)||title)+'"><link rel=icon href="'+esc(cfg.mark||'/store-icon')+'"><link rel=canonical href="'+esc(url.origin+(d?pathFor(c,d):blog))+'"><style>body{margin:0 auto;max-width:900px;padding:5%;font:17px/1.7 system-ui;color:#20382b}nav,section{display:flex;gap:18px;flex-wrap:wrap}nav{border-bottom:1px solid #dfd8cb;padding-bottom:18px}a{color:#154631}nav a:first-child{margin-inline-end:auto;font-weight:700}img{width:100%;max-height:440px;object-fit:cover;border-radius:16px}article{flex:1 1 240px;background:#faf7f1;padding:18px;border-radius:16px}main p{white-space:pre-wrap;overflow-wrap:anywhere}h1{font-size:clamp(28px,5vw,48px);line-height:1.2}</style><nav><a href="/?lang='+lang+'">'+header+'</a>'+menu+'<a href="'+blog+'">Blog</a></nav><main><h1>'+esc(title)+'</h1>'+(d?'<small>'+esc([d.date,d.author,d.category].filter(Boolean).join(' · '))+'</small>'+photo(d)+'<div>'+formatArticle(d.body).replaceAll('{{store}}',()=>header).replaceAll('{{email}}',()=>esc(cfg.email))+'</div>'+(d.group==='contact'&&cfg.email?'<a href="mailto:'+esc(cfg.email)+'">'+esc(cfg.email)+'</a>':''):'')+discussionView(d)+'</main>'+(kind==='post'?'<section>'+posts+'</section>':'')+'</html>'
}
