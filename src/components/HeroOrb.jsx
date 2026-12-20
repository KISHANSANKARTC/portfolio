import { useMemo, useRef } from 'react'
import { Canvas, useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { scroll, prefersReducedMotion } from '../scroll.js'

const COUNT = 260
const RADIUS = 2.3
const PULSES = 36

// Fibonacci sphere points + links to each point's 3 nearest neighbours.
function buildNetwork() {
  const pts = []
  const golden = Math.PI * (3 - Math.sqrt(5))
  for (let i = 0; i < COUNT; i++) {
    const y = 1 - (i / (COUNT - 1)) * 2
    const r = Math.sqrt(1 - y * y)
    const th = golden * i
    // a little organic jitter so it reads as a network, not a globe
    const j = 1 + Math.sin(i * 12.9898) * 0.08
    pts.push(new THREE.Vector3(Math.cos(th) * r * RADIUS * j, y * RADIUS * j, Math.sin(th) * r * RADIUS * j))
  }
  const edges = []
  const seen = new Set()
  pts.forEach((p, i) => {
    pts
      .map((q, k) => [k, p.distanceToSquared(q)])
      .filter(([k]) => k !== i)
      .sort((a, b) => a[1] - b[1])
      .slice(0, 3)
      .forEach(([k]) => {
        const key = i < k ? `${i}-${k}` : `${k}-${i}`
        if (!seen.has(key)) {
          seen.add(key)
          edges.push([i, k])
        }
      })
  })
  return { pts, edges }
}

function Network() {
  const group = useRef()
  const pulseMesh = useRef()
  const core = useRef()
  const reduced = prefersReducedMotion()
  const { pts, edges } = useMemo(buildNetwork, [])

  const lineGeo = useMemo(() => {
    const arr = new Float32Array(edges.length * 6)
    edges.forEach(([a, b], i) => {
      arr.set([pts[a].x, pts[a].y, pts[a].z, pts[b].x, pts[b].y, pts[b].z], i * 6)
    })
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.BufferAttribute(arr, 3))
    return g
  }, [pts, edges])

  const pointGeo = useMemo(() => new THREE.BufferGeometry().setFromPoints(pts), [pts])

  // each pulse travels along a random edge, then hops to a neighbouring edge
  const pulses = useMemo(
    () => Array.from({ length: PULSES }, (_, i) => ({ e: (i * 37) % edges.length, t: (i / PULSES) % 1, speed: 0.5 + ((i * 7) % 10) / 12 })),
    [edges]
  )
  const tmp = useMemo(() => new THREE.Object3D(), [])
  const nextEdge = (e) => {
    const end = edges[e][1]
    const options = edges.map((ed, k) => [ed, k]).filter(([ed]) => ed[0] === end || ed[1] === end)
    const [ed, k] = options[Math.floor(Math.random() * options.length)]
    if (ed[0] !== end) edges[k] = [ed[1], ed[0]] // orient so pulses keep flowing forward
    return k
  }

  useFrame((state, dt) => {
    const g = group.current
    if (!g) return
    const t = state.clock.elapsedTime
    if (!reduced) {
      g.rotation.y += dt * 0.12
      g.rotation.x += ((state.pointer.y * 0.35) - g.rotation.x) * 0.05
      g.rotation.z += ((-state.pointer.x * 0.25) - g.rotation.z) * 0.05
      const s = 1 + scroll.progress * 0.6
      g.scale.setScalar(s)
      core.current.scale.setScalar(1 + Math.sin(t * 2.2) * 0.08)
    }
    pulses.forEach((p, i) => {
      if (!reduced) {
        p.t += dt * p.speed
        if (p.t >= 1) {
          p.t = 0
          p.e = nextEdge(p.e)
        }
      }
      const [a, b] = edges[p.e]
      tmp.position.lerpVectors(pts[a], pts[b], p.t)
      tmp.scale.setScalar(0.5 + Math.sin(p.t * Math.PI) * 0.5)
      tmp.updateMatrix()
      pulseMesh.current.setMatrixAt(i, tmp.matrix)
    })
    pulseMesh.current.instanceMatrix.needsUpdate = true
  })

  return (
    <group ref={group}>
      <lineSegments geometry={lineGeo}>
        <lineBasicMaterial color="#141414" transparent opacity={0.12} />
      </lineSegments>
      <points geometry={pointGeo}>
        <pointsMaterial color="#141414" size={0.045} sizeAttenuation transparent opacity={0.55} />
      </points>
      <instancedMesh ref={pulseMesh} args={[null, null, PULSES]}>
        <sphereGeometry args={[0.03, 10, 10]} />
        <meshBasicMaterial color="#9bc400" />
      </instancedMesh>
      <mesh ref={core}>
        <icosahedronGeometry args={[0.55, 1]} />
        <meshBasicMaterial color="#141414" wireframe transparent opacity={0.35} />
      </mesh>
      <mesh>
        <sphereGeometry args={[0.22, 24, 24]} />
        <meshBasicMaterial color="#9bc400" />
      </mesh>
    </group>
  )
}

// Animated "AI core": a rotating node network with signals travelling along its links.
export default function HeroOrb() {
  return (
    <div className="hero__orb" aria-hidden="true">
      <Canvas camera={{ position: [0, 0, 6.2], fov: 45 }} dpr={[1, 2]} gl={{ alpha: true, antialias: true }}>
        <Network />
      </Canvas>
    </div>
  )
}
