<script setup>
import { PhArrowsClockwise } from '@phosphor-icons/vue'

defineProps({
  title: { type: String, default: 'Could not load this' },
  message: { type: String, default: '' },
})
defineEmits(['retry'])
</script>

<template>
  <div class="glass rounded-3xl p-8 text-center">
    <p class="font-display text-lg font-bold text-ink-900">{{ title }}</p>
    <p v-if="message" class="mt-1 text-sm text-ink-500">{{ message }}</p>
    <button class="btn btn-primary mt-4" @click="$emit('retry')">
      <PhArrowsClockwise class="h-4 w-4" /> Try again
    </button>
  </div>
</template>
