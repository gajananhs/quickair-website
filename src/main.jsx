import { StrictMode } from 'react'
import { createRoot, hydrateRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import '@fontsource-variable/inter'
import '@fontsource-variable/sora'
import '@/styles/index.css'
import { prefersReducedMotion } from '@/lib/motion'
import App from '@/App'

// Enables the CSS pre-hide for [data-reveal] only when animations will run.
// index.html sets the same class earlier, before the prerendered page first paints.
if (!prefersReducedMotion()) document.documentElement.classList.add('motion-ok')

const app = (
  <StrictMode>
    <BrowserRouter>
      <App />
    </BrowserRouter>
  </StrictMode>
)

// Built pages arrive with their HTML already in #root (see src/entry-server.jsx): hydrate it.
// The dev server sends an empty #root: render from scratch.
const container = document.getElementById('root')
if (container.hasChildNodes()) hydrateRoot(container, app)
else createRoot(container).render(app)
