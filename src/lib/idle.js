/**
 * Resolves once the page has finished loading and the browser has a quiet moment.
 * Use it to start heavy, non-critical work (such as downloading the 3D scene) after
 * the first paint instead of competing with it. During the build-time prerender there
 * is no window, so it resolves at once and the server HTML is unaffected.
 */
export function afterLoadIdle(timeout = 1500) {
  if (typeof window === 'undefined') return Promise.resolve()
  return new Promise((resolve) => {
    const idle = () => ('requestIdleCallback' in window ? window.requestIdleCallback(() => resolve(), { timeout }) : setTimeout(resolve, 200))
    if (document.readyState === 'complete') idle()
    else window.addEventListener('load', idle, { once: true })
  })
}
