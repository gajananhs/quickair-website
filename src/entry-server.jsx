import { StrictMode } from 'react'
import { prerender } from 'react-dom/static'
import { StaticRouter } from 'react-router-dom'
import App from '@/App'

/**
 * Build-time render of one page to HTML, used by scripts/vite-plugin-seo.js.
 * `prerender` waits for the lazy page chunks, so the HTML holds the full page text
 * for crawlers that do not run JavaScript. main.jsx then hydrates it in the browser.
 * Must render the same tree as main.jsx, with StaticRouter in place of BrowserRouter.
 */
export async function render(url) {
  const errors = []
  const { prelude } = await prerender(
    <StrictMode>
      <StaticRouter location={url}>
        <App />
      </StaticRouter>
    </StrictMode>,
    { onError: (error) => void errors.push(error) },
  )
  const html = await new Response(prelude).text()
  if (errors.length) throw errors[0]
  return html
}
