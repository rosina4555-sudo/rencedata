<script setup>
import { ref, computed, onMounted, watch } from 'vue'
import {
  PhArrowLeft, PhClock, PhLightning, PhMagnifyingGlass, PhSealCheck, PhShareNetwork,
  PhShieldCheck, PhShoppingCartSimple, PhStorefront, PhTray, PhWhatsappLogo,
} from '@phosphor-icons/vue'
import CheckoutModal from '../components/CheckoutModal.vue'
import LoadError from '../components/LoadError.vue'
import NetworkLogo from '../components/NetworkLogo.vue'
import PackageCardSkeleton from '../components/PackageCardSkeleton.vue'
import { storefrontApi } from '../services/storeApi'
import { SITE, networkStyle } from '../site'
import { toastErr, toastOk } from '../services/toast'
import { timeAgo } from '../utils/format'
import { useCatalogRefresh } from '../composables/useCatalogRefresh'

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

const tabs = computed(() => {
  const codes = []
  for (const p of packages.value) {
    if (p.network_code && !codes.includes(p.network_code)) codes.push(p.network_code)
  }
  return codes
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
  try {
    const [info, pkgs, last] = await Promise.all([
      storefrontApi.get(props.slug),
      storefrontApi.packages(props.slug),
      storefrontApi.lastDelivered(props.slug).catch(() => ({ data: [] })),
    ])
    shop.value = info.data
    packages.value = pkgs.data || []
    recent.value = last.data || []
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
  let digits = String(shop.value?.whatsapp || SITE.whatsapp || '').replace(/\D/g, '')
  if (digits.startsWith('0')) digits = `233${digits.slice(1)}`
  if (!digits) return ''
  const text = encodeURIComponent(`Hello ${shop.value?.name || 'there'}, I need support with a data bundle.`)
  return `https://wa.me/${digits}?text=${text}`
})

function storeLink() {
  return `${window.location.origin}${window.location.pathname}#/s/${props.slug}`
}

async function shareStore() {
  const url = storeLink()
  const shareData = {
    title: shop.value?.name || 'RenceData shop',
    text: shop.value?.tagline || `Buy data bundles from ${shop.value?.name || 'this shop'} on RenceData.`,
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
    const [pkgs, last] = await Promise.all([
      storefrontApi.packages(props.slug),
      storefrontApi.lastDelivered(props.slug).catch(() => ({ data: [] })),
    ])
    packages.value = pkgs.data || []
    recent.value = last.data || []
  } catch {
    // Keep the current list on a transient error.
  }
}

useCatalogRefresh(refreshCatalog)
</script>

<template>
  <div class="min-h-screen bg-white pb-14">
    <header class="sticky top-0 z-30 border-b border-line bg-white/95 backdrop-blur-sm">
      <div class="mx-auto flex h-16 max-w-5xl items-center justify-between gap-3 px-4 sm:px-6">
        <a href="#/" class="inline-flex items-center gap-2 text-sm font-semibold text-ink-600 transition-colors hover:text-brand-700">
          <span class="grid h-9 w-9 place-items-center rounded-full border border-line bg-white text-ink-600">
            <PhArrowLeft :size="17" />
          </span>
          <span class="hidden sm:inline">RenceData</span>
        </a>
        <div class="flex items-center gap-2">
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
        <!-- Shop hero -->
        <section class="hero-wash mt-4 overflow-hidden rounded-3xl border border-line sm:mt-5">
          <div class="flex flex-col gap-5 px-5 py-6 sm:flex-row sm:items-center sm:justify-between sm:px-7 sm:py-7">
            <div class="min-w-0 max-w-2xl">
              <span class="inline-flex items-center gap-1.5 rounded-full border border-brand-100 bg-white/80 px-2.5 py-1 text-[11px] font-semibold text-brand-700">
                <PhSealCheck :size="13" weight="fill" /> Verified shop
              </span>
              <div class="mt-3 flex items-center gap-3">
                <span class="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-white text-brand-600 ring-1 ring-brand-100 shadow-[0_10px_24px_-18px_rgba(18,57,214,0.55)]">
                  <PhStorefront :size="25" weight="duotone" />
                </span>
                <div class="min-w-0">
                  <h1 class="truncate font-display text-2xl font-extrabold text-ink-900 sm:text-3xl">{{ shop.name }}</h1>
                  <p v-if="shop.tagline" class="mt-0.5 truncate text-sm font-medium text-ink-700">{{ shop.tagline }}</p>
                </div>
              </div>
              <p v-if="shop.description" class="mt-3 max-w-xl text-sm leading-relaxed text-ink-500">{{ shop.description }}</p>
              <div v-if="recent.length" class="mt-3 flex flex-wrap gap-1.5">
                <span v-for="(r, i) in recent.slice(0, 3)" :key="i" class="inline-flex items-center gap-1 rounded-full bg-white/80 px-2.5 py-1 text-[11px] text-ink-500 ring-1 ring-line">
                  <PhClock :size="12" /> {{ r.package_name }} · {{ timeAgo(r.created_at) }}
                </span>
              </div>
            </div>
            <div class="flex shrink-0 flex-wrap gap-2 sm:flex-col sm:items-stretch">
              <span class="inline-flex items-center gap-2 rounded-2xl bg-white/85 px-3 py-2 text-xs font-semibold text-ink-700 ring-1 ring-line">
                <span class="grid h-7 w-7 place-items-center rounded-full bg-brand-50 text-brand-600">
                  <PhLightning :size="15" weight="fill" />
                </span>
                Instant delivery
              </span>
              <span class="inline-flex items-center gap-2 rounded-2xl bg-white/85 px-3 py-2 text-xs font-semibold text-ink-700 ring-1 ring-line">
                <span class="grid h-7 w-7 place-items-center rounded-full bg-brand-50 text-brand-600">
                  <PhShieldCheck :size="15" weight="fill" />
                </span>
                Secure checkout
              </span>
            </div>
          </div>
        </section>

        <!-- Network tabs + search -->
        <div class="mt-5 flex flex-wrap items-center justify-between gap-3">
          <div class="tab-strip">
            <button class="tab-link" :class="{ 'tab-link-active': !networkCode }" @click="selectAll">All</button>
            <a
              v-for="code in tabs"
              :key="code"
              :href="`#/s/${slug}/${code}`"
              class="tab-link"
              :class="{ 'tab-link-active': networkCode === code }"
            >{{ networkStyle(code).short }}</a>
          </div>
          <div class="flex w-full items-center gap-2 rounded-full border border-line bg-white px-4 py-2 sm:w-56">
            <PhMagnifyingGlass :size="16" class="text-ink-300" />
            <input v-model="query" class="w-full bg-transparent text-sm outline-none placeholder:text-ink-300" placeholder="Search bundles" />
          </div>
        </div>

        <!-- Packages -->
        <div v-if="visible.length" class="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <article
            v-for="p in visible"
            :key="p.id"
            class="group flex flex-col overflow-hidden rounded-2xl border border-line bg-white transition-all duration-200 hover:-translate-y-0.5 hover:border-brand-200 hover:shadow-[0_18px_38px_-24px_rgba(18,57,214,0.35)]"
          >
            <div class="flex items-center justify-between gap-3 px-5 py-4" :class="networkStyle(p.network_code).tint">
              <NetworkLogo :code="p.network_code" size="xl" rounded="rounded-2xl" />
              <span class="inline-flex items-center gap-1 rounded-full bg-white/90 px-2.5 py-1 text-[10px] font-semibold text-ink-700">
                <PhClock :size="12" /> Instant
              </span>
            </div>
            <div class="flex flex-1 flex-col px-5 pb-5 pt-4">
              <p class="font-display text-2xl font-extrabold leading-none text-ink-900">{{ displaySize(p) }}</p>
              <p v-if="displayCaption(p)" class="mt-1.5 text-xs text-ink-500">{{ displayCaption(p) }}</p>
              <p class="mt-1 text-xs text-ink-500">Instant delivery</p>
              <div class="mt-auto flex items-center justify-between gap-3 border-t border-line pt-4">
                <p class="whitespace-nowrap font-display text-base font-extrabold text-ink-900">GHS {{ Number(p.sell_price).toFixed(2) }}</p>
                <button
                  class="btn shrink-0 bg-gradient-to-r px-3.5 py-2 text-[13px] shadow-none hover:brightness-95"
                  :class="[networkStyle(p.network_code).btn, networkStyle(p.network_code).text]"
                  @click="selected = p"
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
