<script setup>
import { ref, onMounted } from 'vue'
import {
  PhArrowsClockwise, PhMagnifyingGlass, PhTray, PhEye, PhStorefront, PhHouse, PhUser,
  PhWallet, PhTrendUp, PhArrowRight,
} from '@phosphor-icons/vue'
import LoadError from '../LoadError.vue'
import StatusPill from '../StatusPill.vue'
import Pagination from '../Pagination.vue'
import NetworkLogo from '../NetworkLogo.vue'
import OrderDetailSheet from './OrderDetailSheet.vue'
import { adminApi } from '../../services/api'
import { toastOk, toastErr } from '../../services/toast'
import { money, formatDate } from '../../utils/format'
import { networkStyle } from '../../site'

const rows = ref([])
const meta = ref({ last_page: 1, total: 0 })
const page = ref(1)
const status = ref('')
const query = ref('')
const loading = ref(true)
const error = ref('')

const detail = ref(null)
const busy = ref('')

const statusOptions = [
  { value: '', label: 'All statuses' },
  { value: 'needs_review', label: 'Needs review' },
  { value: 'PENDING_PAYMENT', label: 'Awaiting payment' },
  { value: 'PAID', label: 'Paid' },
  { value: 'SUBMITTED', label: 'Processing' },
  { value: 'SUCCESS', label: 'Delivered' },
  { value: 'FAILED', label: 'Failed' },
  { value: 'SUPERVISED', label: 'Needs review (SUPERVISED)' },
  { value: 'EXPIRED', label: 'Expired' },
  { value: 'REFUNDED', label: 'Refunded' },
]

async function load() {
  loading.value = true
  error.value = ''
  try {
    const params = { page: page.value, per_page: 25 }
    if (status.value) params.status = status.value
    if (query.value.trim()) params.q = query.value.trim()
    const res = await adminApi.getOrders(params)
    rows.value = res.data || []
    meta.value = res.meta || { last_page: 1, total: 0 }
  } catch (err) {
    error.value = err?.message || 'Please try again.'
  } finally {
    loading.value = false
  }
}

function applyFilters() {
  page.value = 1
  load()
}

function changePage(p) {
  page.value = p
  load()
}

async function openDetail(o) {
  detail.value = o
  try {
    const res = await adminApi.getOrder(o.id)
    detail.value = res.data
  } catch (err) {
    toastErr(err?.message || 'Could not load order details')
  }
}

async function refreshOrder() {
  busy.value = 'refresh'
  try {
    const res = await adminApi.refreshOrder(detail.value.id)
    detail.value = res.data
    toastOk('Order status refreshed')
    await load()
  } catch (err) {
    toastErr(err?.message || 'Could not refresh order')
  } finally {
    busy.value = ''
  }
}

async function retryOrder() {
  busy.value = 'retry'
  try {
    const res = await adminApi.retryOrder(detail.value.id)
    detail.value = res.data
    toastOk('Order sent to DataPadi again')
    await load()
  } catch (err) {
    toastErr(err?.message || 'Could not retry order')
  } finally {
    busy.value = ''
  }
}

async function refundOrder(reason) {
  busy.value = 'refund'
  try {
    await adminApi.refundOrder(detail.value.id, reason)
    toastOk('Refund sent')
    const res = await adminApi.getOrder(detail.value.id)
    detail.value = res.data
    await load()
  } catch (err) {
    toastErr(err?.message || 'Refund failed')
  } finally {
    busy.value = ''
  }
}

async function changeStatus(next) {
  busy.value = 'status'
  try {
    const res = await adminApi.changeOrderStatus(detail.value.id, next)
    detail.value = res.data
    toastOk('Order status updated')
    await load()
  } catch (err) {
    toastErr(err?.message || 'Could not change status')
  } finally {
    busy.value = ''
  }
}

onMounted(load)
</script>

