<script setup>
import { ref, computed, watch, onUnmounted, nextTick } from 'vue'
import { PhX, PhDeviceMobile, PhShieldCheck, PhCircleNotch, PhCheckCircle, PhWarningCircle, PhClock } from '@phosphor-icons/vue'
import NetworkLogo from './NetworkLogo.vue'
import { api } from '../services/api'
import { storefrontApi } from '../services/storeApi'
import { openPaystack } from '../services/payment'
import { toastErr } from '../services/toast'
import { money, statusLabel } from '../utils/format'
import { chargeTotal, feeAmount, feePercent } from '../utils/fee'
import { formatPhoneInput, validatePhoneForNetwork, phoneNetworkLabel, sampleForNetwork } from '../utils/phone'
import { networkStyle } from '../site'

const props = defineProps({
  open: { type: Boolean, default: false },
  pkg: { type: Object, default: null },
  storeSlug: { type: String, default: '' },
  shopName: { type: String, default: 'RenceData' },
})
const emit = defineEmits(['close'])

const phone = ref('')
const phase = ref('form') // form | paying | verifying | done
const error = ref('')
const order = ref(null)
const pollTimer = ref(null)

const style = computed(() => networkStyle(props.pkg?.network_code))
const subtotal = computed(() => Number(props.pkg?.sell_price || 0))
const fee = computed(() => feeAmount(subtotal.value))
const total = computed(() => chargeTotal(subtotal.value))
const feeRate = computed(() => feePercent())
const trackHref = computed(() => {
  const ref = order.value?.reference
  if (!ref) return props.storeSlug ? `#/s/${props.storeSlug}/track` : '#/track'
  return props.storeSlug
    ? `#/s/${props.storeSlug}/track?ref=${encodeURIComponent(ref)}`
    : `#/track?ref=${encodeURIComponent(ref)}`
})

const networkCode = computed(() => props.pkg?.network_code || '')
const networkName = computed(() => phoneNetworkLabel(networkCode.value))
const phonePlaceholder = computed(() => sampleForNetwork(networkCode.value))
const phoneCheck = computed(() => {
  const value = String(phone.value || '')
  if (!value) {
    return { tone: 'hint', message: `Enter a 10-digit ${networkName.value} number, e.g. ${phonePlaceholder.value}.` }
  }
  if (value.length < 10) {
    return { tone: 'hint', message: `${value.length} of 10 digits.` }
  }
  const check = validatePhoneForNetwork(value, networkCode.value)
  return { tone: check.ok ? 'ok' : 'err', message: check.message }
})

watch(
  () => props.open,
  (isOpen) => {
    if (isOpen) {
      phase.value = 'form'
      error.value = ''
      order.value = null
      stopPolling()
      nextTick(() => document.getElementById('rd-phone-input')?.focus())
    } else {
      stopPolling()
    }
  },
)

onUnmounted(stopPolling)

function stopPolling() {
  if (pollTimer.value) {
    clearInterval(pollTimer.value)
    pollTimer.value = null
  }
}

async function startPayment() {
  error.value = ''
  const check = validatePhoneForNetwork(phone.value, networkCode.value)
  if (!check.ok) {
    error.value = check.message
    return
  }
  const normalized = check.phone

  phase.value = 'paying'
  try {
    const created = props.storeSlug
      ? await storefrontApi.createOrder(props.storeSlug, props.pkg.id, normalized)
      : await api.createOrder(props.pkg.id, normalized)
    order.value = created.data

    const init = await api.initPayment(order.value.reference)
    const accessCode = init.data?.access_code || ''

    // Local Paystack mock mode: skip the popup and verify the order directly.
    if (accessCode.startsWith('mock_')) {
      phase.value = 'verifying'
      await pollOrder(order.value.reference)
      return
    }

    await openPaystack({ accessCode })
    phase.value = 'verifying'
    await pollOrder(order.value.reference)
  } catch (err) {
    const msg = err?.message || 'Payment could not start. Please try again.'
    if (msg === 'Payment cancelled') {
      phase.value = 'form'
      error.value = 'Payment was cancelled. Your order is saved — you can try again.'
      return
    }
    phase.value = 'form'
    error.value = msg
    toastErr(msg)
    if (/no longer available|not available|not found/i.test(msg)) {
      window.dispatchEvent(new Event('catalog:refresh'))
    }
  }
}

