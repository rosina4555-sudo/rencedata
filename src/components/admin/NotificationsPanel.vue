<script setup>
import { ref, computed, onMounted } from 'vue'
import {
  PhMegaphone, PhPencilSimple, PhTrash, PhPause, PhPlay, PhArrowLeft, PhArrowRight,
  PhCircleNotch, PhArrowsClockwise, PhX,
} from '@phosphor-icons/vue'
import Pagination from '../Pagination.vue'
import { adminApi } from '../../services/api'
import { toastOk, toastErr } from '../../services/toast'
import { formatDate } from '../../utils/format'

const rows = ref([])
const page = ref(1)
const perPage = 6
const loading = ref(true)
const error = ref('')
const saving = ref(false)
const busyId = ref(null)
const editingId = ref(null)
const message = ref('')
const direction = ref('rtl')

const previewText = computed(() => message.value.trim() || 'Your notification will scroll here like a news ticker')
const previewCopies = computed(() => {
  const len = previewText.value.length
  const copyWidth = Math.max(90, len * 8 + 56)
  return Math.max(4, Math.ceil(600 / copyWidth) * 2)
})
const charsLeft = computed(() => 500 - message.value.length)
const totalPages = computed(() => Math.max(1, Math.ceil(rows.value.length / perPage)))
const pagedRows = computed(() => rows.value.slice((page.value - 1) * perPage, page.value * perPage))

function changePage(p) {
  page.value = p
}

async function load() {
  loading.value = true
  error.value = ''
  try {
    const res = await adminApi.getAdminNotifications()
    rows.value = res.data || []
    if ((page.value - 1) * perPage >= rows.value.length) page.value = 1
  } catch (err) {
    error.value = err?.message || 'Could not load notifications'
  } finally {
    loading.value = false
  }
}

function resetForm() {
  editingId.value = null
  message.value = ''
  direction.value = 'rtl'
}

function startEdit(n) {
  editingId.value = n.id
  message.value = n.message
  direction.value = n.direction === 'ltr' ? 'ltr' : 'rtl'
  window.scrollTo({ top: 0, behavior: 'smooth' })
}

async function save() {
  const text = message.value.trim()
  if (!text) {
    toastErr('Write a notification message first.')
    return
  }
  if (text.length > 500) {
    toastErr('Keep the message under 500 characters.')
    return
  }
  saving.value = true
  try {
    if (editingId.value) {
      await adminApi.updateNotification(editingId.value, { message: text, direction: direction.value })
      toastOk('Notification updated')
    } else {
      await adminApi.createNotification({ message: text, direction: direction.value })
      toastOk('Notification published')
    }
    resetForm()
    await load()
  } catch (err) {
    toastErr(err?.message || 'Could not save notification')
  } finally {
    saving.value = false
  }
}

async function togglePause(n) {
  busyId.value = n.id
  try {
    const next = !n.is_active
    const res = await adminApi.updateNotification(n.id, { is_active: next })
    Object.assign(n, res.data)
    toastOk(next ? 'Notification resumed' : 'Notification paused')
  } catch (err) {
    toastErr(err?.message || 'Could not update notification')
  } finally {
    busyId.value = null
  }
}

async function remove(n) {
  if (!window.confirm('Delete this notification permanently?')) return
  busyId.value = n.id
  try {
    await adminApi.deleteNotification(n.id)
    toastOk('Notification deleted')
    if (editingId.value === n.id) resetForm()
    await load()
  } catch (err) {
    toastErr(err?.message || 'Could not delete notification')
  } finally {
    busyId.value = null
  }
}

onMounted(load)
</script>

