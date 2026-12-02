/**
 * Search metadata for every page: title, description, share image, canonical URL
 * and structured data. Single source for both the browser (<Seo>) and the build
 * (scripts/vite-plugin-seo.js writes it into each page's HTML, sitemap.xml and robots.txt).
 * To add a page: add its route to `staticPages` below.
 */
import blogIndex from './generated/blog-index.json'
import gallery from './generated/gallery.json'
import articles from 'virtual:articles-meta' // metadata only: the article bodies are not needed here
import { about, caseStudies } from './about'
import { company, contact } from './company'
import { ROUTES } from './navigation'
import { fullName, groups, products, productsIntro } from './products'
import { galleryIntro, services } from './services'

export const SITE_NAME = company.siteName
export const DEFAULT_TITLE = 'Quick Air | Aluminium Compressed Air Piping System'
export const DEFAULT_IMAGE = '/qa/home/quickair-blue-aluminium-compressed-air-piping-installed-in-a-factory.jpg'
const LOGO = '/qa/brand/quick-air-logo.png'

export const absoluteUrl = (path = '/') => (/^https?:/.test(path) ? path : company.url + (path === '/' ? '/' : path))
const clean = (text) => String(text).replace(/\s+/g, ' ').trim()

/** Fixed routes. `crumb` is the short name used in breadcrumbs. */
const staticPages = {
  [ROUTES.home]: { description: company.metaDescription },
  [ROUTES.about]: { title: about.metaTitle, description: about.metaDescription, crumb: 'About' },
  [ROUTES.products]: {
    title: 'Aluminium Pipe Fittings for Compressed Air',
    description: "Explore Quickair's aluminium pipe fittings for compressed air, vacuum & inert gases, plus SS and PEX piping, valves & actuators. In-house extrusion.",
    image: productsIntro.photos[0].src,
    crumb: 'Products',
  },
  [ROUTES.services]: { title: services.heroTitle, description: services.heroLead, crumb: 'Services' },
  [ROUTES.calculators]: { title: 'Calculator', description: services.resourcesLead, crumb: 'Calculator' },
  [ROUTES.pipeSize]: {
    title: 'QuickAir Pipe Size & Pressure Drop Calculator',
    description: 'Pipe Size Calculator By Flow Of Air & Inert Gases. Find the right QuickAir pipe size for your flow and line length.',
    crumb: 'Pipe Size & Pressure Drop',
    parent: ROUTES.calculators,
  },
  [ROUTES.pressureDrop]: {
    title: 'QuickAir Pressure Drop Calculator',
    description: 'Pressure Drop Calculation. Check the pressure drop across your compressed air line.',
    crumb: 'Pressure Drop',
    parent: ROUTES.calculators,
  },
  [ROUTES.electricityCost]: {
    title: 'Compressed Air Electricity Cost Calculator',
    description: "This compressed air electricity cost calculator estimates your compressor's running cost and the savings from an efficient piping upgrade.",
    crumb: 'Electricity Power',
    parent: ROUTES.calculators,
  },
  [ROUTES.gallery]: { title: 'Gallery', description: galleryIntro.lead, image: gallery[0].src, crumb: 'Gallery' },
  [ROUTES.caseStudies]: { title: 'Case Study', description: 'Results from QuickAir installations.', image: caseStudies[0].cover, crumb: 'Case Study' },
  [ROUTES.blog]: { title: 'Blog', description: blogIndex.intro, crumb: 'Blog' },
  [ROUTES.contact]: { title: 'Contact', description: contact.lead, crumb: 'Contact' },
}

const productPages = Object.fromEntries(
  products.map((p) => [
    `${ROUTES.products}/${p.slug}`,
    {
      title: fullName(p),
      description: p.specs ? p.specs.slice(0, 4).map(([k, v]) => `${k}: ${v}`).join('. ') : p.features.slice(0, 3).join(' '),
      image: p.image?.src,
      crumb: fullName(p),
      parent: ROUTES.products,
      schema: (meta) => productNode(p, meta),
    },
  ]),
)