async function pollOrder(reference, maxTries = 40) {
  stopPolling()
  let tries = 0
  const tick = async () => {
    tries++
    try {
      const res = await api.getOrder(reference)
      order.value = res.data
      // As soon as payment is verified (PAID, or already moving through the
      // worker), stop waiting and show the success message. The worker submits
      // and polls the provider in the background.
      if (res.data.status !== 'PENDING_PAYMENT') {
        stopPolling()
        phase.value = 'done'
      } else if (tries >= maxTries) {
        stopPolling()
        phase.value = 'done'
      }
    } catch {
      // Keep polling a few times on a transient network error.
      if (tries >= maxTries) {
        stopPolling()
        phase.value = 'done'
      }
    }
  }
  await tick()
  if (phase.value === 'verifying') {
    pollTimer.value = setInterval(tick, 2500)
  }
}

const statusCopy = computed(() => {
  const s = order.value?.status
  if (s === 'SUCCESS') return { icon: PhCheckCircle, tone: 'text-emerald-600', title: 'Delivered!', body: 'Your data bundle is on its way to your phone.' }
  if (s === 'FAILED' || s === 'SUPERVISED' || s === 'EXPIRED')
    return { icon: PhWarningCircle, tone: 'text-amber-600', title: 'We are checking this order', body: 'Our team will review this order and refund you if it could not be delivered.' }
  if (s === 'PAID' || s === 'SUBMITTED') return { icon: PhCheckCircle, tone: 'text-emerald-600', title: 'Payment successful', body: 'Your order is being processed. Your data bundle will be delivered shortly.' }
  if (s === 'REFUNDED') return { icon: PhCheckCircle, tone: 'text-violet-600', title: 'Refunded', body: 'Your payment has been refunded.' }
  if (s === 'PENDING_PAYMENT') return { icon: PhWarningCircle, tone: 'text-rose-600', title: 'Payment not completed', body: 'We did not receive the payment. You can close this and try again.' }
  return { icon: PhClock, tone: 'text-brand-600', title: 'Processing your order', body: 'This usually takes a few seconds. Keep this window open.' }
})
</script>

