import { ref } from 'vue'
import { api } from './api'

export const siteClosed = ref(false)

let loaded = false

export async function refreshSiteStatus(force = false) {
  if (loaded && !force) return siteClosed.value
  try {
    const res = await api.getSiteStatus()
    siteClosed.value = !!res?.data?.closed
    loaded = true
  } catch {
    // Keep the last known state; the shop stays usable if the check fails.
  }
  return siteClosed.value
}

export function setSiteClosed(value) {
  siteClosed.value = !!value
}
