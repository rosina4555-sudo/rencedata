<script setup>
import { ref, computed, onMounted } from 'vue'
import {
  PhArrowsClockwise, PhWallet, PhWarning, PhArrowRight, PhTrendUp, PhShoppingBag,
  PhCheckCircle, PhStorefront, PhBank,
} from '@phosphor-icons/vue'
import KpiCard from './KpiCard.vue'
import LoadError from '../LoadError.vue'
import StatusPill from '../StatusPill.vue'
import NetworkLogo from '../NetworkLogo.vue'
import { adminApi } from '../../services/api'
import { money, formatDate } from '../../utils/format'
import { networkStyle } from '../../site'

const emit = defineEmits(['go'])

const data = ref(null)
const wallet = ref(null)
const walletError = ref('')
const loading = ref(true)
const error = ref('')

async function load() {
  loading.value = true
  error.value = ''
  walletError.value = ''
  try {
    const res = await adminApi.getOverview()
    data.value = res.data
  } catch (err) {
    error.value = err?.message || 'Please try again.'
  }
  adminApi
    .getProviderWallet()
    .then((res) => (wallet.value = res.data))
    .catch((err) => (walletError.value = err?.message || 'Provider wallet is not available.'))
  loading.value = false
}

onMounted(load)

const totals = computed(() => data.value?.totals || {})
const maxDaily = computed(() => Math.max(1, ...(data.value?.daily || []).map((d) => d.revenue)))
const maxNetworkRevenue = computed(() => Math.max(1, ...(data.value?.by_network || []).map((n) => n.revenue)))
</script>

