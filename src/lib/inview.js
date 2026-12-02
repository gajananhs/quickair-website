import { ScrollTrigger } from '@/lib/motion'

/**
 * Calls `callback` once, when the top of `el` reaches the `start` line of the viewport
 * ("top 85%", "top bottom", "top center": the same strings ScrollTrigger uses). It also
 * fires when the element is already above that line, for example after a reload part-way
 * down the page. Returns a function that cancels it.
 *
 * It uses one IntersectionObserver per element instead of a ScrollTrigger, so nothing is
 * measured or animated until the element is about to be seen. Start strings it does not
 * understand fall back to a ScrollTrigger.
 */
export function whenInView(el, start, callback) {
  const match = /^top\s+(bottom|center|(\d+(?:\.\d+)?)%)$/.exec(start)
  if (!match || typeof IntersectionObserver === 'undefined') {
    const trigger = ScrollTrigger.create({ trigger: el, start, once: true, onEnter: callback })
    return () => trigger.kill()
  }
  const line = match[1] === 'bottom' ? 100 : match[1] === 'center' ? 50 : Number(match[2])
  const observer = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        // rootBounds is the viewport shrunk to the start line, so "top at or above its bottom edge" means reached.
        const bottom = entry.rootBounds ? entry.rootBounds.bottom : (window.innerHeight * line) / 100
        if (entry.isIntersecting || entry.boundingClientRect.top <= bottom) {
          observer.disconnect()
          callback()
          return
        }
      }
    },
    { rootMargin: `0px 0px -${100 - line}% 0px` },
  )
  observer.observe(el)
  return () => observer.disconnect()
}
