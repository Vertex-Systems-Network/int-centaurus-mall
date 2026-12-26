<script setup lang="ts">
import {createElement} from 'react'
import {createRoot} from 'react-dom/client'
import {Channels,Discounts} from './panels.react.js'
const props=defineProps<{panel:'channels'|'discounts',data:any}>()
const host=ref<HTMLElement>()
let root:ReturnType<typeof createRoot>|null=null
function render(){
 root?.render(createElement(props.panel==='channels'?Channels:Discounts,{...props.data}))
}
onMounted(()=>{root=createRoot(host.value!);render()})
watch(()=>props.data,render)
onBeforeUnmount(()=>{root?.unmount();root=null})
</script>
<template><div ref="host" :data-react-panel="panel" /></template>
