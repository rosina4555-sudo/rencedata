<script setup>
import { ref, computed, onMounted, onUnmounted } from 'vue'
import { PhMagnifyingGlass, PhArrowLeft, PhCircleNotch, PhCheckCircle, PhWarningCircle, PhWifiHigh, PhClock, PhArrowsClockwise } from '@phosphor-icons/vue'
import SiteHeader from '../components/SiteHeader.vue'
import Pagination from '../components/Pagination.vue'
import StatusPill from '../components/StatusPill.vue'
import { api } from '../services/api'
import { money, formatDate } from '../utils/format'
import { networkStyle } from '../site'

const query = ref('')
const lastQuery = ref('')
const orders = ref([])
const page = ref(1)
const perPage = 5
const loading = ref(false)
const error = ref('')
let timer = null
const totalPages = computed(() => Math.max(1, Math.ceil(orders.value.length / perPage)))
const pagedOrders = computed(() => orders.value.slice((page.value - 1) * perPage, page.value * perPage))

function readQueryFromHash() {
  const q = (window.location.hash.split('?')[1] || '')
  const params = new URLSearchParams(q)
  return params.get('ref') || params.get('q') || params.get('phone') || ''
}

async function lookup(value = null, silent = false) {
  const raw = (value ?? query.value).trim()
  if (!raw) {
    error.value = 'Enter your phone number or order reference.'
    return
  }
  lastQuery.value = raw
  if (!silent) {
    loading.value = true
    error.value = ''
  }
  try {
    const res = await api.lookupOrders(raw)
    orders.value = res.data || []
    if ((page.value - 1) * perPage >= orders.value.length) page.value = 1
    if (!silent && !orders.value.length) {
      error.value = 'No orders found for that phone number or reference.'
    }
    if (orders.value.some((o) => ['PENDING_PAYMENT', 'PAID', 'SUBMITTED'].includes(o.status))) startPolling()
    else stopPolling()
  } catch (err) {
    if (!silent) {
      orders.value = []
      error.value = err?.message || 'Could not look up orders. Please try again.'
      stopPolling()
    }
  } finally {
    if (!silent) loading.value = false
  }
}

function startPolling() {
  if (timer) return
  timer = setInterval(() => {
    if (lastQuery.value) lookup(lastQuery.value, true)
  }, 5000)
}
function stopPolling() {
  if (timer) clearInterval(timer)
  timer = null
}

onMounted(() => {
  const preset = readQueryFromHash()
  if (preset) {
    query.value = preset
    lookup(preset)
  }
})
function changePage(p) {
  page.value = p
  window.scrollTo({ top: 0, behavior: 'smooth' })
}

onUnmounted(stopPolling)
</script>