const articlePath = (a) => `${a.kind === 'case-study' ? ROUTES.caseStudies : ROUTES.blog}/${a.slug}`

const articlePages = Object.fromEntries(
  articles.map((a) => [
    articlePath(a),
    {
      title: a.title,
      description: a.description,
      image: a.image,
      type: 'article',
      modified: a.modified,
      crumb: a.cardTitle || a.title,
      parent: a.kind === 'case-study' ? ROUTES.caseStudies : ROUTES.blog,
    },
  ]),
)

const pages = { ...staticPages, ...productPages, ...articlePages }

const ORG_ID = absoluteUrl('/') + '#organization'

/** Schema.org Product for one product page. No prices or reviews: the site publishes none. */
const productNode = (p, meta) => ({
  '@type': 'Product',
  '@id': meta.url + '#product',
  name: fullName(p),
  description: meta.description,
  url: meta.url,
  ...(p.image && { image: meta.image }),
  brand: { '@type': 'Brand', name: company.brand },
  manufacturer: { '@id': ORG_ID },
  category: groups.find((g) => g.id === p.group)?.title,
  ...(p.specs && { additionalProperty: p.specs.map(([name, value]) => ({ '@type': 'PropertyValue', name, value })) }),
})

const organization = () => ({
  '@type': ['Organization', 'LocalBusiness'],
  '@id': ORG_ID,
  name: company.brand,
  alternateName: company.siteName,
  legalName: company.legalName,
  url: absoluteUrl('/'),
  logo: absoluteUrl(LOGO),
  image: absoluteUrl(DEFAULT_IMAGE),
  foundingDate: company.foundingYear,
  areaServed: company.countriesServed.map((name) => ({ '@type': 'Country', name })),
  geo: { '@type': 'GeoCoordinates', ...company.address.geo },
  hasMap: company.address.mapUrl,
  description: company.summary,
  email: company.email,
  telephone: company.phoneHref.replace('tel:', ''),
  address: {
    '@type': 'PostalAddress',
    streetAddress: 'Plot No. 85/0, Industrial Suburb, Industrial Layout, Yeshwanthpur',
    addressLocality: 'Bengaluru',
    addressRegion: 'Karnataka',
    postalCode: '560022',
    addressCountry: 'IN',
  },
  contactPoint: {
    '@type': 'ContactPoint',
    contactType: 'sales',
    telephone: company.phoneHref.replace('tel:', ''),
    email: company.email,
    areaServed: 'IN',
    availableLanguage: 'en',
  },
  sameAs: company.social.map((s) => s.href),
})

const breadcrumbs = (path) => {
  const trail = []
  for (let at = path; at && pages[at]; at = pages[at].parent) trail.unshift(at)
  return {
    '@type': 'BreadcrumbList',
    itemListElement: [ROUTES.home, ...trail].map((p, i) => ({
      '@type': 'ListItem',
      position: i + 1,
      name: p === ROUTES.home ? 'Home' : pages[p].crumb,
      item: absoluteUrl(p),
    })),
  }
}

const structuredData = (path, meta) => {
  const graph = []
  if (path === ROUTES.home) {
    graph.push(organization(), { '@type': 'WebSite', '@id': absoluteUrl('/') + '#website', url: absoluteUrl('/'), name: SITE_NAME, publisher: { '@id': ORG_ID }, inLanguage: 'en' })
  } else {
    graph.push(breadcrumbs(path))
  }
  const extra = pages[path]?.schema?.(meta)
  if (extra) graph.push(extra)
  if (meta.type === 'article') {
    graph.push({
      '@type': 'Article',
      headline: meta.heading,
      description: meta.description,
      image: meta.image,
      ...(meta.modified && { dateModified: meta.modified }),
      author: { '@type': 'Organization', name: company.brand, url: absoluteUrl('/') },
      publisher: { '@type': 'Organization', name: company.brand, logo: { '@type': 'ImageObject', url: absoluteUrl(LOGO) } },
      mainEntityOfPage: meta.url,
    })
  }
  return { '@context': 'https://schema.org', '@graph': graph }
}

