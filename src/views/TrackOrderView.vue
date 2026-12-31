<script setup>
import { ref, onMounted, onUnmounted, computed } from 'vue'
import { PhMagnifyingGlass, PhArrowLeft, PhCircleNotch, PhCheckCircle, PhWarningCircle, PhWifiHigh, PhClock, PhArrowsClockwise } from '@phosphor-icons/vue'
import SiteHeader from '../components/SiteHeader.vue'
import StatusPill from '../components/StatusPill.vue'
import { api } from '../services/api'
import { money, formatDate } from '../utils/format'
import { networkStyle } from '../site'

const reference = ref('')
const order = ref(null)
const loading = ref(false)
const error = ref('')
let timer = null

const style = computed(() => networkStyle(order.value?.network_code))

function readRefFromHash() {
  const q = (window.location.hash.split('?')[1] || '')
  return new URLSearchParams(q).get('ref') || ''
}

async function lookup(ref = null) {
  const value = (ref ?? reference.value).trim().toUpperCase()
  if (!value) {
    error.value = 'Enter your order reference, for example RD-1A2B3C4D.'
    return
  }
  error.value = ''
  loading.value = true
  try {
    const res = await api.getOrder(value)
    order.value = res.data
    if (['PENDING_PAYMENT', 'PAID', 'SUBMITTED'].includes(res.data.status)) startPolling()
    else stopPolling()
  } catch (err) {
    order.value = null
    error.value = err?.status === 404 ? 'We could not find an order with that reference.' : err?.message || 'Please try again.'
    stopPolling()
  } finally {
    loading.value = false
  }
}

function startPolling() {
  stopPolling()
  timer = setInterval(() => {
    if (order.value?.reference) lookup(order.value.reference)
  }, 5000)
}
function stopPolling() {
  if (timer) clearInterval(timer)
  timer = null
}

onMounted(() => {
  const preset = readRefFromHash()
  if (preset) {
    reference.value = preset
    lookup(preset)
  }
})
onUnmounted(stopPolling)
</script>

<template>
  <div>
    <SiteHeader />

    <main class="mx-auto max-w-2xl px-4 pb-14 sm:px-6">
      <a href="#/" class="mt-5 inline-flex items-center gap-1.5 text-xs font-bold text-ink-500 hover:text-brand-700">
        <PhArrowLeft class="h-4 w-4" /> Back to shop
      </a>

      <h1 class="mt-3 font-display text-3xl font-extrabold text-brand-950">Track your order</h1>
      <p class="mt-1 text-sm text-ink-500">Enter the order reference you got after payment.</p>

      <form class="glass mt-5 flex gap-2 rounded-2xl p-2" @submit.prevent="lookup()">
        <div class="flex flex-1 items-center gap-2 px-2">
          <PhMagnifyingGlass class="h-4 w-4 text-ink-300" />
          <input v-model="reference" class="w-full bg-transparent py-2 text-sm uppercase outline-none placeholder:normal-case placeholder:text-ink-300" placeholder="RD-1A2B3C4D" />
        </div>
        <button class="btn btn-primary" :disabled="loading">
          <PhCircleNotch v-if="loading" class="h-4 w-4 animate-spin" />
          Track
        </button>
      </form>

      <p v-if="error" class="mt-3 flex items-center gap-1.5 rounded-xl bg-rose-50 px-3 py-2 text-xs font-medium text-rose-700">
        <PhWarningCircle class="h-3.5 w-3.5" /> {{ error }}
      </p>

      <div v-if="order" class="glass-strong mt-5 overflow-hidden rounded-3xl">
        <div class="flex items-center justify-between gap-3 bg-gradient-to-r p-5" :class="[style.cap, style.text]">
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
            <template v-else>
              <PhClock class="mt-0.5 h-4 w-4 shrink-0 text-brand-600" />
              This page updates by itself while the order is being processed.
            </template>
          </div>

          <button
            v-if="['PENDING_PAYMENT', 'PAID', 'SUBMITTED'].includes(order.status)"
            class="btn btn-ghost w-full"
            :disabled="loading"
            @click="lookup(order.reference)"
          >
            <PhArrowsClockwise class="h-4 w-4" :class="{ 'animate-spin': loading }" /> Refresh status
          </button>
        </div>
      </div>
    </main>
  </div>
</template>
