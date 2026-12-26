<script setup lang="ts">
import {SelectRoot,SelectTrigger,SelectPortal,SelectContent,SelectViewport,SelectItem,SelectItemText,SelectItemIndicator} from 'reka-ui'
import {Check,ChevronDown} from '@lucide/vue'
defineOptions({inheritAttrs:false})
type Entry=string|number|{value:string|number,label:string,disabled?:boolean,flag?:string}
const props=defineProps<{modelValue?:string|number,items:Entry[],disabled?:boolean}>()
const emit=defineEmits(['update:modelValue','change'])
const ar=inject("adminArabic",ref(false))
const anchor=ref<any>(),container=shallowRef<HTMLElement>()
onMounted(()=>{container.value=anchor.value?.$el?.closest('dialog')||document.body})
const opts=computed(()=>props.items.map(x=>typeof x==='object'?x:{value:x,label:String(x)}))
const current=computed(()=>opts.value.find(x=>x.value===props.modelValue))
function select(key:string){
 const item=opts.value.find(x=>'v:'+x.value===key)
 if(!item||item.disabled)return
 emit('update:modelValue',item.value);emit('change',item.value)
}
</script>
<template>
<SelectRoot :disabled="disabled" :model-value="'v:'+modelValue" @update:model-value="select" :dir="ar?'rtl':'ltr'">
<SelectTrigger ref="anchor" class="uiSelect" v-bind="$attrs"><img v-if="current?.flag" :src="current.flag" alt=""><span>{{current?.label||'—'}}</span><ChevronDown :size="15"/></SelectTrigger>
<SelectPortal v-if="container" :to="container">
<SelectContent position="popper" :side-offset="5" :collision-padding="10" class="uiOptions">
<SelectViewport><SelectItem v-for="x in opts" :key="x.value" :value="'v:'+x.value" :disabled="x.disabled" class="uiOption">
<img v-if="x.flag" :src="x.flag" alt=""><SelectItemText>{{x.label}}</SelectItemText><SelectItemIndicator><Check :size="16"/></SelectItemIndicator>
</SelectItem></SelectViewport>
</SelectContent></SelectPortal>
</SelectRoot>
</template>
<style>
button.uiSelect{display:flex;align-items:center;gap:8px;justify-content:space-between;min-width:0;max-width:100%;background:white;color:#20372b;font-weight:500;padding:9px 12px;border:1px solid #d3dbd4;border-radius:9px}
.uiSelect>span{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.uiSelect>svg{flex:none}
.uiSelect[data-state=open]{border-color:#488265;box-shadow:0 0 0 3px #1c72451a}
.uiOptions{z-index:9999;background:#fff;box-shadow:0 14px 42px #143f2826;border:1px solid #d4e1d9;border-radius:12px;padding:5px;min-width:var(--reka-select-trigger-width);max-width:min(90vw,440px);max-height:min(320px,var(--reka-select-content-available-height));overflow:auto}
.uiOption{display:flex;align-items:center;gap:10px;padding:10px 12px;border-radius:7px;cursor:pointer;outline:none;overflow-wrap:anywhere}.uiOption>span:first-of-type{flex:1}.uiOption[data-state=checked]{color:#10492e;background:#edf5ed;font-weight:600}.uiOption[data-highlighted]{background:#dcece1;color:#14392a}.uiOption[data-disabled]{opacity:.4;cursor:default}
.uiOption img,.uiSelect img{width:23px;height:17px;border-radius:3px;object-fit:cover}
</style>
