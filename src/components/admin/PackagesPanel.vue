<script setup>
import { ref, computed, onMounted } from 'vue'
import { PhArrowsClockwise, PhMagnifyingGlass, PhFloppyDisk, PhCircleNotch, PhPlugsConnected, PhPlugs, PhWifiHigh } from '@phosphor-icons/vue'
import LoadError from '../LoadError.vue'
import Pagination from '../Pagination.vue'
import { adminApi } from '../../services/api'
import { toastOk, toastErr } from '../../services/toast'
import { money } from '../../utils/format'
import { networkStyle } from '../../site'

const networks = ref([])
const packages = ref([])
const meta = ref({ last_page: 1, total: 0 })
const page = ref(1)
const networkFilter = ref('')
const statusFilter = ref('')
const query = ref('')
const loading = ref(true)
const error = ref('')
const syncing = ref(false)
const busyNetwork = ref(null)
const saving = ref({})
const drafts = ref({})

async function loadNetworks() {
  try {
    const res = await adminApi.getNetworks()
    networks.value = res.data || []
  } catch {
    // the table itself reports load errors
  }
}

async function loadPackages() {
  loading.value = true
  error.value = ''
  try {
    const params = { page: page.value, per_page: 50 }
    if (networkFilter.value) params.network_id = networkFilter.value
    if (statusFilter.value) params.is_active = statusFilter.value
    if (query.value.trim()) params.q = query.value.trim()
    const res = await adminApi.getPackages(params)
    packages.value = res.data || []
    meta.value = res.meta || { last_page: 1, total: 0 }
    const d = {}
    for (const p of packages.value) d[p.id] = String(Number(p.sell_price).toFixed(2))
    drafts.value = d
  } catch (err) {
    error.value = err?.message || 'Please try again.'
  } finally {
    loading.value = false
  }
}

async function refreshAll() {
  await Promise.all([loadNetworks(), loadPackages()])
}

async function syncCatalog() {
  syncing.value = true
  try {
    const res = await adminApi.syncCatalog()
    const d = res.data
    toastOk(`Synced ${d.networks} networks, ${d.provider_packages} bundles · ${d.packages_created} new · ${d.price_changes || 0} price changes · ${d.packages_disabled || 0} turned off by provider`)
    await refreshAll()
  } catch (err) {
    toastErr(err?.message || 'Catalog sync failed')
  } finally {
    syncing.value = false
  }
}

async function toggleNetworkPackages(network, active) {
  busyNetwork.value = network.id
  try {
    const res = await adminApi.toggleNetworkPackages(network.id, active)
    toastOk(`${network.name} packages turned ${active ? 'on' : 'off'} (${res.data.packages_updated})`)
    await refreshAll()
  } catch (err) {
    toastErr(err?.message || 'Could not update packages')
  } finally {
    busyNetwork.value = null
  }
}

async function savePackage(p) {
  const price = Number(drafts.value[p.id])
  if (!Number.isFinite(price) || price < 0) {
    toastErr('Enter a valid price.')
    return
  }
  saving.value[p.id] = true
  try {
    const res = await adminApi.updatePackage(p.id, { sell_price: price })
    Object.assign(p, res.data)
    drafts.value[p.id] = String(Number(p.sell_price).toFixed(2))
    toastOk(`${p.name} saved`)
  } catch (err) {
    toastErr(err?.message || 'Could not save package')
  } finally {
    saving.value[p.id] = false
  }
}

async function followProvider(p) {
  saving.value[p.id] = true
  try {
    const res = await adminApi.updatePackage(p.id, { auto_price: true })
    Object.assign(p, res.data)
    drafts.value[p.id] = String(Number(p.sell_price).toFixed(2))
    toastOk(`${p.name} now follows the DataPadi price`)
  } catch (err) {
    toastErr(err?.message || 'Could not update package')
  } finally {
    saving.value[p.id] = false
  }
}

