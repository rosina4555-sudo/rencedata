<script setup>
import { computed } from 'vue'
import { PhWifiHigh } from '@phosphor-icons/vue'
import { networkStyle } from '../site'

const props = defineProps({
  code: { type: String, default: '' },
  name: { type: String, default: '' },
})
const style = computed(() => networkStyle(props.code))
</script>

<template>
  <span class="inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-bold" :class="style.badge">
    <PhWifiHigh class="h-3 w-3" />
    {{ name || style.name }}
  </span>
</template>
