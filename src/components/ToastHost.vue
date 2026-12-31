<script setup>
import { PhCheckCircle, PhWarningCircle, PhInfo, PhX } from '@phosphor-icons/vue'
import { toasts, dismissToast } from '../services/toast'
</script>

<template>
  <div class="fixed inset-x-0 top-4 z-[100] flex flex-col items-center gap-2 px-4 pointer-events-none">
    <TransitionGroup name="toast">
      <div
        v-for="t in toasts"
        :key="t.id"
        class="pointer-events-auto flex max-w-md items-start gap-2.5 rounded-2xl px-4 py-3 text-sm font-medium shadow-xl backdrop-blur-xl border"
        :class="{
          'bg-emerald-50/95 border-emerald-200 text-emerald-900': t.type === 'success',
          'bg-rose-50/95 border-rose-200 text-rose-900': t.type === 'error',
          'bg-white/95 border-line text-ink-900': t.type === 'info',
        }"
      >
        <PhCheckCircle v-if="t.type === 'success'" class="h-4.5 w-4.5 shrink-0 mt-0.5 text-emerald-600" />
        <PhWarningCircle v-else-if="t.type === 'error'" class="h-4.5 w-4.5 shrink-0 mt-0.5 text-rose-600" />
        <PhInfo v-else class="h-4.5 w-4.5 shrink-0 mt-0.5 text-brand-600" />
        <span class="leading-snug">{{ t.message }}</span>
        <button class="ml-1 shrink-0 opacity-60 hover:opacity-100" aria-label="Dismiss" @click="dismissToast(t.id)">
          <PhX class="h-4 w-4" />
        </button>
      </div>
    </TransitionGroup>
  </div>
</template>

<style scoped>
.toast-enter-active,
.toast-leave-active {
  transition: opacity 0.2s ease, transform 0.2s ease;
}
.toast-enter-from,
.toast-leave-to {
  opacity: 0;
  transform: translateY(-8px);
}
</style>
