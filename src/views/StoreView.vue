<script setup>
import { ref, computed, onMounted, watch } from 'vue'
import {
  PhSquaresFour, PhTag, PhShoppingBag, PhWallet, PhBank, PhGear, PhSignOut, PhArrowSquareOut,
} from '@phosphor-icons/vue'
import Logo from '../components/Logo.vue'
import LoadError from '../components/LoadError.vue'
import OverviewPanel from '../components/store/OverviewPanel.vue'
import PricingPanel from '../components/store/PricingPanel.vue'
import OrdersPanel from '../components/store/OrdersPanel.vue'
import EarningsPanel from '../components/store/EarningsPanel.vue'
import WithdrawalsPanel from '../components/store/WithdrawalsPanel.vue'
import ProfilePanel from '../components/store/ProfilePanel.vue'
import { storeApi, storeLogout } from '../services/storeApi'
import { money } from '../utils/format'

const props = defineProps({ initialTab: { type: String, default: '' } })

const tabs = [
  { key: 'overview', label: 'Overview', icon: PhSquaresFour, group: 'Shop' },
  { key: 'pricing', label: 'Prices', icon: PhTag, group: 'Shop' },
  { key: 'orders', label: 'Orders', icon: PhShoppingBag, group: 'Sales' },
  { key: 'earnings', label: 'Earnings', icon: PhWallet, group: 'Sales' },
  { key: 'withdrawals', label: 'Withdraw', icon: PhBank, group: 'Sales' },
  { key: 'profile', label: 'Settings', icon: PhGear, group: 'Account' },
]

const groups = computed(() => {
  const map = new Map()
  for (const t of tabs) {
    if (!map.has(t.group)) map.set(t.group, [])
    map.get(t.group).push(t)
  }
  return [...map.entries()].map(([label, items]) => ({ label, items }))
})

const tab = ref(tabs.some((t) => t.key === props.initialTab) ? props.initialTab : 'overview')
const me = ref(null)
const summary = ref(null)
const loading = ref(true)
const error = ref('')

const initials = computed(() => {
  const words = String(me.value?.store?.name || 'Shop').trim().split(/\s+/).filter(Boolean)
  if (!words.length) return 'SH'
  return (words.length === 1 ? words[0].slice(0, 2) : words[0][0] + words[1][0]).toUpperCase()
})

async function loadMe() {
  loading.value = true
  error.value = ''
  try {
    const res = await storeApi.me()
    me.value = res.data
  } catch (err) {
    error.value = err?.message || 'Please try again.'
  } finally {
    loading.value = false
  }
}

function go(key) {
  tab.value = key
  window.scrollTo({ top: 0, behavior: 'instant' })
}

watch(() => props.initialTab, (v) => {
  if (v && tabs.some((t) => t.key === v)) tab.value = v
})

onMounted(loadMe)
</script>

