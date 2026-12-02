/**
 * Build step for search engines. After Vite writes dist/, this adds:
 *   - dist/_pages/<route>.html  one HTML file per page, with that page's own title, description,
 *                               canonical link, share tags and structured data, and the page itself
 *                               prerendered into #root by src/entry-server.jsx (main.jsx hydrates it)
 *   - dist/_pages/404.html      the shell for unknown addresses (marked "noindex");
 *     dist/404.html             the same file where Vercel looks for it
 *   - dist/sitemap.xml, dist/robots.txt, dist/llms.txt
 *   - the page and redirect rules inside dist/.htaccess
 * All values come from src/data/seo.js, the same file the browser uses.
 *
 * Hostinger reads the rules in .htaccess. Vercel reads vercel.json instead, which has to be
 * committed, so the build only checks that its redirects still match and warns if they do not.
 */
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { dirname, join } from 'node:path'
import { createServer } from 'vite'

const START = '<!--seo:start-->'
const END = '<!--seo:end-->'
const HTACCESS_SLOT = '# @seo-rules'
const ROOT = '<div id="root"></div>'

const escapeHtml = (text) => String(text).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
const escapeRule = (path) => path.replace(/^\//, '').replace(/[.*+?^${}()|[\]\\]/g, '\\$&')

function renderHead(seo, meta) {
  const lines = [`<title>${escapeHtml(meta.title)}</title>`]
  for (const [tag, attrs] of seo.headTags(meta)) {
    lines.push(`<${tag} ${Object.entries(attrs).map(([k, v]) => `${k}="${escapeHtml(v)}"`).join(' ')} />`)
  }
  if (meta.jsonLd) lines.push(`<script type="application/ld+json" id="seo-jsonld">${JSON.stringify(meta.jsonLd).replace(/</g, '\\u003c')}</script>`)
  return START + '\n    ' + lines.join('\n    ') + '\n    ' + END
}

/**
 * Moves the app's <script type="module"> and its modulepreload hints into a small loader that
 * runs after the first paint. The pages are prerendered, so the CSS and the HTML are all the
 * browser needs to show them; starting the ~175 kB JavaScript download at the same moment would
 * only slow those two down on a slow connection. (rAF does not run until the stylesheet is
 * ready and the first frame is due, and a timer covers background tabs.)
 */
function deferApp(html) {
  const script = /<script type="module" crossorigin src="([^"]+)"><\/script>/.exec(html)
  if (!script) throw new Error('index.html: could not find the app <script type="module"> to defer')
  const preloads = [...html.matchAll(/<link rel="modulepreload" crossorigin href="([^"]+)">/g)].map((m) => m[1])
  // Semicolons are explicit: a line starting with "[" would otherwise continue the previous statement.
  const loader = `<script>
      // Start the app after the first paint (see scripts/vite-plugin-seo.js).
      (function () {
        var started = false;
        function start() {
          if (started) return;
          started = true;
          ${JSON.stringify(preloads)}.forEach(function (href) {
            var l = document.createElement('link');
            l.rel = 'modulepreload';
            l.crossOrigin = '';
            l.href = href;
            document.head.appendChild(l);
          });
          var s = document.createElement('script');
          s.type = 'module';
          s.crossOrigin = '';
          s.src = ${JSON.stringify(script[1])};
          document.head.appendChild(s);
        }
        requestAnimationFrame(function () { setTimeout(start, 0); });
        setTimeout(start, 3000);
      })();
    </script>`
  return html.replace(script[0], () => loader).replace(/\s*<link rel="modulepreload"[^>]*>/g, '')
}

