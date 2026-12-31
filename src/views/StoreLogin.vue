<script setup>
import { ref } from 'vue'
import { PhArrowLeft, PhCircleNotch, PhWarningCircle, PhStorefront } from '@phosphor-icons/vue'
import Logo from '../components/Logo.vue'
import { storeLogin, storeRegister } from '../services/storeApi'
import { toastOk } from '../services/toast'
import { formatPhoneInput, normalizeGhanaPhone } from '../utils/phone'

const emit = defineEmits(['authenticated'])

const mode = ref('login')
const form = ref({ name: '', email: '', phone: '', password: '' })
const busy = ref(false)
const error = ref('')

async function submit() {
  error.value = ''
  if (mode.value === 'register' && String(form.value.phone || '').trim() !== '') {
    if (!normalizeGhanaPhone(form.value.phone)) {
      error.value = 'Enter a valid 10-digit phone number, for example 0245000000, or leave it empty.'
      return
    }
    form.value.phone = normalizeGhanaPhone(form.value.phone)
  }
  busy.value = true
  try {
    if (mode.value === 'login') {
      await storeLogin(form.value.email, form.value.password)
      toastOk('Welcome back!')
    } else {
      await storeRegister(form.value)
      toastOk('Your shop is ready!')
    }
    emit('authenticated')
    window.location.hash = '#/stores'
  } catch (err) {
    error.value = err?.message || 'Please try again.'
  } finally {
    busy.value = false
  }
}
</script>

<template>
  <div class="flex min-h-screen items-center justify-center px-4 py-8">
    <div class="w-full max-w-md">
      <a href="#/" class="mb-4 inline-flex items-center gap-1.5 text-xs font-bold text-ink-500 hover:text-brand-700">
        <PhArrowLeft class="h-4 w-4" /> Back to shop
      </a>

      <div class="glass-strong rounded-[2rem] p-6 sm:p-7">
        <Logo />
        <div class="mt-5 flex items-center gap-2">
          <span class="grid h-9 w-9 place-items-center rounded-xl bg-brand-50 text-brand-600"><PhStorefront class="h-4.5 w-4.5" /></span>
          <div>
            <h1 class="font-display text-xl font-extrabold text-brand-950">{{ mode === 'login' ? 'Seller sign in' : 'Open your store' }}</h1>
            <p class="text-xs text-ink-500">Manage prices, orders and earnings.</p>
          </div>
        </div>

        <form class="mt-5 space-y-3" @submit.prevent="submit">
          <template v-if="mode === 'register'">
            <div>
              <label class="label" for="st-name">Store name</label>
              <input id="st-name" v-model="form.name" class="input" placeholder="Ama Data Shop" required />
            </div>
            <div>
              <label class="label" for="st-phone">Phone (optional)</label>
              <input id="st-phone" v-model="form.phone" type="tel" inputmode="tel" maxlength="10" class="input" placeholder="0245000000" @input="form.phone = formatPhoneInput($event.target.value)" />
            </div>
          </template>

          <div>
            <label class="label" for="st-email">Email</label>
            <input id="st-email" v-model="form.email" type="email" class="input" placeholder="you@example.com" required />
          </div>
          <div>
            <label class="label" for="st-password">Password</label>
            <input id="st-password" v-model="form.password" type="password" class="input" :placeholder="mode === 'register' ? 'At least 6 characters' : 'Your password'" required />
          </div>

          <p v-if="error" class="flex items-start gap-1.5 rounded-xl bg-rose-50 px-3 py-2 text-xs font-medium text-rose-700">
            <PhWarningCircle class="mt-0.5 h-3.5 w-3.5 shrink-0" /> {{ error }}
          </p>

          <button class="btn btn-primary w-full py-3" :disabled="busy">
            <PhCircleNotch v-if="busy" class="h-4 w-4 animate-spin" />
            {{ mode === 'login' ? 'Sign in' : 'Create my store' }}
          </button>
        </form>

        <p class="mt-4 text-center text-xs text-ink-500">
          {{ mode === 'login' ? 'New to RenceData?' : 'Already have a store?' }}
          <button class="font-bold text-brand-700 hover:underline" @click="mode = mode === 'login' ? 'register' : 'login'; error = ''">
            {{ mode === 'login' ? 'Create a store' : 'Sign in' }}
          </button>
        </p>
      </div>
    </div>
  </div>
</template>
