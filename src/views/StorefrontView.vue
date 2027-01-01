<script setup>
import { ref, computed, onMounted, watch } from 'vue'
import {
  PhClock, PhLightning, PhMagnifyingGlass, PhSealCheck, PhShareNetwork,
  PhShieldCheck, PhShoppingCartSimple, PhTray, PhWhatsappLogo, PhPackage,
} from '@phosphor-icons/vue'
import CheckoutModal from '../components/CheckoutModal.vue'
import LoadError from '../components/LoadError.vue'
import NetworkLogo from '../components/NetworkLogo.vue'
import PackageCardSkeleton from '../components/PackageCardSkeleton.vue'
import StoreTrackOrders from '../components/StoreTrackOrders.vue'
import { storefrontApi } from '../services/storeApi'
import { apiBase } from '../services/api'
import { networkStyle } from '../site'
import { toastErr, toastOk } from '../services/toast'
import { money, timeAgo } from '../utils/format'
import { chargeTotal, feeAmount } from '../utils/fee'
import { useCatalogRefresh } from '../composables/useCatalogRefresh'
import { setSeo } from '../seo'

const props = defineProps({
  slug: { type: String, required: true },
  networkCode: { type: String, default: '' },
})

const shop = ref(null)
const packages = ref([])
const recent = ref([])
const loading = ref(true)
const error = ref('')
const selected = ref(null)
const query = ref('')
const isTracking = computed(() => String(props.networkCode || '').toLowerCase() === 'track')

const tabs = computed(() => {
  const codes = []
  for (const p of packages.value) {
    if (p.network_code && !codes.includes(p.network_code)) codes.push(p.network_code)
  }
  return codes
})

const initials = computed(() => {
  const words = String(shop.value?.name || 'Store').trim().split(/\s+/).filter(Boolean)
  if (!words.length) return 'ST'
  return (words.length === 1 ? words[0].slice(0, 2) : words[0][0] + words[1][0]).toUpperCase()
})

const visible = computed(() => {
  const q = query.value.trim().toLowerCase()
  return packages.value.filter((p) => {
    if (props.networkCode && p.network_code !== props.networkCode) return false
    if (!q) return true
    return `${p.name} ${p.size_label || ''} ${p.sell_price}`.toLowerCase().includes(q)
  })
})

async function load() {
  loading.value = true
  error.value = ''
  shop.value = null
  recent.value = []
  try {
    const [info, pkgs] = await Promise.all([
      storefrontApi.get(props.slug),
      storefrontApi.packages(props.slug),
    ])
    shop.value = info.data
    packages.value = pkgs.data || []
    loading.value = false
    if (shop.value) {
      const tagline = shop.value.tagline ? ` — ${shop.value.tagline}` : ''
      setSeo({
        title: isTracking.value ? `Track Order — ${shop.value.name}` : `${shop.value.name}${tagline}`,
        description: shop.value.description || shop.value.tagline || `Buy instant data bundles from ${shop.value.name}.`,
        path: `/#/s/${props.slug}`,
        image: `${window.location.origin}/s/${props.slug}/og-image.png`,
        siteName: shop.value.name,
      })
    }
    storefrontApi.lastDelivered(props.slug)
      .then((last) => { recent.value = last.data || [] })
      .catch(() => {})
  } catch (err) {
    error.value = err?.status === 404 ? 'This shop was not found or is not open right now.' : err?.message || 'Please try again.'
  } finally {
    loading.value = false
  }
}

function displaySize(p) {
  const raw = String(p.size_label || p.name || '').trim()
  return raw.replace(/^(\d+(?:\.\d+)?)\s*(GB|MB|TB)$/i, '$1 $2')
}

function displayCaption(p) {
  const name = String(p.name || '').trim()
  const label = String(p.size_label || '').trim()
  if (!name || !label) return ''
  if (name.toLowerCase() === label.toLowerCase()) return ''
  const stripped = name.replace(/^(AT|TELECEL|AIRTELTIGO|MTN)\s+/i, '').trim()
  return stripped.toLowerCase() === label.toLowerCase() ? '' : name
}

function selectAll() {
  window.location.hash = `#/s/${props.slug}`
}

const supportWa = computed(() => {
  let digits = String(shop.value?.whatsapp || shop.value?.phone || '').replace(/\D/g, '')
  if (digits.startsWith('0')) digits = `233${digits.slice(1)}`
  if (!digits) return ''
  const text = encodeURIComponent(`Hello ${shop.value?.name || 'there'}, I need support with a data bundle.`)
  return `https://wa.me/${digits}?text=${text}`
})

function storeLink() {
  return `${window.location.origin}/#/s/${props.slug}`
}

