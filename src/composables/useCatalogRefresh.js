import { onMounted, onUnmounted } from 'vue'
import { api } from '../services/api'

/**
 * Keeps a catalog page in step with DataPadi changes.
 * Checks the cheap catalog version every `intervalMs`, when the tab becomes
 * visible again, and when checkout reports a stale bundle.
 */
export function useCatalogRefresh(onChange, intervalMs = 30000) {
  let timer = null
  let lastVersion = null
  let busy = false

  async function check() {
    if (document.hidden || busy) return
    busy = true
    try {
      const res = await api.getCatalogVersion()
      const version = res?.data?.version
      if (version === undefined) return
      if (lastVersion !== null && version !== lastVersion) {
        await onChange()
      }
      lastVersion = version
    } catch {
      // Offline or server restarting: try again on the next tick.
    } finally {
      busy = false
    }
  }

  function onVisible() {
    if (!document.hidden) check()
  }

  function onCatalogEvent() {
    onChange()
  }

  onMounted(() => {
    check()
    timer = setInterval(check, intervalMs)
    document.addEventListener('visibilitychange', onVisible)
    window.addEventListener('catalog:refresh', onCatalogEvent)
  })

  onUnmounted(() => {
    if (timer) clearInterval(timer)
    document.removeEventListener('visibilitychange', onVisible)
    window.removeEventListener('catalog:refresh', onCatalogEvent)
  })
}
