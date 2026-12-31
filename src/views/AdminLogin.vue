<script setup>
import { ref } from 'vue'
import { PhArrowLeft, PhCircleNotch, PhWarningCircle, PhShieldCheck } from '@phosphor-icons/vue'
import Logo from '../components/Logo.vue'
import { adminApi, setToken, setAdmin, TOKEN_KEY, ADMIN_KEY } from '../services/api'
import { toastOk } from '../services/toast'

const emit = defineEmits(['authenticated'])

const email = ref('')
const password = ref('')
const busy = ref(false)
const error = ref('')

async function submit() {
  error.value = ''
  busy.value = true
  try {
    const res = await adminApi.login(email.value, password.value)
    setToken(res.data.token, TOKEN_KEY)
    setAdmin(res.data.admin, ADMIN_KEY)
    toastOk('Welcome back, admin')
    emit('authenticated')
  } catch (err) {
    error.value = err?.message || 'Could not sign in.'
  } finally {
    busy.value = false
  }
}
</script>

<template>
  <div class="flex min-h-screen items-center justify-center px-4 py-8">
    <div class="w-full max-w-sm">
      <a href="#/" class="mb-4 inline-flex items-center gap-1.5 text-xs font-bold text-ink-500 hover:text-brand-700">
        <PhArrowLeft class="h-4 w-4" /> Back to shop
      </a>
      <div class="glass-strong rounded-[2rem] p-6 sm:p-7">
        <Logo />
        <div class="mt-5 flex items-center gap-2">
          <span class="grid h-9 w-9 place-items-center rounded-xl bg-brand-50 text-brand-600"><PhShieldCheck class="h-4.5 w-4.5" /></span>
          <div>
            <h1 class="font-display text-xl font-extrabold text-brand-950">Admin sign in</h1>
            <p class="text-xs text-ink-500">RenceData operations console.</p>
          </div>
        </div>

        <form class="mt-5 space-y-3" @submit.prevent="submit">
          <div>
            <label class="label" for="ad-email">Email</label>
            <input id="ad-email" v-model="email" type="email" class="input" autocomplete="username" required />
          </div>
          <div>
            <label class="label" for="ad-password">Password</label>
            <input id="ad-password" v-model="password" type="password" class="input" autocomplete="current-password" required />
          </div>
          <p v-if="error" class="flex items-start gap-1.5 rounded-xl bg-rose-50 px-3 py-2 text-xs font-medium text-rose-700">
            <PhWarningCircle class="mt-0.5 h-3.5 w-3.5 shrink-0" /> {{ error }}
          </p>
          <button class="btn btn-primary w-full py-3" :disabled="busy">
            <PhCircleNotch v-if="busy" class="h-4 w-4 animate-spin" />
            Sign in
          </button>
        </form>
      </div>
    </div>
  </div>
</template>
