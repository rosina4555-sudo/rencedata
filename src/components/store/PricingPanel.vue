<script setup>
import { ref, computed, onMounted } from 'vue'
import { PhFloppyDisk, PhCircleNotch, PhWarningCircle, PhWifiHigh } from '@phosphor-icons/vue'
import LoadError from '../LoadError.vue'
import Pagination from '../Pagination.vue'
import { storeApi } from '../../services/storeApi'
import { toastOk, toastErr } from '../../services/toast'
import { money } from '../../utils/format'
import { networkStyle } from '../../site'

const packages = ref([])
const loading = ref(true)
const error = ref('')
const drafts = ref({})
const saving = ref({})
const toggling = ref({})
const bulkBusy = ref(null)
const page = ref(1)
const perPage = 8

const totalPages = computed(() => Math.max(1, Math.ceil(packages.value.length / perPage)))
const paged = computed(() => packages.value.slice((page.value - 1) * perPage, page.value * perPage))
const totalsByCode = computed(() => {
  const map = new Map()
  for (const p of packages.value) {
    const code = p.network_code || 'OTHER'
    const row = map.get(code) || { total: 0, active: 0 }
    row.total++
    if (p.is_active) row.active++
    map.set(code, row)
  }
  return map
})
const groups = computed(() => {
  const map = new Map()
  for (const p of paged.value) {
    const code = p.network_code || 'OTHER'
    if (!map.has(code)) map.set(code, [])
    map.get(code).push(p)
  }
  return [...map.entries()].map(([code, items]) => {
    const totals = totalsByCode.value.get(code) || { total: items.length, active: 0 }
    return { code, items, active: totals.active, total: totals.total }
  })
})

const activeCount = computed(() => packages.value.filter((p) => p.is_active).length)

async function load(silent = false) {
  if (!silent) loading.value = true
  error.value = ''
  try {
    const res = await storeApi.packages()
    packages.value = res.data || []
    if ((page.value - 1) * perPage >= packages.value.length) page.value = 1
    const d = {}
    for (const p of packages.value) d[p.package_id] = String(Number(p.sell_price).toFixed(2))
    drafts.value = d
  } catch (err) {
    error.value = err?.message || 'Please try again.'
  } finally {
    if (!silent) loading.value = false
  }
}

function profitOf(p) {
  const draft = Number(drafts.value[p.package_id])
  if (!Number.isFinite(draft)) return 0
  return Math.max(0, draft - Number(p.base_price))
}

function dirty(p) {
  return Number(drafts.value[p.package_id]) !== Number(p.sell_price)
}

function applyResult(p, data) {
  p.sell_price = Number(data.sell_price)
  p.is_active = !!data.is_active
  p.profit = Math.max(0, p.sell_price - Number(p.base_price))
  p.has_custom_price = true
  drafts.value[p.package_id] = String(Number(data.sell_price).toFixed(2))
}

async function save(p) {
  const price = Number(drafts.value[p.package_id])
  if (!Number.isFinite(price) || price < Number(p.base_price)) {
    toastErr(`Price must be at least ${money(p.base_price)}`)
    return
  }
  saving.value[p.package_id] = true
  try {
    const res = await storeApi.setPackagePrice(p.package_id, { sell_price: price })
    applyResult(p, res.data)
    toastOk(`${p.name} price saved${p.is_active ? ' and added to your shop' : ''}`)
  } catch (err) {
    toastErr(err?.message || 'Could not save price')
  } finally {
    saving.value[p.package_id] = false
  }
}

async function togglePackage(p) {
  toggling.value[p.package_id] = true
  try {
    if (!p.is_active) {
      let price = Number(drafts.value[p.package_id])
      if (!Number.isFinite(price) || price < Number(p.base_price)) price = Number(p.base_price)
      const res = await storeApi.setPackagePrice(p.package_id, { sell_price: price, is_active: true })
      applyResult(p, res.data)
      toastOk(`${p.name} added to your shop`)
    } else {
      const res = await storeApi.setPackagePrice(p.package_id, { is_active: false })
      applyResult(p, res.data)
      toastOk(`${p.name} turned off`)
    }
  } catch (err) {
    toastErr(err?.message || 'Could not update package')
  } finally {
    toggling.value[p.package_id] = false
  }
}

async function bulkToggle(networkCode, active) {
  bulkBusy.value = networkCode || 'all'
  try {
    const res = await storeApi.bulkPackages(active, networkCode)
    const label = networkCode ? networkStyle(networkCode).name : 'All'
    toastOk(`${label} packages turned ${active ? 'on' : 'off'} (${res.data.packages_updated})`)
    await load(true)
  } catch (err) {
    toastErr(err?.message || 'Could not update packages')
  } finally {
    bulkBusy.value = null
  }
}

function changePage(p) {
  page.value = p
  window.scrollTo({ top: 0, behavior: 'smooth' })
}

onMounted(() => load())
</script>

