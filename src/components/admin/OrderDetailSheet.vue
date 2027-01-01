<script setup>
import { ref, computed, watch } from 'vue'
import {
  PhX, PhArrowsClockwise, PhArrowCounterClockwise, PhArrowUUpLeft, PhCircleNotch,
  PhClock, PhStorefront, PhHouse, PhUser, PhPackage, PhCheckCircle, PhWarningCircle,
  PhHandCoins, PhCreditCard,
} from '@phosphor-icons/vue'
import StatusPill from '../StatusPill.vue'
import NetworkLogo from '../NetworkLogo.vue'
import { money, formatDate, statusLabel } from '../../utils/format'

const props = defineProps({
  order: { type: Object, default: null },
  busy: { type: String, default: '' },
})
const emit = defineEmits(['close', 'refresh', 'retry', 'refund', 'status'])

const reason = ref('')
const nextStatus = ref('')

watch(() => props.order?.id, () => {
  reason.value = ''
  nextStatus.value = ''
})

const canRefund = computed(() => props.order?.needs_review && !props.order?.refund)
const canRetry = computed(() => String(props.order?.provider_status || '').toUpperCase() === 'REFUNDED')
const statusOptions = ['SUCCESS', 'FAILED', 'SUPERVISED', 'EXPIRED', 'REFUNDED']

function actorLabel(actor) {
  const value = String(actor || 'system')
  if (value === 'paystack') return 'Paystack'
  if (value === 'customer') return 'Customer'
  if (value === 'worker') return 'Worker'
  if (value === 'system') return 'System (legacy)'
  if (value.startsWith('admin:')) {
    const id = value.split(':')[1]
    return id ? `Admin #${id}` : 'Admin'
  }
  if (value.startsWith('store:')) {
    const id = value.split(':')[1]
    return id ? `Store #${id}` : 'Store'
  }
  return value
}

function actorTone(actor) {
  const value = String(actor || 'system')
  if (value.startsWith('admin:')) return 'bg-violet-50 text-violet-700 ring-violet-100'
  if (value === 'paystack') return 'bg-emerald-50 text-emerald-700 ring-emerald-100'
  if (value === 'worker') return 'bg-sky-50 text-sky-700 ring-sky-100'
  if (value === 'system') return 'bg-amber-50 text-amber-700 ring-amber-100'
  if (value === 'customer') return 'bg-slate-100 text-slate-600 ring-slate-200'
  return 'bg-brand-50 text-brand-700 ring-brand-100'
}

function timelineDot(status) {
  const s = String(status || '').toUpperCase()
  if (s === 'SUCCESS') return 'bg-emerald-500'
  if (['FAILED', 'EXPIRED'].includes(s)) return 'bg-rose-500'
  if (s === 'SUPERVISED') return 'bg-amber-500'
  if (s === 'REFUNDED') return 'bg-violet-500'
  if (s === 'PAID') return 'bg-sky-500'
  if (s === 'SUBMITTED') return 'bg-indigo-500'
  return 'bg-brand-500'
}
</script>

