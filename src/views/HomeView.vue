<script setup>
import { ref, computed, onMounted } from 'vue'
import {
  PhArrowRight, PhLightning, PhShieldCheck, PhSealCheck, PhHeadset, PhStorefront, PhTray, PhMegaphone, PhPackage,
} from '@phosphor-icons/vue'
import SiteHeader from '../components/SiteHeader.vue'
import PackageCard from '../components/PackageCard.vue'
import PackageCardSkeleton from '../components/PackageCardSkeleton.vue'
import CheckoutModal from '../components/CheckoutModal.vue'
import LoadError from '../components/LoadError.vue'
import HeroIllustration from '../components/HeroIllustration.vue'
import NetworkLogo from '../components/NetworkLogo.vue'
import { api } from '../services/api'
import { SITE, networkStyle } from '../site'
import { money } from '../utils/format'
import { chargeTotal } from '../utils/fee'
import { useCatalogRefresh } from '../composables/useCatalogRefresh'

const networks = ref([])
const activeNetworkId = ref(null)
const packagesByNetwork = ref({})
const loadingNetworks = ref(true)
const loadingPackages = ref(false)
const error = ref('')
const selected = ref(null)
const query = ref('')
const notifications = ref([])
const notificationIndex = ref(0)

const currentNotification = computed(() => notifications.value[notificationIndex.value] || null)
const tickerCopies = computed(() => {
  const msg = currentNotification.value?.message || ''
  if (!msg) return 0
  const copyWidth = Math.max(90, msg.length * 8 + 56)
  const perHalf = Math.max(1, Math.ceil(1400 / copyWidth))
  return perHalf * 2
})
const tickerDuration = computed(() => {
  const msg = currentNotification.value?.message || ''
  if (!msg) return '18s'
  const copyWidth = Math.max(90, msg.length * 8 + 56)
  const half = (tickerCopies.value / 2) * copyWidth
  const secs = Math.max(12, Math.min(45, half / 90))
  return `${secs}s`
})

function nextNotification() {
  if (notifications.value.length > 1) {
    notificationIndex.value = (notificationIndex.value + 1) % notifications.value.length
  }
}

async function loadNotifications() {
  try {
    const res = await api.getNotifications()
    notifications.value = res.data || []
    if (notificationIndex.value >= notifications.value.length) notificationIndex.value = 0
  } catch {
    // Keep the current ticker on a transient error.
  }
}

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

onMounted(() => {
  load()
  loadNotifications()
})

