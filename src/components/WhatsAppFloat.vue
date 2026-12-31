<script setup>
import { computed } from 'vue'
import { PhWhatsappLogo } from '@phosphor-icons/vue'
import { SITE } from '../site'

const href = computed(() => {
  const number = String(SITE.whatsapp || '').replace(/\D/g, '')
  const text = encodeURIComponent('Hello RenceData, I need help with data bundles.')
  return `https://wa.me/${number}?text=${text}`
})
</script>

<template>
  <a
    :href="href"
    target="_blank"
    rel="noopener"
    aria-label="Chat with RenceData on WhatsApp"
    class="fixed bottom-5 right-4 z-40 inline-flex items-center gap-2 rounded-full bg-[#25D366] px-4 py-3.5 text-sm font-bold text-white shadow-[0_18px_35px_-12px_rgba(37,211,102,0.8)] ring-4 ring-emerald-400/25 transition-all duration-200 hover:scale-105 hover:bg-[#1ebe5a] hover:ring-emerald-400/40 sm:bottom-6 sm:right-6 sm:px-5"
  >
    <span class="relative flex h-7 w-7 shrink-0 items-center justify-center">
      <span class="absolute inline-flex h-full w-full animate-ping rounded-full bg-white/40"></span>
      <PhWhatsappLogo class="relative h-6 w-6" weight="fill" />
    </span>
    <span class="hidden sm:inline">Chat with us</span>
  </a>
</template>
