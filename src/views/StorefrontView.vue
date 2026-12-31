<script setup>
import { ref, computed, onMounted, watch } from 'vue'
import { PhChatCircle, PhStorefront, PhMagnifyingGlass, PhTray, PhArrowLeft, PhClock, PhShoppingCartSimple } from '@phosphor-icons/vue'
import CheckoutModal from '../components/CheckoutModal.vue'
import LoadError from '../components/LoadError.vue'
import NetworkLogo from '../components/NetworkLogo.vue'
import PackageCardSkeleton from '../components/PackageCardSkeleton.vue'
import { storefrontApi } from '../services/storeApi'
import { networkStyle } from '../site'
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
    <!-- Simple white bar -->
    <header class="border-b border-line bg-white">
      <div class="mx-auto flex h-16 max-w-5xl items-center justify-between px-4 sm:px-6">
        <a href="#/" class="inline-flex items-center gap-1.5 text-sm font-medium text-ink-500 hover:text-brand-700">
          <PhArrowLeft :size="16" /> RenceData
        </a>
        <span class="font-display text-xs font-semibold uppercase tracking-wider text-ink-300">Powered by RenceData</span>
      </div>
    </header>

    <div class="mx-auto max-w-5xl px-4 sm:px-6">
      <LoadError v-if="error" class="mt-8" :message="error" @retry="load" />

      <div v-else-if="loading" class="mt-6">
        <section class="flex flex-wrap items-start justify-between gap-5 border-b border-line pb-7">
          <div class="w-full max-w-xl">
            <div class="h-4 w-24 animate-pulse rounded-full bg-slate-100"></div>
            <div class="mt-3 flex items-center gap-3">
              <div class="h-12 w-12 shrink-0 animate-pulse rounded-2xl bg-slate-100"></div>
              <div class="h-9 w-48 max-w-[60%] animate-pulse rounded-lg bg-slate-200"></div>
            </div>
            <div class="mt-4 h-4 w-2/3 animate-pulse rounded bg-slate-100"></div>
            <div class="mt-2 h-3 w-1/2 animate-pulse rounded bg-slate-100"></div>
          </div>
          <div class="h-11 w-40 animate-pulse rounded-full bg-slate-100"></div>
        </section>

        <div class="mt-6 flex flex-wrap items-center justify-between gap-3">
          <div class="h-10 w-44 animate-pulse rounded-full bg-slate-100"></div>
          <div class="h-10 w-full animate-pulse rounded-full bg-slate-100 sm:w-56"></div>
        </div>

        <div class="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <PackageCardSkeleton v-for="i in 8" :key="i" />
        </div>
      </div>

      <template v-else-if="shop">
        <!-- Shop header -->
        <section class="mt-6 flex flex-wrap items-start justify-between gap-5 border-b border-line pb-7">
          <div class="max-w-xl">
            <span class="eyebrow">Verified shop</span>
            <div class="mt-2 flex items-center gap-3">
              <span class="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-brand-50 text-brand-600">
                <PhStorefront :size="24" weight="duotone" />
              </span>
              <h1 class="font-display text-3xl font-extrabold text-ink-900 sm:text-4xl">{{ shop.name }}</h1>
            </div>
            <p v-if="shop.tagline" class="mt-3 text-base font-medium text-ink-700">{{ shop.tagline }}</p>
            <p v-if="shop.description" class="mt-1.5 text-sm leading-relaxed text-ink-500">{{ shop.description }}</p>
            <div v-if="recent.length" class="mt-3 flex flex-wrap gap-x-4 gap-y-1">
              <span v-for="(r, i) in recent.slice(0, 3)" :key="i" class="inline-flex items-center gap-1 text-xs text-ink-500">
                <PhClock :size="13" /> {{ r.package_name }} · {{ timeAgo(r.created_at) }}
              </span>
            </div>
          </div>
          <a
            v-if="shop.whatsapp"
            :href="`https://wa.me/${shop.whatsapp}`"
            target="_blank"
            rel="noopener"
            class="btn btn-primary px-5 py-3"
          >
            <PhChatCircle :size="18" weight="fill" /> Chat with seller
          </a>
        </section>

        <!-- Network tabs + search -->
        <div class="mt-6 flex flex-wrap items-center justify-between gap-3">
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
        <div v-if="visible.length" class="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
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
