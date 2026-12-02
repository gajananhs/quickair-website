import { useEffect, useImperativeHandle, useRef } from 'react'
import { createAssemblyScene } from '@/three/createAssemblyScene'
import { allow3DMotion } from '@/lib/motion'
import { cn } from '@/lib/cn'

/**
 * React mount point for the 3D piping assembly. Always import lazily:
 *
 *   const AssemblyCanvas = lazy(() => import('@/components/three/AssemblyCanvas'))
 *
 * `idle`     gentle auto-rotation + pointer parallax (hero use)
 * `shift`    offsets the scene to leave room for captions
 * `explore`  interactive diagram: drag to rotate, hover parts (onHover), ref.setExplode()
 * `links`    hover/tap parts (onHover, onAnchor) and click them (onPick), presentation unchanged
 * `ref`      ref.current.setProgress(0..1) for scroll-driven use
 */
export default function AssemblyCanvas({ className, idle = false, shift = false, explore = false, links = false, onHover, onPick, onAnchor, ref }) {
  const containerRef = useRef(null)
  const sceneRef = useRef(null)
  const hoverRef = useRef(onHover)
  hoverRef.current = onHover
  const pickRef = useRef(onPick)
  pickRef.current = onPick
  const anchorRef = useRef(onAnchor)
  anchorRef.current = onAnchor

  // The scene is only built once its container is near the screen, so a canvas far down
  // the page costs nothing until the visitor gets close. Values set before then are kept
  // and applied when the scene starts.
  const pending = useRef({ progress: null, explode: null })

  useImperativeHandle(ref, () => ({
    setProgress: (value) => {
      pending.current.progress = value
      sceneRef.current?.setProgress(value)
    },
    setExplode: (value) => {
      pending.current.explode = value
      sceneRef.current?.setExplode(value)
    },
    clearHover: () => sceneRef.current?.clearHover(),
  }))

  useEffect(() => {
    const container = containerRef.current
    const reduced = !allow3DMotion()
    let observer = null
    const build = () => {
      try {
        sceneRef.current = createAssemblyScene(container, {
          idle: idle && !reduced,
          animate: !reduced,
          interactive: !reduced,
          shift,
          explore,
          links,
          onHover: (info) => hoverRef.current?.(info),
          onPick: (info, pointerType) => pickRef.current?.(info, pointerType),
          onAnchor: (x, y) => anchorRef.current?.(x, y),
        })
        if (pending.current.progress !== null) sceneRef.current.setProgress(pending.current.progress)
        if (pending.current.explode !== null) sceneRef.current.setExplode(pending.current.explode)
      } catch (error) {
        console.warn('AssemblyCanvas: WebGL scene could not start', error)
      }
    }
    if (typeof IntersectionObserver === 'undefined') build()
    else {
      observer = new IntersectionObserver(
        ([entry]) => {
          if (!entry.isIntersecting) return
          observer.disconnect()
          build()
        },
        { rootMargin: '400px' },
      )
      observer.observe(container)
    }
    return () => {
      observer?.disconnect()
      sceneRef.current?.dispose()
      sceneRef.current = null
    }
  }, [idle, shift, explore, links])

  return <div ref={containerRef} aria-hidden="true" className={cn('h-full w-full', className)} />
}