<template>
  <div class="min-h-screen bg-[#f6f8fc] pb-16">
    <header class="sticky top-0 z-30 border-b border-line bg-white/95 backdrop-blur-sm">
      <div class="mx-auto flex h-16 max-w-6xl items-center justify-between gap-3 px-4 sm:px-6">
        <a href="#/" aria-label="RenceData home"><Logo /></a>
        <div class="flex items-center gap-2">
          <a v-if="me?.store" :href="`#/s/${me.store.slug}`" class="btn btn-primary px-3 py-2 text-xs sm:px-4 sm:text-sm">
            <PhArrowSquareOut :size="16" /> <span class="hidden sm:inline">View my shop</span><span class="sm:hidden">Shop</span>
          </a>
          <button class="btn btn-ghost px-3 py-2 sm:px-4" @click="storeLogout">
            <PhSignOut :size="16" /> <span class="hidden sm:inline">Sign out</span>
          </button>
        </div>
      </div>
    </header>

    <LoadError v-if="error" class="mx-auto mt-6 max-w-6xl px-4" :message="error" @retry="loadMe" />

    <div v-else-if="loading" class="mx-auto mt-6 max-w-6xl space-y-4 px-4">
      <div class="h-24 animate-pulse rounded-3xl border border-line bg-white"></div>
      <div class="h-64 animate-pulse rounded-3xl border border-line bg-white"></div>
    </div>

    <template v-else-if="me">
      <div class="mx-auto max-w-6xl px-4 sm:px-6">
        <!-- Store header -->
        <div class="mt-5 flex flex-wrap items-center justify-between gap-4 rounded-3xl border border-line bg-white p-4 shadow-[0_18px_40px_-32px_rgba(10,18,53,0.45)] sm:p-5">
          <div class="flex min-w-0 items-center gap-3.5">
            <span class="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-gradient-to-br from-brand-600 to-brand-800 font-display text-lg font-extrabold tracking-tight text-white shadow-[0_12px_22px_-14px_rgba(18,57,214,0.85)]">{{ initials }}</span>
            <div class="min-w-0">
              <p class="text-[10px] font-bold uppercase tracking-[0.16em] text-brand-600">Seller dashboard</p>
              <h1 class="truncate font-display text-xl font-extrabold text-ink-900 sm:text-2xl">{{ me.store.name }}</h1>
              <p class="mt-0.5 flex flex-wrap items-center gap-1.5 text-xs text-ink-500">
                <span>#/s/{{ me.store.slug }}</span>
                <span class="inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-bold" :class="me.store.is_closed ? 'bg-amber-50 text-amber-700' : 'bg-emerald-50 text-emerald-700'">
                  <span class="h-1.5 w-1.5 rounded-full" :class="me.store.is_closed ? 'bg-amber-500' : 'bg-emerald-500'"></span>
                  {{ me.store.is_closed ? 'Closed' : 'Open' }}
                </span>
              </p>
            </div>
          </div>
          <div class="rounded-2xl border border-line bg-[#f8faff] px-4 py-2.5 text-right">
            <p class="text-[10px] font-bold uppercase tracking-wide text-ink-500">Wallet</p>
            <p class="font-display text-lg font-extrabold text-ink-900">{{ money((me.wallet?.balance_minor || 0) / 100) }}</p>
          </div>
        </div>

        <!-- Mobile navigation -->
        <nav class="mt-4 grid grid-cols-3 gap-1.5 rounded-2xl border border-line bg-white p-1.5 shadow-sm sm:grid-cols-6 lg:hidden">
          <button
            v-for="t in tabs"
            :key="t.key"
            class="flex flex-col items-center justify-center gap-1 rounded-xl px-2 py-2 text-[11px] font-semibold transition-colors"
            :class="tab === t.key ? 'bg-brand-600 text-white shadow-[0_10px_18px_-12px_rgba(18,57,214,0.85)]' : 'text-ink-600 hover:bg-brand-50 hover:text-brand-700'"
            @click="go(t.key)"
          >
            <component :is="t.icon" :size="17" :weight="tab === t.key ? 'fill' : 'regular'" />
            {{ t.label }}
          </button>
        </nav>

        <div class="mt-4 flex gap-5">
          <!-- Desktop navigation -->
          <aside class="hidden w-56 shrink-0 lg:block">
            <nav class="sticky top-24 rounded-3xl border border-line bg-white p-3 shadow-[0_18px_40px_-32px_rgba(10,18,53,0.45)]">
              <div v-for="(group, gi) in groups" :key="group.label" :class="gi ? 'mt-4' : ''">
                <p class="px-3 text-[10px] font-bold uppercase tracking-[0.16em] text-ink-400">{{ group.label }}</p>
                <div class="mt-1.5 space-y-1">
                  <button
                    v-for="t in group.items"
                    :key="t.key"
                    class="flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-left text-sm font-semibold transition-colors"
                    :class="tab === t.key ? 'bg-brand-600 text-white shadow-[0_12px_22px_-14px_rgba(18,57,214,0.85)]' : 'text-ink-700 hover:bg-brand-50 hover:text-brand-700'"
                    @click="go(t.key)"
                  >
                    <component :is="t.icon" :size="17" :weight="tab === t.key ? 'fill' : 'regular'" />
                    {{ t.label }}
                  </button>
                </div>
              </div>
            </nav>
          </aside>

          <main class="min-w-0 flex-1">
            <OverviewPanel v-if="tab === 'overview'" :store="me.store" :wallet="me.wallet" :summary="summary" @go="go" />
            <PricingPanel v-else-if="tab === 'pricing'" />
            <OrdersPanel v-else-if="tab === 'orders'" />
            <EarningsPanel v-else-if="tab === 'earnings'" @summary="summary = $event" />
            <WithdrawalsPanel
              v-else-if="tab === 'withdrawals'"
              :wallet="me.wallet"
              :policy="me.withdrawal_policy"
              @updated="loadMe"
              @go="go"
            />
            <ProfilePanel v-else-if="tab === 'profile'" :store="me.store" @updated="loadMe" />
          </main>
        </div>
      </div>
    </template>
  </div>
</template>
