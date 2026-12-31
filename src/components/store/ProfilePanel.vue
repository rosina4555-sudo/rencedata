<script setup>
import { ref, watch } from 'vue'
import { PhCircleNotch, PhStorefront } from '@phosphor-icons/vue'
import { storeApi } from '../../services/storeApi'
import { toastOk, toastErr } from '../../services/toast'
import { formatPhoneInput, normalizeGhanaPhone, validatePhoneForNetwork, phoneNetworkLabel } from '../../utils/phone'

const props = defineProps({ store: { type: Object, default: null } })
const emit = defineEmits(['updated'])

const profile = ref({ name: '', slug: '', phone: '', tagline: '', description: '', whatsapp: '' })
const payout = ref({ payout_type: 'mobile_money', payout_bank_code: 'MTN', payout_account_number: '', payout_account_name: '' })
const savingProfile = ref(false)
const savingPayout = ref(false)
const closed = ref(false)
const savingClosed = ref(false)

watch(
  () => props.store,
  (s) => {
    if (!s) return
    profile.value = {
      name: s.name || '',
      slug: s.slug || '',
      phone: s.phone || '',
      tagline: s.tagline || '',
      description: s.description || '',
      whatsapp: s.whatsapp || '',
    }
    payout.value = {
      payout_type: s.payout_type || 'mobile_money',
      payout_bank_code: s.payout_bank_code || 'MTN',
      payout_account_number: s.payout_account_number || '',
      payout_account_name: s.payout_account_name || '',
    }
    closed.value = !!s.is_closed
  },
  { immediate: true },
)

const momoNetworks = [
  { code: 'MTN', label: 'MTN Mobile Money' },
  { code: 'VOD', label: 'Telecel Cash' },
  { code: 'ATL', label: 'AirtelTigo Money' },
]

async function toggleClosed(value) {
  savingClosed.value = true
  try {
    const res = await storeApi.setStorefrontClosed(value)
    closed.value = !!res.data.is_closed
    emit('updated', res.data)
    toastOk(res.data.is_closed ? 'Your shop is now closed' : 'Your shop is now open')
  } catch (err) {
    toastErr(err?.message || 'Could not update shop status')
  } finally {
    savingClosed.value = false
  }
}

async function saveProfile() {
  for (const [key, label] of [['phone', 'Phone'], ['whatsapp', 'WhatsApp']]) {
    const raw = String(profile.value[key] || '').trim()
    if (raw === '') continue
    if (!normalizeGhanaPhone(raw)) {
      toastErr(`${label} must be a 10-digit number, for example 0245000000.`)
      return
    }
    profile.value[key] = normalizeGhanaPhone(raw)
  }
  savingProfile.value = true
  try {
    const res = await storeApi.updateProfile(profile.value)
    toastOk('Shop profile saved')
    emit('updated', res.data)
  } catch (err) {
    toastErr(err?.message || 'Could not save profile')
  } finally {
    savingProfile.value = false
  }
}

async function savePayout() {
  if (payout.value.payout_type === 'mobile_money') {
    const networkMap = { MTN: 'MTN', VOD: 'TELECEL', ATL: 'AIRTELTIGO' }
    const expected = networkMap[payout.value.payout_bank_code]
    const check = validatePhoneForNetwork(payout.value.payout_account_number, expected)
    if (!check.ok) {
      toastErr(check.message.replace('for this bundle', `for ${phoneNetworkLabel(expected)} Mobile Money`))
      return
    }
    payout.value.payout_account_number = check.phone
  }
  savingPayout.value = true
  try {
    const res = await storeApi.updatePayout(payout.value)
    toastOk('Payout details saved')
    emit('updated', res.data)
  } catch (err) {
    toastErr(err?.message || 'Could not save payout details')
  } finally {
    savingPayout.value = false
  }
}
</script>

