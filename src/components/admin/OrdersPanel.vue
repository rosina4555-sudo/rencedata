<script setup>
import { ref, onMounted } from 'vue'
import { PhArrowsClockwise, PhMagnifyingGlass, PhTray, PhEye } from '@phosphor-icons/vue'
import LoadError from '../LoadError.vue'
import StatusPill from '../StatusPill.vue'
import Pagination from '../Pagination.vue'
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
        <h2 class="font-display text-xl font-extrabold text-ink-900">Orders &amp; delivery</h2>
        <p class="text-xs text-ink-500">See every order, delivery status and provider reference.</p>
      </div>
      <button class="btn btn-ghost px-3 py-2" :disabled="loading" @click="load">
        <PhArrowsClockwise class="h-4 w-4" :class="{ 'animate-spin': loading }" /> Refresh
      </button>
    </div>

    <div class="glass mb-4 flex flex-wrap items-center gap-2 rounded-2xl p-2.5">
      <select v-model="status" class="input w-auto py-2 text-xs" @change="applyFilters">
        <option v-for="s in statusOptions" :key="s.value" :value="s.value">{{ s.label }}</option>
      </select>
      <div class="flex min-w-[180px] flex-1 items-center gap-1.5 rounded-xl border border-line bg-white/80 px-3 py-1.5">
        <PhMagnifyingGlass class="h-3.5 w-3.5 text-ink-300" />
        <input v-model="query" class="w-full bg-transparent text-xs outline-none" placeholder="Search reference or phone, press Enter" @keyup.enter="applyFilters" />
      </div>
      <span class="ml-auto text-[11px] text-ink-500">{{ meta.total || 0 }} orders</span>
    </div>

    <LoadError v-if="error" :message="error" @retry="load" />
    <div v-else-if="loading" class="space-y-2">
      <div v-for="i in 6" :key="i" class="glass h-14 animate-pulse rounded-2xl"></div>
    </div>

    <div v-else class="glass overflow-hidden rounded-3xl">
      <div class="hidden grid-cols-[1.2fr_1.4fr_0.9fr_0.8fr_0.8fr_0.5fr] gap-3 border-b border-line/70 px-4 py-2.5 text-[11px] font-bold uppercase tracking-wide text-ink-500 lg:grid">
        <span>Order</span><span>Package</span><span>Customer</span><span>Amount</span><span>Status</span><span></span>
      </div>
      <div class="divide-y divide-line/60">
        <button
          v-for="o in rows"
          :key="o.id"
          class="grid w-full gap-2 px-4 py-3 text-left transition-colors hover:bg-white/60 lg:grid-cols-[1.2fr_1.4fr_0.9fr_0.8fr_0.8fr_0.5fr] lg:items-center lg:gap-3"
          @click="openDetail(o)"
        >
          <div>
            <p class="font-mono text-xs font-bold text-brand-800">{{ o.reference }}</p>
            <p class="text-[11px] text-ink-500">{{ formatDate(o.created_at) }}</p>
          </div>
          <div>
            <p class="text-sm font-semibold text-ink-900">{{ o.package_name }}</p>
            <span class="mt-0.5 inline-block rounded-full px-2 py-0.5 text-[10px] font-bold" :class="networkStyle(o.network_code).badge">{{ networkStyle(o.network_code).short }}</span>
            <span v-if="o.store_name" class="ml-1 text-[10px] text-ink-500">· {{ o.store_name }}</span>
          </div>
          <p class="text-xs text-ink-700">{{ o.customer_phone }}</p>
          <p class="text-sm font-bold text-ink-900">{{ money(o.sell_amount) }}</p>
          <StatusPill :status="o.status" />
          <span class="hidden justify-self-end text-ink-300 lg:block"><PhEye class="h-4 w-4" /></span>
        </button>
      </div>
      <div v-if="!rows.length" class="flex flex-col items-center gap-2 p-10 text-center">
        <PhTray class="h-8 w-8 text-ink-300" />
        <p class="text-sm text-ink-500">No orders match this filter.</p>
      </div>
      <div class="px-4 pb-3">
        <Pagination :page="meta.current_page || 1" :last-page="meta.last_page || 1" :total="meta.total || 0" @update:page="changePage" />
      </div>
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