<template>
  <div>
    <div class="mb-4 flex flex-wrap items-center justify-between gap-3">
      <div>
        <h2 class="font-display text-2xl font-extrabold text-ink-900">Overview</h2>
        <p class="text-xs text-ink-500">Sales, profit and orders at a glance.</p>
      </div>
      <button class="btn btn-ghost bg-white px-3.5 py-2" :disabled="loading" @click="load">
        <PhArrowsClockwise class="h-4 w-4" :class="{ 'animate-spin': loading }" /> Refresh
      </button>
    </div>

    <LoadError v-if="error" :message="error" @retry="load" />
    <div v-else-if="loading" class="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
      <div v-for="i in 8" :key="i" class="h-28 animate-pulse rounded-2xl border border-line bg-white"></div>
    </div>

    <template v-else-if="data">
      <div class="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <KpiCard label="Today's revenue" :value="money(totals.today_revenue)" :hint="`${totals.today_orders} orders today`" :icon="PhTrendUp" />
        <KpiCard label="Today's profit" :value="money(totals.today_profit)" tone="emerald" hint="After provider cost" :icon="PhWallet" />
        <KpiCard label="Total revenue" :value="money(totals.revenue)" :hint="`${totals.paid_orders} paid orders`" :icon="PhShoppingBag" />
        <KpiCard label="Total profit" :value="money(totals.profit)" tone="emerald" hint="All time" :icon="PhTrendUp" />
        <KpiCard label="Needs review" :value="totals.needs_review" tone="amber" hint="Failed or failed-review orders" :icon="PhWarning" />
        <KpiCard label="Delivered orders" :value="totals.successful_orders" tone="brand" hint="Status SUCCESS" :icon="PhCheckCircle" />
        <KpiCard label="Active stores" :value="totals.active_stores" tone="violet" hint="Seller shops" :icon="PhStorefront" />
        <KpiCard label="Pending withdrawals" :value="totals.pending_withdrawals" tone="violet" hint="Waiting for approval or processing" :icon="PhBank" />
      </div>

      <div v-if="totals.needs_review > 0" class="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-amber-200 bg-amber-50/80 p-4">
        <p class="flex items-center gap-2.5 text-sm font-semibold text-amber-900">
          <span class="grid h-8 w-8 shrink-0 place-items-center rounded-xl bg-amber-100 text-amber-700"><PhWarning class="h-4 w-4" weight="fill" /></span>
          {{ totals.needs_review }} order{{ totals.needs_review === 1 ? ' needs' : 's need' }} review and may need a refund.
        </p>
        <button class="btn btn-primary px-3.5 py-2 text-xs" @click="emit('go', 'refunds')">Open refunds <PhArrowRight class="h-3.5 w-3.5" weight="bold" /></button>
      </div>

      <div class="mt-4 grid gap-4 lg:grid-cols-[1.2fr_0.8fr]">
        <div class="rounded-3xl border border-line bg-white p-5 shadow-[0_12px_30px_-26px_rgba(10,18,53,0.35)]">
          <div class="flex items-start justify-between gap-3">
            <div>
              <p class="font-display font-extrabold text-ink-900">Last 14 days</p>
              <p class="text-xs text-ink-500">Revenue per day</p>
            </div>
            <span class="rounded-full bg-brand-50 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wide text-brand-700">{{ totals.today_orders }} today</span>
          </div>
          <div v-if="(data.daily || []).length" class="mt-5 flex items-end gap-1.5 sm:gap-2">
            <div v-for="d in data.daily" :key="d.date" class="group flex flex-1 flex-col items-center justify-end gap-1">
              <span class="hidden text-[10px] font-bold text-brand-700 group-hover:block">{{ money(d.revenue, '') }}</span>
              <div
                class="w-full max-w-8 rounded-t-lg bg-gradient-to-t from-brand-700 via-brand-500 to-brand-400 transition-all duration-200 group-hover:from-brand-800 group-hover:via-brand-600 group-hover:to-brand-500"
                :style="{ height: Math.max(5, Math.round((d.revenue / maxDaily) * 130)) + 'px' }"
                :title="`${d.date}: ${money(d.revenue)}`"
              ></div>
              <span class="text-[9px] text-ink-300">{{ d.date.slice(8) }}</span>
            </div>
          </div>
          <p v-else class="mt-4 rounded-2xl bg-[#f8faff] p-4 text-sm text-ink-500">No sales yet.</p>
        </div>

        <div class="relative overflow-hidden rounded-3xl bg-gradient-to-br from-brand-950 via-brand-800 to-brand-600 p-5 text-white shadow-[0_22px_45px_-32px_rgba(11,28,94,0.8)]">
          <div class="pointer-events-none absolute -right-10 -top-14 h-40 w-40 rounded-full bg-accent-400/25 blur-3xl"></div>
          <div class="relative">
            <p class="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.14em] text-accent-400">
              <PhWallet class="h-4 w-4" /> DataPadi wallet
            </p>
            <template v-if="wallet">
              <p class="mt-2 font-display text-3xl font-extrabold sm:text-4xl">{{ money((wallet.balance_minor || 0) / 100) }}</p>
              <div class="mt-2 flex flex-wrap items-center gap-2 text-xs text-white/70">
                <span class="rounded-full bg-white/10 px-2.5 py-1 font-semibold text-white">Available {{ money((wallet.available_minor || 0) / 100) }}</span>
                <span class="rounded-full bg-white/10 px-2.5 py-1 font-semibold text-white">Min {{ money((wallet.min_balance_minor || 0) / 100) }}</span>
              </div>
              <p class="mt-3 text-[11px] leading-relaxed text-white/60">Orders are paid from this wallet. Top it up in the DataPadi partner console when it runs low.</p>
            </template>
            <p v-else class="mt-2 text-sm text-white/70">{{ walletError || 'Loading…' }}</p>
          </div>
        </div>
      </div>

      <div class="mt-4 grid gap-4 lg:grid-cols-2">
        <div class="overflow-hidden rounded-3xl border border-line bg-white shadow-[0_12px_30px_-26px_rgba(10,18,53,0.35)]">
          <div class="flex items-center justify-between border-b border-line/70 px-4 py-3.5">
            <div>
              <p class="font-display font-extrabold text-ink-900">Sales by network</p>
              <p class="text-[11px] text-ink-500">Revenue and profit by provider</p>
            </div>
          </div>
          <div v-if="(data.by_network || []).length" class="divide-y divide-line/60">
            <div v-for="n in data.by_network" :key="n.code" class="px-4 py-3">
              <div class="flex items-center gap-3">
                <NetworkLogo :code="n.code" size="sm" rounded="rounded-lg" />
                <div class="min-w-0 flex-1">
                  <p class="text-sm font-semibold text-ink-900">{{ n.orders }} order{{ n.orders === 1 ? '' : 's' }}</p>
                  <p class="text-[11px] text-ink-500">{{ networkStyle(n.code).name }}</p>
                </div>
                <div class="text-right">
                  <p class="text-sm font-extrabold text-ink-900">{{ money(n.revenue) }}</p>
                  <p class="text-[11px] font-semibold text-emerald-600">+{{ money(n.profit) }} profit</p>
                </div>
              </div>
              <div class="mt-2 h-1.5 overflow-hidden rounded-full bg-slate-100">
                <div class="h-full rounded-full bg-gradient-to-r from-brand-600 to-brand-400" :style="{ width: Math.max(6, Math.round((n.revenue / maxNetworkRevenue) * 100)) + '%' }"></div>
              </div>
            </div>
          </div>
          <p v-else class="p-4 text-sm text-ink-500">No sales yet.</p>
        </div>

        <div class="overflow-hidden rounded-3xl border border-line bg-white shadow-[0_12px_30px_-26px_rgba(10,18,53,0.35)]">
          <div class="flex items-center justify-between border-b border-line/70 px-4 py-3.5">
            <div>
              <p class="font-display font-extrabold text-ink-900">Recent orders</p>
              <p class="text-[11px] text-ink-500">Latest activity across the shop</p>
            </div>
            <button class="inline-flex items-center gap-1 rounded-full bg-brand-50 px-3 py-1.5 text-[11px] font-bold text-brand-700 transition-colors hover:bg-brand-100" @click="emit('go', 'orders')">
              View all <PhArrowRight class="h-3.5 w-3.5" weight="bold" />
            </button>
          </div>
          <div v-if="(data.recent_orders || []).length" class="divide-y divide-line/60">
            <button
              v-for="o in data.recent_orders"
              :key="o.id"
              class="flex w-full items-center gap-3 px-4 py-2.5 text-left transition-colors hover:bg-brand-50/40"
              @click="emit('go', 'orders')"
            >
              <NetworkLogo :code="o.network_code" size="sm" rounded="rounded-lg" />
              <div class="min-w-0 flex-1">
                <p class="truncate text-sm font-semibold text-ink-900">{{ o.package_name }}</p>
                <p class="text-[11px] text-ink-500">
                  <span class="font-mono font-semibold text-brand-700">{{ o.reference }}</span> · {{ formatDate(o.created_at) }}
                  <template v-if="o.store_name"> · {{ o.store_name }}</template>
                </p>
              </div>
              <span class="hidden text-sm font-bold text-ink-900 sm:block">{{ money(o.sell_amount) }}</span>
              <StatusPill :status="o.status" />
            </button>
          </div>
          <p v-else class="p-4 text-sm text-ink-500">No orders yet.</p>
        </div>
      </div>
    </template>
  </div>
</template>