<template>
  <div class="space-y-4">
    <div class="glass-strong rounded-3xl p-5">
      <div class="flex flex-wrap items-center justify-between gap-3">
        <div class="flex items-center gap-3">
          <span class="grid h-11 w-11 place-items-center rounded-2xl bg-brand-50 text-brand-600"><PhStorefront class="h-5 w-5" /></span>
          <div>
            <p class="font-display font-extrabold text-ink-900">Shopfront open for orders</p>
            <p class="text-xs text-ink-500">When closed, customers see a short break notice on your shop link and cannot place orders.</p>
          </div>
        </div>
        <div class="flex items-center gap-2">
          <span class="text-xs font-bold" :class="closed ? 'text-rose-600' : 'text-emerald-600'">{{ closed ? 'Closed' : 'Open' }}</span>
          <button
            class="relative h-7 w-12 rounded-full transition-colors disabled:opacity-50"
            :class="!closed ? 'bg-emerald-500' : 'bg-ink-300/60'"
            :disabled="savingClosed"
            role="switch"
            :aria-checked="!closed"
            aria-label="Toggle shopfront open"
            @click="toggleClosed(!closed)"
          >
            <span class="absolute top-0.5 h-6 w-6 rounded-full bg-white shadow transition-all" :class="!closed ? 'left-[22px]' : 'left-0.5'"></span>
          </button>
        </div>
      </div>
    </div>

    <div class="glass-strong rounded-3xl p-5">
      <h2 class="font-display text-lg font-extrabold text-ink-900">Shop settings</h2>
      <p class="text-xs text-ink-500">Your public shop name, link and contact.</p>
      <form class="mt-4 grid gap-3 sm:grid-cols-2" @submit.prevent="saveProfile">
        <div>
          <label class="label" for="pr-name">Shop name</label>
          <input id="pr-name" v-model="profile.name" class="input" required />
        </div>
        <div>
          <label class="label" for="pr-slug">Shop link name</label>
          <input id="pr-slug" v-model="profile.slug" class="input" />
          <p class="mt-1 text-[11px] text-ink-500">Shop link: #/s/{{ profile.slug || 'your-shop' }}</p>
        </div>
        <div>
          <label class="label" for="pr-phone">Phone</label>
          <input id="pr-phone" v-model="profile.phone" type="tel" inputmode="tel" maxlength="10" class="input" placeholder="0245000000" @input="profile.phone = formatPhoneInput($event.target.value)" />
        </div>
        <div>
          <label class="label" for="pr-wa">WhatsApp number</label>
          <input id="pr-wa" v-model="profile.whatsapp" type="tel" inputmode="tel" maxlength="10" class="input" placeholder="0245000000" @input="profile.whatsapp = formatPhoneInput($event.target.value)" />
        </div>
        <div class="sm:col-span-2">
          <label class="label" for="pr-tagline">Tagline</label>
          <input id="pr-tagline" v-model="profile.tagline" class="input" placeholder="Fast and affordable data" />
        </div>
        <div class="sm:col-span-2">
          <label class="label" for="pr-desc">Description</label>
          <textarea id="pr-desc" v-model="profile.description" rows="3" class="input" placeholder="Tell customers about your shop"></textarea>
        </div>
        <div class="sm:col-span-2">
          <button class="btn btn-primary" :disabled="savingProfile">
            <PhCircleNotch v-if="savingProfile" class="h-4 w-4 animate-spin" />
            Save shop
          </button>
        </div>
      </form>
    </div>

    <div class="glass-strong rounded-3xl p-5">
      <h2 class="font-display text-lg font-extrabold text-ink-900">Payout details</h2>
      <p class="text-xs text-ink-500">Where we send your withdrawals.</p>
      <form class="mt-4 grid gap-3 sm:grid-cols-2" @submit.prevent="savePayout">
        <div>
          <label class="label" for="po-type">Payout method</label>
          <select id="po-type" v-model="payout.payout_type" class="input">
            <option value="mobile_money">Mobile Money</option>
            <option value="ghipss">Bank account</option>
          </select>
        </div>
        <div v-if="payout.payout_type === 'mobile_money'">
          <label class="label" for="po-bank">Mobile Money network</label>
          <select id="po-bank" v-model="payout.payout_bank_code" class="input">
            <option v-for="n in momoNetworks" :key="n.code" :value="n.code">{{ n.label }}</option>
          </select>
        </div>
        <div v-else>
          <label class="label" for="po-bank">Bank code</label>
          <input id="po-bank" v-model="payout.payout_bank_code" class="input" placeholder="e.g. 040 (GCB)" />
        </div>
        <div>
          <label class="label" for="po-num">Account number</label>
          <input id="po-num" v-model="payout.payout_account_number" :type="payout.payout_type === 'mobile_money' ? 'tel' : 'text'" :maxlength="payout.payout_type === 'mobile_money' ? 10 : null" class="input" placeholder="0245000000" @input="payout.payout_type === 'mobile_money' ? (payout.payout_account_number = formatPhoneInput($event.target.value)) : null" />
        </div>
        <div>
          <label class="label" for="po-name">Account name</label>
          <input id="po-name" v-model="payout.payout_account_name" class="input" placeholder="Name on the account" />
        </div>
        <div class="sm:col-span-2">
          <button class="btn btn-primary" :disabled="savingPayout">
            <PhCircleNotch v-if="savingPayout" class="h-4 w-4 animate-spin" />
            Save payout details
          </button>
        </div>
      </form>
    </div>
  </div>
</template>