async function refreshCatalog() {
  loadNotifications()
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
  <div class="min-h-screen bg-[#f6f8fc]">
    <SiteHeader />

    <!-- Notification ticker -->
    <section v-if="currentNotification" class="mx-auto max-w-6xl px-4 pt-4 sm:px-6 sm:pt-5">
      <div class="flex h-11 items-center overflow-hidden rounded-2xl border border-brand-100 bg-white shadow-[0_16px_32px_-26px_rgba(11,28,94,0.55)]">
        <span class="flex h-full shrink-0 items-center gap-1.5 border-r border-brand-100 bg-accent-400 px-3 text-[10px] font-bold uppercase tracking-[0.14em] text-brand-950">
          <PhMegaphone :size="14" weight="fill" /> Notice
        </span>
        <div class="ticker-viewport relative h-full min-w-0 flex-1 overflow-hidden">
          <div class="flex h-full items-center">
            <div
              :key="`${currentNotification.id}-${notificationIndex}`"
              class="ticker-track flex w-max items-center"
              :class="currentNotification.direction === 'ltr' ? 'ticker-ltr' : 'ticker-rtl'"
              :style="{ animationDuration: tickerDuration }"
              @animationiteration="nextNotification"
            >
              <span v-for="i in tickerCopies" :key="i" class="whitespace-nowrap pr-10 text-xs font-semibold text-ink-700 sm:text-[13px]">{{ currentNotification.message }}</span>
            </div>
          </div>
        </div>
      </div>
    </section>

    <!-- Hero -->
    <section class="mx-auto max-w-6xl px-4 pt-3 sm:px-6 sm:pt-4">
      <div class="relative overflow-hidden rounded-[2rem] bg-gradient-to-br from-brand-950 via-brand-800 to-brand-600 shadow-[0_30px_60px_-40px_rgba(11,28,94,0.65)] sm:rounded-[2.5rem]">
        <div class="pointer-events-none absolute -right-20 -top-24 h-72 w-72 rounded-full bg-accent-400/20 blur-3xl"></div>
        <div class="pointer-events-none absolute -bottom-32 left-1/4 h-72 w-72 rounded-full bg-brand-400/20 blur-3xl"></div>
        <div class="relative grid items-center gap-8 px-5 py-6 sm:px-10 sm:py-8 lg:grid-cols-[1.05fr_0.95fr]">
        <div>
          <h1 class="max-w-xl font-display text-3xl font-extrabold leading-[1.08] text-white sm:text-5xl lg:text-[3.35rem]">
            Affordable data,
            <span class="block text-accent-400">delivered instantly.</span>
          </h1>
          <p class="mt-3 max-w-md text-sm leading-relaxed text-white/70 sm:text-base">
            MTN, Telecel and AirtelTigo bundles. Pay with mobile money or card and get connected in seconds.
          </p>
          <div class="mt-5 flex flex-wrap items-center gap-3">
            <a href="#bundles" class="btn btn-accent px-6 py-3 text-base">
              Buy data now
              <PhArrowRight :size="18" weight="bold" />
            </a>
            <a href="#/track" class="btn border border-white/15 bg-white/10 px-5 py-3 text-base text-white hover:bg-white/15">
              <PhPackage :size="18" />
              Track order
            </a>
            <a href="#/store-guide" class="btn border border-white/15 bg-white/10 px-6 py-3 text-base text-white hover:bg-white/15">
              <PhStorefront :size="18" />
              Sell on RenceData
            </a>
          </div>
          <div class="mt-5 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs font-medium text-white/70">
            <span class="inline-flex items-center gap-1.5"><PhLightning :size="15" weight="fill" class="text-accent-400" /> Instant delivery</span>
            <span class="inline-flex items-center gap-1.5"><PhShieldCheck :size="15" weight="fill" class="text-accent-400" /> Secure payment</span>
            <span class="inline-flex items-center gap-1.5"><PhHeadset :size="15" weight="fill" class="text-accent-400" /> 24/7 support</span>
          </div>
        </div>

        <div class="relative hidden sm:block">
          <div class="relative rounded-3xl border border-white/10 bg-white/10 p-3.5 backdrop-blur-sm sm:p-4">
            <div class="flex items-center justify-between px-1">
              <p class="text-xs font-semibold text-white/70">Popular right now</p>
              <span class="inline-flex items-center gap-1.5 rounded-full bg-emerald-400/15 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-emerald-300">
                <span class="h-1.5 w-1.5 rounded-full bg-emerald-400"></span> Instant
              </span>
            </div>
            <div class="mt-3 grid grid-cols-2 gap-3">
              <div class="rounded-2xl bg-white p-3.5 shadow-sm">
                <NetworkLogo code="AT" size="md" rounded="rounded-xl" />
                <p class="mt-2.5 font-display text-2xl font-extrabold leading-none text-ink-900">1 GB</p>
                <div class="mt-2.5 flex items-center justify-between">
                  <p class="text-xs font-semibold text-ink-500">{{ money(chargeTotal(3.67)) }}</p>
                  <span class="grid h-7 w-7 place-items-center rounded-full bg-brand-600 text-white"><PhArrowRight :size="14" weight="bold" /></span>
                </div>
              </div>
              <div class="translate-y-2 rounded-2xl bg-white p-3.5 shadow-sm">
                <NetworkLogo code="TELECEL" size="md" rounded="rounded-xl" />
                <p class="mt-2.5 font-display text-2xl font-extrabold leading-none text-ink-900">10 GB</p>
                <div class="mt-2.5 flex items-center justify-between">
                  <p class="text-xs font-semibold text-ink-500">{{ money(chargeTotal(34)) }}</p>
                  <span class="grid h-7 w-7 place-items-center rounded-full bg-[#e11d3f] text-white"><PhArrowRight :size="14" weight="bold" /></span>
                </div>
              </div>
            </div>
            <div class="mt-4 flex items-center gap-3 rounded-2xl bg-brand-950/30 p-3 ring-1 ring-white/10">
              <span class="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-accent-400 text-brand-950">
                <PhLightning :size="17" weight="fill" />
              </span>
              <div>
                <p class="text-xs font-bold text-white">Delivered in seconds</p>
                <p class="text-[11px] text-white/60">Automatic after payment</p>
              </div>
            </div>
          </div>
        </div>
        </div>
      </div>
    </section>

    <main class="mx-auto max-w-6xl px-4 sm:px-6">
      <!-- Bundles -->
      <section id="bundles" class="scroll-mt-20 pb-12 pt-4 sm:pb-16 sm:pt-5">
        <div class="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p class="text-[11px] font-bold uppercase tracking-[0.16em] text-brand-600">Data bundles</p>
            <h2 class="mt-1 font-display text-2xl font-extrabold text-ink-900 sm:text-3xl">Choose your bundle</h2>
            <p class="mt-1 text-sm text-ink-500">Pick a network, choose a size and pay in seconds.</p>
          </div>
          <div v-if="networks.length" class="flex max-w-full items-center gap-1 self-start overflow-x-auto rounded-full border border-line bg-white p-1 shadow-[0_10px_26px_-22px_rgba(10,18,53,0.45)] sm:self-auto">
            <button
              v-for="n in networks"
              :key="n.id"
              class="rounded-full px-3.5 py-1.5 font-display text-xs font-semibold transition-colors"
              :class="activeNetworkId === n.id ? '' : 'text-ink-500 hover:bg-brand-50 hover:text-brand-700'"
              :style="activeNetworkId === n.id ? { backgroundImage: networkStyle(n.code).pillBg, color: networkStyle(n.code).pillText } : undefined"
              :aria-pressed="activeNetworkId === n.id"
              @click="selectNetwork(n.id)"
            >{{ n.name }}</button>
          </div>
        </div>

        <LoadError v-if="error" class="mx-auto mt-6 max-w-lg" :message="error" @retry="load" />

        <div v-else-if="loadingNetworks || loadingPackages" class="mt-5 sm:mt-7">
          <div v-if="!networks.length" class="mb-5 flex justify-start sm:mb-7">
            <div class="h-10 w-48 animate-pulse rounded-full bg-slate-100"></div>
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

          <div v-if="activeNetwork && packages.length" class="mt-6 flex flex-col items-center sm:mt-8">
            <a
              :href="`#/n/${activeNetwork.code}`"
              class="group inline-flex items-center gap-2.5 rounded-full bg-gradient-to-r from-brand-600 to-brand-800 px-5 py-3 font-display text-sm font-bold text-white shadow-[0_16px_30px_-16px_rgba(18,57,214,0.8)] transition-all duration-200 hover:-translate-y-0.5 hover:shadow-[0_20px_36px_-16px_rgba(18,57,214,0.9)]"
            >
              View all {{ activeNetwork.name }} bundles
              <span class="rounded-full bg-white/15 px-2.5 py-1 text-[11px] font-bold">from {{ money(chargeTotal(Math.min(...packages.map((p) => Number(p.sell_price))))) }}</span>
              <span class="grid h-7 w-7 place-items-center rounded-full bg-white text-brand-700 transition-transform duration-200 group-hover:translate-x-0.5">
                <PhArrowRight :size="15" weight="bold" />
              </span>
            </a>
          </div>
        </template>
      </section>

      <!-- Perks -->
      <section class="pb-12 sm:pb-14">
        <div class="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <div v-for="p in perks" :key="p.title" class="flex items-start gap-3 rounded-2xl border border-line bg-white p-4 shadow-[0_12px_30px_-26px_rgba(10,18,53,0.35)]">
            <span class="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-brand-50 text-brand-600">
              <component :is="p.icon" :size="21" weight="duotone" />
            </span>
            <div>
              <p class="font-display text-sm font-bold text-ink-900">{{ p.title }}</p>
              <p class="mt-1 text-xs leading-relaxed text-ink-500">{{ p.text }}</p>
            </div>
          </div>
        </div>
      </section>

      <!-- Promo -->
      <section class="pb-14">
        <div class="relative overflow-hidden rounded-3xl bg-gradient-to-br from-brand-950 via-brand-800 to-brand-600 px-6 py-8 sm:px-10">
          <div class="pointer-events-none absolute -right-10 -top-16 h-56 w-56 rounded-full bg-accent-400/20 blur-3xl"></div>
          <div class="relative grid items-center gap-8 lg:grid-cols-[1.1fr_0.9fr]">
            <div>
              <span class="inline-block font-display text-xs font-bold uppercase tracking-[0.16em] text-accent-400">Own a data shop?</span>
              <h2 class="mt-3 font-display text-2xl font-extrabold text-white sm:text-3xl">Open your own store on RenceData</h2>
              <p class="mt-3 max-w-lg text-sm leading-relaxed text-white/70">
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
          </div>
        </div>
      </div>
    </footer>

    <CheckoutModal :open="!!selected" :pkg="selected" @close="selected = null" />
  </div>
</template>
