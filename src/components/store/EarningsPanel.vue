<script setup>
import { ref, onMounted } from 'vue'
import { PhArrowDownLeft, PhArrowUpRight, PhTray } from '@phosphor-icons/vue'
import Pagination from '../Pagination.vue'
import LoadError from '../LoadError.vue'
import { storeApi } from '../../services/storeApi'
import { money, formatDate, statusLabel } from '../../utils/format'

const rows = ref([])
const summary = ref(null)
const meta = ref({ last_page: 1, total: 0 })
const page = ref(1)
const loading = ref(true)
const error = ref('')

const emit = defineEmits(['summary'])

async function load() {
  loading.value = true
  error.value = ''
  try {
    const res = await storeApi.earnings({ page: page.value })
    rows.value = res.data || []
    summary.value = res.summary || null
    meta.value = res.meta || { last_page: 1, total: 0 }
    emit('summary', summary.value)
  } catch (err) {
    error.value = err?.message || 'Please try again.'
  } finally {
    loading.value = false
  }
}

function changePage(p) {
  page.value = p
  load()
}

onMounted(load)
</script>

<template>
  <div>
    <div class="mb-4">
      <h2 class="font-display text-xl font-extrabold text-ink-900">Earnings</h2>
      <p class="text-xs text-ink-500">Money coming in from profit and going out for withdrawals.</p>
    </div>

    <div v-if="summary" class="mb-4 grid gap-3 sm:grid-cols-3">
      <div class="glass-dark rounded-3xl p-4">
        <p class="text-[11px] font-bold uppercase text-accent-400">Available</p>
        <p class="mt-1 font-display text-2xl font-extrabold">{{ money(summary.balance_minor / 100) }}</p>
      </div>
      <div class="glass rounded-3xl p-4">
        <p class="text-[11px] font-bold uppercase text-ink-500">Total earned</p>
        <p class="mt-1 font-display text-2xl font-extrabold text-ink-900">{{ money(summary.lifetime_credit_minor / 100) }}</p>
      </div>
      <div class="glass rounded-3xl p-4">
        <p class="text-[11px] font-bold uppercase text-ink-500">Total withdrawn</p>
        <p class="mt-1 font-display text-2xl font-extrabold text-ink-900">{{ money(summary.lifetime_debit_minor / 100) }}</p>
      </div>
    </div>

    <LoadError v-if="error" :message="error" @retry="load" />
    <div v-else-if="loading" class="space-y-2">
      <div v-for="i in 4" :key="i" class="glass h-14 animate-pulse rounded-2xl"></div>
    </div>

    <div v-else-if="rows.length" class="glass overflow-hidden rounded-3xl">
      <div class="divide-y divide-line/60">
        <div v-for="e in rows" :key="e.id" class="flex items-center gap-3 px-4 py-3">
          <span class="grid h-9 w-9 shrink-0 place-items-center rounded-xl" :class="e.direction === 'credit' ? 'bg-emerald-50 text-emerald-600' : 'bg-rose-50 text-rose-600'">
            <component :is="e.direction === 'credit' ? PhArrowDownLeft : PhArrowUpRight" class="h-4 w-4" />
          </span>
          <div class="min-w-0 flex-1">
            <p class="truncate text-sm font-semibold text-ink-900">{{ e.description || 'Wallet movement' }}</p>
            <p class="text-[11px] text-ink-500">{{ formatDate(e.created_at) }} · {{ statusLabel(e.type) }}</p>
          </div>
          <div class="text-right">
            <p class="text-sm font-extrabold" :class="e.direction === 'credit' ? 'text-emerald-600' : 'text-rose-600'">
              {{ e.direction === 'credit' ? '+' : '−' }}{{ money(e.amount) }}
            </p>
            <p class="text-[11px] text-ink-500">Bal {{ money(e.balance_after_minor / 100) }}</p>
          </div>
        </div>
      </div>
      <div class="px-4 pb-3">
        <Pagination :page="meta.current_page || 1" :last-page="meta.last_page || 1" :total="meta.total || 0" @update:page="changePage" />
      </div>
    </div>

    <div v-else class="glass flex flex-col items-center gap-2 rounded-3xl p-10 text-center">
      <PhTray class="h-8 w-8 text-ink-300" />
      <p class="font-display font-bold text-ink-900">No earnings yet</p>
      <p class="text-sm text-ink-500">Profit from delivered orders will show here.</p>
    </div>
  </div>
</template>
