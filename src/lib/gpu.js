let cached

/**
 * True when WebGL would run on real graphics hardware. False for software renderers
 * (SwiftShader, llvmpipe, Microsoft's Basic Render Driver) and when WebGL is missing:
 * there the live 3D scene makes the page freeze while the browser draws it on the CPU,
 * so callers show a still image instead. Also true during the build-time prerender.
 */
export function hasGpuWebGL() {
  if (typeof document === 'undefined') return true
  if (cached !== undefined) return cached
  cached = false
  try {
    const canvas = document.createElement('canvas')
    const gl = canvas.getContext('webgl2') || canvas.getContext('webgl')
    if (gl) {
      const info = gl.getExtension('WEBGL_debug_renderer_info')
      const renderer = info ? String(gl.getParameter(info.UNMASKED_RENDERER_WEBGL)) : ''
      cached = !/swiftshader|llvmpipe|softpipe|software|basic render/i.test(renderer)
      gl.getExtension('WEBGL_lose_context')?.loseContext()
    }
  } catch {
    cached = false
  }
  return cached
}
