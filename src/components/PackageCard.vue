<script setup>
import { computed } from 'vue'
import { PhClock, PhShoppingCartSimple } from '@phosphor-icons/vue'
import NetworkLogo from './NetworkLogo.vue'
import { networkStyle } from '../site'
import { money } from '../utils/format'

const props = defineProps({
  pkg: { type: Object, required: true },
  networkCode: { type: String, default: '' },
})
defineEmits(['buy'])

const code = computed(() => props.pkg.network_code || props.networkCode || '')
const style = computed(() => networkStyle(code.value))

const size = computed(() => {
  const raw = String(props.pkg.size_label || props.pkg.name || '').trim()
  return raw.replace(/^(\d+(?:\.\d+)?)\s*(GB|MB|TB)$/i, '$1 $2')
})

const caption = computed(() => {
  const name = String(props.pkg.name || '').trim()
  const label = String(props.pkg.size_label || '').trim()
  if (!name || !label) return ''
  if (name.toLowerCase() === label.toLowerCase()) return ''
  const stripped = name.replace(new RegExp(`^(AT|TELECEL|AIRTELTIGO|MTN)\\s+`, 'i'), '').trim()
  return stripped.toLowerCase() === label.toLowerCase() ? '' : name
})
</script>

<template>
  <article class="group flex flex-col overflow-hidden rounded-2xl border border-line bg-white transition-all duration-200 hover:-translate-y-0.5 hover:border-brand-200 hover:shadow-[0_18px_38px_-24px_rgba(18,57,214,0.35)]">
    <div class="flex items-center justify-between gap-3 px-5 py-4" :class="style.tint">
      <NetworkLogo :code="code" size="xl" rounded="rounded-2xl" />
      <span class="inline-flex items-center gap-1 rounded-full bg-white/90 px-2.5 py-1 text-[10px] font-semibold text-ink-700">
        <PhClock :size="12" /> Instant
      </span>
    </div>

    <div class="flex flex-1 flex-col px-5 pb-5 pt-4">
      <p class="font-display text-2xl font-extrabold leading-none text-ink-900">{{ size }}</p>
      <p v-if="caption" class="mt-1.5 text-xs text-ink-500">{{ caption }}</p>
      <p class="mt-1 text-xs text-ink-500">Instant delivery</p>

      <div class="mt-auto flex items-center justify-between gap-3 border-t border-line pt-4">
        <p class="whitespace-nowrap font-display text-lg font-extrabold text-ink-900">{{ money(pkg.sell_price) }}</p>
        <button
          class="btn shrink-0 bg-gradient-to-r px-4 py-2 text-[13px] shadow-none hover:brightness-95"
          :class="[style.btn, style.text]"
          @click="$emit('buy', pkg)"
        >
          <PhShoppingCartSimple :size="15" weight="fill" />
          Buy
        </button>
      </div>
    </div>
  </article>
</template>