export default function seoPlugin() {
  let root
  let outDir
  return {
    name: 'quickair-seo',
    apply: 'build',
    configResolved(config) {
      root = config.root
      outDir = join(root, config.build.outDir)
    },
    async closeBundle() {
      // Load the metadata module and the server render entry through Vite, with the project's
      // own config, so "@/..." imports, JSON and JSX resolve exactly as in the browser build.
      const server = await createServer({
        configFile: join(root, 'vite.config.js'),
        server: { middlewareMode: true },
        appType: 'custom',
        logLevel: 'error',
        optimizeDeps: { noDiscovery: true },
      })
      const shell = deferApp(await readFile(join(outDir, 'index.html'), 'utf8'))
      const [before, rest] = shell.split(START)
      const after = rest?.split(END)[1]
      if (after === undefined) throw new Error(`index.html must keep the ${START} ... ${END} block in <head>`)
      if (!after.includes(ROOT)) throw new Error(`index.html must keep an empty ${ROOT} in <body>`)

      let seo
      let pages
      const pageRules = []
      try {
        seo = await server.ssrLoadModule('/src/data/seo.js')
        const { render } = await server.ssrLoadModule('/src/entry-server.jsx')

        // Each page is written with its own <head> tags and its rendered body, so crawlers
        // that do not run JavaScript still read the full page text. main.jsx hydrates it.
        const write = async (file, meta, url) => {
          let body
          try {
            body = await render(url)
          } catch (error) {
            throw new Error(`Prerender failed for ${url}: ${error.message}`, { cause: error })
          }
          await mkdir(dirname(file), { recursive: true })
          await writeFile(file, before + renderHead(seo, meta) + after.replace(ROOT, () => ROOT.replace('></', () => `>${body}</`)))
        }

        pages = seo.allPages()
        for (const meta of pages) {
          if (meta.path === '/') {
            await write(join(outDir, 'index.html'), meta, '/')
            continue
          }
          await write(join(outDir, '_pages', meta.path.slice(1) + '.html'), meta, meta.path)
          pageRules.push(`  RewriteRule ^${escapeRule(meta.path)}$ /_pages${meta.path}.html [L]`)
        }
        // Any unknown address renders the NotFound page.
        await write(join(outDir, '_pages', '404.html'), seo.seoFor('/404'), '/404')
        await write(join(outDir, '404.html'), seo.seoFor('/404'), '/404')
      } finally {
        await server.close()
      }

      const sitemap = [
        '<?xml version="1.0" encoding="UTF-8"?>',
        '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
        ...pages.map((p) => `  <url><loc>${escapeHtml(p.url)}</loc>${p.modified ? `<lastmod>${p.modified}</lastmod>` : ''}</url>`),
        '</urlset>',
        '',
      ].join('\n')
      await writeFile(join(outDir, 'sitemap.xml'), sitemap)
      await writeFile(join(outDir, 'llms.txt'), seo.llmsTxt())
      await writeFile(join(outDir, 'robots.txt'), `User-agent: *\nAllow: /\nDisallow: /api/\n\nSitemap: ${seo.absoluteUrl('/sitemap.xml')}\n`)

      const redirectRules = Object.entries(seo.legacyRedirects).map(([from, to]) => `  RewriteRule ^${escapeRule(from)}/?$ ${to} [R=301,L]`)
      const htaccessFile = join(outDir, '.htaccess')
      const htaccess = await readFile(htaccessFile, 'utf8')
      if (!htaccess.includes(HTACCESS_SLOT)) throw new Error(`public/.htaccess must keep the "${HTACCESS_SLOT}" line`)
      const rules = ['  # Addresses of the earlier quickair.in site', ...redirectRules, '', '  # One HTML file per page, each with its own title and description', ...pageRules].join('\n')
      await writeFile(htaccessFile, htaccess.replace(new RegExp(`^.*${HTACCESS_SLOT}.*$`, 'm'), rules))

      const vercel = JSON.parse(await readFile(join(root, 'vercel.json'), 'utf8').catch(() => '{}'))
      const listed = Object.fromEntries((vercel.redirects || []).map((r) => [r.source, r.destination]))
      const stale = Object.entries(seo.legacyRedirects).filter(([from, to]) => listed[from] !== to)
      const extra = Object.keys(listed).filter((from) => !(from in seo.legacyRedirects))
      if (stale.length || extra.length) {
        this.warn(`vercel.json redirects differ from legacyRedirects in src/data/seo.js: ${[...stale.map(([from]) => from), ...extra].join(', ')}`)
      }

      this.info?.(`SEO: ${pages.length} pages, ${redirectRules.length} redirects, sitemap.xml, robots.txt, llms.txt`)
    },
  }
}
