const API_ORIGIN = 'https://api.kingdomdatagh.com'

export default {
  async fetch(request, env) {
    const url = new URL(request.url)
    const path = url.pathname

    if (path.startsWith('/s/') || path.startsWith('/store/')) {
      const target = API_ORIGIN + path + url.search
      const upstream = await fetch(target, { headers: request.headers })
      const type = (upstream.headers.get('content-type') || '').toLowerCase()

      if (type.includes('text/html')) {
        let body = await upstream.text()
        body = body.split(API_ORIGIN).join(url.origin)
        const headers = new Headers(upstream.headers)
        headers.set('content-type', 'text/html; charset=utf-8')
        headers.set('cache-control', 'public, max-age=300')
        return new Response(body, { status: upstream.status, headers })
      }

      const headers = new Headers(upstream.headers)
      return new Response(upstream.body, { status: upstream.status, headers })
    }

    if (env && env.ASSETS) {
      return env.ASSETS.fetch(request)
    }

    return fetch(request)
  },
}
