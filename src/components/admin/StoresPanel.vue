<script setup>
import { ref, onMounted } from 'vue'
import { PhArrowsClockwise, PhMagnifyingGlass, PhTray, PhStorefront, PhArrowSquareOut, PhX, PhProhibit, PhCheckCircle, PhShoppingBag, PhWallet, PhTrendUp, PhHandCoins } from '@phosphor-icons/vue'
import LoadError from '../LoadError.vue'
import KpiCard from './KpiCard.vue'
import StatusPill from '../StatusPill.vue'
import Pagination from '../Pagination.vue'
import { adminApi } from '../../services/api'
import { toastOk, toastErr } from '../../services/toast'
import { money, formatDate } from '../../utils/format'

const rows = ref([])
const stats = ref(null)
const meta = ref({ last_page: 1, total: 0 })
const page = ref(1)
const query = ref('')
const loading = ref(true)
const error = ref('')
const detail = ref(null)
const detailLoading = ref(false)
const busy = ref(false)

async function load() {
  loading.value = true
  error.value = ''
  try {
    const params = { page: page.value, per_page: 20 }
    if (query.value.trim()) params.q = query.value.trim()
    const res = await adminApi.getStores(params)
    rows.value = res.data || []
    meta.value = res.meta || { last_page: 1, total: 0 }
    stats.value = res.stats || null
  } catch (err) {
    error.value = err?.message || 'Please try again.'
  } finally {
    loading.value = false
  }
}

async function openStore(s) {
  detailLoading.value = true
  detail.value = s
  try {
    const res = await adminApi.getStore(s.id)
    detail.value = res.data
  } catch (err) {
    toastErr(err?.message || 'Could not load store')
  } finally {
    detailLoading.value = false
  }
}

