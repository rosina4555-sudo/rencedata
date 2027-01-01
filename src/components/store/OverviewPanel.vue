<script setup>
import { ref, computed, onMounted, watch } from 'vue'
import {
  PhCopy, PhCheck, PhWallet, PhShoppingBag, PhLinkSimple, PhTrendUp, PhArrowSquareOut,
  PhArrowRight, PhTag, PhGear, PhBank, PhPackage,
} from '@phosphor-icons/vue'
import NetworkLogo from '../NetworkLogo.vue'
import StatusPill from '../StatusPill.vue'
import { storeApi } from '../../services/storeApi'
import { apiBase } from '../../services/api'
import { money, formatDate } from '../../utils/format'

const props = defineProps({
  store: { type: Object, default: null },
  wallet: { type: Object, default: null },
  summary: { type: Object, default: null },
})
const emit = defineEmits(['go'])

const copied = ref(false)
const summaryData = ref(props.summary)
const recentOrders = ref([])
const ordersTotal = ref(0)
const packageStats = ref({ active: 0, total: 0 })
const loadingOverview = ref(true)

const shopUrl = computed(() => `${window.location.origin}/#/s/${props.store?.slug || ''}`)

const stats = computed(() => [
  { label: 'Total earned', value: money((summaryData.value?.lifetime_credit_minor || 0) / 100), icon: PhTrendUp, bg: 'bg-emerald-50', fg: 'text-emerald-600' },
  { label: 'Total withdrawn', value: money((summaryData.value?.lifetime_debit_minor || 0) / 100), icon: PhBank, bg: 'bg-rose-50', fg: 'text-rose-600' },
  { label: 'Orders', value: ordersTotal.value, icon: PhShoppingBag, bg: 'bg-brand-50', fg: 'text-brand-600' },
  { label: 'Live bundles', value: `${packageStats.value.active}/${packageStats.value.total}`, icon: PhPackage, bg: 'bg-amber-50', fg: 'text-amber-600' },
])

async function loadExtras() {
  loadingOverview.value = true
  await Promise.all([
    storeApi.earnings({ page: 1, per_page: 1 })
      .then((res) => { summaryData.value = res.summary || summaryData.value })
      .catch(() => {}),
    storeApi.orders({ page: 1, per_page: 4 })
      .then((res) => {
        recentOrders.value = res.data || []
        ordersTotal.value = res.meta?.total || recentOrders.value.length
      })
      .catch(() => {}),
    storeApi.packages()
      .then((res) => {
        const list = res.data || []
        packageStats.value = { active: list.filter((p) => p.is_active).length, total: list.length }
      })
      .catch(() => {}),
  ])
  loadingOverview.value = false
}

watch(() => props.summary, (v) => { if (v) summaryData.value = v })

async function copyLink() {
  try {
    await navigator.clipboard.writeText(shopUrl.value)
    copied.value = true
    setTimeout(() => (copied.value = false), 1800)
  } catch {
    // clipboard not available
  }
}

onMounted(loadExtras)
</script>

