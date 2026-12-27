import {ArrowDown,ArrowUp,Copy,Eye,EyeOff,GripVertical,Monitor,Plus,Smartphone,Trash2,Undo2,Redo2,RotateCcw,Check,PanelsTopLeft} from 'lucide-react'
import {design,defaults,section,sectionTypes,shelfSources} from '../../design.mjs'
import {storefront} from '../../live/catalog.mjs'
import {markets} from '../../shared.mjs'
import template from '../../live/shop.html'
import {React,screen,Dynamic,each,classes,computed,ref,reactive,Library,UiSelect,UiSuggest,ImageField,ReactPanel,TabsRoot,TabsList,TabsTrigger,TabsContent} from "./runtime"
export default screen((props,{emit,expose,onMounted,onBeforeUnmount,watch,watchEffect})=>{











const tr=(en:string,ar:string)=>props.ar?ar:en
const clone=(v:any)=>JSON.parse(JSON.stringify(v))
const theme=ref<any>(design(props.config.themeDraft??props.config.theme))
const destinations=computed(()=>['/','/#catalogue',...theme.value.pages.filter((p:any)=>p.slug).map((p:any)=>'/pages/'+p.slug),...props.rows.map(r=>'/products/'+r.sku)])
const lang=ref(props.ar?1:0),tab=ref('Sections'),panel=ref(''),device=ref('Desktop'),kind=ref('Banner'),view=ref('/'),previewMarket=ref(props.market),frame=ref(''),error=ref(''),issue=ref(''),drag=ref(-1),title=ref(''),canvas=ref<HTMLElement>(),canvasWidth=ref(650)
const start=JSON.stringify(theme.value),history=ref([start]),cursor=ref(0)
const dirty=computed(()=>JSON.stringify(theme.value)!==start)
const published=computed(()=>JSON.stringify(design(props.config.theme))===JSON.stringify(theme.value))
const active=computed(()=>props.rows.filter(r=>r.status==='Active'&&r.prices[previewMarket.value]&&r.image&&(theme.value.features.showSold||r.prices[previewMarket.value].stock)))
const options=computed(()=>[...new Set(props.rows.flatMap(p=>p.collections||[]))].sort())
const categories=computed(()=>[...new Set(props.rows.map(p=>p.category))].sort())
const tabs=['Sections','Layout','Navigation','Pages','Product','Cart','Text']
const names:Record<string,string>={Sections:'الأقسام',Layout:'التصميم',Navigation:'القوائم',Pages:'الصفحات',Product:'المنتج',Cart:'السلة',Text:'النصوص',Hero:'الغلاف',Catalogue:'الكتالوج','Product shelf':'مجموعة منتجات',Collections:'المجموعات',Banner:'لافتة',FAQ:'الأسئلة',Markets:'الأسواق'}
const translate=(n:string)=>props.ar&&names[n]||n
const features:Record<string,string>={announcement:'Announcement bar',search:'Search field',sort:'Sort control',category:'Category filter',collections:'Collection filters',wishlist:'Wishlist',quickAdd:'Quick add to bag',brand:'Brand / category',showSold:'Include sold-out products',stock:'Quantity in stock',related:'Related items',showGallery:'Gallery thumbnails',footerLinks:'Social & policy links',showCode:'Coupon field',emptyMarkets:'Market cards before launch'}
const groups:Record<string,string[]>={Text:['announcement','homeTitle','homeMeta','emptyTitle','emptyText','markets','search','all','footer'],Product:['add','options','sold','related','back','closed','cod'],Cart:['bag','wishlist','emptyBag','checkout','browse','cartNote','orderNote','place','received']}
const labels:Record<string,string>={homeTitle:'Home SEO title',homeMeta:'Home meta description',emptyTitle:'Pre-launch headline',emptyText:'Pre-launch message',markets:'Market heading',all:'Category selector',closed:'Checkout closed',orderNote:'Before placing order',cartNote:'Bag note',place:'Submit order',received:'Confirmation heading',add:'Add to bag',sold:'Sold out',options:'View options',cod:'Cash on delivery',browse:'Continue browsing'}
const rowWidth=computed(()=>device.value==='Mobile'?390:1220)
const scale=computed(()=>Math.min(1,canvasWidth.value/rowWidth.value))
const width=computed(()=>rowWidth.value+'px')
let observer:ResizeObserver,timeout:any,recordTimer:any
function record(){const s=JSON.stringify(theme.value);if(s===history.value[cursor.value])return;history.value.splice(cursor.value+1);history.value.push(s);if(history.value.length>35)history.value.shift();cursor.value=history.value.length-1}
function undo(step:number){record();const n=cursor.value+step;if(n<0||n>=history.value.length)return;cursor.value=n;theme.value=JSON.parse(history.value[n]);panel.value=''}
function preview(){
 try{
 const themeData=design(theme.value)
 const u=new URL(view.value||'/',location.origin);u.searchParams.set('market',previewMarket.value);u.searchParams.set('lang',lang.value?'ar':'en')
 const rows=view.value==='/launch'?[]:props.rows
 const out=storefront(u,rows,template,{...props.config,theme:themeData},true)
 frame.value=out.body
 issue.value=out.status===404?tr('This item is unavailable in the selected market.','غير متوفر في هذا السوق'):''
 }catch(e:any){issue.value=e.message}
}
watch(theme,()=>{emit('changed',dirty.value);clearTimeout(recordTimer);recordTimer=setTimeout(record,500)},{deep:true})
watch([theme,view,lang,previewMarket],()=>{error.value='';clearTimeout(timeout);timeout=setTimeout(preview,260)},{deep:true})
onMounted(()=>{observer=new ResizeObserver(([e])=>canvasWidth.value=e.contentRect.width);observer.observe(canvas.value!);preview()})
onBeforeUnmount(()=>{observer?.disconnect();clearTimeout(timeout);clearTimeout(recordTimer);emit('changed',false)})
function select(name:string){tab.value=name;panel.value='';if(name==='Product'&&active.value.length)view.value='/products/'+active.value[0].sku;else if(name==='Pages'&&theme.value.pages.find((p:any)=>p.visible&&p.slug))view.value='/pages/'+theme.value.pages.find((p:any)=>p.visible&&p.slug).slug;else if(name==='Cart')view.value='/bag';else view.value='/'}
function move(list:any[],from:number,to:number){if(from<0||to<0||to>=list.length||from===to)return;list.splice(to,0,list.splice(from,1)[0]);panel.value='';drag.value=-1}
function toggle(k:string){panel.value=panel.value===k?'':k}
function add(){
 if(tab.value==='Sections'){theme.value.sections.push(section(kind.value));panel.value='s'+(theme.value.sections.length-1)}
 else if(tab.value==='Navigation'){theme.value.links.push({title:['',''],area:'Header',href:'',visible:true});panel.value='m'+(theme.value.links.length-1)}
 else{theme.value.pages.push({title:['',''],copy:['',''],area:'Footer',slug:'',image:'',visible:true});panel.value='m'+(theme.value.pages.length-1)}
}
const list=computed(()=>tab.value==='Navigation'?theme.value.links:theme.value.pages)
function act(action:string){
 try{
 if(action==='reset'){if(confirm('Reset this draft to the current live layout?'))theme.value=design(props.config.theme);return}
 if(action==='revert'){theme.value=design(props.config.previousTheme);preview();return}
 const d=design(theme.value,action==='publish')
 const cfg=clone(props.config)
 if(action==='publish'){
 if(!d.sections.some((s:any)=>s.visible))throw Error('Enable at least one section.')
 if(!confirm(tr('Publish this design for all markets?','نشر التصميم لجميع الأسواق؟')))return
 cfg.previousTheme=design(cfg.theme);cfg.theme=d;delete cfg.themeDraft
 }else cfg.themeDraft=d
 emit('commit',cfg,action)
 }catch(e:any){error.value=e.message}
}

return function draw() {
  const {
    ar,
    config,
    market,
    rows
  } = props;
  return <><div className={classes("studio")}><div className={classes("studioBar")}><div className={classes("row")}><span className={classes("chip", {
            Active: published.value
          })}>{dirty.value ? tr('Unsaved', 'غير محفوظ') : published.value ? tr('Live', 'مباشر') : tr('Saved draft', 'مسودة محفوظة')}</span><button disabled={!cursor.value && !dirty.value} title="Undo" onClick={($event: any) => {
            undo(-1);
          }}><Undo2 /></button><button title="Redo" disabled={cursor.value >= history.value.length - 1} onClick={($event: any) => {
            undo(1);
          }}><Redo2 /></button><button title="Reset to published" onClick={($event: any) => {
            act('reset');
          }}><RotateCcw />{tr('Reset', 'إعادة')}</button>{config.previousTheme ? <button onClick={($event: any) => {
            act('revert');
          }}>{tr('Load previous version', 'الإصدار السابق')}</button> : null}</div><div className={classes("row")}><button onClick={($event: any) => {
            act('draft');
          }}>{tr('Save draft', 'حفظ المسودة')}</button><button className={classes("primary")} onClick={($event: any) => {
            act('publish');
          }}><Check />{tr('Publish', 'نشر')}</button></div></div>{error.value ? <p className={classes("error")}>{error.value}</p> : null}<div className={classes("workbench")}><div className={classes("controls box")}><div className={classes("tabs")}>{each(tabs, n => <button className={classes({
              chosen: tab.value === n
            })} onClick={($event: any) => {
              select(n);
            }}>{translate(n)}</button>)}</div><div className={classes("row")}>{each(['EN', 'AR'], (l, i) => <button className={classes({
              primary: lang.value === i
            })} onClick={($event: any) => {
              lang.value = i;
            }}>{l}</button>)}<p>{tr('Editing language', 'لغة التحرير')}</p></div>{tab.value === 'Sections' ? <React.Fragment><div className={classes("row")}><UiSelect value={kind.value ?? ""} aria-label="Section type" items={sectionTypes.map(value => ({
                value,
                label: translate(value),
                disabled: value === 'Catalogue' && theme.value.sections.some(s => s.type === value)
              }))} onValueChange={($event: any) => {
                kind.value = $event;
              }} /><button disabled={kind.value === 'Catalogue' && theme.value.sections.some(s => s.type === kind.value)} onClick={($event: any) => {
                add();
              }}><Plus />{tr('Add', 'إضافة')}</button></div><p>{tr('Drag or use arrows to reorder. Product sections use your live catalogue.', 'اسحب أو استخدم الأسهم لترتيب الأقسام.')}</p>{each(theme.value.sections, (s, i) => <div key={i} className={classes("entity")} onDragOver={($event: any) => {
              $event.preventDefault();
              true($event);
            }} onDrop={($event: any) => {
              $event.preventDefault();
              move(theme.value.sections, drag.value, i);
            }}><div className={classes("entityRow", {
                muted: !s.visible
              })}><button draggable="true" className={classes("plain grow")} onDragStart={($event: any) => {
                  drag.value = i;
                }} onDragEnd={($event: any) => {
                  drag.value = -1;
                }} onClick={($event: any) => {
                  toggle('s' + i);
                }}><GripVertical /><span>{s.title[lang.value] || translate(s.type)}</span></button><button title="Move up" disabled={!i} onClick={($event: any) => {
                  move(theme.value.sections, i, i - 1);
                }}><ArrowUp /></button><button title="Move down" disabled={i === theme.value.sections.length - 1} onClick={($event: any) => {
                  move(theme.value.sections, i, i + 1);
                }}><ArrowDown /></button><button title="Visibility" onClick={($event: any) => {
                  s.visible = !s.visible;
                }}><Dynamic as={s.visible ? Eye : EyeOff} /></button></div>{panel.value === 's' + i ? <div className={classes("inside")}><small>{translate(s.type)}</small><label>{tr('Heading', 'العنوان')}<input dir={lang.value ? 'rtl' : 'ltr'} value={s.title[lang.value] ?? ""} maxLength="200" placeholder={s.type === 'Hero' ? 'Store headline' : ''} onChange={($event: any) => {
                    s.title[lang.value] = $event.target.value;
                  }} /></label><label>{tr('Body', 'النص')}<textarea dir={lang.value ? 'rtl' : 'ltr'} value={s.copy[lang.value] ?? ""} maxLength="4000" onChange={($event: any) => {
                    s.copy[lang.value] = $event.target.value;
                  }} /></label>{['Hero', 'Text', 'Banner'].includes(s.type) ? <React.Fragment><ImageField value={s.image ?? ""} label={tr('Image', 'صورة')} onValueChange={($event: any) => {
                    s.image = $event;
                  }} /><label className={classes("check")}><input type="checkbox" checked={s.reverse ?? false} onChange={($event: any) => {
                      s.reverse = $event.target.checked;
                    }} />{tr('Image first', 'الصورة أولاً')}</label></React.Fragment> : null}{!['Catalogue', 'Markets'].includes(s.type) ? <React.Fragment><label>{tr('Button label', 'نص الزر')}<input value={s.button[lang.value] ?? ""} onChange={($event: any) => {
                      s.button[lang.value] = $event.target.value;
                    }} /></label><label>{tr('Destination', 'الوجهة')}<UiSuggest value={s.href ?? ""} items={destinations.value} placeholder="/#catalogue" onValueChange={($event: any) => {
                      s.href = $event;
                    }} /></label></React.Fragment> : null}{s.type === 'Product shelf' ? <React.Fragment><label>Source<UiSelect value={s.source ?? ""} items={shelfSources} onValueChange={($event: any) => {
                      s.source = $event;
                    }} onBlur={($event: any) => {
                      s.filter = '';
                    }} /></label>{s.source === 'Collection' || s.source === 'Category' ? <label>{s.source}<UiSelect value={s.filter ?? ""} items={s.source === 'Category' ? categories.value : options.value} onValueChange={($event: any) => {
                      s.filter = $event;
                    }} /></label> : null}{s.source === 'Manual' ? <label>SKUs · comma separated<input value={s.filter ?? ""} onChange={($event: any) => {
                      s.filter = $event.target.value;
                    }} /></label> : null}<label>Maximum products<input type="number" value={s.limit ?? ""} min="1" max="48" onChange={($event: any) => {
                      s.limit = $event.target.value === "" ? "" : Number($event.target.value);
                    }} /></label></React.Fragment> : null}<p>{tr('Markets · leave unchecked for all', 'الأسواق · اتركها فارغة للجميع')}</p><div className={classes("row")}>{each(markets, (currency, m) => <label className={classes("check")}><input type="checkbox" value={m} checked={s.markets.includes(m) ?? false} onChange={($event: any) => {
                      s.markets = $event.target.checked ? [...s.markets, m] : s.markets.filter(item => item !== m);
                    }} />{currency}</label>)}</div><div className={classes("row")}>{s.type !== 'Catalogue' ? <button onClick={($event: any) => {
                    theme.value.sections.splice(i + 1, 0, clone(s));
                  }}><Copy />{tr('Duplicate', 'نسخ')}</button> : null}<button className={classes("danger")} onClick={($event: any) => {
                    theme.value.sections.splice(i, 1);
                    panel.value = '';
                  }}><Trash2 />{tr('Remove', 'حذف')}</button></div></div> : null}</div>)}</React.Fragment> : null}{tab.value === 'Layout' ? <React.Fragment>{each(['background', 'ink', 'tint', 'heroColor'], k => <label className={classes("color")}>{k}<input type="color" value={theme.value[k] ?? ""} onChange={($event: any) => {
                theme.value[k] = $event.target.value;
              }} /></label>)}<label>Heading font<UiSelect value={theme.value.font ?? ""} items={['Serif', 'Sans']} onValueChange={($event: any) => {
                theme.value.font = $event;
              }} /></label><label>Card radius · {theme.value.radius} px<input type="range" value={theme.value.radius ?? ""} min="0" max="36" onChange={($event: any) => {
                theme.value.radius = $event.target.value === "" ? "" : Number($event.target.value);
              }} /></label><label>Desktop columns · {theme.value.columns}<input type="range" value={theme.value.columns ?? ""} min="2" max="5" onChange={($event: any) => {
                theme.value.columns = $event.target.value === "" ? "" : Number($event.target.value);
              }} /></label><label>Mobile columns · {theme.value.mobile}<input type="range" value={theme.value.mobile ?? ""} min="1" max="2" onChange={($event: any) => {
                theme.value.mobile = $event.target.value === "" ? "" : Number($event.target.value);
              }} /></label><label>Image format<UiSelect value={theme.value.ratio ?? ""} items={['Square', 'Portrait', 'Landscape']} onValueChange={($event: any) => {
                theme.value.ratio = $event;
              }} /></label><label>Default sort<UiSelect value={theme.value.sort ?? ""} items={['Featured', 'Lowest price', 'Highest price']} onValueChange={($event: any) => {
                theme.value.sort = $event;
              }} /></label>{each(features, (title, key) => <label className={classes("check")}><input type="checkbox" checked={theme.value.features[key] ?? false} onChange={($event: any) => {
                theme.value.features[key] = $event.target.checked;
              }} />{title}</label>)}<label>Low stock threshold<input type="number" min="0" max="9999" value={theme.value.low ?? ""} onChange={($event: any) => {
                theme.value.low = $event.target.value === "" ? "" : Number($event.target.value);
              }} /></label></React.Fragment> : null}{tab.value === 'Pages' || tab.value === 'Navigation' ? <React.Fragment>{tab.value === 'Navigation' ? <label className={classes("check")}><input type="checkbox" checked={theme.value.menuEnabled ?? false} onChange={($event: any) => {
                theme.value.menuEnabled = $event.target.checked;
              }} />Show header links</label> : null}<button onClick={($event: any) => {
              add($event);
            }}><Plus />{tab.value === 'Pages' ? tr('New page', 'صفحة جديدة') : tr('New link', 'رابط جديد')}</button>{each(list.value, (item, i) => <div className={classes("entity")}><div className={classes("entityRow")}><button className={classes("grow")} onClick={($event: any) => {
                  toggle('m' + i);
                }}><span>{item.title[lang.value] || item.title[0] || 'Untitled'}</span></button><button disabled={!i} onClick={($event: any) => {
                  move(list.value, i, i - 1);
                }}><ArrowUp /></button><button disabled={i === list.value.length - 1} onClick={($event: any) => {
                  move(list.value, i, i + 1);
                }}><ArrowDown /></button><button onClick={($event: any) => {
                  item.visible = !item.visible;
                }}><Dynamic as={item.visible ? Eye : EyeOff} /></button></div>{panel.value === 'm' + i ? <div className={classes("inside")}><label>Title<input value={item.title[lang.value] ?? ""} maxLength="200" onChange={($event: any) => {
                    item.title[lang.value] = $event.target.value;
                  }} /></label><label>Show in<UiSelect value={item.area ?? ""} items={tab.value === 'Pages' ? ['Header', 'Footer', 'Unlisted'] : ['Header', 'Footer']} onValueChange={($event: any) => {
                    item.area = $event;
                  }} /></label>{tab.value === 'Navigation' ? <label>Link<UiSuggest value={item.href ?? ""} items={destinations.value} placeholder="/#catalogue" onValueChange={($event: any) => {
                    item.href = $event;
                  }} /></label> : <React.Fragment><label>Page address · /pages/<input value={item.slug ?? ""} placeholder="about-us" onChange={($event: any) => {
                      item.slug = item.slug.toLowerCase();
                    }} onBlur={($event: any) => {
                      item.slug = item.slug.trim();
                    }} /></label><label>Content<textarea value={item.copy[lang.value] ?? ""} maxLength="12000" onChange={($event: any) => {
                      item.copy[lang.value] = $event.target.value;
                    }} /></label><ImageField value={item.image ?? ""} label="Image" onValueChange={($event: any) => {
                    item.image = $event;
                  }} />{item.slug && item.visible ? <button onClick={($event: any) => {
                    view.value = '/pages/' + item.slug;
                  }}>Preview page</button> : null}</React.Fragment>}<button className={classes("danger")} onClick={($event: any) => {
                  list.value.splice(i, 1);
                  panel.value = '';
                }}>Remove</button></div> : null}</div>)}</React.Fragment> : null}{groups[tab.value] ? <React.Fragment>{tab.value === 'Product' ? <React.Fragment><h2>Product layout</h2>{each(theme.value.blocks, (k, i) => <div className={classes("entityRow")}><span className={classes("grow")}>{k}</span><button disabled={!i} onClick={($event: any) => {
                  move(theme.value.blocks, i, i - 1);
                }}><ArrowUp /></button><button disabled={i === theme.value.blocks.length - 1} onClick={($event: any) => {
                  move(theme.value.blocks, i, i + 1);
                }}><ArrowDown /></button></div>)}</React.Fragment> : null}{tab.value === 'Text' ? <ImageField value={theme.value.emptyImage ?? ""} label="Pre-launch image" onValueChange={($event: any) => {
              theme.value.emptyImage = $event;
            }} /> : null}{each(groups[tab.value], k => <label>{labels[k] || k}<textarea rows="2" dir={lang.value ? 'rtl' : 'ltr'} maxLength="700" value={theme.value.labels[k][lang.value] ?? ""} onChange={($event: any) => {
                theme.value.labels[k][lang.value] = $event.target.value;
              }} /></label>)}</React.Fragment> : null}</div><div className={classes("previewPane")}><div className={classes("previewBar")}><UiSelect aria-label="Preview screen" value={view.value ?? ""} items={[{
              value: '/',
              label: 'Home'
            }, {
              value: '/launch',
              label: 'Pre-launch'
            }, {
              value: '/bag',
              label: 'Bag'
            }, ...theme.value.pages.filter(p => p.visible && p.slug).map(p => ({
              value: '/pages/' + p.slug,
              label: p.title[lang.value] || p.slug
            })), ...active.value.map(r => ({
              value: '/products/' + r.sku,
              label: r.sku + ' · ' + r.title
            }))]} onValueChange={($event: any) => {
              view.value = $event;
            }} /><UiSelect value={previewMarket.value ?? ""} aria-label="Preview market" items={config.activeMarkets.map(value => ({
              value,
              label: markets[value]
            }))} onValueChange={($event: any) => {
              previewMarket.value = $event;
            }} /><button aria-label="Desktop" className={classes({
              primary: device.value === 'Desktop'
            })} onClick={($event: any) => {
              device.value = 'Desktop';
            }}><Monitor /></button><button aria-label="Mobile" className={classes({
              primary: device.value === 'Mobile'
            })} onClick={($event: any) => {
              device.value = 'Mobile';
            }}><Smartphone /></button></div>{issue.value ? <p className={classes("error")}>{issue.value}</p> : null}<div ref={el => {
            canvas.value = el;
          }} className={classes("screen")}><div className={classes("stage")} style={Object.assign({}, {
              width: rowWidth.value * scale.value + 'px'
            })}><iframe sandbox="allow-scripts" title="Store preview" srcDoc={frame.value} style={Object.assign({}, {
                width: width.value,
                transform: 'scale(' + scale.value + ')',
                height: Math.ceil(635 / scale.value) + 'px'
              })} /></div></div><p>{tr('Preview only · use the toolbar to switch pages. Publishing does not enable checkout.', 'معاينة فقط · اختر الصفحة من الشريط. النشر لا يفعّل الدفع.')}</p></div></div></div></>;
}
})
