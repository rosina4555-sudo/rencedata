/**
 * RenceData brand — one place for names, contacts and network styling.
 */
export const SITE = {
  name: 'RenceData',
  tagline: 'Buy, Pay, Stay Connected!',
  heroTitle: 'Affordable data, delivered instantly.',
  heroSub: 'MTN, Telecel and AirtelTigo bundles for every budget. Pay with mobile money or card and get connected in seconds.',
  supportPhone: '0593432753',
  supportPhoneAlt: '0507423334',
  whatsapp: '233593432753',
  website: 'www.rencedata.online',
  networksServed: 'MTN · Telecel · AirtelTigo',
  copyright: '© 2026 RenceData · Your trusted data partner in Ghana',
}

/** Per-network display details. Colors follow each brand's public look. */
export const NETWORKS = {
  MTN: {
    name: 'MTN',
    short: 'MTN',
    cap: 'from-[#ffd400] via-[#ffc400] to-[#f5a800]',
    text: 'text-[#3d2c00]',
    btn: 'from-[#f7b500] to-[#e09600]',
    ring: 'ring-amber-300',
    badge: 'bg-amber-100 text-amber-800',
    tint: 'bg-amber-50',
    pillBg: 'linear-gradient(90deg, #f7b500, #e09600)',
    pillText: '#3d2c00',
  },
  TELECEL: {
    name: 'Telecel',
    short: 'Telecel',
    cap: 'from-[#ff3b5f] to-[#c0001c]',
    text: 'text-white',
    btn: 'from-[#e11d3f] to-[#a80018]',
    ring: 'ring-rose-300',
    badge: 'bg-rose-100 text-rose-700',
    tint: 'bg-rose-50',
    pillBg: 'linear-gradient(90deg, #e11d3f, #a80018)',
    pillText: '#ffffff',
  },
  AIRTELTIGO: {
    name: 'AirtelTigo',
    short: 'AirtelTigo',
    cap: 'from-[#2f6bff] to-[#0a2cc4]',
    text: 'text-white',
    btn: 'from-[#1f55e8] to-[#0824a0]',
    ring: 'ring-blue-300',
    badge: 'bg-blue-100 text-blue-700',
    tint: 'bg-blue-50',
    pillBg: 'linear-gradient(90deg, #1f55e8, #0824a0)',
    pillText: '#ffffff',
  },
  AT: {
    name: 'AirtelTigo',
    short: 'AirtelTigo',
    cap: 'from-[#2f6bff] to-[#0a2cc4]',
    text: 'text-white',
    btn: 'from-[#1f55e8] to-[#0824a0]',
    ring: 'ring-blue-300',
    badge: 'bg-blue-100 text-blue-700',
    tint: 'bg-blue-50',
    pillBg: 'linear-gradient(90deg, #1f55e8, #0824a0)',
    pillText: '#ffffff',
  },
  DEFAULT: {
    name: 'Data',
    short: 'Data',
    cap: 'from-brand-500 to-brand-700',
    text: 'text-white',
    btn: 'from-brand-500 to-brand-700',
    ring: 'ring-brand-300',
    badge: 'bg-brand-100 text-brand-700',
    tint: 'bg-brand-50',
    pillBg: 'linear-gradient(90deg, #2f55f5, #0c2cae)',
    pillText: '#ffffff',
  },
}

export const networkStyle = (code) => NETWORKS[String(code || '').toUpperCase()] || NETWORKS.DEFAULT
