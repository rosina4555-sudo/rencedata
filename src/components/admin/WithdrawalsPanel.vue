<script setup>
import { ref, onMounted } from 'vue'
import { PhArrowsClockwise, PhTray, PhCheckCircle, PhXCircle, PhArrowCounterClockwise, PhCircleNotch } from '@phosphor-icons/vue'
import LoadError from '../LoadError.vue'
import StatusPill from '../StatusPill.vue'
import Pagination from '../Pagination.vue'
import { adminApi } from '../../services/api'
import { toastOk, toastErr } from '../../services/toast'
import { money, formatDate } from '../../utils/format'

const rows = ref([])
const meta = ref({ last_page: 1, total: 0 })
const page = ref(1)
const statusFilter = ref('')
const loading = ref(true)
const error = ref('')
const busyId = ref(null)
const rejectId = ref(null)
const rejectReason = ref('')

async function load() {
  loading.value = true
  error.value = ''
  try {
    const params = { page: page.value, per_page: 25 }
    if (statusFilter.value) params.status = statusFilter.value
    const res = await adminApi.getWithdrawals(params)
    rows.value = res.data || []
    meta.value = res.meta || { last_page: 1, total: 0 }
  } catch (err) {
    error.value = err?.message || 'Please try again.'
  } finally {
    loading.value = false
  }
}

function applyFilter() {
  page.value = 1
  load()
}

async function approve(w) {
  busyId.value = w.id
  try {
    const res = await adminApi.approveWithdrawal(w.id)
    toastOk(res.data.status === 'paid' ? 'Withdrawal paid' : res.data.status === 'failed' ? `Transfer failed: ${res.data.failure_reason || 'check Paystack'}` : 'Withdrawal is processing')
    await load()
  } catch (err) {
    toastErr(err?.message || 'Could not approve withdrawal')
  } finally {
    busyId.value = null
  }
}

async function retry(w) {
  busyId.value = w.id
  try {
    const res = await adminApi.retryWithdrawal(w.id)
    toastOk(res.data.status === 'failed' ? `Transfer failed: ${res.data.failure_reason || 'check Paystack'}` : 'Withdrawal retried')
    await load()
  } catch (err) {
    toastErr(err?.message || 'Could not retry withdrawal')
  } finally {
    busyId.value = null
  }
}

function askReject(w) {
  rejectId.value = w.id
  rejectReason.value = ''
}

async function reject(w) {
  busyId.value = w.id
  try {
    await adminApi.rejectWithdrawal(w.id, rejectReason.value)
    toastOk('Withdrawal rejected and money returned to the store wallet')
    rejectId.value = null
    await load()
  } catch (err) {
    toastErr(err?.message || 'Could not reject withdrawal')
  } finally {
    busyId.value = null
  }
}

function changePage(p) {
  page.value = p
  load()
}

onMounted(load)

const statuses = [
  { value: '', label: 'All statuses' },
  { value: 'requested', label: 'Requested' },
  { value: 'processing', label: 'Processing' },
  { value: 'paid', label: 'Paid' },
  { value: 'failed', label: 'Failed' },
  { value: 'rejected', label: 'Rejected' },
]
</script>

