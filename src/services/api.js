/**
 * RenceData API client.
 * Admin and store consoles keep separate tokens in localStorage.
 */
const rawApiBase = String(import.meta.env.VITE_API_URL || 'http://127.0.0.1:8080').trim().replace(/\/+$/, '')
const API_BASE = /^https?:\/\//i.test(rawApiBase)
  ? rawApiBase
  : `${/^(localhost|127\.0\.0\.1)(:\d+)?$/i.test(rawApiBase) ? 'http' : 'https'}://${rawApiBase}`
const REQUEST_TIMEOUT_MS = 25000

export const TOKEN_KEY = 'rd_admin_token'
export const ADMIN_KEY = 'rd_admin'
export const STORE_TOKEN_KEY = 'rd_store_token'
export const STORE_KEY = 'rd_store'

export function getToken(key = TOKEN_KEY) {
  return localStorage.getItem(key)
}
export function setToken(token, key = TOKEN_KEY) {
  localStorage.setItem(key, token)
}
export function getAdmin(key = ADMIN_KEY) {
  try {
    return JSON.parse(localStorage.getItem(key))
  } catch {
    return null
  }
}
export function setAdmin(admin, key = ADMIN_KEY) {
  localStorage.setItem(key, JSON.stringify(admin))
}
export function clearAuth(tokenKey = TOKEN_KEY, adminKey = ADMIN_KEY) {
  localStorage.removeItem(tokenKey)
  localStorage.removeItem(adminKey)
}
export function isAuthenticated(tokenKey = TOKEN_KEY) {
  return !!getToken(tokenKey)
}

export function apiBase() {
  return API_BASE
}

function failureMessage(status) {
  if (status === 404) return 'We could not find that. Please refresh and try again.'
  if (status === 403) return 'You do not have permission to do that.'
  if (status === 409) return 'That changed while you were working. Refresh and try again.'
  if (status === 422) return 'Please check the details and try again.'
  if (status === 429) return 'Too many requests. Please wait a moment and try again.'
  if (status >= 500) return 'The server ran into a problem. Please try again in a moment.'
  return 'That did not go through. Please try again.'
}

function httpError(status, message) {
  const error = new Error(message)
  error.status = status
  return error
}

export async function request(method, path, body = null, options = {}) {
  const headers = { 'Content-Type': 'application/json', ...options.headers }
  const tokenKey = options.tokenKey || TOKEN_KEY
  const adminKey = options.adminKey || ADMIN_KEY
  const token = getToken(tokenKey)
  if (token) headers.Authorization = `Bearer ${token}`

  const config = { method, headers, signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS) }
  if (body && method !== 'GET') config.body = JSON.stringify(body)

  let res
  try {
    res = await fetch(`${API_BASE}${path}`, config)
  } catch (err) {
    if (err?.name === 'TimeoutError' || err?.name === 'AbortError') {
      throw new Error('The server is taking too long to answer. Please try again.')
    }
    throw new Error('Cannot reach the server. Please check your connection.')
  }

  if (res.status === 401 && !options.allow401) {
    clearAuth(tokenKey, adminKey)
    window.location.hash = options.loginRoute || '#/admin'
    window.location.reload()
    throw new Error('Session expired — please sign in again.')
  }

  let data
  try {
    data = await res.json()
  } catch {
    throw new Error('Server trouble. Please try again in a moment.')
  }

  if (!res.ok) {
    const detail = data?.detail
    const msg = typeof detail === 'string' ? detail : data?.error
    if (data?.error === 'rate_limited') throw new Error('Too many requests. Please wait a moment and try again.')
    throw httpError(res.status, msg || failureMessage(res.status))
  }

  return data
}

/* ── Public API ─────────────────────────────────────── */
export const api = {
  getSiteStatus: () => request('GET', '/v1/site/status'),
  getNotifications: () => request('GET', '/v1/notifications'),
  getNetworks: () => request('GET', '/v1/networks'),
  getCatalogVersion: () => request('GET', '/v1/catalog/version'),
  getPackages: (networkId) => request('GET', `/v1/networks/${networkId}/packages`),
  getLastDelivered: () => request('GET', '/v1/orders/last-delivered'),
  lookupOrders: (q) => request('GET', `/v1/orders/lookup?q=${encodeURIComponent(q)}`, null, { allow401: true }),
  createOrder: (packageId, phone) => request('POST', '/v1/orders', { package_id: packageId, phone }),
  initPayment: (ref, email = null) => request('POST', `/v1/orders/${encodeURIComponent(ref)}/init`, email ? { email } : {}),
  getOrder: (ref) => request('GET', `/v1/orders/${encodeURIComponent(ref)}`),
}