<template>
  <div>
    <div class="mb-4 flex flex-wrap items-end justify-between gap-3">
      <div>
        <h2 class="font-display text-xl font-extrabold text-ink-900">Your prices</h2>
        <p class="text-xs text-ink-500">Base price is what you pay RenceData. Set a higher price to earn profit on each sale.</p>
      </div>
      <div class="flex flex-wrap items-center gap-2">
        <span v-if="!loading && packages.length" class="rounded-full border border-line bg-white px-3 py-1 text-[11px] font-semibold text-ink-600">
          {{ activeCount }} of {{ packages.length }} live in your shop
        </span>
        <button class="btn btn-primary px-3 py-1.5 text-xs" :disabled="bulkBusy !== null || loading || !packages.length" @click="bulkToggle(null, true)">
          All on
        </button>
        <button class="btn btn-ghost px-3 py-1.5 text-xs" :disabled="bulkBusy !== null || loading || !packages.length" @click="bulkToggle(null, false)">
          All off
        </button>
      </div>
    </div>

    <div class="mb-4 flex items-start gap-2.5 rounded-2xl border border-brand-100 bg-brand-50/70 px-4 py-3 text-xs leading-relaxed text-ink-600">
      <PhWarningCircle class="mt-0.5 h-4 w-4 shrink-0 text-brand-600" />
      <p>Packages start <span class="font-semibold text-ink-900">off</span> when you open a store. Turn a package on or save its price to add it to your shopfront.</p>
    </div>

    <LoadError v-if="error" :message="error" @retry="load" />
    <div v-else-if="loading" class="space-y-3">
      <div v-for="i in 4" :key="i" class="glass h-16 animate-pulse rounded-2xl"></div>
    </div>

    <div v-else class="space-y-5">
      <section v-for="g in groups" :key="g.code" class="glass overflow-hidden rounded-3xl">
        <div class="flex items-center gap-2 bg-gradient-to-r px-4 py-2.5" :class="[networkStyle(g.code).cap, networkStyle(g.code).text]">
          <PhWifiHigh class="h-4 w-4" />
          <span class="font-display text-sm font-extrabold">{{ networkStyle(g.code).name }}</span>
          <div class="ml-auto flex items-center gap-1.5">
            <span class="rounded-full bg-black/10 px-2 py-0.5 text-[10px] font-bold">{{ g.active }}/{{ g.total }} on</span>
            <button
              class="rounded-full bg-white/25 px-2 py-0.5 text-[10px] font-bold hover:bg-white/40 disabled:opacity-50"
              :disabled="bulkBusy !== null"
              @click="bulkToggle(g.code, true)"
            >All on</button>
            <button
              class="rounded-full bg-white/25 px-2 py-0.5 text-[10px] font-bold hover:bg-white/40 disabled:opacity-50"
              :disabled="bulkBusy !== null"
              @click="bulkToggle(g.code, false)"
            >All off</button>
          </div>
        </div>

        <div class="divide-y divide-line/70">
          <div v-for="p in g.items" :key="p.package_id" class="flex flex-wrap items-center gap-3 px-4 py-3" :class="p.is_active ? '' : 'bg-slate-50/50'">
            <div class="min-w-[140px] flex-1">
              <p class="flex items-center gap-1.5 font-display text-sm font-extrabold text-ink-900">
                {{ p.size_label || p.name }}
                <span v-if="p.is_active" class="rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-bold text-emerald-700">Live</span>
                <span v-else class="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-bold text-ink-500">Off</span>
              </p>
              <p class="text-[11px] text-ink-500">{{ p.name }} · base {{ money(p.base_price) }}</p>
            </div>

            <div class="flex items-center gap-2">
              <span class="text-[11px] font-semibold text-ink-500">Sell for GHS</span>
              <input
                v-model="drafts[p.package_id]"
                type="number"
                step="0.01"
                min="0"
                class="input w-24 py-1.5 text-right text-sm"
              />
            </div>

            <div class="w-24 text-right">
              <p class="text-[11px] text-ink-500">Profit</p>
              <p class="text-sm font-extrabold text-emerald-600">{{ money(profitOf(p)) }}</p>
            </div>

            <button
              class="relative h-6 w-11 shrink-0 rounded-full transition-colors"
              :class="p.is_active ? 'bg-brand-600' : 'bg-ink-300/50'"
              :disabled="toggling[p.package_id]"
              :aria-label="p.is_active ? 'Turn package off' : 'Add package to shop'"
              :aria-pressed="p.is_active"
              @click="togglePackage(p)"
            >
              <span class="absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-all" :class="p.is_active ? 'left-[22px]' : 'left-0.5'"></span>
            </button>

            <button class="btn btn-primary px-3 py-2 text-xs" :disabled="saving[p.package_id] || (!dirty(p) && p.is_active)" @click="save(p)">
              <PhCircleNotch v-if="saving[p.package_id]" class="h-3.5 w-3.5 animate-spin" />
              <PhFloppyDisk v-else class="h-3.5 w-3.5" />
              Save
            </button>
          </div>
        </div>
      </section>

      <p v-if="!packages.length" class="rounded-3xl border border-line bg-white p-8 text-center text-sm text-ink-500">No packages are available yet.</p>
      <template v-else>
        <div v-if="totalPages > 1" class="rounded-2xl border border-line bg-white px-4">
          <Pagination :page="page" :last-page="totalPages" :total="packages.length" @update:page="changePage" />
        </div>
        <p class="flex items-start gap-1.5 text-[11px] text-ink-500">
          <PhWarningCircle class="mt-0.5 h-3.5 w-3.5 shrink-0" />
          Profit is credited when payment is confirmed and reversed if the order is refunded.
        </p>
      </template>
    </div>
  </div>
</template>
