<script setup>
import { ref, computed, onMounted, watch } from 'vue'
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

const adminInitials = computed(() => {
  const words = String(admin.value?.name || 'Admin').trim().split(/\s+/).filter(Boolean)
  if (!words.length) return 'AD'
  return (words.length === 1 ? words[0].slice(0, 2) : words[0][0] + words[1][0]).toUpperCase()
})

const activeTab = computed(() => tabs.find((t) => t.key === tab.value) || tabs[0])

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
  <div class="min-h-screen bg-[#f6f8fc] pb-16">
    <header class="sticky top-0 z-30 border-b border-line bg-white/95 backdrop-blur-sm">
      <div class="mx-auto flex h-16 max-w-7xl items-center justify-between gap-3 px-4 sm:px-6">
        <div class="flex items-center gap-3">
          <a href="#/" aria-label="RenceData home"><Logo /></a>
          <span class="hidden rounded-full border border-brand-100 bg-brand-50 px-2.5 py-1 text-[11px] font-semibold text-brand-700 sm:inline-flex">Admin console</span>
        </div>
        <div class="flex items-center gap-2">
          <span class="hidden items-center gap-2 rounded-full border border-line bg-white px-2 py-1.5 pr-3 text-xs font-semibold text-ink-700 sm:inline-flex">
            <span class="grid h-7 w-7 place-items-center rounded-full bg-gradient-to-br from-brand-600 to-brand-800 text-[10px] font-extrabold text-white">{{ adminInitials }}</span>
            {{ admin?.name || 'Admin' }}
          </span>
          <button class="btn btn-ghost bg-white px-3.5 py-2" @click="logout">
            <PhSignOut :size="16" /> <span class="hidden sm:inline">Sign out</span>
          </button>
          <button
            class="grid h-10 w-10 place-items-center rounded-xl border border-transparent transition-all duration-200 active:scale-95 lg:hidden"
            :class="navOpen ? 'bg-accent-400 text-brand-950 shadow-[0_8px_18px_-8px_rgba(217,169,0,0.8)]' : 'bg-gradient-to-br from-brand-600 to-brand-800 text-white shadow-[0_8px_18px_-8px_rgba(18,57,214,0.9)]'"
            aria-label="Menu"
            :aria-expanded="navOpen"
            @click="navOpen = !navOpen"
          >
            <PhX v-if="navOpen" :size="18" weight="bold" /><PhList v-else :size="19" weight="bold" />
          </button>
        </div>
      </div>
    </header>

    <div class="mx-auto mt-5 flex max-w-7xl gap-6 px-4 sm:px-6">
      <!-- Sidebar -->
      <aside class="hidden w-60 shrink-0 lg:block">
        <nav class="sticky top-24 overflow-hidden rounded-3xl border border-line bg-white shadow-[0_18px_40px_-32px_rgba(10,18,53,0.45)]">
          <div class="flex items-center gap-3 border-b border-line/70 bg-gradient-to-r from-brand-50/80 to-white p-4">
            <span class="grid h-10 w-10 shrink-0 place-items-center rounded-2xl bg-gradient-to-br from-brand-600 to-brand-800 text-xs font-extrabold text-white shadow-[0_10px_20px_-14px_rgba(18,57,214,0.85)]">{{ adminInitials }}</span>
            <div class="min-w-0">
              <p class="truncate font-display text-sm font-extrabold text-ink-900">{{ admin?.name || 'Administrator' }}</p>
              <p class="text-[10px] font-semibold uppercase tracking-wide text-ink-400">{{ activeTab.label }}</p>
            </div>
          </div>
          <div class="p-3">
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
          </div>
          <a href="#/" class="mx-3 mb-3 flex items-center justify-center gap-1.5 rounded-xl border border-line bg-[#f8faff] px-3 py-2 text-xs font-semibold text-ink-600 transition-colors hover:border-brand-200 hover:text-brand-700">
            View storefront
          </a>
        </nav>
      </aside>

      <!-- Mobile nav -->
      <div v-if="navOpen" class="fixed inset-x-4 top-20 z-40 max-h-[75vh] overflow-y-auto rounded-2xl border border-line bg-white p-3 shadow-2xl lg:hidden">
        <div v-for="(group, gi) in tabGroups" :key="group.label" :class="gi ? 'mt-3' : ''">
          <p class="px-2.5 text-[10px] font-bold uppercase tracking-[0.16em] text-ink-400">{{ group.label }}</p>
          <div class="mt-1 grid grid-cols-2 gap-1">
            <button
              v-for="t in group.items"
              :key="t.key"
              class="flex items-center gap-2 rounded-xl px-2.5 py-2.5 text-left text-xs font-semibold transition-colors"
              :class="tab === t.key ? 'bg-brand-600 text-white shadow-[0_10px_18px_-12px_rgba(18,57,214,0.85)]' : 'text-ink-700 hover:bg-brand-50 hover:text-brand-700'"
              @click="go(t.key)"
            >
              <component :is="t.icon" :size="16" />
              {{ t.label }}
            </button>
          </div>
        </div>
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