/* ── Admin API ──────────────────────────────────────── */
const adminRequest = (method, path, body = null) => request(method, path, body, { loginRoute: '#/admin' })

export const adminApi = {
  login: (email, password) => request('POST', '/v1/admin/login', { email, password }, { allow401: true }),
  me: () => adminRequest('GET', '/v1/admin/me'),

  getOverview: () => adminRequest('GET', '/v1/admin/overview'),

  getSite: () => adminRequest('GET', '/v1/admin/site'),
  setSite: (closed) => adminRequest('PUT', '/v1/admin/site', { closed }),
  setFeeEnabled: (enabled) => adminRequest('PUT', '/v1/admin/site', { fee_enabled: enabled }),

  getAdminNotifications: () => adminRequest('GET', '/v1/admin/notifications'),
  createNotification: (data) => adminRequest('POST', '/v1/admin/notifications', data),
  updateNotification: (id, data) => adminRequest('PUT', `/v1/admin/notifications/${id}`, data),
  deleteNotification: (id) => adminRequest('DELETE', `/v1/admin/notifications/${id}`),

  getNetworks: () => adminRequest('GET', '/v1/admin/networks'),
  updateNetwork: (id, data) => adminRequest('PUT', `/v1/admin/networks/${id}`, data),
  toggleNetworkPackages: (id, isActive) =>
    adminRequest('POST', `/v1/admin/networks/${id}/toggle-packages`, { is_active: isActive }),

  getPackages: (params = {}) => {
    const qs = new URLSearchParams(params).toString()
    return adminRequest('GET', `/v1/admin/packages${qs ? '?' + qs : ''}`)
  },
  updatePackage: (id, data) => adminRequest('PUT', `/v1/admin/packages/${id}`, data),
  toggleAgentPackages: (isActive, networkId = null) =>
    adminRequest('POST', '/v1/admin/agent-prices/toggle', { is_active: isActive, network_id: networkId }),
  syncCatalog: () => adminRequest('POST', '/v1/admin/catalog/sync'),
  getProviderWallet: () => adminRequest('GET', '/v1/admin/provider/wallet'),
  getProviderWalletEntries: (params = {}) => {
    const qs = new URLSearchParams(params).toString()
    return adminRequest('GET', `/v1/admin/provider/wallet/entries${qs ? '?' + qs : ''}`)
  },

  getOrders: (params = {}) => {
    const qs = new URLSearchParams(params).toString()
    return adminRequest('GET', `/v1/admin/orders${qs ? '?' + qs : ''}`)
  },
  getOrder: (id) => adminRequest('GET', `/v1/admin/orders/${id}`),
  refreshOrder: (id) => adminRequest('POST', `/v1/admin/orders/${id}/refresh`),
  retryOrder: (id) => adminRequest('POST', `/v1/admin/orders/${id}/retry`),
  changeOrderStatus: (id, status, note = '') =>
    adminRequest('POST', `/v1/admin/orders/${id}/status`, { status, note }),

  getRefundable: (params = {}) => {
    const qs = new URLSearchParams(params).toString()
    return adminRequest('GET', `/v1/admin/refunds${qs ? '?' + qs : ''}`)
  },
  getRefundHistory: (params = {}) => {
    const qs = new URLSearchParams(params).toString()
    return adminRequest('GET', `/v1/admin/refunds/history${qs ? '?' + qs : ''}`)
  },
  refundOrder: (orderId, reason = '') => adminRequest('POST', '/v1/admin/refunds', { order_id: orderId, reason }),

  getStores: (params = {}) => {
    const qs = new URLSearchParams(params).toString()
    return adminRequest('GET', `/v1/admin/stores${qs ? '?' + qs : ''}`)
  },
  getStore: (id) => adminRequest('GET', `/v1/admin/stores/${id}`),
  updateStore: (id, data) => adminRequest('PUT', `/v1/admin/stores/${id}`, data),

  getWithdrawals: (params = {}) => {
    const qs = new URLSearchParams(params).toString()
    return adminRequest('GET', `/v1/admin/store-withdrawals${qs ? '?' + qs : ''}`)
  },
  approveWithdrawal: (id) => adminRequest('POST', `/v1/admin/store-withdrawals/${id}/approve`),
  rejectWithdrawal: (id, reason = '') =>
    adminRequest('POST', `/v1/admin/store-withdrawals/${id}/reject`, { reason }),
  retryWithdrawal: (id) => adminRequest('POST', `/v1/admin/store-withdrawals/${id}/retry`),
}
