import { useCallback, useEffect, useRef, useState } from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'
import { SoftRenderer } from '../soft3d.js'

export const useSoft = () => useThree((s) => !!s.gl.isSoft)

// Lower the resolution on machines that cannot keep up, before the graphics driver gives up.
function Pace({ dpr }) {
  const setDpr = useThree((s) => s.setDpr)
  const soft = useSoft()
  const m = useRef({ avg: 16, n: 0, k: 1 })
  useFrame((_, dt) => {
    const c = m.current
    if (soft || dt > 0.4) return // a pause, not a slow frame
    c.avg += (dt * 1000 - c.avg) * 0.08
    if (++c.n < 40 || c.avg < 36 || c.k < 0.4) return
    c.k *= 0.75
    c.n = 0
    setDpr(Math.min(window.devicePixelRatio || 1, Array.isArray(dpr) ? dpr[1] : dpr) * c.k)
  })
  return null
}

// The canvas every 3D scene uses.
// - Off screen it gives its graphics memory back (a one-pixel-ish buffer) and stops drawing.
// - If the browser drops the scene, it starts again.
// - If the browser refuses WebGL, the same scene is drawn by the processor instead
//   (or left out, for an `optional` scene).
export default function Stage3D({ active = true, dpr = 1, antialias = true, alpha = true, optional = false, gl, children, ...rest }) {
  const [run, setRun] = useState(0)
  const live = useRef(true)
  useEffect(() => {
    live.current = true
    return () => { live.current = false }
  }, [])

  const make = useCallback((canvas) => {
    const again = () => setTimeout(() => { if (live.current && canvas.isConnected) setRun((n) => n + 1) }, 500)
    if (run < 3) {
      try {
        const r = new THREE.WebGLRenderer({ canvas, antialias, alpha, powerPreference: 'high-performance', ...gl })
        if (!r.getContext().isContextLost()) {
          canvas.addEventListener('webglcontextlost', again, { once: true })
          return r
        }
        setRun(3) // this canvas already belongs to WebGL, so take a fresh one
        return { render() {}, setSize() {}, setPixelRatio() {}, domElement: canvas }
      } catch { /* refused: draw it without WebGL */ }
    }
    if (optional) {
      setRun(-1)
      return { render() {}, setSize() {}, setPixelRatio() {}, domElement: canvas }
    }
    return new SoftRenderer(canvas)
  }, [run, antialias, alpha, optional, gl])

  if (run === -1) return null

  return (
    <Canvas key={run} {...rest} gl={make} dpr={active ? dpr : 0.02} frameloop={active ? 'always' : 'never'}>
      {active && <Pace key={String(active)} dpr={dpr} />}
      {children}
    </Canvas>
  )
}
