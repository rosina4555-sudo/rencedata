<script setup>
defineProps({
  size: { type: String, default: 'md' },
  light: { type: Boolean, default: false },
})
</script>

<template>
  <span class="inline-flex items-center gap-1 select-none" aria-label="RenceData">
    <span
      class="font-display font-extrabold tracking-tight leading-none"
      :class="[
        light ? 'text-white' : 'text-brand-900',
        size === 'sm' ? 'text-xl' : size === 'lg' ? 'text-3xl' : 'text-2xl',
      ]"
    >
      Rence<span :class="light ? 'text-accent-400' : 'text-brand-600'">Data</span>
    </span>
    <span
      class="shrink-0 rounded-full bg-accent-400"
      :class="size === 'sm' ? 'h-1.5 w-1.5' : size === 'lg' ? 'h-2.5 w-2.5' : 'h-2 w-2'"
      aria-hidden="true"
    ></span>
  </span>
</template>
