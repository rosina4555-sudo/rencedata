<script setup>
import { ref, computed, watch } from 'vue'
import { PhX, PhArrowsClockwise, PhArrowCounterClockwise, PhArrowUUpLeft, PhCircleNotch, PhWifiHigh, PhClock } from '@phosphor-icons/vue'
import StatusPill from '../StatusPill.vue'
import { money, formatDate } from '../../utils/format'
import { networkStyle } from '../../site'

const props = defineProps({
  order: { type: Object, default: null },
  busy: { type: String, default: '' },
})
const emit = defineEmits(['close', 'refresh', 'retry', 'refund', 'status'])

const reason = ref('')
const nextStatus = ref('')
const style = computed(() => networkStyle(props.order?.network_code))

watch(() => props.order?.id, () => {
  reason.value = ''
  nextStatus.value = ''
})

const canRefund = computed(() => props.order?.needs_review && !props.order?.refund)
const canRetry = computed(() => ['PAID', 'FAILED', 'SUPERVISED', 'EXPIRED'].includes(props.order?.status))
const statusOptions = ['SUCCESS', 'FAILED', 'SUPERVISED', 'EXPIRED', 'REFUNDED']
</script>

<template>
  <Teleport to="body">
    <Transition name="sheet">
      <div v-if="order" class="fixed inset-0 z-50 flex justify-end bg-ink-900/40 backdrop-blur-sm" @click.self="emit('close')">
        <aside class="glass-strong flex h-full w-full max-w-lg flex-col overflow-hidden rounded-l-3xl">
          <div class="flex items-center justify-between gap-3 bg-gradient-to-r p-4" :class="[style.cap, style.text]">
            <div class="min-w-0">
              <p class="text-[11px] font-bold uppercase opacity-75">Order</p>
              <p class="truncate font-display text-lg font-extrabold">{{ order.reference }}</p>
            </div>
            <button class="grid h-9 w-9 place-items-center rounded-xl bg-white/25" aria-label="Close" @click="emit('close')">
              <PhX class="h-4.5 w-4.5" />
            </button>
          </div>

          <div class="flex-1 space-y-4 overflow-y-auto p-4">
            <div class="flex items-center justify-between">
              <StatusPill :status="order.status" />
              <span class="font-display text-xl font-extrabold text-ink-900">{{ money(order.sell_amount) }}</span>
            </div>

            <div class="grid grid-cols-2 gap-2 text-xs">
              <div class="rounded-2xl bg-white/70 p-3">
                <p class="text-ink-500">Package</p>
                <p class="mt-0.5 font-semibold text-ink-900">{{ order.package_name }}</p>
              </div>
              <div class="rounded-2xl bg-white/70 p-3">
                <p class="text-ink-500">Network</p>
                <p class="mt-0.5 font-semibold text-ink-900">{{ order.network_name || order.network_code || '—' }}</p>
              </div>
              <div class="rounded-2xl bg-white/70 p-3">
                <p class="text-ink-500">Customer phone</p>
                <p class="mt-0.5 font-semibold text-ink-900">{{ order.customer_phone }}</p>
              </div>
              <div class="rounded-2xl bg-white/70 p-3">
                <p class="text-ink-500">Store</p>
                <p class="mt-0.5 font-semibold text-ink-900">{{ order.store_name || 'RenceData retail' }}</p>
              </div>
              <div class="rounded-2xl bg-white/70 p-3">
                <p class="text-ink-500">Provider cost</p>
                <p class="mt-0.5 font-semibold text-ink-900">{{ money(order.provider_cost) }}</p>
              </div>
              <div class="rounded-2xl bg-white/70 p-3">
                <p class="text-ink-500">Profit</p>
                <p class="mt-0.5 font-semibold" :class="order.profit >= 0 ? 'text-emerald-600' : 'text-rose-600'">{{ money(order.profit) }}</p>
              </div>
              <div class="rounded-2xl bg-white/70 p-3">
                <p class="text-ink-500">Provider reference</p>
                <p class="mt-0.5 break-all font-mono text-[11px] font-semibold text-ink-900">{{ order.provider_reference || '—' }}</p>
              </div>
              <div class="rounded-2xl bg-white/70 p-3">
                <p class="text-ink-500">Provider status</p>
                <p class="mt-0.5 font-semibold text-ink-900">{{ order.provider_status || '—' }}</p>
              </div>
              <div class="rounded-2xl bg-white/70 p-3">
                <p class="text-ink-500">Created</p>
                <p class="mt-0.5 font-semibold text-ink-900">{{ formatDate(order.created_at) }}</p>
              </div>
              <div class="rounded-2xl bg-white/70 p-3">
                <p class="text-ink-500">Last check</p>
                <p class="mt-0.5 font-semibold text-ink-900">{{ order.provider_status_checked_at ? formatDate(order.provider_status_checked_at) : '—' }}</p>
              </div>
            </div>

            <div v-if="order.failure_reason" class="rounded-2xl border border-rose-200 bg-rose-50/80 p-3 text-xs">
              <p class="font-bold text-rose-800">What went wrong</p>
              <p class="mt-0.5 leading-relaxed text-rose-700">{{ order.failure_reason }}</p>
            </div>

            <div v-if="order.refund" class="rounded-2xl border border-violet-200 bg-violet-50/80 p-3 text-xs">
              <p class="font-bold text-violet-800">Refund: {{ order.refund.status }}</p>
              <p class="mt-0.5 text-violet-700">{{ money(order.refund.amount) }}<template v-if="order.refund.reason"> · {{ order.refund.reason }}</template></p>
            </div>

            <!-- Actions -->
            <div class="rounded-3xl bg-white/70 p-3">
              <p class="text-xs font-bold text-ink-700">Actions</p>
              <div class="mt-2 flex flex-wrap gap-2">
                <button class="btn btn-ghost px-3 py-2 text-xs" :disabled="!!busy" @click="emit('refresh')">
                  <PhCircleNotch v-if="busy === 'refresh'" class="h-3.5 w-3.5 animate-spin" />
                  <PhArrowsClockwise v-else class="h-3.5 w-3.5" /> Refresh status
                </button>
                <button v-if="canRetry" class="btn btn-ghost px-3 py-2 text-xs" :disabled="!!busy" @click="emit('retry')">
                  <PhCircleNotch v-if="busy === 'retry'" class="h-3.5 w-3.5 animate-spin" />
                  <PhArrowCounterClockwise v-else class="h-3.5 w-3.5" /> Retry with DataPadi
                </button>
              </div>

              <div v-if="canRefund" class="mt-3 border-t border-line/70 pt-3">
                <label class="label" for="rf-reason">Refund reason (optional)</label>
                <div class="flex gap-2">
                  <input id="rf-reason" v-model="reason" class="input py-2 text-xs" placeholder="e.g. delivery failed on provider" />
                  <button class="btn btn-danger shrink-0 px-3 py-2 text-xs" :disabled="!!busy" @click="emit('refund', reason)">
                    <PhCircleNotch v-if="busy === 'refund'" class="h-3.5 w-3.5 animate-spin" />
                    <PhArrowUUpLeft v-else class="h-3.5 w-3.5" /> Refund
                  </button>
                </div>
                <p class="mt-1 text-[11px] text-ink-500">Refunds the customer's Paystack payment and marks this order refunded.</p>
              </div>

              <div class="mt-3 border-t border-line/70 pt-3">
                <label class="label" for="ch-status">Change status manually</label>
                <div class="flex gap-2">
                  <select id="ch-status" v-model="nextStatus" class="input py-2 text-xs">
                    <option value="">Choose status</option>
                    <option v-for="s in statusOptions" :key="s" :value="s">{{ s }}</option>
                  </select>
                  <button class="btn btn-ghost shrink-0 px-3 py-2 text-xs" :disabled="!nextStatus || !!busy" @click="emit('status', nextStatus); nextStatus = ''">
                    Save
                  </button>
                </div>
              </div>
            </div>

            <!-- Timeline -->
            <div>
              <p class="mb-2 text-xs font-bold text-ink-700">Timeline</p>
              <div v-if="(order.logs || []).length" class="space-y-2">
                <div v-for="l in order.logs" :key="l.id" class="flex items-start gap-2.5 rounded-2xl bg-white/65 p-2.5">
                  <span class="mt-0.5 grid h-6 w-6 shrink-0 place-items-center rounded-lg bg-brand-50 text-brand-600">
                    <PhClock class="h-3 w-3" />
                  </span>
                  <div class="min-w-0 flex-1 text-xs">
                    <p class="font-semibold text-ink-900">
                      {{ l.from_status ? `${l.from_status} → ` : '' }}{{ l.to_status }}
                    </p>
                    <p v-if="l.note" class="text-ink-500">{{ l.note }}</p>
                    <p class="mt-0.5 text-[10px] text-ink-300">{{ l.actor }} · {{ formatDate(l.created_at) }}</p>
                  </div>
                </div>
              </div>
              <p v-else class="text-xs text-ink-500">No history yet.</p>
            </div>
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