const normalise = (pathname) => (pathname.length > 1 ? pathname.replace(/\/+$/, '') : pathname)

/** Metadata for one URL path. Unknown paths get a "not found" entry that search engines skip. */
export function seoFor(pathname) {
  const path = normalise(pathname)
  const page = pages[path]
  if (!page) return { title: `Page not found | ${SITE_NAME}`, description: company.metaDescription, image: absoluteUrl(DEFAULT_IMAGE), type: 'website', noindex: true }
  const meta = {
    path,
    url: absoluteUrl(path),
    title: page.title ? `${page.title} | ${SITE_NAME}` : DEFAULT_TITLE,
    heading: page.title || DEFAULT_TITLE,
    description: clean(page.description),
    image: absoluteUrl(page.image || DEFAULT_IMAGE),
    type: page.type || 'website',
    modified: page.modified,
  }
  return { ...meta, jsonLd: structuredData(path, meta) }
}

/** Every indexable page, for the sitemap and the per-page HTML files. */
export const allPages = () => Object.keys(pages).map(seoFor)

/** The <meta> and <link> tags for a page, as data: [tag, { attributes }]. */
export function headTags(meta) {
  const tags = [
    ['meta', { name: 'description', content: meta.description }],
    ['meta', { name: 'robots', content: meta.noindex ? 'noindex, follow' : 'index, follow, max-image-preview:large' }],
    ['meta', { property: 'og:site_name', content: SITE_NAME }],
    ['meta', { property: 'og:locale', content: 'en_IN' }],
    ['meta', { property: 'og:type', content: meta.type }],
    ['meta', { property: 'og:title', content: meta.title }],
    ['meta', { property: 'og:description', content: meta.description }],
    ['meta', { property: 'og:image', content: meta.image }],
    ['meta', { name: 'twitter:card', content: 'summary_large_image' }],
    ['meta', { name: 'twitter:title', content: meta.title }],
    ['meta', { name: 'twitter:description', content: meta.description }],
    ['meta', { name: 'twitter:image', content: meta.image }],
  ]
  if (meta.url) tags.push(['link', { rel: 'canonical', href: meta.url }], ['meta', { property: 'og:url', content: meta.url }])
  return tags
}

/**
 * Addresses the earlier quickair.in site used, and where each one lives now.
 * The build turns these into permanent redirects so existing search results and links keep working.
 */
export const legacyRedirects = {
  '/home': ROUTES.home,
  '/home-v3-preview': ROUTES.services,
  '/case-study': ROUTES.caseStudies,
  '/quickair-pipe-size-pressure-drop-calculator': ROUTES.pipeSize,
  '/pressure-drop-calculator': ROUTES.pressureDrop,
  '/electricity-power-calculator': ROUTES.electricityCost,
  ...Object.fromEntries(articles.filter((a) => a.originalUrl).map((a) => [normalise(new URL(a.originalUrl).pathname), articlePath(a)])),
}

const LLMS_SECTIONS = [
  ['Main pages', (p) => !p.path.startsWith('/products/') && !p.path.startsWith('/blog/') && !p.path.startsWith('/case-studies/') && !p.path.startsWith('/calculators')],
  ['Calculators', (p) => p.path.startsWith('/calculators')],
  ['Products', (p) => p.path.startsWith('/products/')],
  ['Guides', (p) => p.path.startsWith('/blog/')],
  ['Case studies', (p) => p.path.startsWith('/case-studies/')],
]

/** Contents of /llms.txt: a plain-text map of the site for AI assistants (llmstxt.org format). */
export function llmsTxt() {
  const all = allPages()
  const lines = [
    `# ${company.siteName}`,
    '',
    `> ${company.summary}`,
    '',
    `Based in ${company.address.short}, India. Founded ${company.foundingYear}. Sales: ${company.email}, ${company.phoneDisplay}.`,
  ]
  for (const [title, test] of LLMS_SECTIONS) {
    lines.push('', `## ${title}`, '')
    for (const p of all.filter(test)) lines.push(`- [${p.heading}](${p.url}): ${p.description}`)
  }
  return lines.join('\n') + '\n'
}
