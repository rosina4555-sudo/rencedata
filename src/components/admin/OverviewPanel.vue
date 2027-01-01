<script setup>
import { ref, computed, onMounted } from 'vue'
import { PhArrowsClockwise, PhWallet, PhWarning, PhArrowRight } from '@phosphor-icons/vue'
import KpiCard from './KpiCard.vue'
import LoadError from '../LoadError.vue'
import StatusPill from '../StatusPill.vue'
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
</script>

<template>
  <div>
    <div class="mb-4 flex items-center justify-between gap-3">
      <div>
        <h2 class="font-display text-xl font-extrabold text-ink-900">Overview</h2>
        <p class="text-xs text-ink-500">Sales, profit and orders at a glance.</p>
      </div>
      <button class="btn btn-ghost px-3 py-2" :disabled="loading" @click="load">
        <PhArrowsClockwise class="h-4 w-4" :class="{ 'animate-spin': loading }" /> Refresh
      </button>
    </div>

    <LoadError v-if="error" :message="error" @retry="load" />
    <div v-else-if="loading" class="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
      <div v-for="i in 8" :key="i" class="glass h-24 animate-pulse rounded-3xl"></div>
    </div>

    <template v-else-if="data">
      <div class="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <KpiCard label="Today's revenue" :value="money(totals.today_revenue)" :hint="`${totals.today_orders} orders today`" />
        <KpiCard label="Today's profit" :value="money(totals.today_profit)" tone="emerald" hint="After provider cost" />
        <KpiCard label="Total revenue" :value="money(totals.revenue)" :hint="`${totals.paid_orders} paid orders`" />
        <KpiCard label="Total profit" :value="money(totals.profit)" tone="emerald" />
        <KpiCard label="Needs review" :value="totals.needs_review" tone="amber" hint="Failed or failed-review orders" />
        <KpiCard label="Delivered orders" :value="totals.successful_orders" hint="Status SUCCESS" />
        <KpiCard label="Active stores" :value="totals.active_stores" hint="Seller shops" />
        <KpiCard label="Pending withdrawals" :value="totals.pending_withdrawals" tone="violet" hint="Waiting for approval or processing" />
      </div>

      <div v-if="totals.needs_review > 0" class="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-3xl border border-amber-200 bg-amber-50/80 p-4">
        <p class="flex items-center gap-2 text-sm font-semibold text-amber-900">
          <PhWarning class="h-4.5 w-4.5" />
          {{ totals.needs_review }} order{{ totals.needs_review === 1 ? ' needs' : 's need' }} review and may need a refund.
        </p>
        <button class="btn btn-primary px-3.5 py-2 text-xs" @click="emit('go', 'refunds')">Open refunds <PhArrowRight class="h-3.5 w-3.5" /></button>
      </div>

      <div class="mt-4 grid gap-4 lg:grid-cols-[1.2fr_0.8fr]">
        <div class="glass rounded-3xl p-5">
          <p class="font-display font-extrabold text-ink-900">Last 14 days</p>
          <p class="text-xs text-ink-500">Revenue per day.</p>
          <div v-if="(data.daily || []).length" class="mt-4 flex items-end gap-1.5">
            <div v-for="d in data.daily" :key="d.date" class="group flex flex-1 flex-col items-center justify-end gap-1">
              <span class="hidden text-[10px] font-bold text-brand-700 group-hover:block">{{ money(d.revenue, '') }}</span>
              <div
                class="w-full max-w-8 rounded-t-lg bg-gradient-to-t from-brand-600 to-brand-400"
                :style="{ height: Math.max(4, Math.round((d.revenue / maxDaily) * 120)) + 'px' }"
                :title="`${d.date}: ${money(d.revenue)}`"
              ></div>
              <span class="text-[9px] text-ink-300">{{ d.date.slice(8) }}</span>
            </div>
          </div>
          <p v-else class="mt-4 rounded-2xl bg-white/70 p-4 text-sm text-ink-500">No sales yet.</p>
        </div>

        <div class="glass rounded-3xl p-5">
          <p class="flex items-center gap-1.5 font-display font-extrabold text-ink-900"><PhWallet class="h-4 w-4 text-brand-600" /> DataPadi wallet</p>
          <template v-if="wallet">
            <p class="mt-2 font-display text-3xl font-extrabold text-brand-900">{{ money((wallet.balance_minor || 0) / 100) }}</p>
            <p class="text-xs text-ink-500">Available: {{ money((wallet.available_minor || 0) / 100) }}</p>
            <p class="mt-2 text-[11px] text-ink-500">Orders are paid from this wallet. Top it up in the DataPadi partner console.</p>
          </template>
          <p v-else class="mt-2 text-sm text-ink-500">{{ walletError || 'Loading…' }}</p>
        </div>
      </div>

      <div class="mt-4 grid gap-4 lg:grid-cols-2">
        <div class="glass overflow-hidden rounded-3xl">
          <p class="border-b border-line/70 px-4 py-3 font-display font-extrabold text-ink-900">Sales by network</p>
          <div v-if="(data.by_network || []).length" class="divide-y divide-line/60">
            <div v-for="n in data.by_network" :key="n.code" class="flex items-center gap-3 px-4 py-3">
              <span class="rounded-full px-2.5 py-1 text-[11px] font-bold" :class="networkStyle(n.code).badge">{{ networkStyle(n.code).short }}</span>
              <div class="flex-1">
                <p class="text-sm font-semibold text-ink-900">{{ n.orders }} order{{ n.orders === 1 ? '' : 's' }}</p>
              </div>
              <div class="text-right">
                <p class="text-sm font-extrabold text-ink-900">{{ money(n.revenue) }}</p>
                <p class="text-[11px] text-emerald-600">+{{ money(n.profit) }} profit</p>
              </div>
            </div>
          </div>
          <p v-else class="p-4 text-sm text-ink-500">No sales yet.</p>
        </div>

        <div class="glass overflow-hidden rounded-3xl">
          <div class="flex items-center justify-between border-b border-line/70 px-4 py-3">
            <p class="font-display font-extrabold text-ink-900">Recent orders</p>
            <button class="inline-flex items-center gap-1 rounded-full bg-brand-50 px-3 py-1.5 text-[11px] font-bold text-brand-700 hover:bg-brand-100" @click="emit('go', 'orders')">View all <PhArrowRight class="h-3.5 w-3.5" weight="bold" /></button>
          </div>
          <div v-if="(data.recent_orders || []).length" class="divide-y divide-line/60">
            <button
              v-for="o in data.recent_orders"
              :key="o.id"
              class="flex w-full items-center gap-3 px-4 py-2.5 text-left transition-colors hover:bg-white/60"
              @click="emit('go', 'orders')"
            >
              <div class="min-w-0 flex-1">
                <p class="truncate text-sm font-semibold text-ink-900">{{ o.package_name }}</p>
                <p class="text-[11px] text-ink-500">{{ o.reference }} · {{ formatDate(o.created_at) }}</p>
              </div>
              <span class="text-sm font-bold text-ink-900">{{ money(o.sell_amount) }}</span>
              <StatusPill :status="o.status" />
            </button>
          </div>
          <p v-else class="p-4 text-sm text-ink-500">No orders yet.</p>
        </div>
      </div>
    </template>
  </div>
</template>
