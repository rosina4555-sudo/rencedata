<script setup>
import { computed } from 'vue'
import { statusLabel, statusTone } from '../utils/format'

const props = defineProps({ status: { type: String, default: '' } })
const label = computed(() => statusLabel(props.status))
const tone = computed(() => statusTone(props.status))
</script>

<template>
  <span class="inline-flex items-center rounded-full px-2.5 py-1 text-[11px] font-semibold whitespace-nowrap" :class="tone">
    {{ label }}
  </span>
</template>