async function togglePackage(p) {
  saving.value[p.id] = true
  try {
    const res = await adminApi.updatePackage(p.id, { is_active: !p.is_active })
    Object.assign(p, res.data)
    loadNetworks()
  } catch (err) {
    toastErr(err?.message || 'Could not update package')
  } finally {
    saving.value[p.id] = false
  }
}

function changePage(p) {
  page.value = p
  loadPackages()
}

function applyFilters() {
  page.value = 1
  loadPackages()
}

const activeNetwork = computed(() => networks.value.find((n) => String(n.id) === String(networkFilter.value)))

onMounted(refreshAll)
</script>

<template>
  <div>
    <div class="mb-4 flex flex-wrap items-center justify-between gap-3">
      <div>
        <h2 class="font-display text-xl font-extrabold text-ink-900">Packages &amp; prices</h2>
        <p class="text-xs text-ink-500">Set sell prices and switch bundles on or off. Sync gets new bundles from DataPadi.</p>
      </div>
      <div class="flex gap-2">
        <button class="btn btn-ghost px-3 py-2" :disabled="loading" @click="refreshAll">
          <PhArrowsClockwise class="h-4 w-4" :class="{ 'animate-spin': loading }" /> Refresh
        </button>
        <button class="btn btn-primary px-3.5 py-2" :disabled="syncing" @click="syncCatalog">
          <PhArrowsClockwise class="h-4 w-4" :class="{ 'animate-spin': syncing }" />
          {{ syncing ? 'Syncing…' : 'Sync catalog' }}
        </button>
      </div>
    </div>

    <!-- Bulk switch per network -->
    <div class="mb-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
      <div v-for="n in networks" :key="n.id" class="glass rounded-3xl p-4">
        <div class="flex items-center gap-3">
          <span class="grid h-10 w-10 place-items-center rounded-2xl bg-gradient-to-br text-white" :class="networkStyle(n.code).cap">
            <PhWifiHigh class="h-5 w-5" :class="networkStyle(n.code).text" />
          </span>
          <div class="min-w-0 flex-1">
            <p class="font-display font-extrabold text-ink-900">{{ n.name }}</p>
            <p class="text-[11px] text-ink-500">{{ n.packages_active }} of {{ n.packages_total }} packages on</p>
          </div>
        </div>
        <div class="mt-3 flex items-center gap-2">
          <button
            class="btn btn-primary flex-1 px-3 py-2 text-xs"
            :disabled="busyNetwork === n.id || n.packages_total === 0"
            @click="toggleNetworkPackages(n, true)"
          >
            <PhPlugsConnected class="h-3.5 w-3.5" /> All on
          </button>
          <button
            class="btn btn-ghost flex-1 px-3 py-2 text-xs"
            :disabled="busyNetwork === n.id || n.packages_total === 0"
            @click="toggleNetworkPackages(n, false)"
          >
            <PhPlugs class="h-3.5 w-3.5" /> All off
          </button>
        </div>
      </div>
    </div>

    <!-- Filters -->
    <div class="glass mb-4 flex flex-wrap items-center gap-2 rounded-2xl p-2.5">
      <select v-model="networkFilter" class="input w-auto py-2 text-xs" @change="applyFilters">
        <option value="">All networks</option>
        <option v-for="n in networks" :key="n.id" :value="n.id">{{ n.name }}</option>
      </select>
      <select v-model="statusFilter" class="input w-auto py-2 text-xs" @change="applyFilters">
        <option value="">All status</option>
        <option value="1">Active only</option>
        <option value="0">Inactive only</option>
      </select>
      <div class="flex min-w-[180px] flex-1 items-center gap-1.5 rounded-xl border border-line bg-white/80 px-3 py-1.5">
        <PhMagnifyingGlass class="h-3.5 w-3.5 text-ink-300" />
        <input v-model="query" class="w-full bg-transparent text-xs outline-none" placeholder="Search package name and press Enter" @keyup.enter="applyFilters" />
      </div>
      <span class="ml-auto text-[11px] text-ink-500">{{ meta.total || 0 }} packages</span>
    </div>

    <LoadError v-if="error" :message="error" @retry="loadPackages" />
    <div v-else-if="loading" class="space-y-2">
      <div v-for="i in 6" :key="i" class="glass h-14 animate-pulse rounded-2xl"></div>
    </div>

    <div v-else class="glass overflow-hidden rounded-3xl">
      <div class="hidden grid-cols-[1.6fr_0.8fr_0.8fr_1fr_0.6fr_0.5fr] gap-3 border-b border-line/70 px-4 py-2.5 text-[11px] font-bold uppercase tracking-wide text-ink-500 lg:grid">
        <span>Package</span><span>Network</span><span>Provider cost</span><span>Sell price</span><span>Profit</span><span>Active</span>
      </div>
      <div class="divide-y divide-line/60">
        <div v-for="p in packages" :key="p.id" class="grid gap-2 px-4 py-3 lg:grid-cols-[1.6fr_0.8fr_0.8fr_1fr_0.6fr_0.5fr] lg:items-center lg:gap-3">
          <div>
            <p class="text-sm font-semibold text-ink-900">
              {{ p.name }}
              <span v-if="p.provider_active === false" class="ml-1 rounded-full bg-rose-100 px-2 py-0.5 text-[10px] font-bold text-rose-700">Provider off</span>
            </p>
            <p class="text-[11px] text-ink-500">#{{ p.id }} · provider ref {{ p.provider_reference }}</p>
          </div>
          <span class="w-fit rounded-full px-2.5 py-1 text-[11px] font-bold" :class="networkStyle(p.network_code).badge">{{ networkStyle(p.network_code).short }}</span>
          <span class="text-xs text-ink-700">{{ money(p.provider_price) }}</span>
          <div>
            <div class="flex items-center gap-1.5">
              <input v-model="drafts[p.id]" type="number" step="0.01" min="0" class="input w-24 py-1.5 text-right text-sm" />
              <button
                class="btn btn-primary px-2 py-1.5"
                :disabled="saving[p.id] || Number(drafts[p.id]) === Number(p.sell_price)"
                aria-label="Save price"
                @click="savePackage(p)"
              >
                <PhCircleNotch v-if="saving[p.id]" class="h-3.5 w-3.5 animate-spin" />
                <PhFloppyDisk v-else class="h-3.5 w-3.5" />
              </button>
            </div>
            <span
              v-if="p.auto_price"
              class="mt-1 block text-[10px] font-semibold text-brand-600"
              title="This price follows DataPadi. Typing a new price stops auto-updates."
            >Auto price</span>
            <button
              v-else
              class="mt-1 text-[10px] font-semibold text-ink-500 hover:text-brand-700"
              title="Follow DataPadi price again"
              @click="followProvider(p)"
            >Manual · follow provider</button>
          </div>
          <span class="text-sm font-bold" :class="Number(p.sell_price) - Number(p.provider_price) >= 0 ? 'text-emerald-600' : 'text-rose-600'">
            {{ money(Number(p.sell_price) - Number(p.provider_price)) }}
          </span>
          <button
            class="relative h-6 w-11 rounded-full transition-colors"
            :class="p.is_active ? 'bg-brand-600' : 'bg-ink-300/50'"
            :disabled="saving[p.id]"
            :aria-label="p.is_active ? 'Turn package off' : 'Turn package on'"
            @click="togglePackage(p)"
          >
            <span class="absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-all" :class="p.is_active ? 'left-[22px]' : 'left-0.5'"></span>
          </button>
        </div>
      </div>
      <div v-if="!packages.length" class="p-8 text-center text-sm text-ink-500">
        No packages found. <template v-if="activeNetwork">Turn {{ activeNetwork.name }} back on or clear filters.</template>
        <template v-else>Run "Sync catalog" to load bundles from DataPadi.</template>
      </div>
      <div class="px-4 pb-3">
        <Pagination :page="meta.current_page || 1" :last-page="meta.last_page || 1" :total="meta.total || 0" @update:page="changePage" />
      </div>
    </div>
  </div>
</template>
