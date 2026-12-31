<script setup>
import { ref, computed, onMounted } from 'vue'
import {
  PhArrowRight, PhLightning, PhShieldCheck, PhSealCheck, PhHeadset, PhStorefront, PhTray,
} from '@phosphor-icons/vue'
import SiteHeader from '../components/SiteHeader.vue'
import PackageCard from '../components/PackageCard.vue'
import PackageCardSkeleton from '../components/PackageCardSkeleton.vue'
import CheckoutModal from '../components/CheckoutModal.vue'
import LoadError from '../components/LoadError.vue'
import HeroIllustration from '../components/HeroIllustration.vue'
import { api } from '../services/api'
import { SITE, networkStyle } from '../site'
import { money } from '../utils/format'
import { useCatalogRefresh } from '../composables/useCatalogRefresh'

const networks = ref([])
const activeNetworkId = ref(null)
const packagesByNetwork = ref({})
const loadingNetworks = ref(true)
const loadingPackages = ref(false)
const error = ref('')
const selected = ref(null)
const query = ref('')

const activeNetwork = computed(() => networks.value.find((n) => n.id === activeNetworkId.value) || null)
const packages = computed(() => packagesByNetwork.value[activeNetworkId.value] || [])

const visiblePackages = computed(() => {
  const q = query.value.trim().toLowerCase()
  const list = packages.value
  if (!q) return list.slice(0, 8)
  return list.filter((p) => `${p.name} ${p.size_label || ''} ${p.sell_price}`.toLowerCase().includes(q)).slice(0, 12)
})

async function selectNetwork(id) {
  activeNetworkId.value = id
  if (packagesByNetwork.value[id]) return
  loadingPackages.value = true
  try {
    const res = await api.getPackages(id)
    packagesByNetwork.value = { ...packagesByNetwork.value, [id]: res.data || [] }
  } catch (err) {
    error.value = err?.message || 'Could not load bundles.'
  } finally {
    loadingPackages.value = false
  }
}

async function load() {
  loadingNetworks.value = true
  error.value = ''
  try {
    const res = await api.getNetworks()
    networks.value = res.data || []
    if (networks.value.length) {
      const preferred = networks.value.find((n) => n.code === 'MTN') || networks.value[0]
      await selectNetwork(preferred.id)
    }
  } catch (err) {
    error.value = err?.message || 'Please try again.'
  } finally {
    loadingNetworks.value = false
  }
}

onMounted(load)

async function refreshCatalog() {
  try {
    const res = await api.getNetworks()
    const list = res.data || []
    if (!list.length) return
    networks.value = list
    if (!list.some((n) => n.id === activeNetworkId.value)) {
      activeNetworkId.value = list[0].id
    }
    for (const n of list) {
      if (n.id !== activeNetworkId.value) continue
      const pkgs = await api.getPackages(n.id)
      packagesByNetwork.value = { ...packagesByNetwork.value, [n.id]: pkgs.data || [] }
    }
  } catch {
    // Keep the current list on a transient error.
  }
}

useCatalogRefresh(refreshCatalog)

const perks = [
  { icon: PhLightning, title: 'Instant delivery', text: 'Bundles land on your phone in seconds.' },
  { icon: PhShieldCheck, title: 'Secure payments', text: 'Pay safely with mobile money or card.' },
  { icon: PhSealCheck, title: 'Best prices', text: 'Fair, clear prices for every pocket.' },
  { icon: PhHeadset, title: '24/7 support', text: 'We are here when you need help.' },
]
</script>

