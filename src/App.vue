<script setup>
import { ref, computed, onMounted, onUnmounted } from 'vue'
import HomeView from './views/HomeView.vue'
import NetworkView from './views/NetworkView.vue'
import TrackOrderView from './views/TrackOrderView.vue'
import StorefrontView from './views/StorefrontView.vue'
import StoreGuideView from './views/StoreGuideView.vue'
import StoreLogin from './views/StoreLogin.vue'
import StoreView from './views/StoreView.vue'
import AdminLogin from './views/AdminLogin.vue'
import AdminView from './views/AdminView.vue'
import ClosedView from './views/ClosedView.vue'
import ToastHost from './components/ToastHost.vue'
import WhatsAppFloat from './components/WhatsAppFloat.vue'
import { isAuthenticated, adminApi, getToken, TOKEN_KEY } from './services/api'
import { storeIsAuthenticated } from './services/storeApi'
import { siteClosed, refreshSiteStatus, setSiteClosed } from './services/siteStatus'
import { applyRouteSeo } from './seo'

const hash = ref(window.location.hash || '#/')
const adminAuthed = ref(isAuthenticated(TOKEN_KEY))
const storeAuthed = ref(false)
const ready = ref(false)
let statusTimer = null

const parseQuery = (h) => new URLSearchParams((h || '').split('?')[1] || '')
const query = computed(() => parseQuery(hash.value))

const isHome = computed(() => hash.value === '#/' || hash.value === '#/home' || hash.value === '#')
const networkMatch = computed(() => hash.value.match(/^#\/n\/([^/?#]+)/))
const isNetwork = computed(() => !!networkMatch.value)
const networkCode = computed(() => networkMatch.value?.[1] || '')
const isTrack = computed(() => hash.value.startsWith('#/track'))
const isGuide = computed(() => hash.value.startsWith('#/store-guide'))
const storefrontMatch = computed(() => hash.value.match(/^#\/s\/([^/?#]+)(?:\/([^/?#]+))?/))
const isStorefront = computed(() => !!storefrontMatch.value)
const storefrontSlug = computed(() => storefrontMatch.value?.[1] || '')
const storefrontNetwork = computed(() => storefrontMatch.value?.[2] || '')
const isAdminHub = computed(() => hash.value.startsWith('#/admin'))
const isStoresHub = computed(() => hash.value.startsWith('#/stores'))

const isPublicPage = computed(() => isHome.value || isNetwork.value || isStorefront.value || isGuide.value)
const showFloatingWhatsApp = computed(() => !isStorefront.value && !isAdminHub.value && !isStoresHub.value)
const showClosed = computed(() => siteClosed.value && isPublicPage.value)

const knownHash = computed(
  () => isHome.value || isNetwork.value || isTrack.value || isGuide.value || isStorefront.value || isAdminHub.value || isStoresHub.value,
)

async function syncSession() {
  if (isAdminHub.value && adminAuthed.value) {
    try {
      await adminApi.me()
    } catch {
      adminAuthed.value = false
    }
  }
  if (isStoresHub.value && !storeAuthed.value) {
    storeAuthed.value = await storeIsAuthenticated()
  }
}

async function onHash() {
  hash.value = window.location.hash || '#/'
  applyRouteSeo(hash.value)
  window.scrollTo({ top: 0, behavior: 'instant' })
  await syncSession()
}

async function refreshStatus() {
  const closed = await refreshSiteStatus()
  setSiteClosed(closed)
}

onMounted(async () => {
  applyRouteSeo(window.location.hash || '#/')
  window.addEventListener('hashchange', onHash)
  await refreshStatus()
  await syncSession()
  ready.value = true
  statusTimer = setInterval(refreshStatus, 60000)
})

onUnmounted(() => {
  window.removeEventListener('hashchange', onHash)
  if (statusTimer) clearInterval(statusTimer)
})

const onAdminAuthenticated = () => {
  adminAuthed.value = true
}
const onAdminLogout = () => {
  adminAuthed.value = false
  window.location.hash = '#/admin'
}
const onStoreAuthenticated = () => {
  storeAuthed.value = true
}
</script>

<template>
  <ToastHost />
  <WhatsAppFloat v-if="showFloatingWhatsApp" />

  <div v-if="!ready" class="flex min-h-screen items-center justify-center text-xs font-semibold uppercase tracking-widest text-ink-500">
    Loading…
  </div>

  <template v-else>
    <ClosedView v-if="showClosed" />
    <HomeView v-else-if="isHome || !knownHash" />
    <NetworkView v-else-if="isNetwork" :network-code="networkCode" />
    <TrackOrderView v-else-if="isTrack" />
    <StoreGuideView v-else-if="isGuide" />
    <StorefrontView v-else-if="isStorefront" :slug="storefrontSlug" :network-code="storefrontNetwork" />
    <template v-else-if="isAdminHub">
      <AdminView
        v-if="adminAuthed"
        :initial-tab="query.get('tab') || ''"
        :initial-section="query.get('section') || ''"
        @logout="onAdminLogout"
      />
      <AdminLogin v-else @authenticated="onAdminAuthenticated" />
    </template>
    <template v-else-if="isStoresHub">
      <StoreView v-if="storeAuthed" :initial-tab="query.get('tab') || ''" />
      <StoreLogin v-else @authenticated="onStoreAuthenticated" />
    </template>
    <HomeView v-else />
  </template>
</template>
