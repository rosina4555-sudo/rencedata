<script setup>
import { ref } from 'vue'
import { PhList, PhX, PhPackage, PhStorefront, PhHouse, PhChatCircle, PhSignIn } from '@phosphor-icons/vue'
import Logo from './Logo.vue'
import { SITE } from '../site'

const open = ref(false)
const links = [
  { href: '#/', label: 'Buy data', icon: PhHouse },
  { href: '#/track', label: 'Track order', icon: PhPackage },
  { href: '#/stores', label: 'Sell on RenceData', icon: PhStorefront },
  { href: '#/admin', label: 'Login', icon: PhSignIn },
]
</script>

<template>
  <header class="sticky top-0 z-40 border-b border-line bg-white/95 backdrop-blur-sm">
    <div class="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6">
      <a href="#/" class="shrink-0" aria-label="RenceData home">
        <Logo />
      </a>

      <nav class="hidden items-center gap-1 md:flex">
        <a
          v-for="l in links"
          :key="l.href"
          :href="l.href"
          class="inline-flex items-center gap-1.5 rounded-full px-3.5 py-2 text-sm font-medium text-ink-700 transition-colors hover:bg-brand-50 hover:text-brand-700"
        >
          <component :is="l.icon" :size="17" />
          {{ l.label }}
        </a>
        <a :href="`https://wa.me/${SITE.whatsapp}`" target="_blank" rel="noopener" class="btn btn-primary ml-3 px-4 py-2">
          <PhChatCircle :size="17" weight="fill" />
          Chat with us
        </a>
      </nav>

      <div class="flex items-center gap-2 md:hidden">
        <a
          href="#/track"
          class="inline-flex h-10 items-center gap-1.5 rounded-xl border border-brand-200 bg-brand-50 px-3 text-xs font-bold text-brand-700 transition-colors hover:bg-brand-100"
          aria-label="Track order"
        >
          <PhPackage :size="16" />
          Track order
        </a>
        <button
          class="grid h-10 w-10 shrink-0 place-items-center rounded-xl border border-transparent transition-all duration-200 active:scale-95"
          :class="open
            ? 'bg-accent-400 text-brand-950 shadow-[0_8px_18px_-8px_rgba(217,169,0,0.8)]'
            : 'bg-gradient-to-br from-brand-600 to-brand-800 text-white shadow-[0_8px_18px_-8px_rgba(18,57,214,0.9)]'"
          aria-label="Menu"
          :aria-expanded="open"
          @click="open = !open"
        >
          <PhX v-if="open" :size="20" weight="bold" />
          <PhList v-else :size="21" weight="bold" />
        </button>
      </div>
    </div>

    <div v-if="open" class="border-t border-line bg-white px-4 py-3 md:hidden">
      <a
        v-for="l in links"
        :key="l.href"
        :href="l.href"
        class="flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-sm font-medium text-ink-700 hover:bg-brand-50 hover:text-brand-700"
        @click="open = false"
      >
        <component :is="l.icon" :size="18" />
        {{ l.label }}
      </a>
      <a :href="`https://wa.me/${SITE.whatsapp}`" target="_blank" rel="noopener" class="btn btn-primary mt-2 w-full">
        <PhChatCircle :size="18" weight="fill" />
        Chat with us
      </a>
    </div>
  </header>
</template>