<template>
  <div>
    <div class="mb-4 flex flex-wrap items-center justify-between gap-3">
      <div>
        <h2 class="font-display text-xl font-extrabold text-ink-900">Notifications</h2>
        <p class="text-xs text-ink-500">News-ticker messages shown at the top of the home hero, right below the navbar.</p>
      </div>
      <button class="btn btn-ghost px-3 py-2" :disabled="loading" @click="load">
        <PhArrowsClockwise class="h-4 w-4" :class="{ 'animate-spin': loading }" /> Refresh
      </button>
    </div>

    <!-- Editor -->
    <div class="glass-strong mb-5 rounded-3xl p-5">
      <div class="flex items-center gap-3">
        <span class="grid h-11 w-11 place-items-center rounded-2xl bg-brand-50 text-brand-600"><PhMegaphone class="h-5 w-5" /></span>
        <div>
          <p class="font-display font-extrabold text-ink-900">{{ editingId ? 'Edit notification' : 'Write a notification' }}</p>
          <p class="text-xs text-ink-500">It scrolls in the direction you choose. Pause it anytime without deleting.</p>
        </div>
      </div>

      <form class="mt-4 space-y-3" @submit.prevent="save">
        <div>
          <label class="label" for="nt-message">Message</label>
          <textarea
            id="nt-message"
            v-model="message"
            rows="2"
            maxlength="500"
            class="input resize-none"
            placeholder="e.g. Weekend promo: all 10GB bundles now come with instant delivery!"
          ></textarea>
          <p class="mt-1 text-right text-[10px] text-ink-400">{{ charsLeft }} characters left</p>
        </div>

        <div>
          <p class="label">Scroll direction</p>
          <div class="grid gap-2 sm:grid-cols-2">
            <button
              type="button"
              class="flex items-center gap-2.5 rounded-2xl border px-3.5 py-2.5 text-left text-xs transition-all"
              :class="direction === 'rtl' ? 'border-brand-300 bg-brand-50 text-brand-800 ring-2 ring-brand-100' : 'border-line bg-white text-ink-600 hover:border-brand-200'"
              @click="direction = 'rtl'"
            >
              <span class="grid h-8 w-8 shrink-0 place-items-center rounded-xl" :class="direction === 'rtl' ? 'bg-brand-600 text-white' : 'bg-slate-100 text-ink-500'">
                <PhArrowLeft class="h-4 w-4" weight="bold" />
              </span>
              <span>
                <span class="block font-bold">Right to left</span>
                <span class="block text-[10px] opacity-70">Classic news ticker</span>
              </span>
            </button>
            <button
              type="button"
              class="flex items-center gap-2.5 rounded-2xl border px-3.5 py-2.5 text-left text-xs transition-all"
              :class="direction === 'ltr' ? 'border-brand-300 bg-brand-50 text-brand-800 ring-2 ring-brand-100' : 'border-line bg-white text-ink-600 hover:border-brand-200'"
              @click="direction = 'ltr'"
            >
              <span class="grid h-8 w-8 shrink-0 place-items-center rounded-xl" :class="direction === 'ltr' ? 'bg-brand-600 text-white' : 'bg-slate-100 text-ink-500'">
                <PhArrowRight class="h-4 w-4" weight="bold" />
              </span>
              <span>
                <span class="block font-bold">Left to right</span>
                <span class="block text-[10px] opacity-70">Reverse scroll</span>
              </span>
            </button>
          </div>
        </div>

        <!-- Preview -->
        <div>
          <p class="label">Preview</p>
          <div class="flex h-10 items-center overflow-hidden rounded-2xl bg-gradient-to-r from-brand-900 via-brand-800 to-brand-600">
            <span class="flex h-full shrink-0 items-center gap-1.5 border-r border-white/10 bg-brand-950/45 px-3 text-[10px] font-bold uppercase tracking-[0.14em] text-accent-400">
              <PhMegaphone class="h-3.5 w-3.5" weight="fill" /> Notice
            </span>
            <div class="ticker-viewport relative h-full flex-1 overflow-hidden">
              <div class="flex h-full items-center">
                <div
                  class="ticker-track flex w-max items-center"
                  :class="direction === 'ltr' ? 'ticker-ltr' : 'ticker-rtl'"
                  style="animation-duration: 12s"
                >
                  <span v-for="i in previewCopies" :key="i" class="whitespace-nowrap pr-10 text-xs font-medium text-white/85">{{ previewText }}</span>
                </div>
              </div>
            </div>
          </div>
        </div>

        <div class="flex flex-wrap items-center gap-2">
          <button class="btn btn-primary px-4 py-2.5" :disabled="saving">
            <PhCircleNotch v-if="saving" class="h-4 w-4 animate-spin" />
            <PhMegaphone v-else class="h-4 w-4" />
            {{ editingId ? 'Save changes' : 'Publish notification' }}
          </button>
          <button v-if="editingId" type="button" class="btn btn-ghost px-4 py-2.5" :disabled="saving" @click="resetForm">
            <PhX class="h-4 w-4" /> Cancel edit
          </button>
        </div>
      </form>
    </div>

    <!-- List -->
    <div v-if="error" class="glass rounded-3xl p-6 text-center text-sm text-rose-600">{{ error }}</div>
    <div v-else-if="loading" class="space-y-2">
      <div v-for="i in 4" :key="i" class="glass h-20 animate-pulse rounded-2xl"></div>
    </div>
    <div v-else-if="!rows.length" class="glass rounded-3xl p-10 text-center">
      <span class="mx-auto grid h-12 w-12 place-items-center rounded-2xl bg-brand-50 text-brand-600"><PhMegaphone class="h-6 w-6" /></span>
      <p class="mt-3 font-display font-bold text-ink-900">No notifications yet</p>
      <p class="mt-1 text-xs text-ink-500">Write one above and it will appear on the home hero ticker.</p>
    </div>
    <div v-else class="space-y-2">
      <div v-for="n in pagedRows" :key="n.id" class="glass rounded-2xl p-4">
        <div class="flex flex-wrap items-start justify-between gap-3">
          <div class="min-w-0 flex-1">
            <div class="flex flex-wrap items-center gap-1.5">
              <span class="inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-bold" :class="n.is_active ? 'bg-emerald-50 text-emerald-700' : 'bg-amber-50 text-amber-700'">
                <span class="h-1.5 w-1.5 rounded-full" :class="n.is_active ? 'bg-emerald-500' : 'bg-amber-500'"></span>
                {{ n.is_active ? 'Active' : 'Paused' }}
              </span>
              <span class="inline-flex items-center gap-1 rounded-full bg-brand-50 px-2 py-0.5 text-[10px] font-bold text-brand-700">
                <component :is="n.direction === 'ltr' ? PhArrowRight : PhArrowLeft" class="h-3 w-3" weight="bold" />
                {{ n.direction === 'ltr' ? 'Left to right' : 'Right to left' }}
              </span>
              <span class="text-[10px] text-ink-400">Updated {{ formatDate(n.updated_at) }}</span>
            </div>
            <p class="mt-2 break-words text-sm font-medium leading-relaxed text-ink-900">{{ n.message }}</p>
          </div>
          <div class="flex shrink-0 items-center gap-1.5">
            <button class="btn btn-ghost px-2.5 py-1.5 text-xs" :disabled="busyId === n.id" @click="startEdit(n)">
              <PhPencilSimple class="h-3.5 w-3.5" /> Edit
            </button>
            <button class="btn btn-ghost px-2.5 py-1.5 text-xs" :disabled="busyId === n.id" @click="togglePause(n)">
              <component :is="n.is_active ? PhPause : PhPlay" class="h-3.5 w-3.5" weight="fill" />
              {{ n.is_active ? 'Pause' : 'Resume' }}
            </button>
            <button
              class="grid h-8 w-8 place-items-center rounded-full text-rose-600 transition-colors hover:bg-rose-50 disabled:opacity-50"
              :disabled="busyId === n.id"
              aria-label="Delete notification"
              @click="remove(n)"
            >
              <PhTrash class="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>
      <div v-if="totalPages > 1" class="rounded-2xl border border-line bg-white px-4">
        <Pagination :page="page" :last-page="totalPages" :total="rows.length" @update:page="changePage" />
      </div>
    </div>
  </div>
</template>
