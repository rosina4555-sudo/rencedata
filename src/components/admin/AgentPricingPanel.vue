<script setup>
import { ref, computed, onMounted } from 'vue'
import { PhArrowsClockwise, PhMagnifyingGlass, PhFloppyDisk, PhCircleNotch, PhHandCoins, PhArrowCounterClockwise } from '@phosphor-icons/vue'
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
const query = ref('')
const loading = ref(true)
const error = ref('')
const saving = ref({})
const toggling = ref({})
const bulkBusy = ref(null)
const drafts = ref({})

async function loadNetworks() {
  try {
    const res = await adminApi.getNetworks()
    networks.value = res.data || []
  } catch {
    // the table itself reports load errors
  }
}

function draftFor(p) {
  return p.agent_price === null || p.agent_price === undefined ? '' : String(Number(p.agent_price).toFixed(2))
}

async function loadPackages() {
  loading.value = true
  error.value = ''
  try {
    const params = { page: page.value, per_page: 50 }
    if (networkFilter.value) params.network_id = networkFilter.value
    if (query.value.trim()) params.q = query.value.trim()
    const res = await adminApi.getPackages(params)
    packages.value = res.data || []
    meta.value = res.meta || { last_page: 1, total: 0 }
    const d = {}
    for (const p of packages.value) d[p.id] = draftFor(p)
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

function effectiveBase(p) {
  return Number(p.agent_base_price ?? p.sell_price)
}

function draftBase(p) {
  const raw = drafts.value[p.id]
  if (raw === '' || raw === null || raw === undefined) return Number(p.sell_price)
  const value = Number(raw)
  return Number.isFinite(value) ? value : Number(p.sell_price)
}

async function saveAgentPrice(p) {
  const raw = drafts.value[p.id]
  const value = raw === '' || raw === null || raw === undefined ? null : Number(raw)
  if (value !== null && (!Number.isFinite(value) || value < 0)) {
    toastErr('Enter a valid agent price, or leave it blank to use the public price.')
    return
  }
  if (value !== null && value < Number(p.provider_price)) {
    toastErr(`Agent price cannot be below provider cost (${money(p.provider_price)}).`)
    return
  }
  saving.value[p.id] = true
  try {
    const res = await adminApi.updatePackage(p.id, { agent_price: value })
    Object.assign(p, res.data)
    drafts.value[p.id] = draftFor(p)
    toastOk(value === null ? `${p.name} now uses the public price for agents` : `${p.name} agent price saved`)
  } catch (err) {
    toastErr(err?.message || 'Could not save agent price')
  } finally {
    saving.value[p.id] = false
  }
}

function resetToPublic(p) {
  drafts.value[p.id] = ''
  saveAgentPrice(p)
}

async function toggleAgentEnabled(p) {
  toggling.value[p.id] = true
  try {
    const next = !p.agent_enabled
    const res = await adminApi.updatePackage(p.id, { agent_enabled: next })
    Object.assign(p, res.data)
    toastOk(next ? `${p.name} is now available to agents` : `${p.name} turned off for agents`)
    loadNetworks()
  } catch (err) {
    toastErr(err?.message || 'Could not update agent availability')
  } finally {
    toggling.value[p.id] = false
  }
}

async function toggleNetworkAgents(network, active) {
  bulkBusy.value = `net-${network.id}`
  try {
    const res = await adminApi.toggleAgentPackages(active, network.id)
    toastOk(`${network.name} packages turned ${active ? 'on' : 'off'} for agents (${res.data.packages_updated})`)
    await refreshAll()
  } catch (err) {
    toastErr(err?.message || 'Could not update agent packages')
  } finally {
    bulkBusy.value = null
  }
}

async function toggleAllAgents(active) {
  bulkBusy.value = 'all'
  try {
    const res = await adminApi.toggleAgentPackages(active, null)
    toastOk(`All agent packages turned ${active ? 'on' : 'off'} (${res.data.packages_updated})`)
    await refreshAll()
  } catch (err) {
    toastErr(err?.message || 'Could not update agent packages')
  } finally {
    bulkBusy.value = null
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

const customCount = computed(() => packages.value.filter((p) => p.agent_price !== null && p.agent_price !== undefined).length)
const activeNetwork = computed(() => networks.value.find((n) => String(n.id) === String(networkFilter.value)))

onMounted(refreshAll)
</script>

<template>
  <div>
    <div class="mb-4 flex flex-wrap items-center justify-between gap-3">
      <div>
        <h2 class="font-display text-xl font-extrabold text-ink-900">Agent base prices</h2>
        <p class="text-xs text-ink-500">Set what agents pay per bundle. Leave blank to use the public price; agents add their own markup on top.</p>
      </div>
      <div class="flex flex-wrap items-center gap-2">
        <button class="btn btn-primary px-3 py-2 text-xs" :disabled="bulkBusy !== null" @click="toggleAllAgents(true)">
          <PhHandCoins class="h-4 w-4" /> All on
        </button>
        <button class="btn btn-ghost px-3 py-2 text-xs" :disabled="bulkBusy !== null" @click="toggleAllAgents(false)">
          All off
        </button>
        <button class="btn btn-ghost px-3 py-2 text-xs" :disabled="loading || bulkBusy !== null" @click="refreshAll">
          <PhArrowsClockwise class="h-4 w-4" :class="{ 'animate-spin': loading }" /> Refresh
        </button>
      </div>
    </div>

    <div class="mb-4 grid gap-3 sm:grid-cols-2">
      <div v-for="n in networks" :key="n.id" class="glass rounded-3xl p-4">
        <div class="flex items-center gap-3">
          <span class="grid h-10 w-10 place-items-center rounded-2xl bg-gradient-to-br text-white" :class="networkStyle(n.code).cap">
            <PhHandCoins class="h-5 w-5" :class="networkStyle(n.code).text" />
          </span>
          <div class="min-w-0 flex-1">
            <p class="font-display font-extrabold text-ink-900">{{ n.name }}</p>
            <p class="text-[11px] text-ink-500">{{ n.agent_packages_enabled ?? 0 }} of {{ n.packages_total }} packages available to agents</p>
          </div>
        </div>
        <div class="mt-3 flex items-center gap-2">
          <button
            class="btn btn-primary flex-1 px-3 py-2 text-xs"
            :disabled="bulkBusy === `net-${n.id}` || n.packages_total === 0"
            @click="toggleNetworkAgents(n, true)"
          >
            All on
          </button>
          <button
            class="btn btn-ghost flex-1 px-3 py-2 text-xs"
            :disabled="bulkBusy === `net-${n.id}` || n.packages_total === 0"
            @click="toggleNetworkAgents(n, false)"
          >
            All off
          </button>
        </div>
      </div>
    </div>

    <div class="glass mb-4 flex items-start gap-3 rounded-2xl p-3.5">
      <span class="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-brand-50 text-brand-600">
        <PhHandCoins class="h-4.5 w-4.5" />
      </span>
      <div class="min-w-0 text-xs leading-relaxed text-ink-600">
        <p class="font-semibold text-ink-900">How agent pricing works</p>
        <p class="mt-0.5">The agent base is the cost shown in each agent's dashboard. Their storefront profit is their sell price minus this base. New agents start with all packages off until they add them and set a price.</p>
      </div>
    </div>

    <div class="glass mb-4 flex flex-wrap items-center gap-2 rounded-2xl p-2.5">
      <select v-model="networkFilter" class="input w-auto py-2 text-xs" @change="applyFilters">
        <option value="">All networks</option>
        <option v-for="n in networks" :key="n.id" :value="n.id">{{ n.name }}</option>
      </select>
      <div class="flex min-w-[180px] flex-1 items-center gap-1.5 rounded-xl border border-line bg-white/80 px-3 py-1.5">
        <PhMagnifyingGlass class="h-3.5 w-3.5 text-ink-300" />
        <input v-model="query" class="w-full bg-transparent text-xs outline-none" placeholder="Search package name and press Enter" @keyup.enter="applyFilters" />
      </div>
      <span class="ml-auto text-[11px] text-ink-500">{{ meta.total || 0 }} packages · {{ customCount }} custom on this page</span>
    </div>

    <LoadError v-if="error" :message="error" @retry="loadPackages" />
    <div v-else-if="loading" class="space-y-2">
      <div v-for="i in 6" :key="i" class="glass h-14 animate-pulse rounded-2xl"></div>
    </div>

    <div v-else class="glass overflow-hidden rounded-3xl">
      <div class="hidden grid-cols-[1.4fr_0.65fr_0.65fr_0.65fr_1.05fr_0.6fr_0.45fr] gap-3 border-b border-line/70 px-4 py-2.5 text-[11px] font-bold uppercase tracking-wide text-ink-500 lg:grid">
        <span>Package</span><span>Network</span><span>Provider cost</span><span>Public price</span><span>Agent base price</span><span>Margin</span><span>Agents</span>
      </div>
      <div class="divide-y divide-line/60">
        <div v-for="p in packages" :key="p.id" class="grid gap-2 px-4 py-3 lg:grid-cols-[1.4fr_0.65fr_0.65fr_0.65fr_1.05fr_0.6fr_0.45fr] lg:items-center lg:gap-3" :class="!p.agent_enabled ? 'opacity-60' : ''">
          <div>
            <p class="text-sm font-semibold text-ink-900">
              {{ p.name }}
              <span v-if="p.agent_price !== null && p.agent_price !== undefined" class="ml-1 rounded-full bg-brand-50 px-2 py-0.5 text-[10px] font-bold text-brand-700">Custom</span>
              <span v-if="!p.is_active" class="ml-1 rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-bold text-ink-500">Public off</span>
              <span v-if="!p.agent_enabled" class="ml-1 rounded-full bg-rose-50 px-2 py-0.5 text-[10px] font-bold text-rose-700">Agents off</span>
            </p>
            <p class="text-[11px] text-ink-500">#{{ p.id }} · {{ p.size_label || p.name }}</p>
          </div>
          <span class="w-fit rounded-full px-2.5 py-1 text-[11px] font-bold" :class="networkStyle(p.network_code).badge">{{ networkStyle(p.network_code).short }}</span>
          <span class="text-xs text-ink-700">{{ money(p.provider_price) }}</span>
          <span class="text-xs font-semibold text-ink-900">{{ money(p.sell_price) }}</span>
          <div>
            <div class="flex items-center gap-1.5">
              <div class="relative">
                <span class="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-[11px] text-ink-400">₵</span>
                <input
                  v-model="drafts[p.id]"
                  type="number"
                  step="0.01"
                  min="0"
                  :placeholder="Number(p.sell_price).toFixed(2)"
                  class="input w-28 py-1.5 pl-6 text-right text-sm"
                />
              </div>
              <button
                class="btn btn-primary px-2 py-1.5"
                :disabled="saving[p.id] || String(drafts[p.id]) === String(draftFor(p))"
                aria-label="Save agent price"
                @click="saveAgentPrice(p)"
              >
                <PhCircleNotch v-if="saving[p.id]" class="h-3.5 w-3.5 animate-spin" />
                <PhFloppyDisk v-else class="h-3.5 w-3.5" />
              </button>
              <button
                v-if="p.agent_price !== null && p.agent_price !== undefined"
                class="grid h-8 w-8 place-items-center rounded-full text-ink-400 hover:bg-brand-50 hover:text-brand-700"
                :disabled="saving[p.id]"
                title="Use public price instead"
                aria-label="Use public price instead"
                @click="resetToPublic(p)"
              >
                <PhArrowCounterClockwise class="h-3.5 w-3.5" />
              </button>
            </div>
            <p class="mt-1 text-[10px] text-ink-500">
              <template v-if="drafts[p.id] === '' || drafts[p.id] === null || drafts[p.id] === undefined">Uses public price</template>
              <template v-else>Effective: {{ money(draftBase(p)) }}</template>
            </p>
          </div>
          <span class="text-sm font-bold" :class="draftBase(p) - Number(p.provider_price) >= 0 ? 'text-emerald-600' : 'text-rose-600'">
            {{ money(draftBase(p) - Number(p.provider_price)) }}
          </span>
          <button
            class="relative h-6 w-11 rounded-full transition-colors"
            :class="p.agent_enabled ? 'bg-brand-600' : 'bg-ink-300/50'"
            :disabled="toggling[p.id]"
            :aria-label="p.agent_enabled ? 'Turn agent selling off' : 'Turn agent selling on'"
            :aria-pressed="p.agent_enabled"
            @click="toggleAgentEnabled(p)"
          >
            <span class="absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-all" :class="p.agent_enabled ? 'left-[22px]' : 'left-0.5'"></span>
          </button>
        </div>
      </div>
      <div v-if="!packages.length" class="p-8 text-center text-sm text-ink-500">
        No packages found. <template v-if="activeNetwork">Clear the {{ activeNetwork.name }} filter to see more.</template>
        <template v-else>Run "Sync catalog" in Packages to load bundles.</template>
      </div>
      <div class="px-4 pb-3">
        <Pagination :page="meta.current_page || 1" :last-page="meta.last_page || 1" :total="meta.total || 0" @update:page="changePage" />
      </div>
    </div>
  </div>
</template>
