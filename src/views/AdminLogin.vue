<script setup>
import { ref } from 'vue'
import { PhArrowLeft, PhCircleNotch, PhWarningCircle } from '@phosphor-icons/vue'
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
    toastOk('Signed in successfully')
    emit('authenticated')
  } catch (err) {
    error.value = err?.message || 'Could not sign in.'
  } finally {
    busy.value = false
  }
}
</script>

<template>
  <div class="flex min-h-screen items-center justify-center bg-[#f6f8fc] px-4 py-8">
    <div class="w-full max-w-sm">
      <a href="#/" class="mb-4 inline-flex items-center gap-1.5 text-xs font-bold text-ink-500 hover:text-brand-700">
        <PhArrowLeft class="h-4 w-4" /> Back to shop
      </a>
      <div class="rounded-[2rem] border border-line bg-white p-6 shadow-[0_30px_60px_-40px_rgba(11,28,94,0.45)] sm:p-7">
        <div class="flex justify-center">
          <Logo size="lg" />
        </div>
        <h1 class="mt-5 text-center font-display text-2xl font-extrabold text-ink-900">Welcome back</h1>
        <p class="mt-1 text-center text-xs text-ink-500">Sign in to continue to your account.</p>

        <form class="mt-6 space-y-3" @submit.prevent="submit">
          <div>
            <label class="label" for="ad-email">Email</label>
            <input id="ad-email" v-model="email" type="email" class="input" autocomplete="username" placeholder="you@example.com" required />
          </div>
          <div>
            <label class="label" for="ad-password">Password</label>
            <input id="ad-password" v-model="password" type="password" class="input" autocomplete="current-password" placeholder="Enter your password" required />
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
