<script setup>
import { ref, onMounted } from 'vue'
import { PhArrowsClockwise, PhArrowUUpLeft, PhCircleNotch, PhTray, PhMagnifyingGlass, PhHandCoins } from '@phosphor-icons/vue'
import LoadError from '../LoadError.vue'
import StatusPill from '../StatusPill.vue'
import Pagination from '../Pagination.vue'
import { adminApi } from '../../services/api'
import { toastOk, toastErr } from '../../services/toast'
import { money, formatDate } from '../../utils/format'

const tab = ref('pending')

// Pending refunds (failed / needs review orders)
const pending = ref([])
const pendingMeta = ref({ last_page: 1, total: 0 })
const pendingPage = ref(1)
const pendingLoading = ref(true)
const pendingError = ref('')
const query = ref('')
const openRefundId = ref(null)
const reason = ref('')
const busyId = ref(null)

// History
const history = ref([])
const historyMeta = ref({ last_page: 1, total: 0 })
const historyPage = ref(1)
const historyLoading = ref(false)

async function loadPending() {
  pendingLoading.value = true
  pendingError.value = ''
  try {
    const params = { page: pendingPage.value, per_page: 20 }
    if (query.value.trim()) params.q = query.value.trim()
    const res = await adminApi.getRefundable(params)
    pending.value = res.data || []
    pendingMeta.value = res.meta || { last_page: 1, total: 0 }
  } catch (err) {
    pendingError.value = err?.message || 'Please try again.'
  } finally {
    pendingLoading.value = false
  }
}

async function loadHistory() {
  historyLoading.value = true
  try {
    const res = await adminApi.getRefundHistory({ page: historyPage.value, per_page: 20 })
    history.value = res.data || []
    historyMeta.value = res.meta || { last_page: 1, total: 0 }
  } catch (err) {
    toastErr(err?.message || 'Could not load refund history')
  } finally {
    historyLoading.value = false
  }
}

function switchTab(t) {
  tab.value = t
  if (t === 'history') loadHistory()
  else loadPending()
}

function askRefund(o) {
  openRefundId.value = o.id
  reason.value = ''
}

async function doRefund(o) {
  busyId.value = o.id
  try {
    await adminApi.refundOrder(o.id, reason.value)
    toastOk(`Refund started for ${o.reference}`)
    openRefundId.value = null
    await loadPending()
    await loadHistory()
  } catch (err) {
    toastErr(err?.message || 'Refund failed')
  } finally {
    busyId.value = null
  }
}

function pendingPageChange(p) {
  pendingPage.value = p
  loadPending()
}
function historyPageChange(p) {
  historyPage.value = p
  loadHistory()
}

onMounted(loadPending)
</script>

