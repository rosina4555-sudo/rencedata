<script setup>
import { ref, onMounted } from 'vue'
import { PhTray, PhArrowsClockwise } from '@phosphor-icons/vue'
import LoadError from '../LoadError.vue'
import StatusPill from '../StatusPill.vue'
import Pagination from '../Pagination.vue'
import { storeApi } from '../../services/storeApi'
import { money, formatDate } from '../../utils/format'

const rows = ref([])
const page = ref(1)
const meta = ref({ last_page: 1, total: 0 })
const loading = ref(true)
const error = ref('')

async function load() {
  loading.value = true
  error.value = ''
  try {
    const res = await storeApi.orders({ page: page.value })
    rows.value = res.data || []
    meta.value = res.meta || { last_page: 1, total: 0 }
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
    <div class="mb-4 flex items-center justify-between gap-3">
      <div>
        <h2 class="font-display text-xl font-extrabold text-ink-900">Your orders</h2>
        <p class="text-xs text-ink-500">Orders customers placed in your shop.</p>
      </div>
      <button class="btn btn-ghost px-3 py-2" :disabled="loading" @click="load">
        <PhArrowsClockwise class="h-4 w-4" :class="{ 'animate-spin': loading }" /> Refresh
      </button>
    </div>

    <LoadError v-if="error" :message="error" @retry="load" />
    <div v-else-if="loading" class="space-y-2">
      <div v-for="i in 4" :key="i" class="glass h-16 animate-pulse rounded-2xl"></div>
    </div>

    <div v-else-if="rows.length" class="glass overflow-hidden rounded-3xl">
      <div class="hidden grid-cols-[1.2fr_1.4fr_1fr_0.7fr_0.8fr] gap-3 border-b border-line/70 px-4 py-2.5 text-[11px] font-bold uppercase tracking-wide text-ink-500 sm:grid">
        <span>Reference</span><span>Bundle</span><span>Customer</span><span>Profit</span><span>Status</span>
      </div>
      <div class="divide-y divide-line/60">
        <div v-for="o in rows" :key="o.id" class="grid grid-cols-2 gap-2 px-4 py-3 text-sm sm:grid-cols-[1.2fr_1.4fr_1fr_0.7fr_0.8fr] sm:items-center sm:gap-3">
          <div>
            <p class="font-mono text-xs font-bold text-brand-800">{{ o.reference }}</p>
            <p class="text-[11px] text-ink-500">{{ formatDate(o.created_at) }}</p>
          </div>
          <p class="font-semibold text-ink-900">{{ o.package_name }}</p>
          <p class="text-xs text-ink-700">{{ o.customer_phone }}</p>
          <p class="text-sm font-bold text-emerald-600">{{ money(o.profit) }}</p>
          <StatusPill :status="o.status" />
        </div>
      </div>
      <div class="px-4 pb-3">
        <Pagination :page="meta.current_page || 1" :last-page="meta.last_page || 1" :total="meta.total || 0" @update:page="changePage" />
      </div>
    </div>

    <div v-else class="glass flex flex-col items-center gap-2 rounded-3xl p-10 text-center">
      <PhTray class="h-8 w-8 text-ink-300" />
      <p class="font-display font-bold text-ink-900">No orders yet</p>
      <p class="text-sm text-ink-500">Share your shop link to get your first customer.</p>
    </div>
  </div>
</template>
