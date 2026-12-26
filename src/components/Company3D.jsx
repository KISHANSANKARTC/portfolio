import { useMemo, useRef } from 'react'
import { Canvas, useFrame } from '@react-three/fiber'
import { Html } from '@react-three/drei'
import * as THREE from 'three'
import { prefersReducedMotion } from '../scroll.js'

const { smoothstep, damp, lerp } = THREE.MathUtils
const GREY = new THREE.Color('#6f7178')
const DARK = new THREE.Color('#26272b')
const LIME = new THREE.Color('#d4ff1a')
const RED = new THREE.Color('#ff6b4a')
const R = 3.15
const DEPTS = ['Recruitment', 'Sales', 'Finance', 'Support', 'Marketing', 'Operations'].map((name, i) => {
  const a = (i / 6) * Math.PI * 2 + Math.PI / 6
  return { name, x: Math.cos(a) * R, z: Math.sin(a) * R }
})
const TANGLE = [[0, 1], [0, 2], [1, 3], [2, 4], [3, 5], [4, 0], [5, 1], [2, 5], [1, 4]]
const PACKETS = 30

/* One small sculpture per department. `m` = shared material that turns lime when automated. */
function Pawn({ m, s = 1, ...p }) {
  return (
    <group {...p} scale={s}>
      <mesh material={m} position={[0, 0.2, 0]}><coneGeometry args={[0.17, 0.42, 20]} /></mesh>
      <mesh material={m} position={[0, 0.47, 0]}><sphereGeometry args={[0.12, 20, 16]} /></mesh>
    </group>
  )
}
const ICONS = [
  (m) => <><Pawn m={m} position={[0, 0, -0.15]} s={1.25} /><Pawn m={m} position={[-0.36, 0, 0.18]} /><Pawn m={m} position={[0.36, 0, 0.18]} /></>,
  (m) => [[0.92, 0.5, 0.4], [0.66, 0.37, 0.27], [0.4, 0.24, 0.14], [0.16, 0.1, 0.1]].map(([y, a, b]) => <mesh key={y} material={m} position={[0, y, 0]}><cylinderGeometry args={[a, b, 0.17, 32]} /></mesh>),
  (m) => [[-0.3, 3], [0.05, 6], [0.38, 4]].map(([x, n]) => Array.from({ length: n }, (_, i) => <mesh key={x + '-' + i} material={m} position={[x, 0.06 + i * 0.115, x === 0.05 ? -0.12 : 0.14]}><cylinderGeometry args={[0.18, 0.18, 0.085, 24]} /></mesh>)),
  (m) => <><mesh material={m} position={[0, 0.5, 0]}><boxGeometry args={[0.86, 0.5, 0.2]} /></mesh><mesh material={m} position={[-0.2, 0.2, 0]} rotation={[Math.PI, 0, 0]}><coneGeometry args={[0.13, 0.26, 4]} /></mesh></>,
  (m) => [0.25, 0.45, 0.7, 0.95].map((h, i) => <mesh key={h} material={m} position={[-0.42 + i * 0.28, h / 2, 0]}><boxGeometry args={[0.19, h, 0.19]} /></mesh>),
]
function Gear({ m }) {
  const g = useRef()
  useFrame((_, dt) => { if (!prefersReducedMotion()) g.current.rotation.z += Math.min(dt, 0.05) * 0.7 })
  return (
    <group ref={g} position={[0, 0.55, 0]}>
      <mesh material={m}><torusGeometry args={[0.3, 0.095, 12, 32]} /></mesh>
      {Array.from({ length: 8 }, (_, i) => {
        const a = (i / 8) * Math.PI * 2
        return <mesh key={i} material={m} position={[Math.cos(a) * 0.43, Math.sin(a) * 0.43, 0]} rotation={[0, 0, a]}><boxGeometry args={[0.15, 0.13, 0.16]} /></mesh>
      })}
    </group>
  )
}

