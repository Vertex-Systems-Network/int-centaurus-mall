<script setup lang="ts">
import {stages} from '../../commerce.mjs'
import {markets} from '../../shared.mjs'
const props=defineProps<{page:string,ar:boolean,api:Function,money:Function,l:Function,initial:any}>()
const emit=defineEmits(['changed','refresh'])
const tr=(en:string,ar:string)=>props.ar?ar:en
const rows=ref<any[]>([]),current=ref<any>(null),q=ref(''),status=ref(''),market=ref(''),email=ref(''),offset=ref(0),total=ref(0),loading=ref(false),saving=ref(''),error=ref(''),saved=ref(false)
const customers=computed(()=>props.page==='Customers'&&!email.value)
const form=reactive<Record<string,string>>({carrier:'',tracking:'',note:''})
const changed=computed(()=>!!current.value&&Object.keys(form).some(k=>form[k]!== (current.value.details[k]||'')))
watch(changed,v=>emit('changed',v))
function focus(o:any){
 current.value=o;error.value='';saved.value=false
 for(const k of Object.keys(form))form[k]=o?.details[k]||''
}
const segment=ref(''),filters=ref<any>({})
async function search(start=0,fresh=true){
 if(loading.value)return
 loading.value=true;error.value=''
 if(fresh)filters.value={action:'search',segment:segment.value,view:customers.value?'Customers':'Orders',q:q.value,status:status.value,market:market.value,email:email.value}
 try{
 const list=await props.api('orders',{...filters.value,offset:start})
 rows.value=list;total.value=list[0]?.matches||0;offset.value=start
 }catch(e:any){rows.value=[];total.value=0;error.value=e.message}finally{loading.value=false}
}
function historyFor(value:string){
 email.value=value;q.value='';status.value='';search()
}
async function save(next=''){
 if(next&&!confirm(props.l(next)+'? '+(['Cancelled','Returned'].includes(next)?tr('Stock will be restored.','سيتم إرجاع المخزون.') :'')))return
 const o=current.value
 saving.value=next||'save';error.value='';saved.value=false
 try{
 const result=await props.api('orders',next?{id:o.id,status:next}:{id:o.id,action:'fulfillment',...form,version:o.details.version||0})
 if(next){emit('refresh');return}
 o.details=result.details;focus(o);saved.value=true
 }catch(e:any){error.value=e.message}finally{saving.value=''}
}
function back(){
 if(changed.value&&!confirm(props.l('Discard unsaved changes?')))return
 focus(null);if(!rows.value.length)search()
}
function printOrder(){window.print()}
onMounted(()=>props.initial?focus(props.initial):search())
</script>
<template>
<div v-if="error" class="error" role="alert">{{l(error)}}</div>
<template v-if="current">
<div class="bar noPrint"><button :disabled="!!saving" @click="back">← {{l(page)}}</button><button @click="printOrder">{{tr('Print packing slip','طباعة إيصال الشحن')}}</button></div>
<div class="split slip">
<section class="box"><small>{{l(current.status)}} · {{new Date(current.created_at).toLocaleString()}}</small><h2>#{{current.id.slice(0,8)}}</h2>
<div class="line" v-for="x in current.details.lines">{{x.title}} · {{x.sku}} × {{x.n}}<b>{{money(x.n*x.price,current.details.market)}}</b></div>
<div class="line" v-for="k in ['subtotal','shipping','discount']">{{l(k[0].toUpperCase()+k.slice(1))}} {{k==='discount'?current.details.code:''}}<b>{{money(current.details[k],current.details.market)}}</b></div>
<h2>COD · {{money(current.details.total,current.details.market)}}</h2>
<div class="row noPrint" style="flex-wrap:wrap"><button v-for="s in stages[current.status]" :disabled="changed||!!saving" :aria-busy="saving===s" @click="save(s)">{{l(s)}}</button></div>
<div class="noPrint"><h3>{{tr('Order history','سجل الطلب')}}</h3><p v-for="ev in [{status:'Pending',at:current.created_at},...current.details.history||[]]">{{l(ev.status)}} · {{new Date(ev.at).toLocaleString()}}</p></div>
</section>
<section class="box"><h2>{{l('Delivery details')}}</h2><p v-for="v in current.details.buyer">{{v}}</p><strong>{{current.details.market}} · {{current.details.carrier}} {{current.details.tracking}}</strong>
<fieldset class="noPrint" :disabled="!!saving"><label>{{tr('Carrier','شركة الشحن')}}<input maxlength="100" v-model="form.carrier"></label><label>{{tr('Tracking number','رقم التتبع')}}<input maxlength="150" v-model="form.tracking"></label><label>{{tr('Internal note','ملاحظة داخلية')}}<textarea maxlength="1500" v-model="form.note"/></label>
<button class="primary" :disabled="!changed" :aria-busy="saving==='save'" @click="save()">{{l('Save changes')}}</button><p v-if="saved&&!changed">{{l('Saved to Neon')}}</p></fieldset></section>
</div></template>
<section v-else class="box">
<button v-if="email" @click="historyFor('')" :disabled="loading">← {{l('Customers')}} · {{email}}</button>
<form class="filters" @submit.prevent="search()">
<input type="search" maxlength="300" v-model="q" :placeholder="tr('Search full history','بحث في كل السجلات')">
<select v-model="market" :aria-label="l('Market')"><option value="">{{tr('All markets','كل الأسواق')}}</option><option v-for="(code,m) in markets" :value="m">{{code}}</option></select>
<select v-if="customers" v-model="segment" :aria-label="l('Customers')"><option value="">{{tr('All customers','كل العملاء')}}</option><option value="first">{{tr('One order','طلب واحد')}}</option><option value="repeat">{{tr('Repeat buyers','عملاء متكررون')}}</option></select>
<select v-if="!customers"  v-model="status" :aria-label="l('Status')"><option value="">{{l('All statuses')}}</option><option v-for="s in Object.keys(stages)" :value="s">{{l(s)}}</option></select>
<button class="primary" :aria-busy="loading" :disabled="loading">{{tr('Search','بحث')}}</button>
</form>
<div v-if="loading" class="bones"><i v-for="n in 5" class="sk-field"/></div>
<template v-else>
<p v-if="!rows.length" class="empty">{{tr('No matching records','لا توجد نتائج')}}</p>
<template v-else>
<template v-if="customers"><button class="line" v-for="c in rows" @click="historyFor(c.email)"><span>{{c.buyer.name}} · {{c.email}}<p>{{c.buyer.phone}} · {{new Date(c.last_order).toLocaleDateString()}}</p></span><b>{{c.n}} {{l('Orders')}} →</b></button></template>
<template v-else><button class="line" v-for="o in rows" @click="focus(o)"><span>#{{o.id.slice(0,8)}} · {{o.details.buyer.name}}<p>{{new Date(o.created_at).toLocaleString()}}</p></span><span class="chip">{{l(o.status)}}</span><b>{{money(o.details.total,o.details.market)}}</b></button></template>
<div class="bar"><p>{{offset+1}}–{{offset+rows.length}} / {{total}}</p><div class="row"><button :disabled="!offset" @click="search(offset-50,false)">{{l('Previous')}}</button><button :disabled="offset+rows.length>=total" @click="search(offset+50,false)">{{l('Next')}}</button></div></div>
</template></template></section>
</template>
<style scoped>
.filters{display:flex;gap:10px;flex-wrap:wrap;margin-block:16px}.filters input{flex:2 1 220px}.filters select{flex:1 1 130px}.line,.box{overflow-wrap:anywhere}.line{flex-wrap:wrap}
</style>
<style>
@media print{body:has(.slip) :is(header,aside,.noPrint,main>.bar,.notice,.error){display:none!important}body:has(.slip) main{margin:0!important;width:100%!important;padding:0!important}body:has(.slip) .split{display:block}}
</style>
