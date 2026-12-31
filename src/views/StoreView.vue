<script setup>
import { ref, onMounted, watch } from 'vue'
import { PhSquaresFour, PhTag, PhShoppingBag, PhWallet, PhBank, PhGear, PhSignOut, PhStorefront, PhArrowSquareOut } from '@phosphor-icons/vue'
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
  { key: 'overview', label: 'Overview', icon: PhSquaresFour },
  { key: 'pricing', label: 'Prices', icon: PhTag },
  { key: 'orders', label: 'Orders', icon: PhShoppingBag },
  { key: 'earnings', label: 'Earnings', icon: PhWallet },
  { key: 'withdrawals', label: 'Withdraw', icon: PhBank },
  { key: 'profile', label: 'Settings', icon: PhGear },
]

const tab = ref(tabs.some((t) => t.key === props.initialTab) ? props.initialTab : 'overview')
const me = ref(null)
const summary = ref(null)
const loading = ref(true)
const error = ref('')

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
  <div class="min-h-screen bg-white pb-12">
    <header class="sticky top-0 z-30 border-b border-line bg-white/95 backdrop-blur-sm">
      <div class="mx-auto flex h-16 max-w-5xl items-center justify-between gap-3 px-4 sm:px-6">
        <a href="#/" aria-label="RenceData home"><Logo /></a>
        <div class="flex items-center gap-2">
          <a v-if="me?.store" :href="`#/s/${me.store.slug}`" class="btn btn-primary px-3 py-2 text-xs sm:px-4 sm:text-sm">
            <PhArrowSquareOut :size="16" /> My shop
          </a>
          <button class="btn btn-ghost px-4 py-2" @click="storeLogout">
            <PhSignOut :size="16" /> <span class="hidden sm:inline">Sign out</span>
          </button>
        </div>
      </div>
    </header>

    <LoadError v-if="error" class="mx-auto mt-6 max-w-5xl px-4" :message="error" @retry="loadMe" />

    <div v-else-if="loading" class="mx-auto mt-6 max-w-5xl space-y-4 px-4">
      <div class="h-24 animate-pulse rounded-2xl border border-line bg-white"></div>
      <div class="h-64 animate-pulse rounded-2xl border border-line bg-white"></div>
    </div>

    <template v-else-if="me">
      <div class="mx-auto max-w-5xl px-4 sm:px-6">
        <div class="mt-6 flex flex-wrap items-end justify-between gap-3">
          <div class="flex items-center gap-3">
            <span class="grid h-12 w-12 place-items-center rounded-2xl bg-brand-50 text-brand-600">
              <PhStorefront :size="26" weight="duotone" />
            </span>
            <div>
              <span class="eyebrow">Seller console</span>
              <h1 class="font-display text-2xl font-extrabold text-ink-900">{{ me.store.name }}</h1>
              <p class="text-xs text-ink-500">#/s/{{ me.store.slug }}</p>
            </div>
          </div>
          <div class="rounded-2xl border border-line bg-white px-4 py-2.5 text-right">
            <p class="text-[11px] font-semibold uppercase tracking-wide text-ink-500">Wallet</p>
            <p class="font-display text-lg font-extrabold text-ink-900">{{ money((me.wallet?.balance_minor || 0) / 100) }}</p>
          </div>
        </div>

        <nav class="tab-strip mt-5">
          <button
            v-for="t in tabs"
            :key="t.key"
            class="tab-link"
            :class="{ 'tab-link-active': tab === t.key }"
            @click="go(t.key)"
          >
            <component :is="t.icon" :size="16" />
            {{ t.label }}
          </button>
        </nav>

        <div class="mt-6">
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
        </div>
      </div>
    </template>
  </div>
</template>
