<script setup>
import { ref, onMounted } from 'vue'
import { PhTray, PhArrowsClockwise, PhUser, PhWallet, PhTrendUp } from '@phosphor-icons/vue'
import LoadError from '../LoadError.vue'
import StatusPill from '../StatusPill.vue'
import Pagination from '../Pagination.vue'
import NetworkLogo from '../NetworkLogo.vue'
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
    <div class="mb-4 flex flex-wrap items-center justify-between gap-3">
      <div>
        <h2 class="font-display text-xl font-extrabold text-ink-900">Your orders</h2>
        <p class="text-xs text-ink-500">Orders customers placed in your shop.</p>
      </div>
      <div class="flex items-center gap-2">
        <span class="rounded-full border border-line bg-white px-3 py-1.5 text-[11px] font-semibold text-ink-600">{{ meta.total || 0 }} orders</span>
        <button class="btn btn-ghost px-3 py-2" :disabled="loading" @click="load">
          <PhArrowsClockwise class="h-4 w-4" :class="{ 'animate-spin': loading }" /> Refresh
        </button>
      </div>
    </div>

    <LoadError v-if="error" :message="error" @retry="load" />

    <div v-else-if="loading" class="space-y-3">
      <div v-for="i in 4" :key="i" class="h-28 animate-pulse rounded-2xl border border-line bg-white"></div>
    </div>

    <template v-else-if="rows.length">
      <div class="space-y-3">
        <article
          v-for="o in rows"
          :key="o.id"
          class="overflow-hidden rounded-2xl border border-line bg-white shadow-[0_12px_30px_-26px_rgba(10,18,53,0.35)] transition-all duration-200 hover:-translate-y-0.5 hover:border-brand-200 hover:shadow-[0_18px_38px_-24px_rgba(18,57,214,0.35)]"
        >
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
            <StatusPill :status="o.status" />
          </div>

          <div class="grid grid-cols-2 gap-3 px-4 py-3.5 sm:grid-cols-3">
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
                <p class="text-[10px] font-bold uppercase tracking-wide text-ink-400">Order amount</p>
                <p class="truncate text-sm font-semibold text-ink-900">{{ money(o.sell_amount) }}</p>
              </div>
            </div>
            <div class="flex items-center gap-2.5">
              <span class="grid h-8 w-8 shrink-0 place-items-center rounded-xl" :class="o.profit > 0 ? 'bg-emerald-50 text-emerald-600' : 'bg-slate-100 text-ink-500'"><PhTrendUp class="h-4 w-4" /></span>
              <div class="min-w-0">
                <p class="text-[10px] font-bold uppercase tracking-wide text-ink-400">Your profit</p>
                <p class="truncate text-sm font-extrabold" :class="o.profit > 0 ? 'text-emerald-600' : 'text-ink-500'">{{ money(o.profit) }}</p>
              </div>
            </div>
          </div>
        </article>
      </div>

      <div v-if="(meta.last_page || 1) > 1" class="mt-3 rounded-2xl border border-line bg-white px-4">
        <Pagination :page="meta.current_page || 1" :last-page="meta.last_page || 1" :total="meta.total || 0" @update:page="changePage" />
      </div>
    </template>

    <div v-else class="flex flex-col items-center gap-2 rounded-3xl border border-line bg-white p-10 text-center shadow-[0_12px_30px_-26px_rgba(10,18,53,0.35)]">
      <span class="grid h-12 w-12 place-items-center rounded-2xl bg-brand-50 text-brand-600"><PhTray class="h-6 w-6" /></span>
      <p class="font-display font-bold text-ink-900">No orders yet</p>
      <p class="text-sm text-ink-500">Share your shop link to get your first customer.</p>
    </div>
  </div>
</template>