async function setStatus(store, status) {
  busy.value = true
  try {
    const res = await adminApi.updateStore(store.id, { status })
    toastOk(`${store.name} is now ${status}`)
    if (detail.value) detail.value = { ...detail.value, ...res.data }
    await load()
  } catch (err) {
    toastErr(err?.message || 'Could not update store')
  } finally {
    busy.value = false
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
        <h2 class="font-display text-xl font-extrabold text-ink-900">Stores &amp; sellers</h2>
        <p class="text-xs text-ink-500">Shops that sell bundles through RenceData.</p>
      </div>
      <button class="btn btn-ghost px-3 py-2" :disabled="loading" @click="load">
        <PhArrowsClockwise class="h-4 w-4" :class="{ 'animate-spin': loading }" /> Refresh
      </button>
    </div>

    <div v-if="stats" class="mb-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
      <KpiCard label="Total stores" :value="stats.stores_total" :hint="`${stats.stores_suspended} suspended`" :icon="PhStorefront" />
      <KpiCard label="Open storefronts" :value="stats.stores_open" :hint="`${stats.stores_closed} closed by agent`" :icon="PhCheckCircle" tone="emerald" />
      <KpiCard label="Store orders" :value="stats.orders_total" :hint="`${stats.orders_delivered} delivered`" :icon="PhShoppingBag" />
      <KpiCard label="Store sales" :value="money(stats.revenue_total)" hint="Paid storefront orders" :icon="PhTrendUp" tone="emerald" />
      <KpiCard label="Agent profit" :value="money(stats.agent_profit_total)" hint="Credited from paid orders" :icon="PhHandCoins" tone="violet" />
      <KpiCard label="Agent wallets" :value="money((stats.wallet_total_minor || 0) / 100)" hint="Combined store balances" :icon="PhWallet" />
    </div>

    <div class="glass mb-4 flex items-center gap-2 rounded-2xl p-2.5">
      <div class="flex flex-1 items-center gap-1.5 rounded-xl border border-line bg-white/80 px-3 py-1.5">
        <PhMagnifyingGlass class="h-3.5 w-3.5 text-ink-300" />
        <input v-model="query" class="w-full bg-transparent text-xs outline-none" placeholder="Search store name, email or slug, press Enter" @keyup.enter="page = 1; load()" />
      </div>
      <span class="ml-auto text-[11px] text-ink-500">{{ meta.total || 0 }} stores</span>
    </div>

    <LoadError v-if="error" :message="error" @retry="load" />
    <div v-else-if="loading" class="space-y-2">
      <div v-for="i in 5" :key="i" class="glass h-16 animate-pulse rounded-2xl"></div>
    </div>

    <div v-else class="glass overflow-hidden rounded-3xl">
      <div class="hidden grid-cols-[1.5fr_1.3fr_0.9fr_0.9fr_0.8fr] gap-3 border-b border-line/70 px-4 py-2.5 text-[11px] font-bold uppercase tracking-wide text-ink-500 lg:grid">
        <span>Store</span><span>Owner</span><span>Wallet</span><span>Orders</span><span>Status</span>
      </div>
      <div class="divide-y divide-line/60">
        <button
          v-for="s in rows"
          :key="s.id"
          class="grid w-full gap-2 px-4 py-3 text-left transition-colors hover:bg-white/60 lg:grid-cols-[1.5fr_1.3fr_0.9fr_0.9fr_0.8fr] lg:items-center lg:gap-3"
          @click="openStore(s)"
        >
          <div class="flex items-center gap-2.5">
            <span class="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-brand-50 text-brand-600"><PhStorefront class="h-4 w-4" /></span>
            <div class="min-w-0">
              <p class="truncate text-sm font-semibold text-ink-900">{{ s.name }}</p>
              <p class="truncate text-[11px] text-ink-500">#/s/{{ s.slug }}</p>
            </div>
          </div>
          <p class="truncate text-xs text-ink-700">{{ s.email }}</p>
          <p class="text-sm font-bold text-ink-900">{{ money(s.wallet_balance) }}</p>
          <p class="text-xs text-ink-700">{{ s.orders_count }} · {{ money(s.success_revenue) }}</p>
          <StatusPill :status="s.status" />
        </button>
      </div>
      <div v-if="!rows.length" class="flex flex-col items-center gap-2 p-10 text-center">
        <PhTray class="h-8 w-8 text-ink-300" />
        <p class="text-sm text-ink-500">No stores yet.</p>
      </div>
      <div class="px-4 pb-3">
        <Pagination :page="meta.current_page || 1" :last-page="meta.last_page || 1" :total="meta.total || 0" @update:page="changePage" />
      </div>
    </div>

    <!-- Store drawer -->
    <Teleport to="body">
      <Transition name="sheet">
        <div v-if="detail" class="fixed inset-0 z-50 flex justify-end bg-ink-900/40 backdrop-blur-sm" @click.self="detail = null">
          <aside class="glass-strong flex h-full w-full max-w-lg flex-col overflow-hidden rounded-l-3xl">
            <div class="flex items-center justify-between gap-3 bg-brand-700 p-4 text-white">
              <div class="min-w-0">
                <p class="text-[11px] font-bold uppercase opacity-75">Store</p>
                <p class="truncate font-display text-lg font-extrabold">{{ detail.name }}</p>
                <p class="text-xs opacity-75">#/s/{{ detail.slug }}</p>
              </div>
              <button class="grid h-9 w-9 place-items-center rounded-xl bg-white/20" aria-label="Close" @click="detail = null"><PhX class="h-4.5 w-4.5" /></button>
            </div>

            <div class="flex-1 space-y-4 overflow-y-auto p-4">
              <div class="grid grid-cols-2 gap-2 text-xs">
                <div class="rounded-2xl bg-white/70 p-3"><p class="text-ink-500">Email</p><p class="mt-0.5 break-all font-semibold text-ink-900">{{ detail.email }}</p></div>
                <div class="rounded-2xl bg-white/70 p-3"><p class="text-ink-500">Phone</p><p class="mt-0.5 font-semibold text-ink-900">{{ detail.phone || '—' }}</p></div>
                <div class="rounded-2xl bg-white/70 p-3"><p class="text-ink-500">Wallet</p><p class="mt-0.5 font-semibold text-ink-900">{{ money(detail.wallet_balance) }}</p></div>
                <div class="rounded-2xl bg-white/70 p-3"><p class="text-ink-500">Status</p><div class="mt-1"><StatusPill :status="detail.status" /></div></div>
                <div class="rounded-2xl bg-white/70 p-3"><p class="text-ink-500">Orders</p><p class="mt-0.5 font-semibold text-ink-900">{{ detail.orders_count }} ({{ detail.success_orders }} delivered)</p></div>
                <div class="rounded-2xl bg-white/70 p-3"><p class="text-ink-500">Joined</p><p class="mt-0.5 font-semibold text-ink-900">{{ formatDate(detail.created_at, false) }}</p></div>
              </div>

              <div class="rounded-3xl bg-white/70 p-3">
                <p class="text-xs font-bold text-ink-700">Payout details</p>
                <p v-if="detail.payout_account_number" class="mt-1 text-xs text-ink-700">
                  {{ detail.payout_type === 'mobile_money' ? 'Mobile Money' : 'Bank' }} · {{ detail.payout_bank_code }} · {{ detail.payout_account_number }}<br />
                  {{ detail.payout_account_name }}
                </p>
                <p v-else class="mt-1 text-xs text-ink-500">No payout details added.</p>
              </div>

              <div class="flex flex-wrap gap-2">
                <a :href="`#/s/${detail.slug}`" target="_blank" class="btn btn-ghost px-3 py-2 text-xs">
                  <PhArrowSquareOut class="h-3.5 w-3.5" /> View shop
                </a>
                <button v-if="detail.status !== 'suspended'" class="btn btn-danger px-3 py-2 text-xs" :disabled="busy" @click="setStatus(detail, 'suspended')">
                  <PhProhibit class="h-3.5 w-3.5" /> Suspend store
                </button>
                <button v-else class="btn btn-primary px-3 py-2 text-xs" :disabled="busy" @click="setStatus(detail, 'active')">
                  <PhCheckCircle class="h-3.5 w-3.5" /> Activate store
                </button>
              </div>

              <div>
                <p class="mb-2 text-xs font-bold text-ink-700">Recent orders</p>
                <div v-if="(detail.recent_orders || []).length" class="space-y-2">
                  <div v-for="o in detail.recent_orders" :key="o.id" class="flex items-center gap-2 rounded-2xl bg-white/65 p-2.5 text-xs">
                    <div class="min-w-0 flex-1">
                      <p class="truncate font-semibold text-ink-900">{{ o.package_name }}</p>
                      <p class="text-[10px] text-ink-500">{{ o.reference }} · {{ formatDate(o.created_at) }}</p>
                    </div>
                    <span class="font-bold text-ink-900">{{ money(o.sell_amount) }}</span>
                    <StatusPill :status="o.status" />
                  </div>
                </div>
                <p v-else class="text-xs text-ink-500">No orders yet.</p>
              </div>

              <div>
                <p class="mb-2 text-xs font-bold text-ink-700">Recent withdrawals</p>
                <div v-if="(detail.withdrawals || []).length" class="space-y-2">
                  <div v-for="w in detail.withdrawals" :key="w.id" class="flex items-center gap-2 rounded-2xl bg-white/65 p-2.5 text-xs">
                    <p class="flex-1 font-bold text-ink-900">{{ money(w.amount) }} <span class="font-normal text-ink-500">· {{ formatDate(w.created_at) }}</span></p>
                    <StatusPill :status="w.status" />
                  </div>
                </div>
                <p v-else class="text-xs text-ink-500">No withdrawals yet.</p>
              </div>
            </div>
          </aside>
        </div>
      </Transition>
    </Teleport>
  </div>
</template>

<style scoped>
.sheet-enter-active,
.sheet-leave-active {
  transition: opacity 0.2s ease;
}
.sheet-enter-active aside,
.sheet-leave-active aside {
  transition: transform 0.25s ease;
}
.sheet-enter-from,
.sheet-leave-to {
  opacity: 0;
}
.sheet-enter-from aside,
.sheet-leave-to aside {
  transform: translateX(24px);
}
</style>
