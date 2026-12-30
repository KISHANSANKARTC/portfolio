import { useMemo, useRef } from 'react'
import { Canvas, useFrame } from '@react-three/fiber'
import { Html } from '@react-three/drei'
import * as THREE from 'three'
import { HUB, PARTS, meshed, outline, pitch } from './gear.js'
import { prefersReducedMotion } from '../scroll.js'

const { damp, lerp } = THREE.MathUtils
const OFF = new THREE.Color('#54565c')
const ON = new THREE.Color('#d4ff1a')
const FACE_OFF = new THREE.Color('#2a2b2f')
const FACE_ON = new THREE.Color('#1a1c14')

function gearGeometry(n, depth, holes) {
  const shape = new THREE.Shape(outline(n).map(([x, y]) => new THREE.Vector2(x, y)))
  const r = pitch(n)
  if (holes) {
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2 + 0.3
      const h = new THREE.Path()
      h.absarc(Math.cos(a) * r * 0.62, Math.sin(a) * r * 0.62, r * 0.17, 0, Math.PI * 2, true)
      shape.holes.push(h)
    }
  }
  const g = new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: true, bevelThickness: 0.025, bevelSize: 0.012, bevelSegments: 2, curveSegments: 20 })
  g.translate(0, 0, -depth / 2)
  return g
}

function Machine({ on }) {
  const reduced = prefersReducedMotion()
  const root = useRef()
  const hub = useRef()
  const slot = useRef()
  const outer = useRef([])
  const st = useRef({ phi: 0, speed: 0, k: on ? 1 : 0, t: 0 })
  const geos = useMemo(() => ({ hub: gearGeometry(HUB.n, 0.42, false), parts: PARTS.map((p) => gearGeometry(p.n, 0.3, true)) }), [])
  const mats = useMemo(() => {
    const face = new THREE.MeshStandardMaterial({ color: FACE_OFF.clone(), roughness: 0.42, metalness: 0.45 })
    const side = new THREE.MeshStandardMaterial({ color: OFF.clone(), roughness: 0.45, metalness: 0.2 })
    return {
      part: [face, side],
      hub: [new THREE.MeshStandardMaterial({ color: '#d4ff1a', roughness: 0.4 }), new THREE.MeshStandardMaterial({ color: '#8fae00', roughness: 0.5 })],
    }
  }, [])

  useFrame((state, raw) => {
    const dt = Math.min(raw, 0.05)
    const s = st.current
    s.t += dt
    s.k = reduced ? +on : damp(s.k, +on, on ? 5 : 4, dt)
    const seated = s.k > 0.93
    s.speed = reduced ? 0 : damp(s.speed, on && seated ? 0.55 : 0, on ? 2.2 : 3.5, dt)
    s.phi += s.speed * dt
    const live = reduced ? +on : Math.min(1, s.speed / 0.5)

    mats.part[1].color.lerpColors(OFF, ON, live)
    mats.part[0].color.lerpColors(FACE_OFF, FACE_ON, live)
    outer.current.forEach((g, i) => {
      if (!g) return
      // idle gears twitch now and then but never get anywhere
      const twitch = reduced ? 0 : (1 - s.k) * 0.035 * Math.max(0, Math.sin(s.t * 2.1 + i * 1.9)) ** 6
      g.rotation.z = meshed(PARTS[i], s.phi) + twitch
    })
    const lift = 1 - s.k
    hub.current.rotation.z = s.phi + lift * 1.4
    hub.current.position.set(0, lift * 0.5, lift * 4.6)
    hub.current.scale.setScalar(lerp(1, 0.75, lift))
    hub.current.visible = s.k > 0.04
    slot.current.material.opacity = lift * (reduced ? 0.8 : 0.55 + Math.sin(s.t * 3) * 0.35)

    const asp = state.size.width / state.size.height
    state.camera.position.z = 11.2 * Math.max(1, 1.02 / asp)
    const e = reduced ? 1 : 1 - Math.exp(-4 * dt)
    root.current.rotation.x += (-0.5 + (reduced ? 0 : -state.pointer.y * 0.12) - root.current.rotation.x) * e
    root.current.rotation.y += ((reduced ? 0.12 : 0.12 + state.pointer.x * 0.22) - root.current.rotation.y) * e
  })

  return (
    <>
      <ambientLight intensity={0.9} />
      <directionalLight position={[3, 6, 8]} intensity={2.6} />
      <directionalLight position={[-6, -3, 4]} intensity={0.7} color="#d4ff1a" />
      <group ref={root}>
        {PARTS.map((p, i) => (
          <group key={p.label} position={[p.x, p.y, 0]}>
            <mesh ref={(el) => (outer.current[i] = el)} geometry={geos.parts[i]} material={mats.part} />
            <Html center position={[0, 0, 0.25]} zIndexRange={[5, 0]} className="gear__label">{p.label}</Html>
          </group>
        ))}
        <mesh ref={slot} position={[0, 0, -0.1]}>
          <ringGeometry args={[pitch(HUB.n) - 0.2, pitch(HUB.n) - 0.15, 72]} />
          <meshBasicMaterial color="#ff6b4a" transparent />
        </mesh>
        <group ref={hub}>
          <mesh geometry={geos.hub} material={mats.hub} />
          <mesh position={[0, 0, 0.245]}><circleGeometry args={[pitch(HUB.n) * 0.66, 48]} /><meshStandardMaterial color="#0d0d0f" roughness={0.5} /></mesh>
        </group>
        <Html center position={[0, 0, 0.35]} zIndexRange={[6, 0]} className={`gear__label gear__label--me ${on ? 'is-on' : ''}`}>{on ? 'Kishan' : 'Missing'}</Html>
      </group>
    </>
  )
}

export default function Gears3D({ on, active, lite }) {
  return (
    <Canvas camera={{ fov: 36, position: [0, 0, 11.2] }} dpr={lite ? [1, 1.5] : [1, 1.75]} frameloop={active ? 'always' : 'never'} gl={{ alpha: true, antialias: true }}>
      <Machine on={on} />
    </Canvas>
  )
}
