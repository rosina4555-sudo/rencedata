<script setup>
import { ref, onMounted } from 'vue'
import { PhClock, PhChatCircle } from '@phosphor-icons/vue'
import Logo from '../components/Logo.vue'
import { api } from '../services/api'
import { SITE } from '../site'

const closed = ref(true)

async function check() {
  try {
    const res = await api.getSiteStatus()
    closed.value = !!res?.data?.closed
    if (!closed.value) window.location.hash = '#/'
  } catch {
    // stay on the notice
  }
}

onMounted(() => {
  check()
  setInterval(check, 30000)
})
</script>

<template>
  <div class="flex min-h-screen items-center justify-center px-4">
    <div class="glass-strong w-full max-w-md rounded-[2rem] p-8 text-center">
      <Logo size="lg" />
      <span class="mt-6 inline-flex items-center gap-1.5 rounded-full bg-brand-50 px-3 py-1 text-xs font-bold text-brand-700">
        <PhClock class="h-3.5 w-3.5" /> We will be right back
      </span>
      <h1 class="mt-4 font-display text-2xl font-extrabold text-brand-950">We are taking a short break</h1>
      <p class="mt-2 text-sm leading-relaxed text-ink-500">
        RenceData is not taking orders right now. Please check back in a little while.
      </p>
      <a :href="`https://wa.me/${SITE.whatsapp}`" target="_blank" rel="noopener" class="btn btn-accent mt-5 w-full">
        <PhChatCircle class="h-4 w-4" /> Chat with us
      </a>
    </div>
  </div>
</template>
