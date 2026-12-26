<script setup lang="ts">
const value=defineModel<string>()
const {pick,thumb,ar}=inject<any>('library')
defineProps<{label:string}>()
</script>
<template><div><strong>{{label}}</strong><div class="row" style="flex-wrap:wrap;margin-block:8px">
<img v-if="value" :src="thumb(value)" :alt="label" style="width:70px;height:60px;object-fit:contain">
<button type="button" @click="pick((u:string)=>value=u)">{{ar?'اختيار صورة':'Choose image'}}</button>
<button type="button" v-if="value" @click="value=''" :aria-label="ar?'إزالة':'Remove'">×</button>
</div></div></template>
