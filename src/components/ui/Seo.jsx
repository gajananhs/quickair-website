import { useEffect } from 'react'
import { useLocation } from 'react-router-dom'
import { headTags, seoFor } from '@/data/seo'

const JSONLD_ID = 'seo-jsonld'
/** Tags that only some pages have, so they must be removed when a page lacks them. */
const OPTIONAL = ['link[rel="canonical"]', 'meta[property="og:url"]']

const selectorFor = (tag, attrs) => {
  const key = tag === 'link' ? 'rel' : attrs.name ? 'name' : 'property'
  return `${tag}[${key}="${attrs[key]}"]`
}

const upsert = (tag, attrs) => {
  let el = document.head.querySelector(selectorFor(tag, attrs))
  if (!el) {
    el = document.createElement(tag)
    document.head.appendChild(el)
  }
  Object.entries(attrs).forEach(([name, value]) => el.setAttribute(name, value))
}

/**
 * Keeps <title>, meta description, canonical link, Open Graph tags and structured data
 * in step with the current page. All values come from src/data/seo.js.
 * Render once at the top of every page; pass `notFound` on the 404 page.
 */
export default function Seo({ notFound = false }) {
  const { pathname } = useLocation()

  useEffect(() => {
    const meta = seoFor(notFound ? '/404' : pathname)
    document.title = meta.title
    const tags = headTags(meta)
    const present = tags.map(([tag, attrs]) => selectorFor(tag, attrs))
    OPTIONAL.filter((selector) => !present.includes(selector)).forEach((selector) => document.head.querySelector(selector)?.remove())
    tags.forEach(([tag, attrs]) => upsert(tag, attrs))

    let script = document.getElementById(JSONLD_ID)
    if (!meta.jsonLd) return script?.remove()
    if (!script) {
      script = document.createElement('script')
      script.type = 'application/ld+json'
      script.id = JSONLD_ID
      document.head.appendChild(script)
    }
    script.textContent = JSON.stringify(meta.jsonLd)
  }, [pathname, notFound])

  return null
}
