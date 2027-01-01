/**
 * Storefront API client: public shop + seller console.
 */
import { request, getToken, setToken, getAdmin, setAdmin, clearAuth, STORE_TOKEN_KEY, STORE_KEY } from './api'

const sessionOptions = { tokenKey: STORE_TOKEN_KEY, adminKey: STORE_KEY, loginRoute: '#/stores' }

export function getStore() {
  return getAdmin(STORE_KEY)
}
export function getStoreToken() {
  return getToken(STORE_TOKEN_KEY)
}
export function clearStoreSession() {
  clearAuth(STORE_TOKEN_KEY, STORE_KEY)
}
export function storeLogout() {
  clearStoreSession()
  window.location.hash = '#/stores'
  window.location.reload()
}
export async function storeIsAuthenticated() {
  if (!getStoreToken()) return false
  try {
    await storeApi.me()
    return true
  } catch {
    clearStoreSession()
    return false
  }
}

function persist(payload) {
  const data = payload?.data || payload
  if (data?.token) setToken(data.token, STORE_TOKEN_KEY)
  if (data?.store) setAdmin(data.store, STORE_KEY)
  return data
}

export async function storeLogin(email, password) {
  const payload = await request(
    'POST',
    '/v1/stores/login',
    { email: String(email || '').trim().toLowerCase(), password },
    { allow401: true },
  )
  return persist(payload)
}

export async function storeRegister(fields) {
  const payload = await request('POST', '/v1/stores/register', fields, { allow401: true })
  return persist(payload)
}

/* ── Public storefront ──────────────────────────────── */
export const storefrontApi = {
  get: (slug) => request('GET', `/v1/storefronts/${encodeURIComponent(slug)}`, null, { allow401: true }),
  packages: (slug) => request('GET', `/v1/storefronts/${encodeURIComponent(slug)}/packages`, null, { allow401: true }),
  lastDelivered: (slug) =>
    request('GET', `/v1/storefronts/${encodeURIComponent(slug)}/last-delivered`, null, { allow401: true }),
  createOrder: (slug, packageId, phone) =>
    request('POST', `/v1/storefronts/${encodeURIComponent(slug)}/orders`, { package_id: packageId, phone }, { allow401: true }),
  lookupOrders: (slug, q) =>
    request('GET', `/v1/storefronts/${encodeURIComponent(slug)}/orders/lookup?q=${encodeURIComponent(q)}`, null, { allow401: true }),
}

/* ── Seller console ─────────────────────────────────── */
const storeRequest = (method, path, body = null) => request(method, path, body, sessionOptions)

export const storeApi = {
  me: () => storeRequest('GET', '/v1/store/me'),
  updateProfile: (data) => storeRequest('PUT', '/v1/store/profile', data),
  updatePayout: (data) => storeRequest('PUT', '/v1/store/payout', data),
  setStorefrontClosed: (closed) => storeRequest('PUT', '/v1/store/storefront', { closed }),
  packages: () => storeRequest('GET', '/v1/store/packages'),
  setPackagePrice: (packageId, data) => storeRequest('PUT', `/v1/store/packages/${packageId}`, data),
  bulkPackages: (isActive, networkCode = null) =>
    storeRequest('POST', '/v1/store/packages/bulk', networkCode ? { is_active: isActive, network_code: networkCode } : { is_active: isActive }),
  orders: (params = {}) => {
    const qs = new URLSearchParams(params).toString()
    return storeRequest('GET', `/v1/store/orders${qs ? '?' + qs : ''}`)
  },
  earnings: (params = {}) => {
    const qs = new URLSearchParams(params).toString()
    return storeRequest('GET', `/v1/store/earnings${qs ? '?' + qs : ''}`)
  },
  withdrawals: (params = {}) => {
    const qs = new URLSearchParams(params).toString()
    return storeRequest('GET', `/v1/store/withdrawals${qs ? '?' + qs : ''}`)
  },
  requestWithdrawal: (amountMinor) => storeRequest('POST', '/v1/store/withdrawals', { amount_minor: amountMinor }),
}