async function shareStore() {
  const url = storeLink()
  const shareData = {
    title: shop.value?.name || 'Data shop',
    text: shop.value?.tagline || shop.value?.description || `Buy data bundles from ${shop.value?.name || 'this shop'}.`,
    url,
  }
  try {
    if (navigator.share) {
      await navigator.share(shareData)
      return
    }
    await navigator.clipboard.writeText(url)
    toastOk('Store link copied')
  } catch (err) {
    if (err?.name === 'AbortError') return
    try {
      await navigator.clipboard.writeText(url)
      toastOk('Store link copied')
    } catch {
      toastErr('Could not copy the store link.')
    }
  }
}

onMounted(load)
watch(() => props.slug, load)

async function refreshCatalog() {
  try {
    if (!shop.value) return load()
    const pkgs = await storefrontApi.packages(props.slug)
    packages.value = pkgs.data || []
    storefrontApi.lastDelivered(props.slug)
      .then((last) => { recent.value = last.data || [] })
      .catch(() => {})
  } catch {
    // Keep the current list on a transient error.
  }
}

useCatalogRefresh(refreshCatalog)
</script>

<template>
  <div class="min-h-screen bg-[#f6f8fc] pb-14">
    <header class="sticky top-0 z-30 border-b border-line bg-white/95 backdrop-blur-sm">
      <div class="mx-auto flex h-16 max-w-5xl items-center justify-between gap-3 px-4 sm:px-6">
        <a :href="`#/s/${slug}`" class="inline-flex min-w-0 items-center gap-2.5" :aria-label="shop ? `${shop.name} shop` : 'Store'">
          <span v-if="shop" class="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-gradient-to-br from-brand-600 to-brand-800 text-xs font-extrabold tracking-tight text-white shadow-[0_8px_18px_-12px_rgba(18,57,214,0.8)]">{{ initials }}</span>
          <span v-else class="h-9 w-9 shrink-0 animate-pulse rounded-xl bg-slate-100"></span>
          <span v-if="shop" class="truncate font-display text-sm font-extrabold text-ink-900 sm:text-base">{{ shop.name }}</span>
        </a>
        <div class="flex items-center gap-2">
          <a :href="`#/s/${slug}/track`" class="btn btn-ghost px-3 py-2 text-xs sm:px-3.5 sm:text-sm" aria-label="Track an order from this shop">
            <PhPackage :size="16" />
            <span class="hidden sm:inline">Track order</span>
            <span class="sm:hidden">Track</span>
          </a>
          <button type="button" class="btn btn-ghost px-3.5 py-2 text-sm" aria-label="Share this store" @click="shareStore">
            <PhShareNetwork :size="17" weight="bold" />
            <span class="hidden sm:inline">Share store</span>
          </button>
          <a
            v-if="supportWa"
            :href="supportWa"
            target="_blank"
            rel="noopener"
            class="btn border-transparent bg-[#25D366] px-3.5 py-2 text-sm text-white shadow-[0_10px_22px_-14px_rgba(37,211,102,0.8)] hover:bg-[#1ebe5a]"
            aria-label="Chat with support on WhatsApp"
          >
            <PhWhatsappLogo :size="18" weight="fill" />
            <span class="hidden sm:inline">WhatsApp support</span>
          </a>
        </div>
      </div>
    </header>

    <div class="mx-auto max-w-5xl px-4 sm:px-6">
      <LoadError v-if="error" class="mt-8" :message="error" @retry="load" />

      <div v-else-if="loading" class="mt-4 sm:mt-5">
        <section class="rounded-3xl border border-line bg-white p-5 sm:p-6">
          <div class="flex flex-wrap items-start justify-between gap-5">
            <div class="w-full max-w-xl">
              <div class="h-5 w-28 animate-pulse rounded-full bg-slate-100"></div>
              <div class="mt-3 flex items-center gap-3">
                <div class="h-12 w-12 shrink-0 animate-pulse rounded-2xl bg-slate-100"></div>
                <div class="h-8 w-44 max-w-[60%] animate-pulse rounded-lg bg-slate-200"></div>
              </div>
              <div class="mt-3 h-3.5 w-2/3 animate-pulse rounded bg-slate-100"></div>
              <div class="mt-2 h-3 w-1/2 animate-pulse rounded bg-slate-100"></div>
            </div>
            <div class="hidden w-40 shrink-0 space-y-2 sm:block">
              <div class="h-10 animate-pulse rounded-2xl bg-slate-100"></div>
              <div class="h-10 animate-pulse rounded-2xl bg-slate-100"></div>
            </div>
          </div>
        </section>

        <div class="mt-5 flex flex-wrap items-center justify-between gap-3">
          <div class="h-10 w-44 animate-pulse rounded-full bg-slate-100"></div>
          <div class="h-10 w-full animate-pulse rounded-full bg-slate-100 sm:w-56"></div>
        </div>

        <div class="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <PackageCardSkeleton v-for="i in 8" :key="i" />
        </div>
      </div>

      <template v-else-if="shop">
        <StoreTrackOrders v-if="isTracking" :slug="slug" :shop-name="shop.name" />
        <template v-else>
        <section v-if="shop.closed" class="mt-5 rounded-3xl border border-line bg-white p-8 text-center sm:p-12">
          <span class="mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-brand-50 text-brand-600">
            <PhClock :size="28" weight="duotone" />
          </span>
          <span class="mt-5 inline-flex items-center gap-1.5 rounded-full bg-brand-50 px-3 py-1 text-xs font-bold text-brand-700">
            <PhClock :size="13" /> We will be right back
          </span>
          <h1 class="mt-3 font-display text-2xl font-extrabold text-ink-900 sm:text-3xl">{{ shop.name }} is taking a short break</h1>
          <p class="mx-auto mt-2 max-w-md text-sm leading-relaxed text-ink-500">
            This shop is not taking orders right now. Please check back a little later.
          </p>
          <a
            v-if="supportWa"
            :href="supportWa"
            target="_blank"
            rel="noopener"
            class="btn mt-5 bg-[#25D366] px-5 py-3 text-white shadow-[0_10px_22px_-14px_rgba(37,211,102,0.8)] hover:bg-[#1ebe5a]"
          >
            <PhWhatsappLogo :size="18" weight="fill" /> Chat on WhatsApp
          </a>
        </section>

        <template v-else>
        <!-- Shop hero -->
        <section class="relative mt-4 overflow-hidden rounded-3xl bg-gradient-to-br from-brand-900 via-brand-700 to-brand-600 sm:mt-5">
          <div class="pointer-events-none absolute -right-16 -top-24 h-72 w-72 rounded-full bg-accent-400/20 blur-3xl"></div>
          <div class="pointer-events-none absolute -bottom-28 left-1/3 h-64 w-64 rounded-full bg-brand-400/25 blur-3xl"></div>
          <div class="relative flex flex-col gap-6 px-5 py-6 sm:flex-row sm:items-center sm:justify-between sm:px-8 sm:py-8">
            <div class="min-w-0 max-w-2xl">
              <span class="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/10 px-2.5 py-1 text-[11px] font-semibold text-white">
                <PhSealCheck :size="13" weight="fill" class="text-accent-400" /> Verified shop
              </span>
              <div class="mt-3.5 flex items-center gap-3.5">
                <span class="grid h-14 w-14 shrink-0 place-items-center rounded-2xl bg-white font-display text-lg font-extrabold tracking-tight text-brand-600 shadow-[0_14px_30px_-18px_rgba(0,0,0,0.45)]">{{ initials }}</span>
                <div class="min-w-0">
                  <h1 class="truncate font-display text-2xl font-extrabold text-white sm:text-4xl">{{ shop.name }}</h1>
                  <p v-if="shop.tagline" class="mt-1 truncate text-sm font-medium text-brand-100">{{ shop.tagline }}</p>
                </div>
              </div>
              <p v-if="shop.description" class="mt-3.5 max-w-xl text-sm leading-relaxed text-white/70">{{ shop.description }}</p>
              <div v-if="recent.length" class="mt-3.5 flex flex-wrap gap-1.5">
                <span v-for="(r, i) in recent.slice(0, 3)" :key="i" class="inline-flex items-center gap-1 rounded-full bg-white/10 px-2.5 py-1 text-[11px] text-white/75 ring-1 ring-white/10">
                  <PhClock :size="12" class="text-accent-400" /> {{ r.package_name }} · {{ timeAgo(r.created_at) }}
                </span>
              </div>
            </div>
            <div class="flex shrink-0 flex-wrap gap-2 sm:flex-col sm:items-stretch">
              <span class="inline-flex items-center gap-2.5 rounded-2xl bg-white/10 px-3.5 py-2.5 text-xs font-semibold text-white ring-1 ring-white/10">
                <span class="grid h-8 w-8 place-items-center rounded-full bg-white/10 text-accent-400">
                  <PhLightning :size="16" weight="fill" />
                </span>
                Instant delivery
              </span>
              <span class="inline-flex items-center gap-2.5 rounded-2xl bg-white/10 px-3.5 py-2.5 text-xs font-semibold text-white ring-1 ring-white/10">
                <span class="grid h-8 w-8 place-items-center rounded-full bg-white/10 text-accent-400">
                  <PhShieldCheck :size="16" weight="fill" />
                </span>
                Secure checkout
              </span>
            </div>
          </div>
        </section>

        <!-- Network filter + search -->
        <div class="mt-5 flex flex-wrap items-center justify-between gap-3">
          <div class="flex max-w-full items-center gap-1 overflow-x-auto rounded-full border border-line bg-white p-1 shadow-[0_10px_26px_-22px_rgba(10,18,53,0.45)]">
            <button
              type="button"
              class="rounded-full px-3.5 py-1.5 font-display text-xs font-semibold transition-colors"
              :class="!networkCode ? 'bg-brand-600 text-white' : 'text-ink-500 hover:bg-brand-50 hover:text-brand-700'"
              @click="selectAll"
            >All</button>
            <a
              v-for="code in tabs"
              :key="code"
              :href="`#/s/${slug}/${code}`"
              class="rounded-full px-3.5 py-1.5 font-display text-xs font-semibold transition-colors"
              :class="networkCode === code ? 'bg-brand-600 text-white' : 'text-ink-500 hover:bg-brand-50 hover:text-brand-700'"
            >{{ networkStyle(code).short }}</a>
          </div>
          <div class="flex w-full items-center gap-2 rounded-full border border-line bg-white px-4 py-2 shadow-[0_10px_26px_-24px_rgba(10,18,53,0.4)] sm:w-60">
            <PhMagnifyingGlass :size="16" class="text-ink-300" />
            <input v-model="query" class="w-full bg-transparent text-sm outline-none placeholder:text-ink-300" placeholder="Search bundles" />
          </div>
        </div>

        <!-- Packages -->
        <div v-if="visible.length" class="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <article
            v-for="p in visible"
            :key="p.id"
            class="group flex cursor-pointer flex-col overflow-hidden rounded-2xl border border-line bg-white shadow-[0_12px_30px_-26px_rgba(10,18,53,0.35)] transition-all duration-200 hover:-translate-y-0.5 hover:border-brand-200 hover:shadow-[0_18px_38px_-24px_rgba(18,57,214,0.35)]"
            role="button"
            tabindex="0"
            @click="selected = p"
            @keydown.enter.self.prevent="selected = p"
            @keydown.space.self.prevent="selected = p"
          >
            <div class="flex items-center justify-between gap-3 px-4 py-3.5" :class="networkStyle(p.network_code).tint">
              <NetworkLogo :code="p.network_code" size="lg" rounded="rounded-xl" />
              <span class="inline-flex items-center gap-1 rounded-full bg-white/85 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wide text-ink-600 ring-1 ring-black/5">
                <span class="h-1.5 w-1.5 rounded-full bg-emerald-500"></span> Instant
              </span>
            </div>
            <div class="flex flex-1 flex-col px-4 pb-4 pt-4">
              <p class="font-display text-2xl font-extrabold leading-none text-ink-900">{{ displaySize(p) }}</p>
              <p v-if="displayCaption(p)" class="mt-1.5 text-xs text-ink-500">{{ displayCaption(p) }}</p>
              <div class="min-h-4 flex-1"></div>
              <div class="flex items-center justify-between gap-3 border-t border-line pt-4">
                <div>
                  <p class="whitespace-nowrap font-display text-lg font-extrabold leading-none text-ink-900">{{ money(chargeTotal(p.sell_price)) }}</p>
                  <p v-if="feeAmount(p.sell_price) > 0" class="mt-1 text-[10px] font-medium text-ink-400">incl. fee</p>
                </div>
                <button
                  class="btn shrink-0 bg-gradient-to-r px-3.5 py-2 text-[13px] shadow-none hover:brightness-95"
                  :class="[networkStyle(p.network_code).btn, networkStyle(p.network_code).text]"
                  @click.stop="selected = p"
                >
                  <PhShoppingCartSimple :size="15" weight="fill" /> Buy
                </button>
              </div>
            </div>
          </article>
        </div>

        <div v-else class="mx-auto mt-8 max-w-lg rounded-2xl border border-line bg-white p-10 text-center">
          <PhTray :size="34" class="mx-auto text-ink-300" />
          <p class="mt-3 font-display font-bold text-ink-900">No bundles here yet</p>
          <p class="mt-1 text-sm text-ink-500">This seller has not added bundles for this network.</p>
        </div>
        </template>
        </template>
      </template>
    </div>

    <CheckoutModal
      :open="!!selected"
      :pkg="selected"
      :store-slug="slug"
      :shop-name="shop?.name || 'Shop'"
      @close="selected = null"
    />
  </div>
</template>
