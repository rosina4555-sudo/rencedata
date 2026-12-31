<script setup>
import { computed } from 'vue'
import { PhShoppingCartSimple } from '@phosphor-icons/vue'
import NetworkLogo from './NetworkLogo.vue'
import { networkStyle } from '../site'
import { money } from '../utils/format'
import { chargeTotal, feeAmount } from '../utils/fee'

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

const total = computed(() => chargeTotal(props.pkg.sell_price))
const hasFee = computed(() => feeAmount(props.pkg.sell_price) > 0)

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
  <article
    class="group flex cursor-pointer flex-col overflow-hidden rounded-2xl border border-line bg-white shadow-[0_12px_30px_-26px_rgba(10,18,53,0.35)] transition-all duration-200 hover:-translate-y-0.5 hover:border-brand-200 hover:shadow-[0_18px_38px_-24px_rgba(18,57,214,0.35)]"
    role="button"
    tabindex="0"
    @click="$emit('buy', pkg)"
    @keydown.enter.self.prevent="$emit('buy', pkg)"
    @keydown.space.self.prevent="$emit('buy', pkg)"
  >
    <div class="flex items-center justify-between gap-3 px-4 py-3.5" :class="style.tint">
      <NetworkLogo :code="code" size="lg" rounded="rounded-xl" />
      <span class="inline-flex items-center gap-1 rounded-full bg-white/85 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wide text-ink-600 ring-1 ring-black/5">
        <span class="h-1.5 w-1.5 rounded-full bg-emerald-500"></span> Instant
      </span>
    </div>

    <div class="flex flex-1 flex-col px-4 pb-4 pt-4">
      <p class="font-display text-2xl font-extrabold leading-none text-ink-900">{{ size }}</p>
      <p v-if="caption" class="mt-1.5 text-xs text-ink-500">{{ caption }}</p>
      <div class="min-h-4 flex-1"></div>

      <div class="flex items-center justify-between gap-3 border-t border-line pt-4">
        <div>
          <p class="whitespace-nowrap font-display text-lg font-extrabold leading-none text-ink-900">{{ money(total) }}</p>
          <p v-if="hasFee" class="mt-1 text-[10px] font-medium text-ink-400">incl. Paystack fee</p>
        </div>
        <button
          class="btn shrink-0 bg-gradient-to-r px-3.5 py-2 text-[13px] shadow-none hover:brightness-95"
          :class="[style.btn, style.text]"
          @click.stop="$emit('buy', pkg)"
        >
          <PhShoppingCartSimple :size="15" weight="fill" />
          Buy
        </button>
      </div>
    </div>
  </article>
</template>
