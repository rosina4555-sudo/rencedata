<script setup>
import { ref, computed, onMounted } from 'vue'
import { PhFloppyDisk, PhCircleNotch, PhWarningCircle, PhWifiHigh } from '@phosphor-icons/vue'
import LoadError from '../LoadError.vue'
import { storeApi } from '../../services/storeApi'
import { toastOk, toastErr } from '../../services/toast'
import { money } from '../../utils/format'
import { networkStyle } from '../../site'

const packages = ref([])
const loading = ref(true)
const error = ref('')
const drafts = ref({})
const saving = ref({})

const groups = computed(() => {
  const map = new Map()
  for (const p of packages.value) {
    const code = p.network_code || 'OTHER'
    if (!map.has(code)) map.set(code, [])
    map.get(code).push(p)
  }
  return [...map.entries()].map(([code, items]) => ({ code, items }))
})

async function load() {
  loading.value = true
  error.value = ''
  try {
    const res = await storeApi.packages()
    packages.value = res.data || []
    const d = {}
    for (const p of packages.value) d[p.package_id] = String(Number(p.sell_price).toFixed(2))
    drafts.value = d
  } catch (err) {
    error.value = err?.message || 'Please try again.'
  } finally {
    loading.value = false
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

async function save(p) {
  const price = Number(drafts.value[p.package_id])
  if (!Number.isFinite(price) || price < Number(p.base_price)) {
    toastErr(`Price must be at least ${money(p.base_price)}`)
    return
  }
  saving.value[p.package_id] = true
  try {
    const res = await storeApi.setPackagePrice(p.package_id, { sell_price: price })
    p.sell_price = res.data.sell_price
    p.profit = Math.max(0, res.data.sell_price - Number(p.base_price))
    p.has_custom_price = true
    toastOk(`${p.name} price saved`)
  } catch (err) {
    toastErr(err?.message || 'Could not save price')
  } finally {
    saving.value[p.package_id] = false
  }
}

onMounted(load)
</script>

<template>
  <div>
    <div class="mb-4">
      <h2 class="font-display text-xl font-extrabold text-ink-900">Your prices</h2>
      <p class="text-xs text-ink-500">Base price is what you pay RenceData. Set a higher price to earn profit on each sale.</p>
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
        </div>

        <div class="divide-y divide-line/70">
          <div v-for="p in g.items" :key="p.package_id" class="flex flex-wrap items-center gap-3 px-4 py-3">
            <div class="min-w-[140px] flex-1">
              <p class="font-display text-sm font-extrabold text-ink-900">{{ p.size_label || p.name }}</p>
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

            <button class="btn btn-primary px-3 py-2 text-xs" :disabled="saving[p.package_id] || !dirty(p)" @click="save(p)">
              <PhCircleNotch v-if="saving[p.package_id]" class="h-3.5 w-3.5 animate-spin" />
              <PhFloppyDisk v-else class="h-3.5 w-3.5" />
              Save
            </button>
          </div>
        </div>
      </section>

      <p v-if="!groups.length" class="glass rounded-3xl p-8 text-center text-sm text-ink-500">No packages are available yet.</p>
      <p v-else class="flex items-start gap-1.5 text-[11px] text-ink-500">
        <PhWarningCircle class="mt-0.5 h-3.5 w-3.5 shrink-0" />
        Profit is added to your wallet only when an order is delivered successfully.
      </p>
    </div>
  </div>
</template>