<template>
  <div>
    <div class="mb-4 flex flex-wrap items-center justify-between gap-3">
      <div>
        <h2 class="font-display text-xl font-extrabold text-ink-900">Withdrawal approvals</h2>
        <p class="text-xs text-ink-500">Approve seller withdrawals. Approved payouts are sent through Paystack.</p>
      </div>
      <button class="btn btn-ghost px-3 py-2" :disabled="loading" @click="load">
        <PhArrowsClockwise class="h-4 w-4" :class="{ 'animate-spin': loading }" /> Refresh
      </button>
    </div>

    <div class="glass mb-4 flex items-center gap-2 rounded-2xl p-2.5">
      <select v-model="statusFilter" class="input w-auto py-2 text-xs" @change="applyFilter">
        <option v-for="s in statuses" :key="s.value" :value="s.value">{{ s.label }}</option>
      </select>
      <span class="ml-auto text-[11px] text-ink-500">{{ meta.total || 0 }} requests</span>
    </div>

    <LoadError v-if="error" :message="error" @retry="load" />
    <div v-else-if="loading" class="space-y-2">
      <div v-for="i in 4" :key="i" class="glass h-16 animate-pulse rounded-2xl"></div>
    </div>

    <div v-else-if="rows.length" class="space-y-3">
      <div v-for="w in rows" :key="w.id" class="glass rounded-3xl p-4">
        <div class="flex flex-wrap items-center gap-3">
          <div class="min-w-[170px] flex-1">
            <p class="font-display text-lg font-extrabold text-ink-900">{{ money(w.amount) }}</p>
            <p class="text-xs text-ink-700">{{ w.store_name || `Store #${w.store_id}` }} <span class="text-ink-500">· #/s/{{ w.store_slug }}</span></p>
            <p class="text-[11px] text-ink-500">Requested {{ formatDate(w.created_at) }}<template v-if="w.fee_minor"> · fee {{ money(w.fee) }}</template></p>
            <p v-if="w.failure_reason" class="mt-0.5 text-[11px] text-rose-600">{{ w.failure_reason }}</p>
          </div>
          <StatusPill :status="w.status" />
          <div class="flex flex-wrap gap-2">
            <template v-if="['requested', 'failed'].includes(w.status)">
              <button v-if="w.status === 'failed'" class="btn btn-ghost px-3 py-2 text-xs" :disabled="busyId === w.id" @click="retry(w)">
                <PhCircleNotch v-if="busyId === w.id" class="h-3.5 w-3.5 animate-spin" />
                <PhArrowCounterClockwise v-else class="h-3.5 w-3.5" /> Retry
              </button>
              <button class="btn btn-primary px-3 py-2 text-xs" :disabled="busyId === w.id" @click="approve(w)">
                <PhCircleNotch v-if="busyId === w.id" class="h-3.5 w-3.5 animate-spin" />
                <PhCheckCircle v-else class="h-3.5 w-3.5" /> Approve &amp; pay
              </button>
              <button class="btn btn-danger px-3 py-2 text-xs" :disabled="busyId === w.id" @click="askReject(w)">
                <PhXCircle class="h-3.5 w-3.5" /> Reject
              </button>
            </template>
          </div>
        </div>

        <div v-if="rejectId === w.id" class="mt-3 flex flex-wrap items-end gap-2 border-t border-line/70 pt-3">
          <div class="min-w-[200px] flex-1">
            <label class="label" :for="`rej-${w.id}`">Reason for rejecting (optional)</label>
            <input :id="`rej-${w.id}`" v-model="rejectReason" class="input py-2 text-xs" placeholder="e.g. wrong account details" />
          </div>
          <button class="btn btn-ghost px-3 py-2 text-xs" @click="rejectId = null">Cancel</button>
          <button class="btn btn-danger px-3 py-2 text-xs" :disabled="busyId === w.id" @click="reject(w)">
            <PhCircleNotch v-if="busyId === w.id" class="h-3.5 w-3.5 animate-spin" />
            Reject &amp; return money
          </button>
        </div>
      </div>
      <div class="glass rounded-3xl px-4 pb-3">
        <Pagination :page="meta.current_page || 1" :last-page="meta.last_page || 1" :total="meta.total || 0" @update:page="changePage" />
      </div>
    </div>

    <div v-else class="glass flex flex-col items-center gap-2 rounded-3xl p-10 text-center">
      <PhTray class="h-8 w-8 text-ink-300" />
      <p class="font-display font-bold text-ink-900">No withdrawal requests</p>
      <p class="text-sm text-ink-500">Seller requests will appear here.</p>
    </div>
  </div>
</template>
