<script setup lang="ts">
import {UploadCloud,Image as Photo,Check,Trash2,Search} from '@lucide/vue'
import UiSelect from './UiSelect.vue'
const props=defineProps<{ar:boolean,links:string[],rows:any[],thumb:Function,drive:boolean,busy:boolean,error:string,demo:boolean,inline?:boolean,meta:any,used:string[],queue:any[],stored:string[]}>()
const emit=defineEmits(['connect','upload','clear','remove','rename','retry'])
const tr=(a:string,b:string)=>props.ar?b:a
const dialog=ref<HTMLDialogElement>(),file=ref<HTMLInputElement>(),query=ref(''),source=ref(''),category=ref(''),candidate=ref(''),failed=ref(false),ready=ref(false),count=ref(24),drag=ref(false),sort=ref('recent'),title=ref(''),dimensions=ref('')
let choose:Function=()=>{}
function reset(){query.value='';source.value='';category.value='';count.value=24;sort.value='recent'}
function open(fn:Function){choose=fn;reset();select('');emit('clear');dialog.value?.showModal()}
function select(u:string){
 if(candidate.value===u)return
 candidate.value=u;failed.value=false;ready.value=false;dimensions.value='';title.value=props.meta[u]?.name||''
}
function uploaded(u:string){reset();select(u)}
function apply(){if(!candidate.value||props.busy)return;choose(candidate.value);dialog.value?.close()}
function preview(e:any){ready.value=true;dimensions.value=e.target.naturalWidth+' × '+e.target.naturalHeight}
function files(list?:FileList|null){
 drag.value=false
 if(props.busy||props.demo||!list?.length)return
 emit('upload',Array.from(list))
 if(file.value)file.value.value=''
}
defineExpose({open,uploaded})
watch(()=>props.links,links=>{if(!links.includes(candidate.value))select('')})
const entries=computed(()=>{
 const map=new Map<string,any[]>()
 for(const p of props.rows)for(const u of [p.image,...p.gallery||[]]){
 if(!map.has(u))map.set(u,[])
 map.get(u)!.push(p)
 }
 const used=new Set(props.used)
 const result=props.links.map((u,i)=>{
 const products=map.get(u)||[],drive=u.startsWith('https://drive.google.com/')
 const name=props.meta[u]?.name||products[0]?.title||tr('Image ','صورة ')+(i+1)
 return {u,products,drive,name,used:used.has(u),text:[name,...products.flatMap(p=>[p.title,p.arabic,p.sku,p.category])].join(' ').toLowerCase()}
 }).filter(x=>x.text.includes(query.value.trim().toLowerCase())&&(!category.value||x.products.some(p=>p.category===category.value))&&(!source.value||(source.value==='drive'?x.drive:source.value==='used'?x.used:!x.used)))
 return sort.value==='name'?result.sort((a,b)=>a.name.localeCompare(b.name)):result
})
const chosen=computed(()=>entries.value.find(x=>x.u===candidate.value))
watch([query,category,source],()=>{count.value=24;if(!chosen.value)select('')})
</script>
<template>
<component :is="inline?'section':'dialog'" ref="dialog" class="mediaBox" aria-label="Media library" @cancel="busy&&$event.preventDefault()" @dragover.prevent @drop.prevent="files($event.dataTransfer?.files)">
<div class="bar"><h2>{{tr('Media library','مكتبة الوسائط')}} · {{links.length}}</h2>
<button v-if="!inline" type="button" :disabled="busy" @click="dialog?.close()" aria-label="Close">×</button></div>
<div class="drop" :class="{drag}" @dragover.prevent="drag=true" @dragleave="drag=false">
<UploadCloud :size="30"/><div><strong>{{tr('Drop images here','أفلت الصور هنا')}}</strong>
<p>{{demo?tr('Demo · uploads disabled','العرض التجريبي · الرفع معطل'):tr('JPG, PNG, WebP · 5 MB each · Up to 20 files','حتى 20 صورة · 5 ميغابايت لكل صورة')}}</p></div>
<input ref="file" type="file" hidden multiple accept="image/webp,image/jpeg,image/png" @change="files(file?.files)">
<button type="button" class="primary" :disabled="busy||demo" @click="drive?file?.click():emit('connect')">{{drive?tr('Choose files','اختر الملفات'):tr('Connect Drive','ربط درايف')}}</button></div>
<p v-if="!demo">{{tr('Uploads are shared with anyone who has the link.','الصور المرفوعة متاحة لمن يملك الرابط.')}}</p>
<p v-if="!inline&&error" class="error">{{error}}</p>
<div v-if="queue.length" class="queue" aria-live="polite">
<progress :value="queue.filter(x=>x.done).length" :max="queue.length"/>
<div v-for="q in queue" class="bar"><span>{{q.file.name}}</span><b>{{q.state}}</b><button type="button" v-if="q.retry" :disabled="busy" @click="emit('retry',q)">{{tr('Retry','إعادة المحاولة')}}</button></div></div>
<div class="filters">
<label class="searchFile"><Search :size="16"/><input type="search" v-model="query" :placeholder="tr('Search name or SKU','البحث بالاسم أو الرمز')"></label>
<UiSelect v-model="source" aria-label="Usage" :items="[{value:'',label:tr('All images','كل الصور')},{value:'drive',label:'Google Drive'},{value:'used',label:tr('In use','مستخدمة')},{value:'free',label:tr('Unused','غير مستخدمة')}]"/>
<UiSelect v-model="category" aria-label="Category" :items="[{value:'',label:tr('All categories','كل الفئات')},...new Set(rows.map(p=>p.category))]"/>
<UiSelect v-model="sort" aria-label="Order" :items="[{value:'recent',label:tr('Library order','ترتيب المكتبة')},{value:'name',label:tr('Name A–Z','الاسم')}]"/>
</div>
<div class="content" :class="{selected:chosen}">
<div><div class="assets">
<button v-for="x in entries.slice(0,count)" type="button" :aria-pressed="candidate===x.u" @click="select(x.u)" :key="x.u">
<img :src="thumb(x.u)" loading="lazy" referrerpolicy="no-referrer" alt=""><span>{{x.name}}</span><Check v-if="candidate===x.u" :size="20"/></button></div>
<div v-if="!entries.length" class="empty"><Photo/><p>{{links.length?tr('No matching images','لا توجد نتائج'):tr('Upload images to start your library','ارفع الصور للبدء')}}</p></div>
<button type="button" v-if="entries.length>count" @click="count+=24">{{tr('Load more','عرض المزيد')}}</button></div>
<div class="detail" v-if="chosen"><div class="bar"><strong>{{chosen.name}}</strong><button type="button" aria-label="Clear selection" @click="select('')">×</button></div>
<img :key="candidate" :src="thumb(candidate)" @load="preview" @error="failed=true" referrerpolicy="no-referrer" alt="">
<p v-if="failed">{{tr('Preview unavailable. Check Drive sharing.','تعذرت المعاينة. تحقق من المشاركة.')}}</p>
<p>{{dimensions}} {{meta[candidate]?.bytes?' · '+Math.ceil(meta[candidate].bytes/1024)+' KB':''}}</p>
<p>{{chosen.used?tr('In use','مستخدمة'):tr('Unused','غير مستخدمة')}} · {{chosen.products.map(p=>p.sku).join(', ')}}</p>
<template v-if="inline">
<label>{{tr('Library name','اسم الصورة')}}<input maxlength="120" v-model.trim="title" :placeholder="chosen.name"></label>
<button type="button" :disabled="busy||!title||title===chosen.name" @click="emit('rename',candidate,title)">{{tr('Rename','إعادة التسمية')}}</button>
<button type="button" class="danger" v-if="!chosen.used&&stored.includes(candidate)" :disabled="busy" @click="emit('remove',candidate)"><Trash2/>{{tr('Remove from library','إزالة من المكتبة')}}</button>
</template>
<button v-else type="button" class="primary" :disabled="!ready||busy" @click="apply">{{tr('Use image','استخدام الصورة')}}</button>
</div></div>
</component>
</template>
<style scoped>
.mediaBox{padding:20px;border:1px solid #dbe4db;border-radius:16px;color:inherit;background:white;min-width:0}
dialog.mediaBox{width:min(960px,94vw);max-height:90dvh;box-shadow:0 20px 100px #091d1555}dialog::backdrop{background:#071b1480}
.drop{border:1.5px dashed #85a696;padding:22px;border-radius:14px;display:flex;align-items:center;justify-content:center;gap:16px;flex-wrap:wrap;background:#f5f9f4;color:#154432;margin:16px 0 6px}.drop.drag{background:#d6ecd9;outline:2px solid #286147}.drop p{margin:0}
.filters{display:flex;gap:10px;flex-wrap:wrap;margin-block:18px}.searchFile{display:flex;align-items:center;gap:6px;flex:1 1 185px;min-width:0}.searchFile input{width:100%}.assets{display:grid;grid-template-columns:repeat(auto-fill,minmax(min(132px,100%),1fr));gap:12px;padding:3px}.assets button{display:grid;position:relative;min-width:0;height:auto;padding:8px;background:#faf9f5}.assets button[aria-pressed=true]{outline:2px solid var(--g);background:#eef5eb;color:var(--g)}.assets span{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.assets img{width:100%;aspect-ratio:1;object-fit:contain}.assets svg{position:absolute;right:8px;top:8px;background:#154432;color:white;border-radius:50%}
.selected{display:grid;grid-template-columns:minmax(0,1fr) 245px;gap:16px}.detail{display:grid;align-self:start;position:sticky;top:10px;gap:10px;min-width:0;background:#f4f6f2;padding:14px;border-radius:12px;overflow-wrap:anywhere}.detail img{height:145px;width:100%;object-fit:contain}.detail p{margin:0}.queue{max-height:145px;overflow:auto;overflow-wrap:anywhere}.queue progress{width:100%;accent-color:#154432}
@media(max-width:700px){.selected{grid-template-columns:100%}.detail{grid-row:1;position:static}.mediaBox{padding:12px}.assets{grid-template-columns:repeat(2,minmax(0,1fr))}.detail img{height:85px}.filters{gap:6px}}
</style>
