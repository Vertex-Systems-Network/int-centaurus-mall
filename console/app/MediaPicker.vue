<script setup lang="ts">
const props=defineProps<{ar:boolean,links:string[],rows:any[],thumb:Function,drive:boolean,busy:boolean,error:string,demo:boolean}>()
const emit=defineEmits(['connect','upload','clear'])
const tr=(a:string,b:string)=>props.ar?b:a
const dialog=ref<HTMLDialogElement>(),file=ref<HTMLInputElement>(),query=ref(''),source=ref(''),category=ref(''),candidate=ref(''),failed=ref(false),ready=ref(false),count=ref(24)
let choose:Function=()=>{}
function open(fn:Function){
 choose=fn;failed.value=false;ready.value=false;query.value='';source.value='';category.value='';candidate.value='';count.value=24;emit('clear');dialog.value?.showModal()
}
function select(u:string){if(u===candidate.value)return;candidate.value=u;failed.value=false;ready.value=false}
function apply(){if(!ready.value||props.busy)return;choose(candidate.value);dialog.value?.close()}
defineExpose({open,select})
const safe=computed(()=>{try{const u=new URL(candidate.value);return u.protocol==='https:'&&!u.username&&!u.password&&candidate.value.length<=1500}catch{return false}})
const entries=computed(()=>{
 const map=new Map<string,any[]>()
 for(const p of props.rows)for(const u of [p.image,...p.gallery||[]]){
 if(!map.has(u))map.set(u,[])
 map.get(u)!.push(p)
 }
 return props.links.map(u=>{
 const products=map.get(u)||[]
 const drive=u.startsWith('https://drive.google.com/')
 return {u,products,drive,title:products[0]?.title||u.split('/').pop(),text:[u,...products.flatMap(p=>[p.title,p.arabic,p.sku,p.category])].join(' ').toLowerCase()}
 }).filter(x=>x.text.includes(query.value.trim().toLowerCase())&&(!category.value||x.products.some(p=>p.category===category.value))&&(!source.value||(source.value==='drive'?x.drive:source.value==='external'?!x.drive:!x.products.length)))
})
</script>
<template>
<dialog ref="dialog" aria-labelledby="imageTitle" @cancel="busy&&$event.preventDefault()">
<div class="bar"><h2 id="imageTitle">{{tr('Choose media','اختيار الوسائط')}}</h2><button type="button" :disabled="busy" @click="dialog?.close()" aria-label="Close">×</button></div>
<div class="filters">
<input type="search" v-model="query" :placeholder="tr('Search name, SKU or URL','بحث بالاسم أو الرمز أو الرابط')">
<select v-model="source" aria-label="Source"><option value="">{{tr('All sources','كل المصادر')}}</option><option value="drive">Google Drive</option><option value="external">HTTPS</option><option value="free">{{tr('Outside products','خارج المنتجات')}}</option></select>
<select v-model="category" aria-label="Category"><option value="">{{tr('All categories','كل الفئات')}}</option><option v-for="c in [...new Set(rows.map(p=>p.category))]">{{c}}</option></select>
</div>
<div class="filters"><input type="url" maxlength="1500" :value="candidate" @input="select(($event.target as HTMLInputElement).value.trim())" placeholder="https://…">
<input ref="file" type="file" hidden accept="image/webp,image/jpeg,image/png" @change="emit('upload',$event)">
<button type="button" id="driveUpload" :disabled="busy||demo" @click="drive?file?.click():emit('connect')">{{drive?tr('Upload image','رفع صورة'):tr('Connect Drive to upload','ربط درايف للرفع')}}</button></div>
<p>{{demo?tr('Demo · uploads disabled. Select a sample or paste an HTTPS link.','العرض التجريبي · الرفع معطل'):tr('JPG, PNG or WebP · up to 5 MB · Drive uploads are viewable by link.','حتى 5 ميغابايت · الصور متاحة بالرابط')}}</p>
<p v-if="error" class="error">{{error}}</p>
<div class="assets"><button v-for="x in entries.slice(0,count)" type="button" :class="{chosen:candidate===x.u}" @click="select(x.u)" :key="x.u"><img :src="thumb(x.u)" loading="lazy" referrerpolicy="no-referrer" alt=""><span>{{x.title}}</span></button>
<p v-if="!entries.length">{{tr('No matching images','لا توجد صور')}}</p></div>
<button type="button" v-if="entries.length>count" @click="count+=24">{{tr('Load more','عرض المزيد')}}</button>
<div class="bar foot"><img v-if="safe" :key="candidate" :src="thumb(candidate)" @load="ready=true" @error="failed=true" referrerpolicy="no-referrer" alt="">
<span v-if="failed||candidate&&!safe">{{tr('Check the public HTTPS image link','تحقق من رابط الصورة العام')}}</span>
<span v-else>{{entries.length}} {{tr('images','صور')}}</span>
<button type="button" class="primary" :disabled="!safe||!ready||busy" @click="apply">{{tr('Use image','استخدام الصورة')}}</button></div>
</dialog>
</template>
<style scoped>
dialog{width:min(850px,94vw);max-height:90dvh;border:0;border-radius:18px;padding:20px;color:inherit;box-shadow:0 20px 100px #091d1555}dialog::backdrop{background:#071b1480}.filters{display:flex;flex-wrap:wrap;gap:10px;margin-block:12px}.filters input{flex:2 1 210px}.filters select{flex:1 1 140px}.assets{display:grid;grid-template-columns:repeat(auto-fill,minmax(120px,1fr));gap:10px;padding:4px}.assets button{display:grid;min-width:0;height:auto;padding:8px}.assets button.chosen{outline:2px solid var(--g);background:#eef5eb;color:var(--g)}.assets span{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.assets img{width:100%;height:106px;object-fit:contain}.foot{position:sticky;bottom:-20px;padding-block:14px;background:white;border-top:1px solid #ddd}.foot img{height:55px;width:55px;object-fit:contain}
</style>
