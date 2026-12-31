import { feeEnabled, feePct } from '../services/siteStatus'

export function feePercent() {
  return feeEnabled.value ? Number(feePct.value || 0) : 0
}

export function chargeTotal(amount) {
  const subtotal = Number(amount || 0)
  const pct = feePercent()
  if (pct <= 0) return subtotal
  const netMinor = Math.round(subtotal * 100)
  const totalMinor = Math.ceil(netMinor / (1 - pct / 100))
  return totalMinor / 100
}

export function feeAmount(amount) {
  const subtotal = Number(amount || 0)
  return Math.max(0, Math.round((chargeTotal(subtotal) - subtotal) * 100) / 100)
}
