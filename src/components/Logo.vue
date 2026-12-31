<script setup>
import { SITE } from '../site'

defineProps({
  size: { type: String, default: 'md' },
  light: { type: Boolean, default: false },
})
</script>

<template>
  <span class="inline-flex items-center gap-2.5 select-none">
    <span
      class="relative grid place-items-center rounded-2xl bg-gradient-to-br from-brand-500 via-brand-600 to-brand-800 shadow-lg shadow-brand-600/30"
      :class="size === 'sm' ? 'h-9 w-9' : size === 'lg' ? 'h-14 w-14' : 'h-11 w-11'"
    >
      <span
        class="font-display font-extrabold leading-none text-white"
        :class="size === 'sm' ? 'text-xl' : size === 'lg' ? 'text-3xl' : 'text-2xl'"
      >R</span>
      <span class="absolute -bottom-0.5 left-2 right-2 h-1 rounded-full bg-accent-400"></span>
    </span>
    <span class="font-display font-extrabold tracking-tight leading-none" :class="[light ? 'text-white' : 'text-brand-900', size === 'lg' ? 'text-2xl' : 'text-xl']">
      Rence<span class="text-brand-500">Data</span>
    </span>
  </span>
</template>
