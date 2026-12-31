<script setup>
import { ref, onMounted } from 'vue'
import { PhStorefront, PhWallet, PhHandCoins, PhArrowsClockwise, PhArrowDownLeft, PhArrowUpRight } from '@phosphor-icons/vue'
import { adminApi } from '../../services/api'
import { toastOk, toastErr } from '../../services/toast'
import { money, formatDate } from '../../utils/format'

const closed = ref(false)
const feeEnabled = ref(true)
const feePct = ref(1.95)
const feeSaving = ref(false)
const loading = ref(true)
const saving = ref(false)
const wallet = ref(null)
const walletError = ref('')
const entries = ref([])
const entriesLoading = ref(false)

async function load() {
  loading.value = true
  try {
    const res = await adminApi.getSite()
    closed.value = !!res.data.closed
    feeEnabled.value = !!res.data.fee_enabled
    feePct.value = Number(res.data.fee_pct || 0)
  } catch (err) {
    toastErr(err?.message || 'Could not load settings')
  } finally {
    loading.value = false
  }
  loadWallet()
}

async function loadWallet() {
  walletError.value = ''
  try {
    const res = await adminApi.getProviderWallet()
    wallet.value = res.data
  } catch (err) {
    walletError.value = err?.message || 'Provider wallet is not available.'
  }
}

async function loadEntries() {
  entriesLoading.value = true
  try {
    const res = await adminApi.getProviderWalletEntries({ per_page: 30 })
    entries.value = res.data || []
    if (res.meta) {
      const d = res.data || []
      entries.value = d
    }
  } catch (err) {
    toastErr(err?.message || 'Could not load wallet entries')
  } finally {
    entriesLoading.value = false
  }
}

async function toggleSite(value) {
  saving.value = true
  try {
    const res = await adminApi.setSite(value)
    closed.value = !!res.data.closed
    toastOk(res.data.closed ? 'Shop is now closed' : 'Shop is now open')
  } catch (err) {
    toastErr(err?.message || 'Could not update shop status')
  } finally {
    saving.value = false
  }
}

async function toggleFee(value) {
  feeSaving.value = true
  try {
    const res = await adminApi.setFeeEnabled(value)
    feeEnabled.value = !!res.data.fee_enabled
    feePct.value = Number(res.data.fee_pct || 0)
    toastOk(res.data.fee_enabled ? `Customers now pay the ${feePct.value}% Paystack fee` : 'RenceData now absorbs the Paystack fee')
  } catch (err) {
    toastErr(err?.message || 'Could not update fee setting')
  } finally {
    feeSaving.value = false
  }
}

onMounted(() => {
  load()
  loadEntries()
})
</script>

