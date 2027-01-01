import vue from '@vitejs/plugin-vue'
import { defineConfig } from 'vite'
import tailwindcss from '@tailwindcss/vite'
import fs from 'node:fs'
import path from 'node:path'

function storeSharePages() {
  return {
    name: 'store-share-pages',
    apply: 'build',
    async closeBundle() {
      const outDir = path.resolve(process.cwd(), 'dist')
      const raw = String(process.env.VITE_API_URL || 'https://api.kingdomdatagh.com').trim().replace(/\/+$/, '')
      const apiBase = /^https?:\/\//i.test(raw) ? raw : `https://${raw}`
      const site = String(process.env.VITE_SITE_URL || 'https://rencedata.online').replace(/\/+$/, '')
      try {
        const res = await fetch(`${apiBase}/v1/storefronts`, { headers: { Accept: 'application/json' } })
        if (!res.ok) return
        const json = await res.json()
        for (const store of json.data || []) {
          const slug = String(store?.slug || '').trim()
          if (!slug) continue
          const pageRes = await fetch(`${apiBase}/s/${encodeURIComponent(slug)}`)
          if (!pageRes.ok) continue
          let html = await pageRes.text()
          html = html.split(apiBase).join(site).split('https://api.kingdomdatagh.com').join(site)
          html = html.replaceAll('href="https://rencedata.online/#/s/', `href="${site}/s/`)
          const sDir = path.join(outDir, 's', slug)
          fs.mkdirSync(sDir, { recursive: true })
          fs.writeFileSync(path.join(sDir, 'index.html'), html)
          fs.writeFileSync(path.join(outDir, 's', `${slug}.html`), html)
          const storeDir = path.join(outDir, 'store', slug)
          fs.mkdirSync(storeDir, { recursive: true })
          fs.writeFileSync(path.join(storeDir, 'index.html'), html)
          fs.writeFileSync(path.join(outDir, 'store', `${slug}.html`), html)
          const imgRes = await fetch(`${apiBase}/s/${encodeURIComponent(slug)}/og-image.png`)
          if (imgRes.ok) {
            const buf = Buffer.from(await imgRes.arrayBuffer())
            fs.writeFileSync(path.join(sDir, 'og-image.png'), buf)
            fs.writeFileSync(path.join(storeDir, 'og-image.png'), buf)
          }
        }
      } catch (err) {
        console.warn('[store-share-pages] skipped:', err?.message || err)
      }
    },
  }
}

// https://vite.dev/config/
export default defineConfig({
  plugins: [vue(), tailwindcss(), storeSharePages()],
})
