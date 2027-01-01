<script setup>
import { computed } from 'vue'

const props = defineProps({
  label: { type: String, required: true },
  value: { type: [String, Number], required: true },
  hint: { type: String, default: '' },
  tone: { type: String, default: 'brand' },
  icon: { type: [Object, Function], default: null },
})

const tones = {
  brand: { chip: 'bg-brand-50 text-brand-600', value: 'text-ink-900' },
  emerald: { chip: 'bg-emerald-50 text-emerald-600', value: 'text-emerald-700' },
  amber: { chip: 'bg-amber-50 text-amber-600', value: 'text-amber-700' },
  rose: { chip: 'bg-rose-50 text-rose-600', value: 'text-rose-700' },
  violet: { chip: 'bg-violet-50 text-violet-600', value: 'text-violet-700' },
}
const tone = computed(() => tones[props.tone] || tones.brand)
</script>

<template>
  <div class="group rounded-2xl border border-line bg-white p-4 shadow-[0_12px_30px_-26px_rgba(10,18,53,0.35)] transition-all duration-200 hover:-translate-y-0.5 hover:border-brand-200 hover:shadow-[0_18px_38px_-24px_rgba(18,57,214,0.3)]">
    <span class="grid h-9 w-9 place-items-center rounded-xl" :class="tone.chip">
      <component :is="icon" v-if="icon" :size="18" weight="duotone" />
    </span>
    <p class="mt-3 text-[11px] font-bold uppercase tracking-wide text-ink-500">{{ label }}</p>
    <p class="mt-0.5 font-display text-2xl font-extrabold leading-tight" :class="tone.value">{{ value }}</p>
    <p v-if="hint" class="mt-1 text-[11px] leading-snug text-ink-500">{{ hint }}</p>
  </div>
</template>
