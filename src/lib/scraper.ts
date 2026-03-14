// Each proxy returns a function: url => { fetchUrl, extractHtml(response) }
const PROXIES = [
  {
    url: (u: string) => `https://api.allorigins.win/get?url=${encodeURIComponent(u)}`,
    extract: async (res: Response) => {
      const json = await res.json()
      return json.contents as string
    },
  },
  {
    url: (u: string) => `https://api.codetabs.com/v1/proxy?quest=${encodeURIComponent(u)}`,
    extract: async (res: Response) => res.text(),
  },
]

async function fetchWithProxy(url: string): Promise<string> {
  for (const proxy of PROXIES) {
    try {
      const controller = new AbortController()
      const timeout = setTimeout(() => controller.abort(), 12000)
      const res = await fetch(proxy.url(url), { signal: controller.signal })
      clearTimeout(timeout)
      if (res.ok) {
        return await proxy.extract(res)
      }
    } catch {
      // try next proxy
    }
  }
  throw new Error('All CORS proxies failed')
}

export async function fetchUrlContent(url: string): Promise<{
  title: string
  description: string
  content: string
  favicon_url: string
}> {
  const html = await fetchWithProxy(url)
  const parser = new DOMParser()
  const doc = parser.parseFromString(html, 'text/html')

  const title =
    doc.querySelector('title')?.textContent?.trim() ||
    doc.querySelector('meta[property="og:title"]')?.getAttribute('content') ||
    ''

  const description =
    doc.querySelector('meta[name="description"]')?.getAttribute('content') ||
    doc.querySelector('meta[property="og:description"]')?.getAttribute('content') ||
    ''

  const clone = doc.body.cloneNode(true) as HTMLElement
  clone.querySelectorAll('script, style, nav, footer, header, aside, [role="navigation"], [role="banner"]').forEach((el) => el.remove())
  const content = clone.textContent?.replace(/\s+/g, ' ').trim().slice(0, 8000) || ''

  const origin = new URL(url).origin
  const favicon_url =
    doc.querySelector('link[rel="icon"]')?.getAttribute('href') ||
    doc.querySelector('link[rel="shortcut icon"]')?.getAttribute('href') ||
    `${origin}/favicon.ico`

  const resolvedFavicon = favicon_url.startsWith('http')
    ? favicon_url
    : new URL(favicon_url, origin).href

  return { title, description, content, favicon_url: resolvedFavicon }
}
