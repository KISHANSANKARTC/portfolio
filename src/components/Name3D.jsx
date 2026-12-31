import { useEffect, useMemo, useRef, useState } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import { Environment, Lightformer } from '@react-three/drei'
import * as THREE from 'three'
import { GLYPHS, CAP } from '../glyphs.js'
import { prefersReducedMotion } from '../scroll.js'
import Stage3D, { useSoft } from './Stage3D.jsx'

const { clamp, lerp, smoothstep } = THREE.MathUtils
const SIZE = 3 // world units per em
const DEPTH = 0.62
const TRACK = -0.02
const BALLS = 16

function letterGeometry(ch) {
  const path = new THREE.ShapePath()
  GLYPHS[ch].d.forEach(([op, ...n]) => {
    const v = n.map((x) => x * SIZE)
    if (op === 'M') path.moveTo(v[0], v[1])
    else if (op === 'L') path.lineTo(v[0], v[1])
    else if (op === 'Q') path.quadraticCurveTo(v[0], v[1], v[2], v[3])
    else path.bezierCurveTo(...v)
  })
  const g = new THREE.ExtrudeGeometry(path.toShapes(), { depth: DEPTH, bevelEnabled: true, bevelThickness: 0.035, bevelSize: 0.025, bevelSegments: 4, curveSegments: 14 })
  g.translate((-GLYPHS[ch].w * SIZE) / 2, (-CAP * SIZE) / 2, -DEPTH / 2)
  return g
}

// Rows of letters → centre positions. One row on wide screens, two on phones.
function layout(rows) {
  const lineH = CAP * SIZE + 0.42
  const out = []
  let width = 0
  rows.forEach((row, r) => {
    const w = [...row].reduce((a, c) => a + (GLYPHS[c].w + TRACK) * SIZE, 0)
    width = Math.max(width, w)
    let x = -w / 2
    ;[...row].forEach((c) => {
      const cw = (GLYPHS[c].w + TRACK) * SIZE
      out.push({ c, x: x + cw / 2, y: ((rows.length - 1) / 2 - r) * lineH, r })
      x += cw
    })
  })
  return { letters: out, width, height: rows.length * lineH }
}

// Path that weaves in front of one letter and behind the next.
function weave(letters, rows, width) {
  const pts = []
  for (let r = 0; r < rows; r++) {
    const row = letters.filter((l) => l.r === r)
    const y = row[0].y
    const dir = r % 2 ? -1 : 1
    const seq = dir > 0 ? row : [...row].reverse()
    const far = width / 2 + 3.2
    if (r === 0) pts.push(new THREE.Vector3(-far - 2, y - 0.7, 0))
    seq.forEach((l, i) => pts.push(new THREE.Vector3(l.x, y + (i % 2 ? 0.3 : -0.3), i % 2 ? -0.95 : 0.95)))
    if (r === rows - 1) pts.push(new THREE.Vector3(dir * (far + 2), y + 0.7, 0))
    else pts.push(new THREE.Vector3(dir * (width / 2 + 0.7), y - 1.2, 0))
  }
  return new THREE.CatmullRomCurve3(pts, false, 'centripetal')
}