<template>
  <div class="space-y-4">
    <!-- Wallet hero -->
    <div class="relative overflow-hidden rounded-3xl bg-gradient-to-br from-brand-950 via-brand-800 to-brand-600 p-5 text-white shadow-[0_25px_50px_-35px_rgba(11,28,94,0.75)] sm:p-6">
      <div class="pointer-events-none absolute -right-12 -top-16 h-48 w-48 rounded-full bg-accent-400/25 blur-3xl"></div>
      <div class="pointer-events-none absolute -bottom-16 left-1/3 h-40 w-40 rounded-full bg-brand-400/20 blur-3xl"></div>
      <div class="relative flex flex-wrap items-end justify-between gap-4">
        <div>
          <p class="text-[11px] font-bold uppercase tracking-[0.16em] text-accent-400">Wallet balance</p>
          <p class="mt-1 font-display text-4xl font-extrabold sm:text-5xl">{{ money((wallet?.balance_minor || 0) / 100) }}</p>
          <p class="mt-2 text-xs text-white/65">Profit is credited as soon as a customer payment is confirmed.</p>
        </div>
        <div class="flex flex-wrap gap-2">
          <button class="btn btn-accent px-4 py-2.5" @click="emit('go', 'withdrawals')"><PhWallet class="h-4 w-4" /> Withdraw</button>
          <a :href="`#/s/${store?.slug}`" class="btn border border-white/15 bg-white/10 px-4 py-2.5 text-white hover:bg-white/20">
            <PhArrowSquareOut class="h-4 w-4" /> View shop
          </a>
        </div>
      </div>
    </div>

    <!-- Stats -->
    <div class="grid grid-cols-2 gap-3 sm:grid-cols-4">
      <div v-for="s in stats" :key="s.label" class="rounded-2xl border border-line bg-white p-4 shadow-[0_12px_30px_-26px_rgba(10,18,53,0.35)]">
        <span class="grid h-9 w-9 place-items-center rounded-xl" :class="[s.bg, s.fg]">
          <component :is="s.icon" :size="18" weight="duotone" />
        </span>
        <p class="mt-3 font-display text-xl font-extrabold leading-none text-ink-900">{{ s.value }}</p>
        <p class="mt-1.5 text-[11px] font-semibold text-ink-500">{{ s.label }}</p>
      </div>
    </div>

    <div class="grid gap-4 lg:grid-cols-[1.15fr_0.85fr]">
      <!-- Recent orders -->
      <div class="overflow-hidden rounded-3xl border border-line bg-white shadow-[0_12px_30px_-26px_rgba(10,18,53,0.35)]">
        <div class="flex items-center justify-between gap-3 border-b border-line/70 px-4 py-3.5">
          <div>
            <p class="font-display font-extrabold text-ink-900">Recent orders</p>
            <p class="text-[11px] text-ink-500">Latest sales in your shop</p>
          </div>
          <button class="inline-flex items-center gap-1 rounded-full bg-brand-50 px-3 py-1.5 text-[11px] font-bold text-brand-700 transition-colors hover:bg-brand-100" @click="emit('go', 'orders')">
            View all <PhArrowRight class="h-3.5 w-3.5" weight="bold" />
          </button>
        </div>

        <div v-if="loadingOverview" class="space-y-2 p-4">
          <div v-for="i in 3" :key="i" class="h-14 animate-pulse rounded-2xl bg-slate-100"></div>
        </div>
        <div v-else-if="recentOrders.length" class="divide-y divide-line/60">
          <button
            v-for="o in recentOrders"
            :key="o.id"
            class="flex w-full items-center gap-3 px-4 py-3 text-left transition-colors hover:bg-brand-50/40"
            @click="emit('go', 'orders')"
          >
            <NetworkLogo :code="o.network_code" size="sm" rounded="rounded-lg" />
            <div class="min-w-0 flex-1">
              <p class="truncate text-sm font-semibold text-ink-900">{{ o.package_name }}</p>
              <p class="text-[11px] text-ink-500">{{ o.reference }} · {{ formatDate(o.created_at) }}</p>
            </div>
            <div class="text-right">
              <p class="text-sm font-extrabold text-ink-900">{{ money(o.sell_amount) }}</p>
              <p class="text-[11px] font-semibold" :class="o.profit > 0 ? 'text-emerald-600' : 'text-ink-400'">+{{ money(o.profit) }} profit</p>
            </div>
            <StatusPill :status="o.status" />
          </button>
        </div>
        <div v-else class="flex flex-col items-center gap-2 p-8 text-center">
          <span class="grid h-11 w-11 place-items-center rounded-2xl bg-brand-50 text-brand-600"><PhShoppingBag class="h-5 w-5" /></span>
          <p class="text-sm font-semibold text-ink-900">No orders yet</p>
          <p class="text-xs text-ink-500">Share your shop link to get your first sale.</p>
        </div>
      </div>

      <!-- Shop quick links -->
      <div class="rounded-3xl border border-line bg-white p-5 shadow-[0_12px_30px_-26px_rgba(10,18,53,0.35)]">
        <div class="flex items-center justify-between gap-2">
          <div>
            <p class="font-display font-extrabold text-ink-900">Your shop</p>
            <p class="text-[11px] text-ink-500">Share your link and manage what you sell</p>
          </div>
          <span class="inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[10px] font-bold" :class="store?.is_closed ? 'bg-amber-50 text-amber-700' : 'bg-emerald-50 text-emerald-700'">
            <span class="h-1.5 w-1.5 rounded-full" :class="store?.is_closed ? 'bg-amber-500' : 'bg-emerald-500'"></span>
            {{ store?.is_closed ? 'Closed' : 'Open' }}
          </span>
        </div>

        <div class="mt-4 flex items-center gap-2 rounded-2xl border border-line bg-[#f8faff] px-3 py-2.5">
          <PhLinkSimple class="h-4 w-4 shrink-0 text-brand-600" />
          <span class="min-w-0 flex-1 truncate text-xs font-medium text-ink-700">{{ shopUrl }}</span>
          <button class="btn btn-ghost shrink-0 px-2.5 py-1.5" :aria-label="copied ? 'Copied' : 'Copy shop link'" @click="copyLink">
            <component :is="copied ? PhCheck : PhCopy" class="h-3.5 w-3.5" />
          </button>
        </div>

        <div class="mt-4 grid grid-cols-2 gap-2">
          <button class="flex items-center gap-2 rounded-2xl border border-line bg-white px-3 py-2.5 text-left text-xs font-bold text-ink-800 transition-colors hover:border-brand-200 hover:bg-brand-50 hover:text-brand-700" @click="emit('go', 'pricing')">
            <span class="grid h-8 w-8 shrink-0 place-items-center rounded-xl bg-brand-50 text-brand-600"><PhTag class="h-4 w-4" /></span>
            Manage prices
          </button>
          <button class="flex items-center gap-2 rounded-2xl border border-line bg-white px-3 py-2.5 text-left text-xs font-bold text-ink-800 transition-colors hover:border-brand-200 hover:bg-brand-50 hover:text-brand-700" @click="emit('go', 'profile')">
            <span class="grid h-8 w-8 shrink-0 place-items-center rounded-xl bg-amber-50 text-amber-600"><PhGear class="h-4 w-4" /></span>
            Shop settings
          </button>
          <button class="flex items-center gap-2 rounded-2xl border border-line bg-white px-3 py-2.5 text-left text-xs font-bold text-ink-800 transition-colors hover:border-brand-200 hover:bg-brand-50 hover:text-brand-700" @click="emit('go', 'withdrawals')">
            <span class="grid h-8 w-8 shrink-0 place-items-center rounded-xl bg-emerald-50 text-emerald-600"><PhBank class="h-4 w-4" /></span>
            Withdraw funds
          </button>
          <a :href="`#/s/${store?.slug}`" class="flex items-center gap-2 rounded-2xl border border-line bg-white px-3 py-2.5 text-left text-xs font-bold text-ink-800 transition-colors hover:border-brand-200 hover:bg-brand-50 hover:text-brand-700">
            <span class="grid h-8 w-8 shrink-0 place-items-center rounded-xl bg-sky-50 text-sky-600"><PhArrowSquareOut class="h-4 w-4" /></span>
            Open shop
          </a>
        </div>

        <p class="mt-4 rounded-2xl bg-brand-50/70 px-3 py-2.5 text-[11px] leading-relaxed text-ink-600">
          Share your shop link on WhatsApp or social media — customers see only your store, not the main retail shop.
        </p>
      </div>
    </div>
  </div>
</template>
