<script setup lang="ts">
import UiSelect from "./UiSelect.vue"
import {markets} from '../../shared.mjs'
import {currencies} from '../../locale.mjs'
import {convert} from '../../exchange.mjs'
const props=defineProps<{cfg:any,ar:boolean,api:Function,product?:any}>()
const tr=(en:string,ar:string)=>props.ar?ar:en
const active=computed<string[]>(()=>props.cfg.activeMarkets)
const base=ref(props.cfg.defaultMarket),amount=ref(100),table=ref<any>(),error=ref(''),loading=ref(false)
const value=computed(()=>props.product?props.product.prices[base.value]?.price:amount.value)
const valid=computed(()=>Number.isFinite(value.value)&&value.value>0&&table.value&&Date.now()-table.value.at<72*3600000)
const targets=computed(()=>active.value.filter(m=>m!==base.value))
function toggle(m:string){
 const list=active.value
 if(list.includes(m)&&list.length===1)return
 props.cfg.activeMarkets=list.includes(m)?list.filter(x=>x!==m):[...list,m]
 if(!active.value.includes(props.cfg.defaultMarket))props.cfg.defaultMarket=active.value[0]
 if(!active.value.includes(base.value))base.value=props.cfg.defaultMarket
}
async function update(){
 loading.value=true;error.value=''
 try{
 const next=await props.api('catalog?view=rates')
 table.value=next
 try{localStorage.setItem('icm-rate-cache',JSON.stringify({...next,checked:Date.now()}))}catch{}
 }catch(e:any){error.value=e.message}finally{loading.value=false}
}
onMounted(()=>{
 try{
 const t=JSON.parse(localStorage.getItem('icm-rate-cache')||'null')
 if(t&&Object.keys(markets).every(m=>Number.isFinite(t.rates[m])&&t.rates[m]>0))table.value=t
 }catch{}
 if(!table.value||Date.now()-table.value.checked>86400000)update()
})
function apply(m:string){
 if(!valid.value)return
 const existing=props.product.prices[m]
 const price=convert(value.value,base.value,m,table.value)
 if(!price||existing?.sale&&existing.sale>=price){error.value=tr('Check the converted price and existing sale price.','تحقق من السعر وسعر التخفيض.');return}
 if(existing&&!confirm(markets[m]+' '+existing.price+' → '+price+'?'))return
 props.product.prices[m]={price,sale:existing?.sale??null,stock:existing?.stock??0}
 error.value=''
}
</script>
<template>
<section class="box">
<h2>{{product?tr('Convert regular price','تحويل السعر الأساسي'):tr('Active currencies','العملات النشطة')}}</h2>
<template v-if="!product">
<p>{{tr('Controls market menus, checkout and feeds. Turning a market off keeps its stock, shipping settings and prices. Save changes to publish.','يتحكم في القوائم والدفع والخلاصات. يتم الاحتفاظ بالأسعار والمخزون عند التعطيل. احفظ للتطبيق.')}}</p>
<div class="fxGrid"><label class="check" v-for="(c,m) in markets"><input type="checkbox" :disabled="active.length===1&&active.includes(m)" :checked="active.includes(m)" @change="toggle(m)"><img width="24" :src="'/flags/'+m.toLowerCase()+'.svg'" alt="">{{currencies[m][ar?1:0]}} · {{c}}</label></div>
<label>{{tr('Default currency','العملة الافتراضية')}}<UiSelect v-model="cfg.defaultMarket" :items="active.map(value=>({value,label:markets[value]}))"/></label>
<h2>{{tr('Exchange calculator','حاسبة الصرف')}}</h2></template>
<div class="fxGrid"><label>{{tr('From','من')}}<UiSelect v-model="base" :items="active.map(value=>({value,label:markets[value]}))"/></label>
<label v-if="!product">{{tr('Amount','المبلغ')}}<input type="number" min="0" v-model.number="amount"></label><strong v-else>{{markets[base]}} {{value||'—'}}</strong></div>
<p v-if="product">{{tr('Apply a rate to one market, then save the product. Existing sale prices and stock stay unchanged. New markets start at zero stock.','طبّق السعر ثم احفظ المنتج. لا تتغير أسعار التخفيض أو المخزون.')}}</p>
<div v-if="loading" class="bones"><i class="sk-field"/></div>
<p v-if="error" class="error">{{error}}</p>
<p v-if="table">{{new Date(table.at).toLocaleString()}} · {{tr('Daily rates','أسعار يومية')}}</p>
<p v-if="table&&!valid">{{tr('Enter a positive amount and use rates less than 72 hours old.','أدخل مبلغًا موجبًا واستخدم أسعار آخر 72 ساعة.')}}</p>
<template v-if="valid"><div class="line" v-for="m in targets"><span>{{currencies[m][ar?1:0]}}</span><b>{{markets[m]}} {{convert(value,base,m,table)}}</b><button type="button" v-if="product" @click="apply(m)">{{tr('Apply','تطبيق')}}</button></div></template>
<div class="bar"><a href="https://www.exchangerate-api.com" target="_blank" rel="noreferrer">Rates By Exchange Rate API ↗</a><button type="button" :disabled="loading" :aria-busy="loading" @click="update">{{tr('Refresh rates','تحديث الأسعار')}}</button></div>
</section>
</template>
<style scoped>.fxGrid{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(220px,100%),1fr));gap:12px;margin-block:14px;align-items:center}.line{flex-wrap:wrap}a{text-decoration:underline}</style>
