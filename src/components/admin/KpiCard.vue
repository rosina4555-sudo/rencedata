<script setup>
defineProps({
  label: { type: String, required: true },
  value: { type: [String, Number], required: true },
  hint: { type: String, default: '' },
  tone: { type: String, default: 'brand' },
})
</script>

<template>
  <div class="glass rounded-3xl p-4">
    <p class="text-[11px] font-bold uppercase tracking-wide text-ink-500">{{ label }}</p>
    <p
      class="mt-1 font-display text-2xl font-extrabold"
      :class="{
        'text-brand-900': tone === 'brand',
        'text-emerald-600': tone === 'emerald',
        'text-amber-600': tone === 'amber',
        'text-rose-600': tone === 'rose',
        'text-violet-600': tone === 'violet',
      }"
    >{{ value }}</p>
    <p v-if="hint" class="mt-0.5 text-[11px] text-ink-500">{{ hint }}</p>
  </div>
</template>