<template>
  <div class="space-y-4">
    <div>
      <h2 class="font-display text-xl font-extrabold text-ink-900">Settings</h2>
      <p class="text-xs text-ink-500">Shop status and DataPadi wallet.</p>
    </div>

    <div class="glass-strong rounded-3xl p-5">
      <div class="flex flex-wrap items-center justify-between gap-3">
        <div class="flex items-center gap-3">
          <span class="grid h-11 w-11 place-items-center rounded-2xl bg-brand-50 text-brand-600"><PhStorefront class="h-5 w-5" /></span>
          <div>
            <p class="font-display font-extrabold text-ink-900">Shop open for orders</p>
            <p class="text-xs text-ink-500">When closed, customers see a short break notice and cannot buy.</p>
          </div>
        </div>
        <div class="flex items-center gap-2">
          <span class="text-xs font-bold" :class="closed ? 'text-rose-600' : 'text-emerald-600'">{{ closed ? 'Closed' : 'Open' }}</span>
          <button
            class="relative h-7 w-12 rounded-full transition-colors disabled:opacity-50"
            :class="!closed ? 'bg-emerald-500' : 'bg-ink-300/60'"
            :disabled="loading || saving"
            role="switch"
            :aria-checked="!closed"
            aria-label="Toggle shop open"
            @click="toggleSite(!closed)"
          >
            <span class="absolute top-0.5 h-6 w-6 rounded-full bg-white shadow transition-all" :class="!closed ? 'left-[22px]' : 'left-0.5'"></span>
          </button>
        </div>
      </div>
    </div>

    <div class="glass-strong rounded-3xl p-5">
      <div class="flex flex-wrap items-center justify-between gap-3">
        <div class="flex items-center gap-3">
          <span class="grid h-11 w-11 place-items-center rounded-2xl bg-amber-50 text-amber-600"><PhHandCoins class="h-5 w-5" /></span>
          <div>
            <p class="font-display font-extrabold text-ink-900">Pass Paystack fee to customers</p>
            <p class="text-xs text-ink-500">When on, customers pay the {{ feePct }}% Paystack fee on top of the bundle price. When off, RenceData absorbs it.</p>
          </div>
        </div>
        <div class="flex items-center gap-2">
          <span class="text-xs font-bold" :class="feeEnabled ? 'text-brand-700' : 'text-ink-500'">{{ feeEnabled ? `Customers pay ${feePct}%` : 'Business absorbs' }}</span>
          <button
            class="relative h-7 w-12 rounded-full transition-colors disabled:opacity-50"
            :class="feeEnabled ? 'bg-brand-600' : 'bg-ink-300/60'"
            :disabled="loading || feeSaving"
            role="switch"
            :aria-checked="feeEnabled"
            aria-label="Toggle customer Paystack fee"
            @click="toggleFee(!feeEnabled)"
          >
            <span class="absolute top-0.5 h-6 w-6 rounded-full bg-white shadow transition-all" :class="feeEnabled ? 'left-[22px]' : 'left-0.5'"></span>
          </button>
        </div>
      </div>
    </div>

    <div class="glass-strong rounded-3xl p-5">
      <div class="flex flex-wrap items-center justify-between gap-2">
        <div class="flex items-center gap-3">
          <span class="grid h-11 w-11 place-items-center rounded-2xl bg-amber-50 text-amber-600"><PhWallet class="h-5 w-5" /></span>
          <div>
            <p class="font-display font-extrabold text-ink-900">DataPadi wallet</p>
            <p class="text-xs text-ink-500">Orders are paid from this wallet. Top up in the DataPadi partner console.</p>
          </div>
        </div>
        <button class="btn btn-ghost px-3 py-2 text-xs" :disabled="entriesLoading" @click="loadWallet(); loadEntries()">
          <PhArrowsClockwise class="h-3.5 w-3.5" :class="{ 'animate-spin': entriesLoading }" /> Refresh
        </button>
      </div>

      <template v-if="wallet">
        <div class="mt-4 grid gap-3 sm:grid-cols-3">
          <div class="rounded-2xl bg-brand-50/70 p-3">
            <p class="text-[11px] font-bold uppercase text-brand-700">Balance</p>
            <p class="font-display text-xl font-extrabold text-brand-900">{{ money((wallet.balance_minor || 0) / 100) }}</p>
          </div>
          <div class="rounded-2xl bg-emerald-50/70 p-3">
            <p class="text-[11px] font-bold uppercase text-emerald-700">Available</p>
            <p class="font-display text-xl font-extrabold text-emerald-800">{{ money((wallet.available_minor || 0) / 100) }}</p>
          </div>
          <div class="rounded-2xl bg-white/70 p-3">
            <p class="text-[11px] font-bold uppercase text-ink-500">Minimum balance</p>
            <p class="font-display text-xl font-extrabold text-ink-900">{{ money((wallet.min_balance_minor || 0) / 100) }}</p>
          </div>
        </div>
      </template>
      <p v-else class="mt-3 text-sm text-amber-700">{{ walletError || 'Loading…' }}</p>

      <div v-if="entries.length" class="mt-4 overflow-hidden rounded-2xl border border-line/70 bg-white/60">
        <div class="divide-y divide-line/60">
          <div v-for="e in entries" :key="e.id || e.created_at + e.type" class="flex items-center gap-3 px-3 py-2.5">
            <span class="grid h-8 w-8 shrink-0 place-items-center rounded-lg" :class="e.direction === 'credit' ? 'bg-emerald-50 text-emerald-600' : 'bg-rose-50 text-rose-600'">
              <component :is="e.direction === 'credit' ? PhArrowDownLeft : PhArrowUpRight" class="h-4 w-4" />
            </span>
            <div class="min-w-0 flex-1">
              <p class="truncate text-xs font-semibold text-ink-900">{{ e.description || e.type }}</p>
              <p class="text-[10px] text-ink-500">{{ e.type }} · {{ formatDate(e.created_at) }}</p>
            </div>
            <div class="text-right">
              <p class="text-xs font-extrabold" :class="e.direction === 'credit' ? 'text-emerald-600' : 'text-rose-600'">
                {{ e.direction === 'credit' ? '+' : '−' }}{{ money((e.amount_minor || 0) / 100) }}
              </p>
              <p class="text-[10px] text-ink-500">Bal {{ money((e.balance_after_minor || 0) / 100) }}</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>
