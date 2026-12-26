<script setup lang="ts">
import {ComboboxRoot,ComboboxAnchor,ComboboxInput,ComboboxPortal,ComboboxContent,ComboboxViewport,ComboboxItem} from 'reka-ui'
defineOptions({inheritAttrs:false})
const props=defineProps<{items:string[],tags?:boolean}>()
const value=defineModel<string>({default:''})
const parts=computed(()=>props.tags?value.value.split(','):[value.value])
const prefix=computed(()=>parts.value.slice(0,-1).map(s=>s.trim()).filter(Boolean))
const filtered=computed(()=>{
 const q=parts.value.at(-1)?.trim().toLowerCase()||''
 return [...new Set(props.items)].filter(x=>x&&!prefix.value.includes(x)&&x.toLowerCase().includes(q)).slice(0,60)
})
function choose(x:any){if(typeof x==='string')value.value=[...prefix.value,x].join(', ')}
</script>
<template>
<ComboboxRoot :reset-search-term-on-blur="false" :reset-search-term-on-select="false" :reset-model-value-on-clear="false" ignore-filter open-on-click @update:model-value="choose">
<ComboboxAnchor><ComboboxInput v-model="value" v-bind="$attrs" autocomplete="off" style="width:100%"/></ComboboxAnchor>
<ComboboxPortal><ComboboxContent position="popper" :side-offset="4" class="uiOptions suggestOptions" :style="{display:filtered.length?'':'none'}"><ComboboxViewport><ComboboxItem v-for="item in filtered" :key="item" :value="item" class="uiOption">{{item}}</ComboboxItem></ComboboxViewport></ComboboxContent></ComboboxPortal>
</ComboboxRoot>
</template>
<style>.suggestOptions{min-width:var(--reka-combobox-trigger-width);max-height:245px}</style>
