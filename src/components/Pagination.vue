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
  <div v-if="lastPage > 1" class="flex items-center justify-between gap-3 pt-3 text-xs text-ink-500">
    <span>{{ total }} total</span>
    <div class="flex items-center gap-1">
      <button class="btn btn-ghost px-2 py-1.5" :disabled="page <= 1" aria-label="Previous page" @click="emit('update:page', page - 1)">
        <PhCaretLeft class="h-4 w-4" />
      </button>
      <button
        v-for="p in pages"
        :key="p"
        class="h-8 min-w-8 rounded-lg px-2 text-xs font-bold transition-colors"
        :class="p === page ? 'bg-brand-600 text-white' : 'bg-white/70 text-ink-700 hover:bg-white'"
        @click="emit('update:page', p)"
      >{{ p }}</button>
      <button class="btn btn-ghost px-2 py-1.5" :disabled="page >= lastPage" aria-label="Next page" @click="emit('update:page', page + 1)">
        <PhCaretRight class="h-4 w-4" />
      </button>
    </div>
  </div>
</template>
