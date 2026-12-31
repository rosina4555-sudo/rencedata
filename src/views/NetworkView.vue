<script setup>
import { ref, computed, watch, onMounted } from 'vue'
import { PhArrowLeft, PhMagnifyingGlass, PhPackage } from '@phosphor-icons/vue'
import SiteHeader from '../components/SiteHeader.vue'
import PackageCard from '../components/PackageCard.vue'
import CheckoutModal from '../components/CheckoutModal.vue'
import LoadError from '../components/LoadError.vue'
import NetworkLogo from '../components/NetworkLogo.vue'
import { api } from '../services/api'
import { networkStyle } from '../site'
import { money } from '../utils/format'
import { chargeTotal } from '../utils/fee'
import { useCatalogRefresh } from '../composables/useCatalogRefresh'
import { setSeo } from '../seo'

const props = defineProps({ networkCode: { type: String, required: true } })

const packages = ref([])
const loading = ref(true)
const error = ref('')
const query = ref('')
const selected = ref(null)
const network = ref(null)

const style = computed(() => networkStyle(props.networkCode))

const filtered = computed(() => {
  const q = query.value.trim().toLowerCase()
  if (!q) return packages.value
  return packages.value.filter((p) => `${p.name} ${p.size_label || ''} ${p.sell_price}`.toLowerCase().includes(q))
})

const lowestPrice = computed(() => (packages.value.length ? Math.min(...packages.value.map((p) => Number(p.sell_price))) : 0))

async function load() {
  loading.value = true
  error.value = ''
  try {
    const nets = await api.getNetworks()
    const match = (nets.data || []).find((n) => n.code.toUpperCase() === props.networkCode.toUpperCase())
    if (!match) {
      error.value = 'This network is not available right now.'
      packages.value = []
      return
    }
    network.value = match
    const res = await api.getPackages(match.id)
    packages.value = res.data || []
    const label = style.value.name || match.name
    setSeo({
      title: `${label} Data Bundles — Instant Delivery | RenceData`,
      description: `Buy ${label} data bundles in Ghana with instant delivery. Pay with mobile money or card on RenceData.`,
      path: `/#/n/${encodeURIComponent(props.networkCode)}`,
    })
  } catch (err) {
    error.value = err?.message || 'Please try again.'
  } finally {
    loading.value = false
  }
}

onMounted(load)
watch(() => props.networkCode, load)

async function refreshCatalog() {
  try {
    if (!network.value) return load()
    const res = await api.getPackages(network.value.id)
    packages.value = res.data || []
  } catch {
    // Keep the current list on a transient error.
  }
}

useCatalogRefresh(refreshCatalog)
</script>

<template>
  <div class="bg-white">
    <SiteHeader />

    <main class="mx-auto max-w-6xl px-4 pb-14 sm:px-6">
      <a href="#/" class="mt-6 inline-flex items-center gap-1.5 text-sm font-medium text-ink-500 hover:text-brand-700">
        <PhArrowLeft :size="16" />
        All bundles
      </a>

      <!-- Page header -->
      <section class="mt-4 flex flex-wrap items-end justify-between gap-5 border-b border-line pb-7">
        <div class="flex items-center gap-4">
          <NetworkLogo :code="networkCode" size="lg" rounded="rounded-2xl" />
          <div>
            <span class="eyebrow">Network</span>
            <h1 class="mt-1 font-display text-3xl font-extrabold text-ink-900 sm:text-4xl">{{ network?.name || style.name }} data bundles</h1>
            <p class="mt-1 text-sm text-ink-500">
              Instant delivery · {{ packages.length }} bundle{{ packages.length === 1 ? '' : 's' }}
              <template v-if="packages.length"> · from {{ money(chargeTotal(lowestPrice)) }}</template>
            </p>
          </div>
        </div>

        <div class="flex w-full items-center gap-2 rounded-full border border-line bg-white px-4 py-2.5 sm:w-72">
          <PhMagnifyingGlass :size="17" class="text-ink-300" />
          <input v-model="query" class="w-full bg-transparent text-sm outline-none placeholder:text-ink-300" placeholder="Search bundle or price" />
        </div>
      </section>

      <LoadError v-if="error" class="mx-auto mt-6 max-w-lg" :message="error" @retry="load" />

      <div v-else-if="loading" class="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div v-for="i in 8" :key="i" class="h-48 animate-pulse rounded-2xl border border-line bg-white"></div>
      </div>

      <template v-else>
        <div v-if="filtered.length" class="mt-7 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <PackageCard v-for="p in filtered" :key="p.id" :pkg="p" :network-code="networkCode" @buy="selected = $event" />
        </div>
        <div v-else class="mx-auto mt-7 max-w-lg rounded-2xl border border-line bg-white p-10 text-center">
          <PhPackage :size="34" class="mx-auto text-ink-300" />
          <p class="mt-3 font-display font-bold text-ink-900">No bundles found</p>
          <p class="mt-1 text-sm text-ink-500">Try another search or check back soon.</p>
        </div>

        <p v-if="packages.length" class="mt-8 text-center text-xs text-ink-500">
          Pay with mobile money, card or bank transfer on Paystack.
        </p>
      </template>
    </main>

    <CheckoutModal :open="!!selected" :pkg="selected" @close="selected = null" />
  </div>
</template>
