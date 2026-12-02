/**
 * `virtual:articles-meta`: the article list without the article bodies.
 *
 * src/data/generated/articles.json is mostly body text (about 250 kB of 270 kB). Pages that only
 * need titles, images and dates (the homepage, the page metadata in seo.js, the blog lists) import
 * this instead, so the bodies are not downloaded and parsed on every page. Only the article page
 * imports the full file (src/data/articles.js). It is derived from articles.json at build time,
 * so there is no second copy to keep in sync.
 */
import { readFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'

const ID = 'virtual:articles-meta'
const RESOLVED = '\0' + ID
const SOURCE = fileURLToPath(new URL('../src/data/generated/articles.json', import.meta.url))

export default function articlesMeta() {
  return {
    name: 'quickair-articles-meta',
    resolveId: (id) => (id === ID ? RESOLVED : undefined),
    async load(id) {
      if (id !== RESOLVED) return undefined
      this.addWatchFile(SOURCE)
      const articles = JSON.parse(await readFile(SOURCE, 'utf8'))
      return `export default ${JSON.stringify(articles.map(({ blocks, ...meta }) => meta))}`
    },
  }
}