<template>
  <Teleport to="body">
    <Transition name="sheet">
      <div v-if="order" class="fixed inset-0 z-50 flex justify-end bg-ink-900/45 backdrop-blur-sm" @click.self="emit('close')">
        <aside class="flex h-full w-full max-w-xl flex-col overflow-hidden rounded-l-[28px] bg-[#f6f8fc] shadow-2xl sm:rounded-l-3xl">
          <!-- Header -->
          <div class="relative overflow-hidden bg-gradient-to-br from-brand-950 via-brand-800 to-brand-600 p-5 text-white">
            <div class="pointer-events-none absolute -right-12 -top-16 h-44 w-44 rounded-full bg-accent-400/20 blur-3xl"></div>
            <div class="relative flex items-start justify-between gap-3">
              <div class="flex min-w-0 items-center gap-3">
                <span class="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-white/95 p-1.5 shadow-lg">
                  <NetworkLogo :code="order.network_code" size="md" rounded="rounded-xl" class="!h-full w-full" />
                </span>
                <div class="min-w-0">
                  <p class="text-[10px] font-bold uppercase tracking-[0.16em] text-accent-400">Order details</p>
                  <p class="truncate font-display text-xl font-extrabold">{{ order.reference }}</p>
                  <p class="mt-0.5 flex items-center gap-1.5 text-[11px] text-white/70">
                    <component :is="order.store_name ? PhStorefront : PhHouse" class="h-3.5 w-3.5" weight="fill" />
                    {{ order.store_name || 'Main store (retail)' }}
                  </p>
                </div>
              </div>
              <button class="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-white/15 transition-colors hover:bg-white/25" aria-label="Close order details" @click="emit('close')">
                <PhX class="h-4.5 w-4.5" />
              </button>
            </div>
            <div class="relative mt-4 flex flex-wrap items-center gap-2">
              <StatusPill :status="order.status" />
              <span class="rounded-full bg-white/10 px-2.5 py-1 text-[11px] font-bold ring-1 ring-white/10">{{ money(order.sell_amount) }}</span>
              <span v-if="order.provider_status" class="rounded-full bg-white/10 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wide text-white/75 ring-1 ring-white/10">Provider {{ order.provider_status }}</span>
            </div>
          </div>

          <div class="flex-1 space-y-4 overflow-y-auto p-4">
            <!-- Summary -->
            <section class="rounded-2xl border border-line bg-white p-4 shadow-[0_12px_30px_-26px_rgba(10,18,53,0.35)]">
              <div class="grid gap-3 sm:grid-cols-2">
                <div class="flex items-start gap-2.5">
                  <span class="grid h-8 w-8 shrink-0 place-items-center rounded-xl bg-brand-50 text-brand-600"><PhPackage class="h-4 w-4" /></span>
                  <div class="min-w-0">
                    <p class="text-[10px] font-bold uppercase tracking-wide text-ink-400">Package</p>
                    <p class="text-sm font-semibold text-ink-900">{{ order.package_name }}</p>
                    <p class="text-[11px] text-ink-500">{{ order.network_name || order.network_code || '—' }}</p>
                  </div>
                </div>
                <div class="flex items-start gap-2.5">
                  <span class="grid h-8 w-8 shrink-0 place-items-center rounded-xl bg-sky-50 text-sky-600"><PhUser class="h-4 w-4" /></span>
                  <div class="min-w-0">
                    <p class="text-[10px] font-bold uppercase tracking-wide text-ink-400">Customer phone</p>
                    <p class="text-sm font-semibold text-ink-900">{{ order.customer_phone }}</p>
                  </div>
                </div>
                <div class="flex items-start gap-2.5">
                  <span class="grid h-8 w-8 shrink-0 place-items-center rounded-xl bg-amber-50 text-amber-600"><PhClock class="h-4 w-4" /></span>
                  <div class="min-w-0">
                    <p class="text-[10px] font-bold uppercase tracking-wide text-ink-400">Created</p>
                    <p class="text-xs font-semibold text-ink-900">{{ formatDate(order.created_at) }}</p>
                  </div>
                </div>
                <div class="flex items-start gap-2.5">
                  <span class="grid h-8 w-8 shrink-0 place-items-center rounded-xl bg-violet-50 text-violet-600"><PhClock class="h-4 w-4" /></span>
                  <div class="min-w-0">
                    <p class="text-[10px] font-bold uppercase tracking-wide text-ink-400">Last provider check</p>
                    <p class="text-xs font-semibold text-ink-900">{{ order.provider_status_checked_at ? formatDate(order.provider_status_checked_at) : '—' }}</p>
                  </div>
                </div>
              </div>
            </section>

            <!-- Money -->
            <section class="grid grid-cols-2 gap-3 sm:grid-cols-4">
              <div class="rounded-2xl border border-line bg-white p-3.5">
                <p class="text-[10px] font-bold uppercase tracking-wide text-ink-400">Order amount</p>
                <p class="mt-1 font-display text-base font-extrabold text-ink-900">{{ money(order.sell_amount) }}</p>
              </div>
              <div class="rounded-2xl border border-line bg-white p-3.5">
                <p class="text-[10px] font-bold uppercase tracking-wide text-ink-400">Base amount</p>
                <p class="mt-1 font-display text-base font-extrabold text-ink-900">{{ money(order.base_amount) }}</p>
              </div>
              <div class="rounded-2xl border border-line bg-white p-3.5">
                <p class="text-[10px] font-bold uppercase tracking-wide text-ink-400">Provider cost</p>
                <p class="mt-1 font-display text-base font-extrabold text-ink-900">{{ money(order.provider_cost) }}</p>
              </div>
              <div class="rounded-2xl border border-line bg-white p-3.5">
                <p class="text-[10px] font-bold uppercase tracking-wide text-ink-400">Profit</p>
                <p class="mt-1 font-display text-base font-extrabold" :class="Number(order.profit) >= 0 ? 'text-emerald-600' : 'text-rose-600'">{{ money(order.profit) }}</p>
              </div>
            </section>

            <!-- References -->
            <section class="rounded-2xl border border-line bg-white p-4 shadow-[0_12px_30px_-26px_rgba(10,18,53,0.35)]">
              <div class="grid gap-3 sm:grid-cols-2">
                <div>
                  <p class="text-[10px] font-bold uppercase tracking-wide text-ink-400">Provider reference</p>
                  <p class="mt-1 break-all font-mono text-xs font-semibold text-ink-900">{{ order.provider_reference || '—' }}</p>
                </div>
                <div>
                  <p class="text-[10px] font-bold uppercase tracking-wide text-ink-400">Payment reference</p>
                  <p class="mt-1 break-all font-mono text-xs font-semibold text-ink-900">{{ order.payment_ref || order.reference }}</p>
                </div>
                <div v-if="order.payment">
                  <p class="text-[10px] font-bold uppercase tracking-wide text-ink-400">Payment</p>
                  <p class="mt-1 text-xs font-semibold text-ink-900">{{ money(order.payment.amount) }} · {{ order.payment.channel || 'Paystack' }}</p>
                  <p class="text-[10px] text-ink-500">{{ statusLabel(order.payment.status) }} {{ order.payment.paid_at ? `· ${formatDate(order.payment.paid_at)}` : '' }}</p>
                </div>
                <div v-if="order.store_name">
                  <p class="text-[10px] font-bold uppercase tracking-wide text-ink-400">Source store</p>
                  <p class="mt-1 inline-flex items-center gap-1.5 rounded-full bg-violet-50 px-2.5 py-1 text-[11px] font-bold text-violet-700">
                    <PhStorefront class="h-3.5 w-3.5" weight="fill" /> {{ order.store_name }}
                  </p>
                </div>
              </div>
            </section>

            <div v-if="order.status === 'SUPERVISED'" class="rounded-2xl border border-amber-200 bg-amber-50/80 p-4">
              <p class="flex items-center gap-2 text-xs font-bold text-amber-900">
                <PhWarningCircle class="h-4 w-4 shrink-0" weight="fill" /> Under provider review
              </p>
              <p class="mt-1.5 text-xs leading-relaxed text-amber-800">
                DataPadi is reviewing this order. It will not be resubmitted automatically. Resolve it in the DataPadi console, or refund the customer.
              </p>
            </div>

            <div v-if="order.failure_reason" class="rounded-2xl border border-rose-200 bg-rose-50/80 p-4">
              <p class="flex items-center gap-2 text-xs font-bold text-rose-800">
                <PhWarningCircle class="h-4 w-4 shrink-0" weight="fill" /> What went wrong
              </p>
              <p class="mt-1.5 text-xs leading-relaxed text-rose-700">{{ order.failure_reason }}</p>
            </div>

            <div v-if="order.refund" class="rounded-2xl border border-violet-200 bg-violet-50/80 p-4">
              <p class="flex items-center gap-2 text-xs font-bold text-violet-800">
                <PhHandCoins class="h-4 w-4 shrink-0" /> Refund: {{ statusLabel(order.refund.status) }}
              </p>
              <p class="mt-1 text-xs text-violet-700">
                {{ money(order.refund.amount) }}<template v-if="order.refund.reason"> · {{ order.refund.reason }}</template>
                <template v-if="order.refund.refunded_at"> · {{ formatDate(order.refund.refunded_at) }}</template>
              </p>
            </div>

            <!-- Actions -->
            <section class="rounded-2xl border border-line bg-white p-4 shadow-[0_12px_30px_-26px_rgba(10,18,53,0.35)]">
              <p class="font-display text-sm font-extrabold text-ink-900">Actions</p>
              <div class="mt-3 flex flex-wrap gap-2">
                <button class="btn btn-primary px-3.5 py-2 text-xs" :disabled="!!busy" @click="emit('refresh')">
                  <PhCircleNotch v-if="busy === 'refresh'" class="h-3.5 w-3.5 animate-spin" />
                  <PhArrowsClockwise v-else class="h-3.5 w-3.5" /> Refresh status
                </button>
                <button v-if="canRetry" class="btn btn-ghost px-3.5 py-2 text-xs" :disabled="!!busy" @click="emit('retry')">
                  <PhCircleNotch v-if="busy === 'retry'" class="h-3.5 w-3.5 animate-spin" />
                  <PhArrowCounterClockwise v-else class="h-3.5 w-3.5" /> Retry with DataPadi
                </button>
              </div>

              <div v-if="canRefund" class="mt-4 border-t border-line/70 pt-4">
                <label class="label" for="rf-reason">Refund reason (optional)</label>
                <div class="flex gap-2">
                  <input id="rf-reason" v-model="reason" class="input py-2 text-xs" placeholder="e.g. delivery failed on provider" />
                  <button class="btn btn-danger shrink-0 px-3.5 py-2 text-xs" :disabled="!!busy" @click="emit('refund', reason)">
                    <PhCircleNotch v-if="busy === 'refund'" class="h-3.5 w-3.5 animate-spin" />
                    <PhArrowUUpLeft v-else class="h-3.5 w-3.5" /> Refund
                  </button>
                </div>
                <p class="mt-1.5 text-[11px] text-ink-500">Refunds the customer's Paystack payment and marks this order refunded.</p>
              </div>

              <div class="mt-4 border-t border-line/70 pt-4">
                <label class="label" for="ch-status">Change status manually</label>
                <div class="flex gap-2">
                  <select id="ch-status" v-model="nextStatus" class="input py-2 text-xs">
                    <option value="">Choose status</option>
                    <option v-for="s in statusOptions" :key="s" :value="s">{{ statusLabel(s) }} ({{ s }})</option>
                  </select>
                  <button class="btn btn-primary shrink-0 px-3.5 py-2 text-xs" :disabled="!nextStatus || !!busy" @click="emit('status', nextStatus); nextStatus = ''">
                    Save
                  </button>
                </div>
              </div>
            </section>

            <!-- Timeline -->
            <section class="rounded-2xl border border-line bg-white p-4 shadow-[0_12px_30px_-26px_rgba(10,18,53,0.35)]">
              <div class="flex items-center justify-between gap-2">
                <div>
                  <p class="font-display text-sm font-extrabold text-ink-900">Order timeline</p>
                  <p class="text-[11px] text-ink-500">Oldest to newest</p>
                </div>
                <span class="rounded-full bg-brand-50 px-2.5 py-1 text-[10px] font-bold text-brand-700">{{ (order.logs || []).length }} event{{ (order.logs || []).length === 1 ? '' : 's' }}</span>
              </div>

              <ol v-if="(order.logs || []).length" class="relative mt-4 space-y-4 border-l-2 border-line/80 pl-5">
                <li v-for="l in order.logs" :key="l.id" class="relative">
                  <span class="absolute -left-[27px] top-1 grid h-5 w-5 place-items-center rounded-full ring-4 ring-white" :class="timelineDot(l.to_status)">
                    <span class="h-2 w-2 rounded-full bg-white"></span>
                  </span>
                  <div class="rounded-xl border border-line/70 bg-[#fbfcff] p-3">
                    <div class="flex flex-wrap items-center justify-between gap-2">
                      <p class="text-xs font-bold text-ink-900">
                        <template v-if="l.from_status">{{ l.from_status }} <span class="text-ink-300">→</span> </template>{{ l.to_status }}
                      </p>
                      <span class="text-[10px] font-medium text-ink-400">{{ formatDate(l.created_at) }}</span>
                    </div>
                    <p v-if="l.note" class="mt-1 text-xs leading-relaxed text-ink-600">{{ l.note }}</p>
                    <span class="mt-2 inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-bold ring-1" :class="actorTone(l.actor)">
                      <PhCheckCircle class="h-3 w-3" /> {{ actorLabel(l.actor) }}
                    </span>
                  </div>
                </li>
              </ol>
              <div v-else class="mt-4 flex items-center gap-2 rounded-xl bg-[#f8faff] p-3 text-xs text-ink-500">
                <PhClock class="h-4 w-4" /> No timeline events yet.
              </div>
            </section>
          </div>
        </aside>
      </div>
    </Transition>
  </Teleport>
</template>

<style scoped>
.sheet-enter-active,
.sheet-leave-active {
  transition: opacity 0.2s ease;
}
.sheet-enter-active aside,
.sheet-leave-active aside {
  transition: transform 0.25s ease;
}
.sheet-enter-from,
.sheet-leave-to {
  opacity: 0;
}
.sheet-enter-from aside,
.sheet-leave-to aside {
  transform: translateX(24px);
}
</style>