<template>
  <div>
    <div class="mb-4 flex flex-wrap items-center justify-between gap-3">
      <div>
        <h2 class="font-display text-2xl font-extrabold text-ink-900">Orders &amp; delivery</h2>
        <p class="text-xs text-ink-500">See every order, its source, delivery status and provider reference.</p>
      </div>
      <div class="flex items-center gap-2">
        <span class="rounded-full border border-line bg-white px-3 py-1.5 text-[11px] font-semibold text-ink-600">{{ meta.total || 0 }} orders</span>
        <button class="btn btn-ghost bg-white px-3.5 py-2" :disabled="loading" @click="load">
          <PhArrowsClockwise class="h-4 w-4" :class="{ 'animate-spin': loading }" /> Refresh
        </button>
      </div>
    </div>

    <div class="mb-4 flex flex-wrap items-center gap-2 rounded-2xl border border-line bg-white p-2.5 shadow-[0_12px_30px_-26px_rgba(10,18,53,0.35)]">
      <select v-model="status" class="input w-auto py-2 text-xs" @change="applyFilters">
        <option v-for="s in statusOptions" :key="s.value" :value="s.value">{{ s.label }}</option>
      </select>
      <div class="flex min-w-[180px] flex-1 items-center gap-1.5 rounded-xl border border-line bg-[#f8faff] px-3 py-1.5">
        <PhMagnifyingGlass class="h-3.5 w-3.5 text-ink-300" />
        <input v-model="query" class="w-full bg-transparent text-xs outline-none" placeholder="Search reference or phone, press Enter" @keyup.enter="applyFilters" />
      </div>
      <span v-if="status || query.trim()" class="ml-auto text-[11px] font-semibold text-ink-500">{{ rows.length }} showing</span>
    </div>

    <LoadError v-if="error" :message="error" @retry="load" />

    <div v-else-if="loading" class="space-y-3">
      <div v-for="i in 4" :key="i" class="h-36 animate-pulse rounded-2xl border border-line bg-white"></div>
    </div>

    <template v-else-if="rows.length">
      <div class="space-y-3">
        <button
          v-for="o in rows"
          :key="o.id"
          type="button"
          class="group block w-full overflow-hidden rounded-2xl border border-line bg-white text-left shadow-[0_12px_30px_-26px_rgba(10,18,53,0.35)] transition-all duration-200 hover:-translate-y-0.5 hover:border-brand-300 hover:shadow-[0_20px_42px_-24px_rgba(18,57,214,0.38)] focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-400"
          :aria-label="`Open order ${o.reference}`"
          @click="openDetail(o)"
        >
          <!-- Header -->
          <div class="flex flex-wrap items-center justify-between gap-3 border-b border-line/60 bg-gradient-to-r from-[#f8faff] to-white px-4 py-3">
            <div class="flex min-w-0 items-center gap-3">
              <NetworkLogo :code="o.network_code" size="sm" rounded="rounded-lg" />
              <div class="min-w-0">
                <p class="truncate font-display text-sm font-extrabold text-ink-900">{{ o.package_name }}</p>
                <p class="mt-0.5 text-[11px] text-ink-500">
                  <span class="font-mono font-bold text-brand-700">{{ o.reference }}</span> · {{ formatDate(o.created_at) }}
                </p>
              </div>
            </div>
            <div class="flex flex-wrap items-center gap-2">
              <span
                v-if="o.store_name"
                class="inline-flex items-center gap-1.5 rounded-full bg-violet-50 px-2.5 py-1 text-[10px] font-bold text-violet-700 ring-1 ring-violet-100"
              >
                <PhStorefront class="h-3.5 w-3.5" weight="fill" />
                {{ o.store_name }}
                <span class="rounded-full bg-white/70 px-1.5 py-0.5 text-[9px] uppercase tracking-wide">Store</span>
              </span>
              <span
                v-else
                class="inline-flex items-center gap-1.5 rounded-full bg-brand-50 px-2.5 py-1 text-[10px] font-bold text-brand-700 ring-1 ring-brand-100"
              >
                <PhHouse class="h-3.5 w-3.5" weight="fill" />
                Main store
              </span>
              <StatusPill :status="o.status" />
            </div>
          </div>

          <!-- Details -->
          <div class="grid gap-3 px-4 py-3.5 sm:grid-cols-2 lg:grid-cols-[1.1fr_0.9fr_0.9fr_auto] lg:items-center">
            <div class="flex items-center gap-2.5">
              <span class="grid h-8 w-8 shrink-0 place-items-center rounded-xl bg-brand-50 text-brand-600"><PhUser class="h-4 w-4" /></span>
              <div class="min-w-0">
                <p class="text-[10px] font-bold uppercase tracking-wide text-ink-400">Customer</p>
                <p class="truncate text-sm font-semibold text-ink-900">{{ o.customer_phone }}</p>
              </div>
            </div>
            <div class="flex items-center gap-2.5">
              <span class="grid h-8 w-8 shrink-0 place-items-center rounded-xl bg-sky-50 text-sky-600"><PhWallet class="h-4 w-4" /></span>
              <div class="min-w-0">
                <p class="text-[10px] font-bold uppercase tracking-wide text-ink-400">Amount</p>
                <p class="truncate text-sm font-extrabold text-ink-900">{{ money(o.sell_amount) }}</p>
              </div>
            </div>
            <div class="flex items-center gap-2.5">
              <span class="grid h-8 w-8 shrink-0 place-items-center rounded-xl" :class="Number(o.profit) >= 0 ? 'bg-emerald-50 text-emerald-600' : 'bg-rose-50 text-rose-600'"><PhTrendUp class="h-4 w-4" /></span>
              <div class="min-w-0">
                <p class="text-[10px] font-bold uppercase tracking-wide text-ink-400">Profit</p>
                <p class="truncate text-sm font-extrabold" :class="Number(o.profit) >= 0 ? 'text-emerald-600' : 'text-rose-600'">{{ money(o.profit) }}</p>
              </div>
            </div>
            <div class="flex items-center justify-end">
              <span class="inline-flex items-center gap-1.5 rounded-full bg-brand-50 px-3 py-1.5 text-[11px] font-bold text-brand-700 transition-colors group-hover:bg-brand-600 group-hover:text-white">
                View details <PhArrowRight class="h-3.5 w-3.5" weight="bold" />
              </span>
            </div>
          </div>
        </button>
      </div>

      <div v-if="(meta.last_page || 1) > 1" class="mt-3 rounded-2xl border border-line bg-white px-4">
        <Pagination :page="meta.current_page || 1" :last-page="meta.last_page || 1" :total="meta.total || 0" @update:page="changePage" />
      </div>
    </template>

    <div v-else class="flex flex-col items-center gap-2 rounded-3xl border border-line bg-white p-10 text-center shadow-[0_12px_30px_-26px_rgba(10,18,53,0.35)]">
      <span class="grid h-12 w-12 place-items-center rounded-2xl bg-brand-50 text-brand-600"><PhTray class="h-6 w-6" /></span>
      <p class="font-display font-bold text-ink-900">No orders match this filter</p>
      <p class="text-sm text-ink-500">Try changing the status or clearing your search.</p>
    </div>

    <OrderDetailSheet
      :order="detail"
      :busy="busy"
      @close="detail = null"
      @refresh="refreshOrder"
      @retry="retryOrder"
      @refund="refundOrder"
      @status="changeStatus"
    />
  </div>
</template>
