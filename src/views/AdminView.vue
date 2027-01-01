<script setup>
import { ref, onMounted, watch } from 'vue'
import { PhSquaresFour, PhTag, PhShoppingBag, PhArrowUUpLeft, PhStorefront, PhHandCoins, PhMegaphone, PhBank, PhGear, PhSignOut, PhShieldCheck, PhList, PhX } from '@phosphor-icons/vue'
import Logo from '../components/Logo.vue'
import OverviewPanel from '../components/admin/OverviewPanel.vue'
import PackagesPanel from '../components/admin/PackagesPanel.vue'
import OrdersPanel from '../components/admin/OrdersPanel.vue'
import RefundsPanel from '../components/admin/RefundsPanel.vue'
import StoresPanel from '../components/admin/StoresPanel.vue'
import AgentPricingPanel from '../components/admin/AgentPricingPanel.vue'
import NotificationsPanel from '../components/admin/NotificationsPanel.vue'
import WithdrawalsPanel from '../components/admin/WithdrawalsPanel.vue'
import SettingsPanel from '../components/admin/SettingsPanel.vue'
import { adminApi, getAdmin, clearAuth, TOKEN_KEY, ADMIN_KEY } from '../services/api'

const props = defineProps({
  initialTab: { type: String, default: '' },
  initialSection: { type: String, default: '' },
})
const emit = defineEmits(['logout'])

const tabs = [
  { key: 'overview', label: 'Overview', icon: PhSquaresFour },
  { key: 'packages', label: 'Packages', icon: PhTag },
  { key: 'orders', label: 'Orders', icon: PhShoppingBag },
  { key: 'refunds', label: 'Refunds', icon: PhArrowUUpLeft },
  { key: 'stores', label: 'Stores', icon: PhStorefront },
  { key: 'agent-pricing', label: 'Agent pricing', icon: PhHandCoins },
  { key: 'notifications', label: 'Notifications', icon: PhMegaphone },
  { key: 'withdrawals', label: 'Withdrawals', icon: PhBank },
  { key: 'settings', label: 'Settings', icon: PhGear },
]

const tabGroups = [
  { label: 'Overview', keys: ['overview'] },
  { label: 'Sales', keys: ['orders', 'refunds', 'withdrawals'] },
  { label: 'Catalog', keys: ['packages', 'agent-pricing'] },
  { label: 'Stores', keys: ['stores'] },
  { label: 'System', keys: ['notifications', 'settings'] },
].map((g) => ({ label: g.label, items: g.keys.map((k) => tabs.find((t) => t.key === k)).filter(Boolean) }))

const validKeys = tabs.map((t) => t.key)
const initial = props.initialTab || props.initialSection
const tab = ref(validKeys.includes(initial) ? initial : 'overview')
const admin = ref(getAdmin())
const navOpen = ref(false)

function go(key) {
  tab.value = key
  navOpen.value = false
  window.location.hash = `#/admin?tab=${key}`
  window.scrollTo({ top: 0, behavior: 'instant' })
}

function logout() {
  clearAuth(TOKEN_KEY, ADMIN_KEY)
  emit('logout')
}

watch(() => props.initialTab, (v) => {
  if (v && validKeys.includes(v)) tab.value = v
})

onMounted(async () => {
  try {
    const res = await adminApi.me()
    admin.value = res.data
  } catch {
    // api wrapper redirects on 401
  }
})
</script>

<template>
  <div class="min-h-screen bg-white pb-12">
    <header class="sticky top-0 z-30 border-b border-line bg-white/95 backdrop-blur-sm">
      <div class="mx-auto flex h-16 max-w-6xl items-center justify-between gap-3 px-4 sm:px-6">
        <div class="flex items-center gap-3">
          <a href="#/" aria-label="RenceData home"><Logo /></a>
          <span class="hidden rounded-full bg-brand-50 px-2.5 py-1 text-[11px] font-semibold text-brand-700 sm:inline-flex">Admin console</span>
        </div>
        <div class="flex items-center gap-2">
          <span class="hidden items-center gap-1.5 rounded-full border border-line px-3 py-1.5 text-xs font-semibold text-ink-700 sm:inline-flex">
            <PhShieldCheck :size="15" class="text-brand-600" /> {{ admin?.name || 'Admin' }}
          </span>
          <button class="btn btn-ghost px-4 py-2" @click="logout">
            <PhSignOut :size="16" /> <span class="hidden sm:inline">Sign out</span>
          </button>
          <button class="grid h-10 w-10 place-items-center rounded-xl border border-line text-ink-700 lg:hidden" aria-label="Menu" @click="navOpen = !navOpen">
            <PhX v-if="navOpen" :size="18" /><PhList v-else :size="18" />
          </button>
        </div>
      </div>
    </header>

    <div class="mx-auto mt-6 flex max-w-6xl gap-6 px-4 sm:px-6">
      <!-- Sidebar -->
      <aside class="hidden w-52 shrink-0 lg:block">
        <nav class="sticky top-24 rounded-2xl border border-line bg-white p-3 shadow-[0_18px_40px_-32px_rgba(10,18,53,0.4)]">
          <div v-for="(group, gi) in tabGroups" :key="group.label" :class="gi ? 'mt-3' : ''">
            <p class="px-3 text-[10px] font-bold uppercase tracking-[0.16em] text-ink-400">{{ group.label }}</p>
            <div class="mt-1 space-y-0.5">
              <button
                v-for="t in group.items"
                :key="t.key"
                class="flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-left text-sm font-medium transition-colors"
                :class="tab === t.key ? 'bg-brand-600 text-white shadow-[0_12px_22px_-14px_rgba(18,57,214,0.85)]' : 'text-ink-700 hover:bg-brand-50 hover:text-brand-700'"
                @click="go(t.key)"
              >
                <component :is="t.icon" :size="18" :weight="tab === t.key ? 'fill' : 'regular'" />
                {{ t.label }}
              </button>
            </div>
          </div>
        </nav>
      </aside>

      <!-- Mobile nav -->
      <div v-if="navOpen" class="fixed inset-x-4 top-20 z-40 rounded-2xl glass-strong p-2 lg:hidden">
        <button
          v-for="t in tabs"
          :key="t.key"
          class="flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-left text-sm font-medium"
          :class="tab === t.key ? 'bg-brand-50 text-brand-700' : 'text-ink-700'"
          @click="go(t.key)"
        >
          <component :is="t.icon" :size="18" />
          {{ t.label }}
        </button>
      </div>

      <main class="min-w-0 flex-1">
        <OverviewPanel v-if="tab === 'overview'" @go="go" />
        <PackagesPanel v-else-if="tab === 'packages'" />
        <OrdersPanel v-else-if="tab === 'orders'" />
        <RefundsPanel v-else-if="tab === 'refunds'" />
        <StoresPanel v-else-if="tab === 'stores'" />
        <AgentPricingPanel v-else-if="tab === 'agent-pricing'" />
        <NotificationsPanel v-else-if="tab === 'notifications'" />
        <WithdrawalsPanel v-else-if="tab === 'withdrawals'" />
        <SettingsPanel v-else-if="tab === 'settings'" />
      </main>
    </div>
  </div>
</template>