function Name({ onReady }) {
  const { size, viewport } = useThree()
  const two = size.width / size.height < 0.85
  const reduced = prefersReducedMotion()
  const rows = useMemo(() => (two ? ['KIS', 'HAN'] : ['KISHAN']), [two])
  const { letters, width, height } = useMemo(() => layout(rows), [rows])
  const geos = useMemo(() => Object.fromEntries([...new Set('KISHAN')].map((c) => [c, letterGeometry(c)])), [])
  const curve = useMemo(() => weave(letters, rows.length, width), [letters, rows, width])
  const rail = useMemo(() => new THREE.TubeGeometry(curve, 260, 0.022, 8), [curve])
  const mats = useMemo(() => [
    new THREE.MeshPhysicalMaterial({ color: '#101012', roughness: 0.32, metalness: 0.25, clearcoat: 1, clearcoatRoughness: 0.18, envMapIntensity: 0.9 }),
    new THREE.MeshStandardMaterial({ color: '#c3ef00', roughness: 0.45, metalness: 0, envMapIntensity: 0.7 }),
  ], [])

  const root = useRef()
  const refs = useRef([])
  const balls = useRef()
  const railRef = useRef()
  const clock = useRef({ t: 0, start: null })
  const ptr = useRef(new THREE.Vector2(0.35, 0.25))
  const o = useMemo(() => new THREE.Object3D(), [])
  useEffect(() => { onReady() }, [onReady])

  // follow the pointer across the whole hero, even over text and buttons
  useEffect(() => {
    if (reduced) return
    const mv = (e) => ptr.current.set((e.clientX / window.innerWidth) * 2 - 1, 1 - (e.clientY / window.innerHeight) * 2)
    window.addEventListener('pointermove', mv, { passive: true })
    return () => window.removeEventListener('pointermove', mv)
  }, [reduced])

  useFrame((_, dtRaw) => {
    const dt = Math.min(dtRaw, 0.05)
    const k = clock.current
    k.t += reduced ? 0 : dt
    if (k.start === null) {
      const l = document.querySelector('.loader')
      if (!l || l.style.display === 'none' || l.getBoundingClientRect().bottom < window.innerHeight * 0.8) k.start = performance.now()
    }
    // wall clock, so the entrance takes the same time on slow devices
    const since = reduced ? 10 : k.start === null ? -1 : (performance.now() - k.start) / 1000
    const out = reduced ? 0 : clamp(window.scrollY / window.innerHeight, 0, 1)
    const fit = Math.min((viewport.width * (two ? 0.84 : 0.86)) / width, (viewport.height * (two ? 0.44 : 0.4)) / height)
    root.current.scale.setScalar(fit)
    root.current.position.y = viewport.height * (two ? 0.13 : 0.085) + out * viewport.height * 0.12
    const e = 1 - Math.exp(-6 * dt)
    root.current.rotation.y += ((reduced ? 0.22 : ptr.current.x * 0.2) - root.current.rotation.y) * (reduced ? 1 : e)
    root.current.rotation.x += ((reduced ? -0.12 : -ptr.current.y * 0.13) - root.current.rotation.x) * (reduced ? 1 : e)

    const px = (ptr.current.x * viewport.width) / 2 / fit
    letters.forEach((l, i) => {
      const m = refs.current[i]
      if (!m) return
      // entrance: each letter swings up into place
      const a = clamp((since - i * 0.09) / 1.1, 0, 1)
      const ease = 1 - (1 - a) ** 4
      const near = reduced ? 0 : Math.exp(-(((l.x - px) / 1.5) ** 2))
      const idle = reduced ? 0 : Math.sin(k.t * 0.9 + i * 0.8)
      const ty = near * 0.5 * Math.sign(l.x - px || 1) + idle * 0.05
      m.position.set(l.x * (1 + out * 0.25), l.y - (1 - ease) * 3.2 + idle * 0.035, lerp(m.position.z, near * 0.55, e) + 0)
      m.rotation.y = lerp(m.rotation.y, ty + out * (i % 2 ? 1.1 : -1.1), e)
      m.rotation.x = (1 - ease) * -1.5 + out * 0.5
      m.visible = a > 0
    })

    const flow = clamp((since - 0.9) / 0.9, 0, 1)
    railRef.current.geometry.setDrawRange(0, Math.floor((rail.index.count * smoothstep(flow, 0, 1)) / 3) * 3)
    for (let i = 0; i < BALLS; i++) {
      const u = (i / BALLS + k.t * 0.045) % 1
      curve.getPointAt(u, o.position)
      o.scale.setScalar(Math.max(0.0001, flow * (0.8 + (i % 3) * 0.16) * smoothstep(u, 0, 0.05) * (1 - smoothstep(u, 0.95, 1))))
      o.updateMatrix()
      balls.current.setMatrixAt(i, o.matrix)
    }
    balls.current.instanceMatrix.needsUpdate = true
  })

  return (
    <group ref={root}>
      {letters.map((l, i) => <mesh key={rows.length + l.c + i} ref={(el) => (refs.current[i] = el)} geometry={geos[l.c]} material={mats} />)}
      <mesh ref={railRef} geometry={rail}><meshStandardMaterial color="#8a8c86" roughness={0.4} metalness={0.5} /></mesh>
      <instancedMesh ref={balls} args={[null, null, BALLS]} frustumCulled={false}>
        <sphereGeometry args={[0.135, 24, 18]} />
        <meshStandardMaterial color="#c8f500" roughness={0.3} />
      </instancedMesh>
    </group>
  )
}

const Studio = () => useSoft() ? null : (
  <Environment resolution={128} frames={1}>
    <Lightformer form="rect" intensity={3} position={[0, 6, 5]} scale={[14, 2, 1]} />
    <Lightformer form="rect" intensity={0.8} position={[-8, 0, 4]} scale={[2, 8, 1]} />
    <Lightformer form="rect" intensity={1.2} position={[8, 1, 5]} scale={[1.5, 8, 1]} />
  </Environment>
)

export default function Name3D({ lite, onReady }) {
  const box = useRef(null)
  const [on, setOn] = useState(true)
  useEffect(() => {
    const io = new IntersectionObserver(([e]) => setOn(e.isIntersecting), { rootMargin: '25% 0px' })
    io.observe(box.current)
    return () => io.disconnect()
  }, [])
  return (
    <div ref={box} className="hero__3d" aria-hidden="true">
      <Stage3D camera={{ position: [0, 0, 13], fov: 32 }} dpr={lite ? [1, 1.5] : [1, 2]} active={on} >
        <ambientLight intensity={0.9} />
        <directionalLight position={[4, 7, 9]} intensity={2.2} />
        <Studio />
        <Name onReady={onReady} />
      </Stage3D>
    </div>
  )
}
