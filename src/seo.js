import { SITE, NETWORKS } from './site'

export const SITE_URL = 'https://rencedata.online'
export const DEFAULT_TITLE = 'RenceData — Buy MTN, Telecel & AirtelTigo Data Bundles in Ghana'
export const DEFAULT_DESCRIPTION =
  'Buy affordable MTN, Telecel and AirtelTigo data bundles in Ghana with instant delivery. Pay securely with mobile money, card or bank transfer on RenceData.'
export const DEFAULT_IMAGE = '/og-image.png'

function upsertMeta(attr, key, content) {
  let el = document.head.querySelector(`meta[${attr}="${key}"]`)
  if (!el) {
    el = document.createElement('meta')
    el.setAttribute(attr, key)
    document.head.appendChild(el)
  }
  el.setAttribute('content', content)
}

export function setSeo({
  title = DEFAULT_TITLE,
  description = DEFAULT_DESCRIPTION,
  path = '/',
  type = 'website',
  image = DEFAULT_IMAGE,
  robots = 'index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1',
  siteName = 'RenceData',
} = {}) {
  const url = `${SITE_URL}${path.startsWith('/') ? path : `/${path}`}`
  const imageUrl = image.startsWith('http') ? image : `${SITE_URL}${image}`

  document.title = title
  upsertMeta('name', 'description', description)
  upsertMeta('name', 'robots', robots)
  upsertMeta('property', 'og:type', type)
  upsertMeta('property', 'og:site_name', siteName)
  upsertMeta('property', 'og:title', title)
  upsertMeta('property', 'og:description', description)
  upsertMeta('property', 'og:url', url)
  upsertMeta('property', 'og:image', imageUrl)
  upsertMeta('name', 'twitter:title', title)
  upsertMeta('name', 'twitter:description', description)
  upsertMeta('name', 'twitter:image', imageUrl)

  let canonical = document.head.querySelector('link[rel="canonical"]')
  if (!canonical) {
    canonical = document.createElement('link')
    canonical.setAttribute('rel', 'canonical')
    document.head.appendChild(canonical)
  }
  canonical.setAttribute('href', url)
}

export function applyRouteSeo(hash) {
  const h = hash || '#/'

  if (h.startsWith('#/admin')) {
    return setSeo({
      title: 'Sign In | RenceData',
      description: 'Sign in to your RenceData account.',
      path: '/#/admin',
      robots: 'noindex, nofollow',
    })
  }

  if (h.startsWith('#/stores')) {
    return setSeo({
      title: 'Seller Console | RenceData',
      description: 'Manage your RenceData shop, prices, orders and earnings.',
      path: '/#/stores',
      robots: 'noindex, nofollow',
    })
  }

  if (h.startsWith('#/track')) {
    return setSeo({
      title: 'Track Your Order | RenceData',
      description: 'Track a RenceData data bundle order by its reference and see delivery status.',
      path: '/#/track',
      robots: 'noindex, follow',
    })
  }

  if (h.startsWith('#/store-guide')) {
    return setSeo({
      title: 'Open Your Own Data Store | RenceData',
      description: 'Set your own data bundle prices, share your shop link and earn profit on every sale with RenceData.',
      path: '/#/store-guide',
    })
  }

  if (h.startsWith('#/s/')) {
    return setSeo({
      title: 'Verified Data Shop | RenceData',
      description: 'Buy instant data bundles from a verified RenceData seller shop.',
      path: `/${h}`,
    })
  }

  const netMatch = h.match(/^#\/n\/([^/?#]+)/)
  if (netMatch) {
    const code = decodeURIComponent(netMatch[1]).toUpperCase()
    const name = NETWORKS[code]?.name || code
    return setSeo({
      title: `${name} Data Bundles — Instant Delivery | RenceData`,
      description: `Buy ${name} data bundles in Ghana with instant delivery. Pay with mobile money or card on RenceData.`,
      path: `/#/n/${encodeURIComponent(code)}`,
    })
  }

  return setSeo({
    title: DEFAULT_TITLE,
    description: DEFAULT_DESCRIPTION,
    path: '/',
  })
}
