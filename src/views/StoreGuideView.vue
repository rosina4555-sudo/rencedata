<script setup>
import { PhArrowRight, PhSealCheck, PhWallet, PhLinkSimple, PhSlidersHorizontal } from '@phosphor-icons/vue'
import SiteHeader from '../components/SiteHeader.vue'

const steps = [
  { icon: PhSealCheck, title: 'Create your shop', text: 'Sign up with your name and email. You get a link like #/s/your-shop and your own seller console.' },
  { icon: PhSlidersHorizontal, title: 'Set your prices', text: 'Every bundle has a base price. Add your own price above it and the difference is your profit.' },
  { icon: PhLinkSimple, title: 'Share your link', text: 'Customers buy from your shop link. They pay with mobile money or card on Paystack.' },
  { icon: PhWallet, title: 'Earn and withdraw', text: 'Profit is added to your wallet when an order is delivered. Request a withdrawal when you are ready.' },
]
</script>

<template>
  <div class="bg-white">
    <SiteHeader />
    <main class="mx-auto max-w-4xl px-4 pb-14 pt-10 sm:px-6">
      <div class="text-center">
        <span class="eyebrow">Sell on RenceData</span>
        <h1 class="mx-auto mt-3 max-w-2xl font-display text-3xl font-extrabold leading-tight text-ink-900 sm:text-4xl">
          Run your own data shop in minutes
        </h1>
        <p class="mx-auto mt-3 max-w-xl text-base leading-relaxed text-ink-500">
          You get your own shop link, set your own prices, and earn profit on every bundle. We handle payment and delivery.
        </p>
        <a href="#/stores" class="btn btn-primary mt-6 px-6 py-3">
          Open seller console <PhArrowRight :size="18" weight="bold" />
        </a>
      </div>

      <div class="mt-10 grid gap-4 sm:grid-cols-2">
        <div v-for="(s, i) in steps" :key="s.title" class="rounded-2xl border border-line bg-white p-6">
          <div class="flex items-center gap-3">
            <span class="grid h-10 w-10 place-items-center rounded-xl bg-brand-50 text-brand-600">
              <component :is="s.icon" :size="21" weight="duotone" />
            </span>
            <span class="font-display text-[11px] font-bold uppercase tracking-[0.16em] text-ink-300">Step {{ i + 1 }}</span>
          </div>
          <h2 class="mt-4 font-display text-lg font-extrabold text-ink-900">{{ s.title }}</h2>
          <p class="mt-1.5 text-sm leading-relaxed text-ink-500">{{ s.text }}</p>
        </div>
      </div>
    </main>
  </div>
</template>