<template>
  <div class="bg-white">
    <SiteHeader />

    <!-- Hero -->
    <section class="hero-wash border-b border-line">
      <div class="mx-auto max-w-4xl px-4 pb-5 pt-7 text-center sm:px-6 sm:pb-8 sm:pt-10">
        <span class="eyebrow">Instant data bundles</span>
        <h1 class="mx-auto mt-4 max-w-3xl font-display text-4xl font-extrabold leading-[1.06] text-ink-900 sm:text-5xl lg:text-6xl">
          Affordable data,
          <span class="block bg-gradient-to-r from-brand-700 via-brand-500 to-brand-400 bg-clip-text text-transparent">delivered instantly.</span>
        </h1>
        <p class="mx-auto mt-4 max-w-lg text-base leading-relaxed text-ink-500">
          MTN, Telecel and AirtelTigo bundles. Pay with mobile money or card and get connected in seconds.
        </p>

        <div class="mt-6 flex flex-wrap items-center justify-center gap-3">
          <a href="#bundles" class="btn btn-primary px-6 py-3 text-base">
            Buy data now
            <PhArrowRight :size="18" weight="bold" />
          </a>
          <a href="#/store-guide" class="btn btn-ghost px-6 py-3 text-base">
            <PhStorefront :size="18" />
            Sell on RenceData
          </a>
        </div>

      </div>
    </section>

    <main class="mx-auto max-w-6xl px-4 sm:px-6">
      <!-- Bundles -->
      <section id="bundles" class="scroll-mt-24 pb-12 pt-4 sm:pb-14 sm:pt-6">
        <div class="text-center">
          <h2 class="font-display text-3xl font-extrabold text-ink-900 sm:text-4xl">Choose your bundle</h2>
          <p class="mx-auto mt-2 max-w-md text-sm text-ink-500">Pick a network, choose a size and pay in seconds.</p>
        </div>

        <!-- Network pill selector -->
        <div v-if="networks.length" class="mt-5 flex justify-center sm:mt-7">
          <div class="segmented max-w-full overflow-x-auto">
            <button
              v-for="n in networks"
              :key="n.id"
              class="segmented-item"
              :style="activeNetworkId === n.id ? { backgroundImage: networkStyle(n.code).pillBg, color: networkStyle(n.code).pillText } : undefined"
              :aria-pressed="activeNetworkId === n.id"
              @click="selectNetwork(n.id)"
            >{{ n.name }}</button>
          </div>
        </div>

        <LoadError v-if="error" class="mx-auto mt-6 max-w-lg" :message="error" @retry="load" />

        <div v-else-if="loadingNetworks || loadingPackages" class="mt-5 sm:mt-7">
          <div v-if="!networks.length" class="mb-5 flex justify-center sm:mb-7">
            <div class="h-11 w-56 animate-pulse rounded-full bg-slate-100"></div>
          </div>
          <div class="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <PackageCardSkeleton v-for="i in 8" :key="i" />
          </div>
        </div>

        <template v-else>
          <div v-if="packages.length" class="mt-5 grid gap-4 sm:mt-7 sm:grid-cols-2 lg:grid-cols-4">
            <PackageCard
              v-for="p in visiblePackages"
              :key="p.id"
              :pkg="p"
              :network-code="activeNetwork?.code || ''"
              @buy="selected = $event"
            />
          </div>

          <div v-else class="mx-auto mt-5 max-w-lg rounded-2xl border border-line bg-white p-10 text-center">
            <PhTray :size="34" class="mx-auto text-ink-300" />
            <p class="mt-3 font-display font-bold text-ink-900">No bundles here yet</p>
            <p class="mt-1 text-sm text-ink-500">Please check back shortly or pick another network.</p>
          </div>

          <div v-if="activeNetwork && packages.length" class="mt-5 flex flex-col items-center gap-3 sm:mt-7">
            <a
              :href="`#/n/${activeNetwork.code}`"
              class="inline-flex items-center gap-1.5 text-sm font-semibold text-brand-600 hover:text-brand-700"
            >
              View all {{ activeNetwork.name }} bundles from {{ money(Math.min(...packages.map((p) => Number(p.sell_price)))) }}
              <PhArrowRight :size="15" weight="bold" />
            </a>
          </div>
        </template>
      </section>

      <!-- Perks -->
      <section class="border-t border-line py-12 sm:py-14">
        <div class="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          <div v-for="p in perks" :key="p.title" class="flex items-start gap-3.5">
            <span class="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-brand-50 text-brand-600">
              <component :is="p.icon" :size="22" weight="duotone" />
            </span>
            <div>
              <p class="font-display text-sm font-bold text-ink-900">{{ p.title }}</p>
              <p class="mt-1 text-sm leading-relaxed text-ink-500">{{ p.text }}</p>
            </div>
          </div>
        </div>
      </section>

      <!-- Promo -->
      <section class="pb-14">
        <div class="glass-dark relative overflow-hidden rounded-3xl px-6 py-8 sm:px-10">
          <div class="grid items-center gap-8 lg:grid-cols-[1.1fr_0.9fr]">
            <div>
              <span class="inline-block font-display text-xs font-bold uppercase tracking-[0.16em] text-accent-400">Own a data shop?</span>
              <h2 class="mt-3 font-display text-2xl font-extrabold sm:text-3xl">Open your own store on RenceData</h2>
              <p class="mt-3 max-w-lg text-sm leading-relaxed text-white/75">
                Set your own prices, share your shop link and earn profit on every bundle you sell. We handle payment and delivery.
              </p>
              <a href="#/store-guide" class="btn btn-accent mt-6 px-5 py-3">
                Start a store
                <PhArrowRight :size="17" weight="bold" />
              </a>
            </div>
            <div class="mx-auto hidden w-full max-w-sm justify-center sm:flex">
              <HeroIllustration />
            </div>
          </div>
        </div>
      </section>
    </main>

    <footer class="border-t border-line bg-white">
      <div class="mx-auto grid max-w-6xl gap-8 px-4 py-10 sm:grid-cols-3 sm:px-6">
        <div>
          <p class="font-display text-lg font-extrabold text-ink-900">Rence<span class="text-brand-600">Data</span></p>
          <p class="mt-2 max-w-xs text-sm leading-relaxed text-ink-500">{{ SITE.tagline }} {{ SITE.copyright }}</p>
        </div>
        <div class="text-sm">
          <p class="font-display text-xs font-bold uppercase tracking-wider text-ink-500">Contact</p>
          <p class="mt-3 text-ink-500">Call or WhatsApp</p>
          <p class="mt-1 font-display font-bold text-ink-900">{{ SITE.supportPhone }}</p>
          <p class="font-display font-bold text-ink-900">{{ SITE.supportPhoneAlt }}</p>
        </div>
        <div class="text-sm">
          <p class="font-display text-xs font-bold uppercase tracking-wider text-ink-500">Quick links</p>
          <div class="mt-3 grid gap-2">
            <a href="#/" class="text-ink-700 hover:text-brand-700">Buy data</a>
            <a href="#/track" class="text-ink-700 hover:text-brand-700">Track an order</a>
            <a href="#/stores" class="text-ink-700 hover:text-brand-700">Seller console</a>
            <a href="#/admin" class="text-ink-500 hover:text-brand-700">Admin</a>
          </div>
        </div>
      </div>
    </footer>

    <CheckoutModal :open="!!selected" :pkg="selected" @close="selected = null" />
  </div>
</template>
