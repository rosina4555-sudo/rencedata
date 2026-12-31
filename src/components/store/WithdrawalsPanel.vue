<script setup>
import { ref, computed, onMounted } from 'vue'
import { PhWallet, PhCircleNotch, PhWarningCircle, PhTray } from '@phosphor-icons/vue'
import StatusPill from '../StatusPill.vue'
import Pagination from '../Pagination.vue'
import { storeApi } from '../../services/storeApi'
import { toastOk, toastErr } from '../../services/toast'
import { money, formatDate } from '../../utils/format'

const props = defineProps({
  wallet: { type: Object, default: null },
  policy: { type: Object, default: () => ({ min_minor: 1000, fee_minor: 0 }) },
})
const emit = defineEmits(['updated', 'go'])

const amount = ref('')
const busy = ref(false)
const rows = ref([])
const meta = ref({ last_page: 1, total: 0 })
const page = ref(1)
const loading = ref(true)

const balance = computed(() => Number(props.wallet?.balance_minor || 0) / 100)
const min = computed(() => Number(props.policy.min_minor || 1000) / 100)

async function load() {
  loading.value = true
  try {
    const res = await storeApi.withdrawals({ page: page.value })
    rows.value = res.data || []
    meta.value = res.meta || { last_page: 1, total: 0 }
  } catch (err) {
    toastErr(err?.message || 'Could not load withdrawals')
  } finally {
    loading.value = false
  }
}

function changePage(p) {
  page.value = p
  load()
}

async function request() {
  const major = Number(amount.value)
  if (!Number.isFinite(major) || major < min.value) {
    toastErr(`The minimum withdrawal is ${money(min.value)}`)
    return
  }
  if (major > balance.value) {
    toastErr('You cannot withdraw more than your balance.')
    return
  }
  busy.value = true
  try {
    await storeApi.requestWithdrawal(Math.round(major * 100))
    toastOk('Withdrawal requested. We will review it shortly.')
    amount.value = ''
    emit('updated')
    await load()
  } catch (err) {
    toastErr(err?.message || 'Could not request withdrawal')
  } finally {
    busy.value = false
  }
}

onMounted(load)
</script>

<template>
  <div class="space-y-4">
    <div>
      <h2 class="font-display text-xl font-extrabold text-ink-900">Withdrawals</h2>
      <p class="text-xs text-ink-500">Move your profit to your Mobile Money or bank account.</p>
    </div>

    <div class="glass-strong rounded-3xl p-5">
      <div class="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p class="text-xs font-semibold text-ink-500">Available to withdraw</p>
          <p class="font-display text-3xl font-extrabold text-brand-900">{{ money(balance) }}</p>
        </div>
        <span class="chip">Minimum {{ money(min) }}</span>
      </div>

      <form class="mt-4 flex flex-wrap items-end gap-2" @submit.prevent="request">
        <div class="min-w-[160px] flex-1">
          <label class="label" for="wd-amount">Amount (GHS)</label>
          <input id="wd-amount" v-model="amount" type="number" step="0.01" min="0" class="input" placeholder="0.00" />
        </div>
        <button class="btn btn-primary py-2.5" :disabled="busy">
          <PhCircleNotch v-if="busy" class="h-4 w-4 animate-spin" />
          <PhWallet v-else class="h-4 w-4" />
          Request withdrawal
        </button>
      </form>

      <p class="mt-2 flex items-start gap-1.5 text-[11px] text-ink-500">
        <PhWarningCircle class="mt-0.5 h-3.5 w-3.5 shrink-0" />
        Payouts go to the account in your <button class="font-bold text-brand-700 hover:underline" @click="emit('go', 'profile')">profile settings</button>.
      </p>
    </div>

    <div v-if="loading" class="space-y-2">
      <div v-for="i in 3" :key="i" class="glass h-14 animate-pulse rounded-2xl"></div>
    </div>

    <div v-else-if="rows.length" class="glass overflow-hidden rounded-3xl">
      <div class="divide-y divide-line/60">
        <div v-for="w in rows" :key="w.id" class="flex items-center gap-3 px-4 py-3">
          <div class="min-w-0 flex-1">
            <p class="font-display text-sm font-extrabold text-ink-900">{{ money(w.amount) }}</p>
            <p class="text-[11px] text-ink-500">{{ formatDate(w.created_at) }}</p>
            <p v-if="w.failure_reason" class="text-[11px] text-rose-600">{{ w.failure_reason }}</p>
          </div>
          <StatusPill :status="w.status" />
        </div>
      </div>
      <div class="px-4 pb-3">
        <Pagination :page="meta.current_page || 1" :last-page="meta.last_page || 1" :total="meta.total || 0" @update:page="changePage" />
      </div>
    </div>

    <div v-else class="glass flex flex-col items-center gap-2 rounded-3xl p-8 text-center">
      <PhTray class="h-7 w-7 text-ink-300" />
      <p class="text-sm text-ink-500">No withdrawals yet.</p>
    </div>
  </div>
</template>
