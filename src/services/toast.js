import { reactive } from 'vue'

export const toasts = reactive([])

let nextId = 1

export function toast(message, type = 'info', ttl = 4200) {
  const id = nextId++
  toasts.push({ id, message, type })
  setTimeout(() => {
    const i = toasts.findIndex((t) => t.id === id)
    if (i >= 0) toasts.splice(i, 1)
  }, ttl)
}

export function dismissToast(id) {
  const i = toasts.findIndex((t) => t.id === id)
  if (i >= 0) toasts.splice(i, 1)
}

export const toastOk = (m) => toast(m, 'success')
export const toastErr = (m) => toast(m, 'error', 5500)
