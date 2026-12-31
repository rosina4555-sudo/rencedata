/** Ghana mobile prefixes per network. */
export const NETWORK_PREFIXES = {
  MTN: ['024', '025', '053', '054', '055', '059'],
  TELECEL: ['020', '050'],
  AIRTELTIGO: ['026', '027', '056', '057'],
}

const NETWORK_NAMES = {
  MTN: 'MTN',
  TELECEL: 'Telecel',
  AIRTELTIGO: 'AirtelTigo',
  AT: 'AirtelTigo',
}

const NETWORK_SAMPLES = {
  MTN: '024 500 0000',
  TELECEL: '020 500 0000',
  AIRTELTIGO: '027 500 0000',
}

export function canonicalNetwork(code) {
  const c = String(code || '').trim().toUpperCase()
  return c === 'AT' ? 'AIRTELTIGO' : c
}

export function phoneNetworkLabel(code) {
  const c = String(code || '').trim().toUpperCase()
  return NETWORK_NAMES[c] || 'mobile'
}

export function sampleForNetwork(code) {
  return NETWORK_SAMPLES[canonicalNetwork(code)] || '024 500 0000'
}

/** Normalise a Ghana number to 0XXXXXXXXX. Returns '' when invalid. */
export function normalizeGhanaPhone(raw) {
  let digits = String(raw || '').replace(/\D/g, '')
  if (digits.startsWith('233') && digits.length === 12) digits = '0' + digits.slice(3)
  else if (digits.length === 9) digits = '0' + digits
  return /^0[25]\d{8}$/.test(digits) ? digits : ''
}

/** Input mask: digits only, 10 digits max. +233 prefixes become 0. */
export function formatPhoneInput(raw) {
  let digits = String(raw || '').replace(/\D/g, '')
  if (digits.startsWith('233')) digits = '0' + digits.slice(3)
  return digits.slice(0, 10)
}

/** Network key that owns the number prefix, or '' when unknown. */
export function phoneNetwork(raw) {
  const phone = normalizeGhanaPhone(raw)
  if (!phone) return ''
  const prefix = phone.slice(0, 3)
  for (const [network, prefixes] of Object.entries(NETWORK_PREFIXES)) {
    if (prefixes.includes(prefix)) return network
  }
  return ''
}

/**
 * Check a number for a bundle network.
 * Returns { ok, phone, message }.
 */
export function validatePhoneForNetwork(raw, networkCode = '') {
  const phone = normalizeGhanaPhone(raw)
  if (!phone) {
    return { ok: false, phone: '', message: 'Enter a valid 10-digit Ghana phone number, for example 024 500 0000.' }
  }
  const detected = phoneNetwork(phone)
  if (!detected) {
    return { ok: false, phone, message: 'This number is not a known mobile number. Check it and try again.' }
  }
  const expected = canonicalNetwork(networkCode)
  if (expected && NETWORK_PREFIXES[expected] && detected !== expected) {
    const det = phoneNetworkLabel(detected)
    const exp = phoneNetworkLabel(expected)
    const article = (label) => (['MTN', 'AirtelTigo'].includes(label) ? 'an' : 'a')
    return {
      ok: false,
      phone,
      message: `This is ${article(det)} ${det} number. Enter ${article(exp)} ${exp} number for this bundle.`,
    }
  }
  return { ok: true, phone, message: `${phoneNetworkLabel(detected)} number looks good.` }
}

export function maskPhone(phone) {
  if (!phone || phone.length < 6) return phone || ''
  return `${phone.slice(0, 4)}***${phone.slice(-2)}`
}
