import { useMemo, useRef } from 'react'
import { Canvas, useFrame } from '@react-three/fiber'
import { Environment, Float, Lightformer } from '@react-three/drei'
import * as THREE from 'three'
import { scroll, prefersReducedMotion } from '../scroll.js'

const lerp = THREE.MathUtils.lerp

// Glossy black spheres that drift in depth and parallax with scroll + cursor.
const SPHERES = [
  { p: [-4.2, 1.6, -2], r: 0.9, s: 0.9 },
  { p: [4.6, -1.2, -3], r: 1.3, s: 0.6 },
  { p: [-3.4, -2.6, -1], r: 0.55, s: 1.2 },
  { p: [3.0, 2.6, -4], r: 0.7, s: 1.0 },
  { p: [0.4, -3.6, -5], r: 1.1, s: 0.7 },
  { p: [-6.2, 3.2, -6], r: 1.4, s: 0.5 },
  { p: [6.4, 3.8, -7], r: 0.8, s: 0.8 },
]

function Spheres() {
  const group = useRef()
  const reduced = prefersReducedMotion()
  const mat = useMemo(
    () =>
      new THREE.MeshPhysicalMaterial({
        color: '#050505',
        metalness: 0.6,
        roughness: 0.08,
        clearcoat: 1,
        clearcoatRoughness: 0.05,
        envMapIntensity: 1.4,
      }),
    []
  )
  useFrame((state, dt) => {
    if (!group.current) return
    const k = reduced ? 1 : 1 - Math.pow(0.002, dt)
    // the whole field slides up as you scroll, deeper spheres move slower
    group.current.children.forEach((m, i) => {
      const d = SPHERES[i]
      const depth = 1 / (1 + Math.abs(d.p[2]) * 0.35)
      const ty = d.p[1] + scroll.progress * 22 * depth
      m.position.y = lerp(m.position.y, ty, k)
    })
    const cam = state.camera
    cam.position.x = lerp(cam.position.x, state.pointer.x * 0.6, k)
    cam.position.y = lerp(cam.position.y, state.pointer.y * 0.4, k)
    cam.lookAt(0, 0, -3)
  })
  return (
    <group ref={group}>
      {SPHERES.map((d, i) => (
        <Float key={i} speed={reduced ? 0 : d.s} rotationIntensity={0} floatIntensity={reduced ? 0 : 1.2}>
          <mesh position={d.p} material={mat}>
            <sphereGeometry args={[d.r, 64, 64]} />
          </mesh>
        </Float>
      ))}
    </group>
  )
}

export default function Scene({ lite }) {
  return (
    <div className="scene" aria-hidden="true">
      <Canvas camera={{ position: [0, 0, 6], fov: 45 }} dpr={lite ? [1, 1.25] : [1, 2]} gl={{ antialias: !lite }}>
        <color attach="background" args={['#080808']} />
        <fog attach="fog" args={['#080808', 8, 20]} />
        <ambientLight intensity={0.05} />
        <Environment resolution={256} frames={1}>
          <Lightformer form="rect" intensity={3} color="#ffffff" position={[0, 6, 2]} scale={[10, 2, 1]} />
          <Lightformer form="rect" intensity={4} color="#d4ff1a" position={[-7, 0, 1]} scale={[1, 8, 1]} />
          <Lightformer form="rect" intensity={1.5} color="#ffffff" position={[7, -2, 2]} scale={[1, 6, 1]} />
        </Environment>
        <Spheres />
      </Canvas>
    </div>
  )
}
