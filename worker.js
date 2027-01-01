const API_ORIGIN = 'https://api.kingdomdatagh.com'

export default {
  async fetch(request, env) {
    const url = new URL(request.url)
    const match = url.pathname.match(/^\/(?:s|store)\/([^/]+)(\/og-image\.png)?\/?$/)

    if (match) {
      const slug = decodeURIComponent(match[1])
      const isImage = Boolean(match[2])
      const target = `${API_ORIGIN}/s/${encodeURIComponent(slug)}${isImage ? '/og-image.png' : ''}`

      try {
        const upstream = await fetch(target, { headers: { Accept: isImage ? 'image/png' : 'text/html' } })
        if (isImage) {
          return upstream
        }
        if (!upstream.ok) {
          return env.ASSETS.fetch(request)
        }
        let html = await upstream.text()
        html = html.split(API_ORIGIN).join(url.origin)
        html = html.split('https://api.kingdomdatagh.com').join(url.origin)
        html = html.replaceAll('href="https://rencedata.online/#/s/', `href="${url.origin}/s/`)
        return new Response(html, {
          status: 200,
          headers: {
            'content-type': 'text/html; charset=utf-8',
            'cache-control': 'public, max-age=300',
          },
        })
      } catch {
        return env.ASSETS.fetch(request)
      }
    }

    return env.ASSETS.fetch(request)
  },
}
