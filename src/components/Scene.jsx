import { useMemo, useRef } from 'react'
import { Canvas, useFrame } from '@react-three/fiber'
import { Environment, Float, Lightformer, Stars } from '@react-three/drei'
import * as THREE from 'three'
import { scroll, prefersReducedMotion } from '../scroll.js'

const STOPS = [
  { pos: [0, 0, 6], look: [0, 0, 0], color: '#d4ff1a' },
  { pos: [-3.2, 0.6, 5], look: [0, 0, 0], color: '#9bb81a' },
  { pos: [3.2, -0.6, 5], look: [0, 0, 0], color: '#f4f3ee' },
  { pos: [0, 2.4, 6.5], look: [0, 0, 0], color: '#d4ff1a' },
  { pos: [0, 0, 3.6], look: [0, 0, 0], color: '#d4ff1a' },
]

const lerp = THREE.MathUtils.lerp

function Rig() {
  const look = useRef(new THREE.Vector3())
  const color = useRef(new THREE.Color(STOPS[0].color))
  const target = useMemo(() => new THREE.Color(), [])
  const reduced = prefersReducedMotion()

  useFrame((state, dt) => {
    const t = scroll.progress * (STOPS.length - 1)
    const i = Math.min(Math.floor(t), STOPS.length - 2)
    const f = THREE.MathUtils.smoothstep(t - i, 0, 1)
    const a = STOPS[i]
    const b = STOPS[i + 1]
    const px = state.pointer.x * 0.35
    const py = state.pointer.y * 0.25
    const cam = state.camera
    const k = reduced ? 1 : 1 - Math.pow(0.001, dt)
    cam.position.x = lerp(cam.position.x, lerp(a.pos[0], b.pos[0], f) + px, k)
    cam.position.y = lerp(cam.position.y, lerp(a.pos[1], b.pos[1], f) + py, k)
    cam.position.z = lerp(cam.position.z, lerp(a.pos[2], b.pos[2], f), k)
    look.current.set(...a.look).lerp(new THREE.Vector3(...b.look), f)
    cam.lookAt(look.current)
    target.set(a.color).lerp(new THREE.Color(b.color), f)
    color.current.lerp(target, k)
    state.scene.userData.accent = color.current
  })
  return null
}

function Hero() {
  const mesh = useRef()
  const mat = useRef()
  const reduced = prefersReducedMotion()
  useFrame((state, dt) => {
    if (!mesh.current) return
    if (!reduced) {
      mesh.current.rotation.y += dt * 0.25 + scroll.velocity * 0.02
      mesh.current.rotation.x += dt * 0.1
    }
    const accent = state.scene.userData.accent
    if (accent && mat.current) mat.current.color.copy(accent)
    const s = 1 + Math.min(scroll.velocity, 40) * 0.004
    mesh.current.scale.setScalar(lerp(mesh.current.scale.x, s, 0.1))
  })
  return (
    <Float speed={reduced ? 0 : 1.4} rotationIntensity={0.4} floatIntensity={0.8}>
      <mesh ref={mesh}>
        <torusKnotGeometry args={[1.05, 0.38, 320, 48, 2, 3]} />
        <meshPhysicalMaterial
          ref={mat}
          color="#d4ff1a"
          metalness={0.92}
          roughness={0.2}
          clearcoat={1}
          clearcoatRoughness={0.1}
          envMapIntensity={2.4}
        />
      </mesh>
    </Float>
  )
}

function Orbiters({ count }) {
  const group = useRef()
  const items = useMemo(
    () =>
      Array.from({ length: count }, (_, n) => ({
        r: 3.4 + (n % 6) * 0.7,
        s: 0.15 + (n % 7) * 0.035,
        y: ((n * 37) % 100) / 100 * 3 - 1.5,
        o: (n / count) * Math.PI * 2,
        z: 0.025 + (n % 4) * 0.012,
      })),
    [count]
  )
  const reduced = prefersReducedMotion()
  useFrame((state) => {
    if (!group.current || reduced) return
    const t = state.clock.elapsedTime
    group.current.children.forEach((m, n) => {
      const d = items[n]
      const a = t * d.s + d.o
      m.position.set(Math.cos(a) * d.r, d.y + Math.sin(t * d.s * 2 + d.o) * 0.3, Math.sin(a) * d.r)
    })
  })
  return (
    <group ref={group}>
      {items.map((d, n) => (
        <mesh key={n} position={[d.r, d.y, 0]}>
          <octahedronGeometry args={[d.z * 3, 0]} />
          <meshStandardMaterial color="#ffffff" emissive="#d4ff1a" emissiveIntensity={0.6} roughness={0.3} metalness={0.8} />
        </mesh>
      ))}
    </group>
  )
}

function Rings() {
  const g = useRef()
  const reduced = prefersReducedMotion()
  useFrame((state, dt) => {
    if (!g.current || reduced) return
    g.current.rotation.z += dt * 0.12
    g.current.rotation.x = Math.sin(state.clock.elapsedTime * 0.3) * 0.4 + scroll.progress * 2
  })
  return (
    <group ref={g}>
      {[['#d4ff1a', 2.5], ['#f4f3ee', 3.1], ['#9bb81a', 3.7]].map(([c, r], i) => (
        <mesh key={i} rotation={[i * 0.9, i * 0.5, 0]}>
          <torusGeometry args={[r, 0.012, 8, 160]} />
          <meshBasicMaterial color={c} toneMapped={false} transparent opacity={0.55} />
        </mesh>
      ))}
    </group>
  )
}

export default function Scene({ lite }) {
  return (
    <div className="scene" aria-hidden="true">
      <Canvas
        camera={{ position: [0, 0, 6], fov: 45 }}
        dpr={lite ? [1, 1.25] : [1, 2]}
        gl={{ antialias: !lite, powerPreference: 'high-performance' }}
      >
        <color attach="background" args={['#20231a']} />
        <fog attach="fog" args={['#20231a', 10, 30]} />
        <ambientLight intensity={0.25} />
        <directionalLight position={[4, 5, 3]} intensity={2.2} color="#ffffff" />
        <pointLight position={[-4, -2, 2]} intensity={25} color="#f4f3ee" />
        <pointLight position={[4, 2, -2]} intensity={25} color="#9bb81a" />
        <Stars radius={60} depth={40} count={lite ? 900 : 2800} factor={3} fade speed={0.4} />
        <Environment resolution={256} frames={1}>
          <Lightformer form="rect" intensity={6} color="#ffffff" position={[0, 5, -4]} scale={[14, 4, 1]} />
          <Lightformer form="ring" intensity={5} color="#d4ff1a" position={[0, 0, 6]} scale={8} />
          <Lightformer form="rect" intensity={4} color="#ffffff" position={[0, -5, 2]} scale={[12, 2, 1]} />
          <Lightformer form="rect" intensity={5} color="#f4f3ee" position={[-6, 0, 2]} scale={[2, 8, 1]} />
          <Lightformer form="rect" intensity={5} color="#9bb81a" position={[6, 0, 2]} scale={[2, 8, 1]} />
        </Environment>
        <Hero />
        <Rings />
        <Orbiters count={lite ? 14 : 34} />
        <Rig />
      </Canvas>
    </div>
  )
}
