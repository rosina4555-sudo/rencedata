import { ref } from 'vue'
import { api } from './api'

export const siteClosed = ref(false)
export const feePct = ref(0)
export const feeEnabled = ref(false)

let loaded = false

export async function refreshSiteStatus(force = false) {
  if (loaded && !force) return siteClosed.value
  try {
    const res = await api.getSiteStatus()
    siteClosed.value = !!res?.data?.closed
    feePct.value = Number(res?.data?.fee_pct || 0)
    feeEnabled.value = !!res?.data?.fee_enabled
    loaded = true
  } catch {
    // Keep the last known state; the shop stays usable if the check fails.
  }
  return siteClosed.value
}

export function setSiteClosed(value) {
  siteClosed.value = !!value
}