<template>
  <div>
    <div class="mb-4 flex flex-wrap items-center justify-between gap-3">
      <div>
        <h2 class="font-display text-xl font-extrabold text-ink-900">Refunds</h2>
        <p class="text-xs text-ink-500">Refund customers when an order failed or needs review.</p>
      </div>
      <button class="btn btn-ghost px-3 py-2" :disabled="pendingLoading" @click="tab === 'history' ? loadHistory() : loadPending()">
        <PhArrowsClockwise class="h-4 w-4" :class="{ 'animate-spin': pendingLoading || historyLoading }" /> Refresh
      </button>
    </div>

    <div class="segmented mb-4">
      <button
        class="segmented-item inline-flex items-center gap-1.5"
        :class="{ 'segmented-item-active': tab === 'pending' }"
        @click="switchTab('pending')"
      >
        <PhHandCoins :size="15" /> Needs refund
        <span class="rounded-full bg-black/10 px-1.5 text-[10px]">{{ pendingMeta.total || 0 }}</span>
      </button>
      <button
        class="segmented-item inline-flex items-center gap-1.5"
        :class="{ 'segmented-item-active': tab === 'history' }"
        @click="switchTab('history')"
      >
        <PhArrowUUpLeft :size="15" /> History
      </button>
    </div>

    <!-- Pending -->
    <template v-if="tab === 'pending'">
      <div class="glass mb-4 flex items-center gap-2 rounded-2xl p-2.5">
        <div class="flex flex-1 items-center gap-1.5 rounded-xl border border-line bg-white/80 px-3 py-1.5">
          <PhMagnifyingGlass class="h-3.5 w-3.5 text-ink-300" />
          <input v-model="query" class="w-full bg-transparent text-xs outline-none" placeholder="Search reference or phone, press Enter" @keyup.enter="pendingPage = 1; loadPending()" />
        </div>
      </div>

      <LoadError v-if="pendingError" :message="pendingError" @retry="loadPending" />
      <div v-else-if="pendingLoading" class="space-y-2">
        <div v-for="i in 4" :key="i" class="glass h-16 animate-pulse rounded-2xl"></div>
      </div>

      <div v-else-if="pending.length" class="space-y-3">
        <div v-for="o in pending" :key="o.id" class="glass rounded-3xl p-4">
          <div class="flex flex-wrap items-center gap-3">
            <div class="min-w-[160px] flex-1">
              <p class="font-mono text-xs font-bold text-brand-800">{{ o.reference }}</p>
              <p class="text-sm font-semibold text-ink-900">{{ o.package_name }}</p>
              <p class="text-[11px] text-ink-500">{{ o.customer_phone }} · {{ formatDate(o.created_at) }}<template v-if="o.store_name"> · {{ o.store_name }}</template></p>
            </div>
            <p class="font-display text-lg font-extrabold text-ink-900">{{ money(o.sell_amount) }}</p>
            <StatusPill :status="o.status" />
            <button
              v-if="openRefundId !== o.id"
              class="btn btn-danger px-3 py-2 text-xs"
              @click="askRefund(o)"
            >
              <PhArrowUUpLeft class="h-3.5 w-3.5" /> Refund
            </button>
          </div>

          <div v-if="openRefundId === o.id" class="mt-3 flex flex-wrap items-end gap-2 border-t border-line/70 pt-3">
            <div class="min-w-[200px] flex-1">
              <label class="label" :for="`reason-${o.id}`">Refund reason (optional)</label>
              <input :id="`reason-${o.id}`" v-model="reason" class="input py-2 text-xs" placeholder="e.g. bundle was not delivered" />
            </div>
            <button class="btn btn-ghost px-3 py-2 text-xs" :disabled="busyId === o.id" @click="openRefundId = null">Cancel</button>
            <button class="btn btn-danger px-3 py-2 text-xs" :disabled="busyId === o.id" @click="doRefund(o)">
              <PhCircleNotch v-if="busyId === o.id" class="h-3.5 w-3.5 animate-spin" />
              <PhArrowUUpLeft v-else class="h-3.5 w-3.5" /> Confirm refund {{ money(o.sell_amount) }}
            </button>
          </div>
        </div>
        <div class="glass rounded-3xl px-4 pb-3">
          <Pagination :page="pendingMeta.current_page || 1" :last-page="pendingMeta.last_page || 1" :total="pendingMeta.total || 0" @update:page="pendingPageChange" />
        </div>
      </div>

      <div v-else class="glass flex flex-col items-center gap-2 rounded-3xl p-10 text-center">
        <PhTray class="h-8 w-8 text-emerald-400" />
        <p class="font-display font-bold text-ink-900">Nothing needs a refund</p>
        <p class="text-sm text-ink-500">Failed and review orders will appear here.</p>
      </div>
    </template>

    <!-- History -->
    <template v-else>
      <div v-if="historyLoading" class="space-y-2">
        <div v-for="i in 4" :key="i" class="glass h-14 animate-pulse rounded-2xl"></div>
      </div>
      <div v-else-if="history.length" class="glass overflow-hidden rounded-3xl">
        <div class="divide-y divide-line/60">
          <div v-for="r in history" :key="r.id" class="flex flex-wrap items-center gap-3 px-4 py-3">
            <div class="min-w-[160px] flex-1">
              <p class="font-mono text-xs font-bold text-brand-800">{{ r.order_reference }}</p>
              <p class="text-sm font-semibold text-ink-900">{{ r.package_name }}</p>
              <p class="text-[11px] text-ink-500">{{ r.customer_phone }} · initiated {{ formatDate(r.initiated_at) }} by {{ r.initiated_by }}</p>
              <p v-if="r.reason" class="text-[11px] text-ink-500">Reason: {{ r.reason }}</p>
              <p v-if="r.error_message" class="text-[11px] text-rose-600">{{ r.error_message }}</p>
            </div>
            <p class="font-display text-base font-extrabold text-ink-900">{{ money(r.amount) }}</p>
            <StatusPill :status="r.status" />
          </div>
        </div>
        <div class="px-4 pb-3">
          <Pagination :page="historyMeta.current_page || 1" :last-page="historyMeta.last_page || 1" :total="historyMeta.total || 0" @update:page="historyPageChange" />
        </div>
      </div>
      <div v-else class="glass flex flex-col items-center gap-2 rounded-3xl p-10 text-center">
        <PhTray class="h-8 w-8 text-ink-300" />
        <p class="text-sm text-ink-500">No refunds yet.</p>
      </div>
    </template>
  </div>
</template>
