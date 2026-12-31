<script setup>
import { computed } from 'vue'

const props = defineProps({
  code: { type: String, default: '' },
  size: { type: String, default: 'md' }, // sm | md | lg
  rounded: { type: String, default: 'rounded-xl' },
})

const key = computed(() => String(props.code || '').toUpperCase())
const heightClass = computed(() => {
  if (props.size === 'sm') return 'h-7'
  if (props.size === 'lg') return 'h-12'
  if (props.size === 'xl') return 'h-14'
  return 'h-9'
})
</script>

<template>
  <svg
    v-if="key === 'MTN'"
    class="shrink-0" :class="[heightClass, rounded]"
    viewBox="0 0 96 56" role="img" aria-label="MTN"
  >
    <rect width="96" height="56" rx="12" fill="#ffcb05" />
    <ellipse cx="48" cy="28" rx="38.5" ry="18.5" fill="none" stroke="#151515" stroke-width="3.2" />
    <text x="48" y="34.5" text-anchor="middle" font-family="Manrope, Inter, sans-serif" font-weight="800" font-size="20" letter-spacing="0.6" fill="#151515">MTN</text>
  </svg>

  <svg
    v-else-if="key === 'TELECEL'"
    class="shrink-0" :class="[heightClass, rounded]"
    viewBox="0 0 96 56" role="img" aria-label="Telecel"
  >
    <rect width="96" height="56" rx="12" fill="#e11d3f" />
    <circle cx="24" cy="28" r="13" fill="#ffffff" />
    <text x="24" y="34" text-anchor="middle" font-family="Manrope, Inter, sans-serif" font-weight="800" font-size="18" fill="#e11d3f">T</text>
    <text x="41" y="33" font-family="Manrope, Inter, sans-serif" font-weight="800" font-size="13" letter-spacing="-0.2" fill="#ffffff">telecel</text>
  </svg>

  <svg
    v-else-if="key === 'AIRTELTIGO' || key === 'AT'"
    class="shrink-0" :class="[heightClass, rounded]"
    viewBox="0 0 96 56" role="img" aria-label="AirtelTigo"
  >
    <rect width="96" height="56" rx="12" fill="#ffffff" />
    <text x="48" y="34.5" text-anchor="middle" font-family="Manrope, Inter, sans-serif" font-weight="800" font-size="17" letter-spacing="-0.7">
      <tspan fill="#e11d3f">airtel</tspan><tspan fill="#0b5bd3" font-style="italic">tigo</tspan>
    </text>
  </svg>

  <svg
    v-else
    class="shrink-0" :class="[heightClass, rounded]"
    viewBox="0 0 96 56" role="img" aria-label="Data"
  >
    <rect width="96" height="56" rx="12" fill="#1239d6" />
    <path d="M30 35a21 21 0 0 1 36 0" fill="none" stroke="#ffd400" stroke-width="4" stroke-linecap="round" />
    <circle cx="48" cy="39" r="4" fill="#ffffff" />
  </svg>
</template>