function World({ progress }) {
  const reduced = prefersReducedMotion()
  const root = useRef()
  const hub = useRef()
  const rings = useRef()
  const me = useRef()
  const scan = useRef()
  const packets = useRef()
  const papers = useRef([])
  const spokes = useRef([])
  const p = useRef(progress.current)
  const time = useRef(0)

  const mats = useMemo(() => ({
    icon: new THREE.MeshStandardMaterial({ color: GREY.clone(), roughness: 0.38, metalness: 0.35 }),
    base: new THREE.MeshStandardMaterial({ color: '#1b1c1f', roughness: 0.55, metalness: 0.4 }),
    edge: new THREE.MeshBasicMaterial({ color: DARK.clone() }),
    paper: new THREE.MeshStandardMaterial({ color: '#e9e6dd', roughness: 0.9 }),
    me: new THREE.MeshStandardMaterial({ color: '#d4ff1a', emissive: '#d4ff1a', emissiveIntensity: 0.35, roughness: 0.4 }),
    tangle: new THREE.LineBasicMaterial({ color: '#ff6b4a', transparent: true, opacity: 0.4 }),
  }), [])

  const tangle = useMemo(() => {
    const pts = []
    TANGLE.forEach(([a, b]) => pts.push(DEPTS[a].x, 0.02, DEPTS[a].z, DEPTS[b].x, 0.02, DEPTS[b].z))
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3))
    return g
  }, [])

  const plan = useMemo(() => Array.from({ length: PACKETS }, (_, i) => {
    const [a, b] = TANGLE[i % TANGLE.length]
    return { a: DEPTS[a], b: DEPTS[b], off: (i * 0.381) % 1, slow: 0.05 + (i % 5) * 0.012 }
  }), [])
  const tmp = useMemo(() => ({ o: new THREE.Object3D(), c: new THREE.Color() }), [])

  useFrame((state, dtRaw) => {
    const dt = Math.min(dtRaw, 0.05)
    p.current = reduced ? progress.current : damp(p.current, progress.current, 5, dt)
    const v = p.current
    if (!reduced) time.current += dt
    const t = time.current
    const auto = smoothstep(v, 0.52, 0.8)
    const hubIn = smoothstep(v, 0.46, 0.62)
    const enter = smoothstep(v, 0.14, 0.3)

    mats.icon.color.lerpColors(GREY, LIME, auto)
    mats.edge.color.lerpColors(DARK, LIME, auto)
    mats.tangle.opacity = 0.42 * (1 - auto)
    root.current.rotation.y = -0.35 + v * 0.9 + (reduced ? 0 : state.pointer.x * 0.12)

    // paper piles shrink as work stops queueing
    papers.current.forEach((m, i) => {
      if (!m) return
      const level = i % 7
      const left = 7 * (1 - auto)
      m.scale.setScalar(Math.max(0.0001, THREE.MathUtils.clamp(left - level, 0, 1)))
    })
    spokes.current.forEach((m, i) => { if (m) m.scale.y = Math.max(0.0001, smoothstep(v, 0.5 + i * 0.025, 0.62 + i * 0.025)) })

    hub.current.scale.setScalar(Math.max(0.0001, hubIn))
    hub.current.position.y = lerp(-0.6, 0.75, hubIn) + (reduced ? 0 : Math.sin(t * 1.4) * 0.05)
    rings.current.rotation.set(t * 0.5, t * 0.7, 0)

    // the engineer walks in, visits each team, then settles in the middle
    const tour = THREE.MathUtils.clamp((v - 0.26) / 0.22, 0, 1)
    const ang = tour * Math.PI * 2 + Math.PI / 6
    const settle = smoothstep(v, 0.44, 0.52)
    const rad = lerp(lerp(6.5, 2.05, enter), 1.15, settle)
    me.current.position.set(Math.cos(ang) * rad, reduced ? 0 : Math.abs(Math.sin(v * 90)) * 0.07 * (1 - settle), Math.sin(ang) * rad)
    me.current.scale.setScalar(Math.max(0.0001, enter * 1.5))
    const sweep = reduced ? 0.5 : (t * 0.45) % 1
    scan.current.scale.setScalar(0.3 + sweep * 1.5)
    scan.current.material.opacity = enter * (1 - hubIn) * (1 - sweep) * 0.9
    scan.current.position.set(me.current.position.x, 0.03, me.current.position.z)

    // packets: slow hand-to-hand crawl → fast arcs through the hub
    plan.forEach((k, i) => {
      const s1 = (k.off + t * k.slow) % 1
      const stop = smoothstep(s1, 0.12, 0.88) // lingers at both desks
      const s2 = (k.off + t * 0.32) % 1
      const mx = lerp(k.a.x, k.b.x, stop)
      const mz = lerp(k.a.z, k.b.z, stop)
      const first = s2 < 0.5
      const q = first ? s2 * 2 : s2 * 2 - 1
      const e = first ? k.a : k.b
      const w = first ? 1 - q : q
      const { o, c } = tmp
      o.position.set(lerp(mx, e.x * w, auto), lerp(0.12, 0.2 + Math.sin(w * Math.PI) * 0.75 + (1 - w) * 0.55, auto), lerp(mz, e.z * w, auto))
      o.rotation.set(0, s2 * 6, 0)
      o.scale.setScalar(lerp(1, 0.8, auto))
      o.updateMatrix()
      packets.current.setMatrixAt(i, o.matrix)
      packets.current.setColorAt(i, c.lerpColors(RED, LIME, auto))
    })
    packets.current.instanceMatrix.needsUpdate = true
    packets.current.instanceColor.needsUpdate = true

    // keep the whole company in frame on any aspect ratio
    const asp = state.size.width / state.size.height
    const dist = 12.1 * Math.max(1, 1.18 / asp) ** 0.9
    state.camera.position.set(0, dist * 0.62, dist * 0.8)
    state.camera.lookAt(0, 0.15, 0)
  })

  return (
    <>
      <ambientLight intensity={0.7} />
      <directionalLight position={[4, 8, 5]} intensity={2.4} />
      <directionalLight position={[-6, 3, -4]} intensity={0.9} color="#d4ff1a" />
      <group ref={root}>
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.22, 0]}>
          <ringGeometry args={[4.35, 4.38, 96]} /><meshBasicMaterial color="#3a3b40" />
        </mesh>
        <lineSegments geometry={tangle} material={mats.tangle} />
        {DEPTS.map((d, i) => {
          const len = R - 0.95
          return (
            <group key={d.name}>
              <group position={[d.x, 0, d.z]}>
                <mesh material={mats.base} position={[0, -0.1, 0]}><cylinderGeometry args={[0.92, 1, 0.2, 6]} /></mesh>
                <mesh material={mats.edge} position={[0, -0.215, 0]}><cylinderGeometry args={[1.03, 1.03, 0.03, 6]} /></mesh>
                {i === 5 ? <Gear m={mats.icon} /> : ICONS[i](mats.icon)}
                {Array.from({ length: 7 }, (_, k) => (
                  <mesh key={k} ref={(el) => (papers.current[i * 7 + k] = el)} material={mats.paper} position={[0.62, 0.03 + k * 0.065, 0.42]} rotation={[0, (k * 0.7) % 0.5, 0]}>
                    <boxGeometry args={[0.32, 0.04, 0.42]} />
                  </mesh>
                ))}
                <Html center position={[0, 1.5, 0]} zIndexRange={[5, 0]} className="co__label">{d.name}</Html>
              </group>
              {/* spoke grows from the hub outwards */}
              <group rotation={[0, -Math.atan2(d.z, d.x), 0]}>
                <group ref={(el) => (spokes.current[i] = el)} rotation={[0, 0, -Math.PI / 2]}>
                  <mesh position={[0, len / 2, 0]}><cylinderGeometry args={[0.025, 0.025, len, 8]} /><meshBasicMaterial color="#d4ff1a" /></mesh>
                </group>
              </group>
            </group>
          )
        })}
        <group ref={hub}>
          <mesh><icosahedronGeometry args={[0.52, 1]} /><meshStandardMaterial color="#0d0d0f" roughness={0.2} metalness={0.7} flatShading /></mesh>
          <mesh scale={1.02}><icosahedronGeometry args={[0.52, 1]} /><meshBasicMaterial color="#d4ff1a" wireframe /></mesh>
          <group ref={rings}>
            <mesh><torusGeometry args={[0.8, 0.018, 8, 64]} /><meshBasicMaterial color="#d4ff1a" /></mesh>
            <mesh rotation={[Math.PI / 2, 0, 0]}><torusGeometry args={[0.93, 0.012, 8, 64]} /><meshBasicMaterial color="#f2f2f0" /></mesh>
          </group>
        </group>
        <group ref={me}><Pawn m={mats.me} /></group>
        <mesh ref={scan} rotation={[-Math.PI / 2, 0, 0]}><ringGeometry args={[0.94, 1, 48]} /><meshBasicMaterial color="#d4ff1a" transparent depthWrite={false} /></mesh>
        <instancedMesh ref={packets} args={[null, null, PACKETS]} frustumCulled={false}>
          <boxGeometry args={[0.17, 0.12, 0.17]} /><meshBasicMaterial toneMapped={false} />
        </instancedMesh>
      </group>
    </>
  )
}

export default function Company3D({ progress, active, lite }) {
  return (
    <Canvas camera={{ fov: 40, position: [0, 6.4, 8.3] }} dpr={lite ? 1 : [1, 1.75]} frameloop={active ? 'always' : 'never'} gl={{ alpha: true, antialias: true }}>
      <World progress={progress} />
    </Canvas>
  )
}
