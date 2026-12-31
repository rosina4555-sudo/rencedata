<script setup>
import { ref, computed } from 'vue'
import { PhCopy, PhCheck, PhWallet, PhShoppingBag, PhLinkSimple, PhTrendUp, PhArrowSquareOut } from '@phosphor-icons/vue'
import { money } from '../../utils/format'

const props = defineProps({
  store: { type: Object, default: null },
  wallet: { type: Object, default: null },
  summary: { type: Object, default: null },
})
const emit = defineEmits(['go'])

const copied = ref(false)
const shopUrl = computed(() => `${window.location.origin}${window.location.pathname}#/s/${props.store?.slug || ''}`)

async function copyLink() {
  try {
    await navigator.clipboard.writeText(shopUrl.value)
    copied.value = true
    setTimeout(() => (copied.value = false), 1800)
  } catch {
    // fallback: select nothing
  }
}
</script>

<template>
  <div class="space-y-4">
    <div class="glass-dark relative overflow-hidden rounded-3xl p-5 sm:p-6">
      <div class="absolute -top-8 -right-8 h-32 w-32 rounded-full bg-accent-400/30 blur-2xl"></div>
      <p class="text-xs font-bold uppercase tracking-wide text-accent-400">Wallet balance</p>
      <p class="mt-1 font-display text-4xl font-extrabold">{{ money(wallet?.balance_minor ? wallet.balance_minor / 100 : 0) }}</p>
      <div class="mt-4 flex flex-wrap gap-2">
        <button class="btn btn-accent" @click="emit('go', 'withdrawals')"><PhWallet class="h-4 w-4" /> Withdraw</button>
        <a :href="`#/s/${store?.slug}`" class="btn bg-white/15 text-white hover:bg-white/25">
          <PhArrowSquareOut class="h-4 w-4" /> View my shop
        </a>
      </div>
    </div>

    <div class="grid gap-3 sm:grid-cols-3">
      <div class="glass rounded-3xl p-4">
        <span class="grid h-10 w-10 place-items-center rounded-2xl bg-emerald-50 text-emerald-600"><PhTrendUp class="h-5 w-5" /></span>
        <p class="mt-3 text-xs font-semibold text-ink-500">Earned so far</p>
        <p class="font-display text-xl font-extrabold text-ink-900">{{ money((summary?.lifetime_credit_minor || 0) / 100) }}</p>
      </div>
      <div class="glass rounded-3xl p-4">
        <span class="grid h-10 w-10 place-items-center rounded-2xl bg-brand-50 text-brand-600"><PhShoppingBag class="h-5 w-5" /></span>
        <p class="mt-3 text-xs font-semibold text-ink-500">Orders</p>
        <p class="font-display text-xl font-extrabold text-ink-900">View orders</p>
        <button class="mt-1 text-xs font-bold text-brand-700 hover:underline" @click="emit('go', 'orders')">See all orders</button>
      </div>
      <div class="glass rounded-3xl p-4">
        <span class="grid h-10 w-10 place-items-center rounded-2xl bg-amber-50 text-amber-600"><PhLinkSimple class="h-5 w-5" /></span>
        <p class="mt-3 text-xs font-semibold text-ink-500">Your shop link</p>
        <button class="mt-1 inline-flex items-center gap-1.5 text-xs font-bold text-brand-700 hover:underline" @click="copyLink">
          <component :is="copied ? PhCheck : PhCopy" class="h-3.5 w-3.5" />
          {{ copied ? 'Copied!' : 'Copy shop link' }}
        </button>
      </div>
    </div>

    <div class="glass rounded-3xl p-5">
      <p class="font-display font-extrabold text-ink-900">Share your shop</p>
      <p class="mt-1 text-xs text-ink-500">Send this link to customers on WhatsApp or social media.</p>
      <div class="mt-3 flex items-center gap-2 rounded-xl border border-line bg-white/75 px-3 py-2">
        <span class="truncate text-xs font-medium text-ink-700">{{ shopUrl }}</span>
        <button class="btn btn-ghost ml-auto shrink-0 px-2.5 py-1.5" @click="copyLink">
          <component :is="copied ? PhCheck : PhCopy" class="h-3.5 w-3.5" />
        </button>
      </div>
    </div>
  </div>
</template>