<template>
  <Teleport to="body">
    <Transition name="modal">
      <div v-if="open && pkg" class="fixed inset-0 z-50 flex items-end justify-center bg-ink-900/45 p-0 backdrop-blur-sm sm:items-center sm:p-4" @click.self="phase !== 'paying' && $emit('close')">
        <div class="glass-strong w-full max-w-md rounded-t-3xl p-5 sm:rounded-3xl">
          <div class="flex items-start justify-between gap-3">
            <div>
              <p class="text-xs font-semibold text-ink-500">{{ shopName }}</p>
              <h3 class="font-display text-xl font-extrabold text-ink-900">Buy data</h3>
            </div>
            <button class="grid h-9 w-9 place-items-center rounded-xl bg-white/80 text-ink-500 hover:text-ink-900 disabled:opacity-40" :disabled="phase === 'paying'" aria-label="Close" @click="$emit('close')">
              <PhX class="h-4.5 w-4.5" />
            </button>
          </div>

          <div class="mt-4 flex items-center gap-3 rounded-2xl border border-line bg-white p-3.5">
            <NetworkLogo :code="pkg.network_code" size="md" />
            <div class="min-w-0 flex-1">
              <p class="truncate font-display font-bold text-ink-900">{{ pkg.name }}</p>
              <p class="text-xs text-ink-500">{{ style.name }} data bundle</p>
            </div>
            <p class="font-display text-lg font-extrabold text-ink-900">{{ money(pkg.sell_price) }}</p>
          </div>

          <div v-if="fee > 0" class="mt-2 rounded-2xl border border-line bg-brand-50/50 px-3.5 py-2.5 text-xs">
            <div class="flex justify-between text-ink-600"><span>Bundle</span><span>{{ money(subtotal) }}</span></div>
            <div class="mt-1 flex justify-between text-ink-600"><span>Paystack fee ({{ feeRate }}%)</span><span>{{ money(fee) }}</span></div>
            <div class="mt-1.5 flex justify-between border-t border-line pt-1.5 font-bold text-ink-900"><span>Total to pay</span><span>{{ money(total) }}</span></div>
          </div>

          <!-- Form -->
          <form v-if="phase === 'form'" class="mt-4 space-y-3" @submit.prevent="startPayment">
            <div>
              <label class="label" for="rd-phone-input">Phone number to top up</label>
              <div class="relative">
                <PhDeviceMobile class="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-300" />
                <input
                  id="rd-phone-input"
                  v-model="phone"
                  type="tel"
                  inputmode="tel"
                  autocomplete="tel"
                  maxlength="10"
                  :placeholder="phonePlaceholder"
                  class="input pl-9"
                  :aria-invalid="phoneCheck.tone === 'err'"
                  @input="phone = formatPhoneInput($event.target.value)"
                />
              </div>
              <p
                class="mt-1 text-[11px]"
                :class="phoneCheck.tone === 'err' ? 'font-medium text-rose-600' : phoneCheck.tone === 'ok' ? 'font-medium text-emerald-600' : 'text-ink-500'"
              >{{ phoneCheck.message }}</p>
            </div>

            <p v-if="error" class="flex items-start gap-1.5 rounded-xl bg-rose-50 px-3 py-2 text-xs font-medium text-rose-700">
              <PhWarningCircle class="mt-0.5 h-3.5 w-3.5 shrink-0" /> {{ error }}
            </p>

            <button type="submit" class="btn btn-primary w-full py-3">
              <PhShieldCheck class="h-4 w-4" />
              Pay {{ money(total) }} with Paystack
            </button>
            <p class="text-center text-[11px] text-ink-500">Mobile money, card or bank transfer. Secure payment.</p>
          </form>

          <!-- Paying / verifying -->
          <div v-else-if="phase !== 'done'" class="mt-5 flex flex-col items-center gap-3 py-6 text-center">
            <PhCircleNotch class="h-9 w-9 animate-spin text-brand-600" />
            <p class="font-display font-bold text-ink-900">
              {{ phase === 'paying' ? 'Opening secure payment…' : 'Confirming your payment…' }}
            </p>
            <p class="text-xs text-ink-500">Do not close this window.</p>
          </div>

          <!-- Done -->
          <div v-else class="mt-5 flex flex-col items-center gap-2 py-4 text-center">
            <component :is="statusCopy.icon" class="h-11 w-11" :class="statusCopy.tone" />
            <p class="font-display text-lg font-extrabold text-ink-900">{{ statusCopy.title }}</p>
            <p class="max-w-xs text-xs leading-relaxed text-ink-500">{{ statusCopy.body }}</p>
            <div v-if="order" class="mt-2 w-full rounded-2xl border border-line bg-brand-50/60 p-3 text-left text-xs">
              <div class="flex justify-between"><span class="text-ink-500">Order</span><span class="font-semibold">{{ order.reference }}</span></div>
              <div class="mt-1 flex justify-between"><span class="text-ink-500">Status</span><span class="font-semibold">{{ statusLabel(order.status) }}</span></div>
              <div class="mt-1 flex justify-between"><span class="text-ink-500">Phone</span><span class="font-semibold">{{ order.customer_phone }}</span></div>
            </div>
            <div class="mt-2 flex w-full gap-2">
              <a v-if="order" :href="trackHref" class="btn btn-ghost flex-1" @click="$emit('close')">Track order</a>
              <button class="btn btn-primary flex-1" @click="$emit('close')">Done</button>
            </div>
          </div>
        </div>
      </div>
    </Transition>
  </Teleport>
</template>

<style scoped>
.modal-enter-active,
.modal-leave-active {
  transition: opacity 0.2s ease;
}
.modal-enter-active > div,
.modal-leave-active > div {
  transition: transform 0.2s ease;
}
.modal-enter-from,
.modal-leave-to {
  opacity: 0;
}
.modal-enter-from > div,
.modal-leave-to > div {
  transform: translateY(14px);
}
</style>
