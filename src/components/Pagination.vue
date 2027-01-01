<script setup>
import { PhCaretLeft, PhCaretRight } from '@phosphor-icons/vue'
import { computed } from 'vue'

const props = defineProps({
  page: { type: Number, default: 1 },
  lastPage: { type: Number, default: 1 },
  total: { type: Number, default: 0 },
})
const emit = defineEmits(['update:page'])

const pages = computed(() => {
  const out = []
  const start = Math.max(1, props.page - 2)
  const end = Math.min(props.lastPage, start + 4)
  for (let i = start; i <= end; i++) out.push(i)
  return out
})
</script>

<template>
  <div v-if="lastPage > 1" class="flex flex-wrap items-center justify-between gap-3 pt-3 text-xs text-ink-500">
    <span class="font-medium">Page {{ page }} of {{ lastPage }} <span class="text-ink-400">· {{ total }} total</span></span>
    <div class="flex items-center gap-1.5">
      <button
        class="inline-flex h-8 items-center gap-1 rounded-full border border-line bg-white px-2.5 font-semibold text-ink-700 transition-colors hover:border-brand-200 hover:text-brand-700 disabled:opacity-40"
        :disabled="page <= 1"
        aria-label="Previous page"
        @click="emit('update:page', page - 1)"
      >
        <PhCaretLeft class="h-3.5 w-3.5" /> <span class="hidden sm:inline">Prev</span>
      </button>
      <button
        v-for="p in pages"
        :key="p"
        class="h-8 min-w-8 rounded-full px-2 text-xs font-bold transition-colors"
        :class="p === page ? 'bg-brand-600 text-white shadow-[0_8px_18px_-10px_rgba(18,57,214,0.8)]' : 'bg-white text-ink-700 ring-1 ring-line hover:bg-brand-50 hover:text-brand-700'"
        @click="emit('update:page', p)"
      >{{ p }}</button>
      <button
        class="inline-flex h-8 items-center gap-1 rounded-full border border-line bg-white px-2.5 font-semibold text-ink-700 transition-colors hover:border-brand-200 hover:text-brand-700 disabled:opacity-40"
        :disabled="page >= lastPage"
        aria-label="Next page"
        @click="emit('update:page', page + 1)"
      >
        <span class="hidden sm:inline">Next</span> <PhCaretRight class="h-3.5 w-3.5" />
      </button>
    </div>
  </div>
</template>