<template>
  <div>
    <SiteHeader />

    <main class="mx-auto max-w-2xl px-4 pb-14 sm:px-6">
      <a href="#/" class="mt-5 inline-flex items-center gap-1.5 text-xs font-bold text-ink-500 hover:text-brand-700">
        <PhArrowLeft class="h-4 w-4" /> Back to shop
      </a>

      <h1 class="mt-3 font-display text-3xl font-extrabold text-brand-950">Track your orders</h1>
      <p class="mt-1 text-sm text-ink-500">Enter your phone number or order reference to see your orders.</p>

      <form class="glass mt-5 flex gap-2 rounded-2xl p-2" @submit.prevent="lookup()">
        <div class="flex flex-1 items-center gap-2 px-2">
          <PhMagnifyingGlass class="h-4 w-4 shrink-0 text-ink-300" />
          <input
            v-model="query"
            class="w-full bg-transparent py-2 text-sm outline-none placeholder:text-ink-300"
            placeholder="Phone number or reference (e.g. 0245000000)"
            aria-label="Phone number or order reference"
          />
        </div>
        <button class="btn btn-primary" :disabled="loading">
          <PhCircleNotch v-if="loading" class="h-4 w-4 animate-spin" />
          Track
        </button>
      </form>

      <p v-if="error" class="mt-3 flex items-center gap-1.5 rounded-xl bg-rose-50 px-3 py-2 text-xs font-medium text-rose-700">
        <PhWarningCircle class="h-3.5 w-3.5 shrink-0" /> {{ error }}
      </p>

      <template v-if="orders.length">
        <div class="mt-5 flex items-center justify-between gap-2">
          <p class="text-xs font-semibold text-ink-500">{{ orders.length }} order{{ orders.length === 1 ? '' : 's' }} found</p>
          <button class="btn btn-ghost px-3 py-2 text-xs" :disabled="loading" @click="lookup(lastQuery)">
            <PhArrowsClockwise class="h-3.5 w-3.5" :class="{ 'animate-spin': loading }" /> Refresh
          </button>
        </div>

        <div class="mt-3 space-y-4">
          <div v-for="order in pagedOrders" :key="order.id" class="glass-strong overflow-hidden rounded-3xl">
            <div class="flex items-center justify-between gap-3 bg-gradient-to-r p-5" :class="[networkStyle(order.network_code).cap, networkStyle(order.network_code).text]">
              <div>
                <p class="text-xs font-bold uppercase opacity-75">Order</p>
                <p class="font-display text-xl font-extrabold">{{ order.reference }}</p>
              </div>
              <PhWifiHigh class="h-7 w-7 opacity-80" />
            </div>

            <div class="space-y-3 p-5">
              <div class="flex items-center justify-between">
                <span class="text-sm text-ink-500">Status</span>
                <StatusPill :status="order.status" />
              </div>
              <div class="flex items-center justify-between">
                <span class="text-sm text-ink-500">Bundle</span>
                <span class="text-sm font-semibold text-ink-900">{{ order.package_name }}</span>
              </div>
              <div class="flex items-center justify-between">
                <span class="text-sm text-ink-500">Phone</span>
                <span class="text-sm font-semibold text-ink-900">{{ order.customer_phone }}</span>
              </div>
              <div class="flex items-center justify-between">
                <span class="text-sm text-ink-500">Amount</span>
                <span class="text-sm font-semibold text-ink-900">{{ money(order.sell_amount) }}</span>
              </div>
              <div class="flex items-center justify-between">
                <span class="text-sm text-ink-500">Placed</span>
                <span class="text-sm font-semibold text-ink-900">{{ formatDate(order.created_at) }}</span>
              </div>

              <div class="mt-2 flex items-start gap-2 rounded-2xl bg-brand-50/70 p-3.5 text-xs leading-relaxed text-brand-900">
                <template v-if="order.status === 'SUCCESS'">
                  <PhCheckCircle class="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                  Delivered. Your bundle is active on your phone.
                </template>
                <template v-else-if="['FAILED', 'SUPERVISED', 'EXPIRED'].includes(order.status)">
                  <PhWarningCircle class="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
                  This order needs review. Our team will check it and refund you if it could not be delivered.
                </template>
                <template v-else-if="order.status === 'REFUNDED'">
                  <PhCheckCircle class="mt-0.5 h-4 w-4 shrink-0 text-violet-600" />
                  This order was refunded to your payment method.
                </template>
                <template v-else-if="order.status === 'PAID' || order.status === 'SUBMITTED'">
                  <PhClock class="mt-0.5 h-4 w-4 shrink-0 text-brand-600" />
                  Payment received. Your order is being processed — this page updates automatically.
                </template>
                <template v-else>
                  <PhClock class="mt-0.5 h-4 w-4 shrink-0 text-brand-600" />
                  Waiting for payment confirmation — this page updates automatically.
                </template>
              </div>
            </div>
          </div>
        </div>
        <div v-if="totalPages > 1" class="rounded-2xl border border-line bg-white px-4">
          <Pagination :page="page" :last-page="totalPages" :total="orders.length" @update:page="changePage" />
        </div>
      </template>
    </main>
  </div>
</template>
