import { useMemo, useRef } from 'react'
import { Canvas, useFrame } from '@react-three/fiber'
import * as THREE from 'three'

const { lerp, smoothstep, clamp } = THREE.MathUtils
const R = 1.5
const INNER = 1.27
const SHARDS = 64
const DROPS = 44
const SLOTS = Array.from({ length: 8 }, (_, i) => [i % 2 ? 0.5 : -0.5, i % 4 < 2 ? 0.5 : -0.5, i < 4 ? 0.5 : -0.5])

const rand = (seed) => { const x = Math.sin(seed * 127.1) * 43758.5453; return x - Math.floor(x) }
// Jagged break line. Both halves share it, so they close without a gap.
const zig = (a) => Math.sin(a * 9) * 0.07 + Math.sin(a * 17 + 1) * 0.055 + Math.sin(a * 31 + 2) * 0.03

// One half of the shell: rough outside, smooth pale inside, broken rim between them.
function halfShell(sign) {
  const seg = 180
  const make = (rows, point) => {
    const pos = []
    const idx = []
    for (let j = 0; j <= rows; j++)
      for (let i = 0; i <= seg; i++) pos.push(...point(j / rows, (i / seg) * Math.PI * 2))
    for (let j = 0; j < rows; j++)
      for (let i = 0; i < seg; i++) {
        const a = j * (seg + 1) + i
        const b = a + seg + 1
        idx.push(a, b, a + 1, b, b + 1, a + 1)
      }
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
    g.setIndex(idx)
    g.computeVertexNormals()
    return g
  }
  const at = (r, v, a) => {
    const t = (v * Math.PI) / 2
    return [Math.cos(a) * Math.sin(t) * r, sign * Math.cos(t) * r + zig(a) * v ** 5, Math.sin(a) * Math.sin(t) * r]
  }
  const outer = make(56, (v, a) => {
    const fibre = Math.sin(a * 41 + Math.sin(v * 9) * 2) * 0.018 + Math.sin(a * 83 + v * 30) * 0.012 + Math.sin(v * 46 + a * 5) * 0.012
    return at(R + fibre * (1 - v ** 8), v, a)
  })
  const inner = make(30, (v, a) => at(INNER, v, a))
  const rim = make(1, (v, a) => at(lerp(INNER, R, v), 1, a))
  return { outer, inner, rim }
}

function numberTexture(n) {
  const c = document.createElement('canvas')
  c.width = c.height = 256
  const x = c.getContext('2d')
  x.fillStyle = '#f6f6f2'
  x.fillRect(0, 0, 256, 256)
  x.strokeStyle = '#cfcfc6'
  x.lineWidth = 10
  x.strokeRect(5, 5, 246, 246)
  x.fillStyle = '#0b0b0c'
  x.font = "800 170px 'Bricolage Grotesque', sans-serif"
  x.textAlign = 'center'
  x.textBaseline = 'middle'
  x.fillText(String(n), 128, 140)
  const t = new THREE.CanvasTexture(c)
  t.colorSpace = THREE.SRGBColorSpace
  t.anisotropy = 4
  return t
}

function shadowTexture() {
  const c = document.createElement('canvas')
  c.width = c.height = 128
  const x = c.getContext('2d')
  const g = x.createRadialGradient(64, 64, 0, 64, 64, 64)
  g.addColorStop(0, 'rgba(20,28,0,.5)')
  g.addColorStop(1, 'rgba(20,28,0,0)')
  x.fillStyle = g
  x.fillRect(0, 0, 128, 128)
  return new THREE.CanvasTexture(c)
}

function Shot({ film }) {
  const halves = [useRef(), useRef()]
  const cubes = useRef([])
  const shards = useRef()
  const drops = useRef()
  const shadow = useRef()
  const geo = useMemo(() => [halfShell(1), halfShell(-1)], [])
  const maps = useMemo(() => SLOTS.map((_, i) => numberTexture(i + 1)), [])
  const mats = useMemo(() => ({
    out: new THREE.MeshStandardMaterial({ color: '#191a1c', roughness: 0.82, side: THREE.DoubleSide }),
    inn: new THREE.MeshStandardMaterial({ color: '#f4f3ea', roughness: 0.5, side: THREE.DoubleSide }),
    rim: new THREE.MeshStandardMaterial({ color: '#e2e0d2', roughness: 0.8, side: THREE.DoubleSide }),
  }), [])
  const shadowMap = useMemo(shadowTexture, [])
  const bits = useMemo(() => Array.from({ length: SHARDS + DROPS }, (_, i) => {
    const a = rand(i + 1) * Math.PI * 2
    const y = rand(i + 51) * 2 - 1
    const r = Math.sqrt(1 - y * y)
    return { x: Math.cos(a) * r, y, z: Math.sin(a) * r, d: 0.55 + rand(i + 101) * 0.75, s: 0.4 + rand(i + 151) * 0.9, t: rand(i + 201) * 6 }
  }), [])
  const o = useMemo(() => new THREE.Object3D(), [])

  useFrame(({ viewport, clock }) => {
    const { p, w, spots, phone, still } = film.current
    const vw = viewport.width
    const vh = viewport.height
    const t = still ? 0 : clock.elapsedTime
    const S = Math.min(vh * (phone ? 0.17 : 0.235), vw * 0.33) / R // world scale of the shell
    const open = smoothstep(p, 0.2, 0.95)
    const burst = smoothstep(p, 0.26, 0.98)
    const gather = smoothstep(p, 1.06, 1.86)
    const float = Math.sin(t * 1.1) * 0.05 * (1 - gather)

    const cy = lerp(-vh * (phone ? 0.075 : 0.09), vh * (phone ? 0.135 : -0.075), open) // shot centre
    const end = { x: phone ? 0 : vw * 0.2, y: -vh * (phone ? 0.17 : 0.035) }

    // the shell trembles, then splits
    const shake = still ? 0 : smoothstep(p, 0.04, 0.16) * (1 - smoothstep(p, 0.2, 0.34)) * 0.035
    halves.forEach((h, k) => {
      const dir = k ? -1 : 1
      const sc = S * lerp(1, phone ? 0.44 : 0.7, open)
      const gap = open * (phone ? 0.68 : 1.32) * S * R * 0.72
      const x2 = end.x + dir * (phone ? 0.3 * vw : Math.min(vw * 0.17, vh * 0.34))
      const y2 = end.y - vh * (phone ? 0.09 : 0.2)
      const lean = -0.32
      h.current.position.set(
        lerp(-Math.sin(lean) * dir * gap + Math.sin(t * 61) * shake, x2, gather),
        lerp(cy + Math.cos(lean) * dir * gap + float + Math.cos(t * 73) * shake, y2, gather),
        lerp(0, -0.6, gather)
      )
      // half 1 opens downwards, half 2 opens upwards; at the end both lie open towards the viewer
      h.current.rotation.set(
        lerp(0.12 + open * (k ? 0.75 : -0.55), k ? 0.85 : Math.PI + 0.85, gather),
        lerp(t * 0.12 * (1 - open) + p * 0.9, dir * 0.4, gather),
        lerp(lean + open * dir * 0.18, dir * -0.25, gather)
      )
      h.current.scale.setScalar(lerp(sc, S * (phone ? 0.42 : 0.5), gather))
    })

    // eight blocks: packed inside → beside their reason → one cube
    const inside = 0.6 * S
    const parked = phone ? Math.min(vw * 0.1, vh * 0.052) : Math.min(vh * 0.055, vw * 0.036)
    const big = Math.min(vh * (phone ? 0.082 : 0.145), vw * 0.17)
    const spin = -0.62 + (still ? 0 : Math.sin(t * 0.5) * 0.16)
    cubes.current.forEach((m, i) => {
      if (!m) return
      const [sx, sy, sz] = SLOTS[i]
      const b = smoothstep(p, 0.28 + i * 0.025, 0.8 + i * 0.025)
      const g = smoothstep(p, 1.08 + (7 - i) * 0.02, 1.7 + (7 - i) * 0.02)
      const spot = spots[i]
      const ring = (i / 8) * Math.PI * 2 + t * 0.12
      const hx = spot ? (spot[0] - 0.5) * vw : 0
      const hy = spot ? (0.5 - spot[1]) * vh : 0
      const rx = Math.cos(ring) * vw * 0.34
      const ry = cy + Math.sin(ring) * vh * 0.12
      const k = phone ? w[i] : 1
      const tx = lerp(rx, hx, k)
      const ty = lerp(ry, hy, k)
      const arc = Math.sin(b * Math.PI)
      let x = lerp(sx * inside, tx, b)
      let y = lerp(cy + float + sy * inside, ty, b) + arc * vh * 0.05
      let z = lerp(sz * inside, 0, b) + arc * 1.1

      // assembled position, turned with the finished cube
      const c = Math.cos(spin)
      const s = Math.sin(spin)
      const qx = sx * big * c + sz * big * s
      const qz = -sx * big * s + sz * big * c
      const tilt = 0.42
      const fx = end.x + qx
      const fy = end.y + sy * big * Math.cos(tilt) - qz * Math.sin(tilt)
      const fz = sy * big * Math.sin(tilt) + qz * Math.cos(tilt)
      const sw = Math.sin(g * Math.PI)
      x = lerp(x, fx, g) + Math.cos(i * 0.8 + g * 5) * sw * vh * 0.07
      y = lerp(y, fy, g) + Math.sin(i * 0.8 + g * 5) * sw * vh * 0.07
      z = lerp(z, fz, g) + sw * 0.8
      m.position.set(x, y, z)
      const size = lerp(lerp(inside, phone ? lerp(parked * 0.6, parked, k) : parked, b), big * 0.985, g)
      m.scale.setScalar(size)
      const tum = Math.sin(b * Math.PI) * 2.4 + sw * 2
      const rest = still ? 0 : Math.sin(t * 0.9 + i) * 0.1
      m.rotation.set(lerp(tum + 0.16, tilt, g), lerp(tum - 0.3 + rest, spin, g), 0)
      m.visible = p > 0.2
    })

    // frozen splash: shell fragments and droplets, then drawn into the cube
    const place = (mesh, from, count, unit) => {
      for (let i = 0; i < count; i++) {
        const q = bits[from + i]
        const d = burst * q.d
        const sp = gather * 3 + q.t
        const x = q.x * d * Math.min(vw * (phone ? 0.42 : 0.17), vh * 0.3) + Math.sin(t * 0.5 + q.t) * 0.03
        const y = cy + q.y * d * vh * (phone ? 0.16 : 0.33) + Math.cos(t * 0.6 + q.t) * 0.03
        o.position.set(lerp(x, end.x, gather) + Math.cos(sp) * Math.sin(gather * Math.PI) * 0.5, lerp(y, end.y, gather) + Math.sin(sp) * Math.sin(gather * Math.PI) * 0.5, q.z * d * 1.2)
        o.rotation.set(q.t + p * 3, q.t * 2 + p * 2, q.t)
        o.scale.setScalar(Math.max(0.0001, unit * q.s * S * smoothstep(p, 0.22, 0.45) * (1 - gather)))
        o.updateMatrix()
        mesh.setMatrixAt(i, o.matrix)
      }
      mesh.instanceMatrix.needsUpdate = true
    }
    place(shards.current, 0, SHARDS, 0.085)
    place(drops.current, SHARDS, DROPS, 0.06)

    const sw2 = lerp(S * R * 2.3, big * 5.2, gather)
    shadow.current.position.set(lerp(0, end.x, gather), lerp(-vh * 0.4, end.y - vh * (phone ? 0.16 : 0.27), gather), -1.5)
    shadow.current.scale.set(sw2, sw2 * 0.2, 1)
    shadow.current.material.opacity = clamp(phone ? 1 - open + gather : 1 - open * 0.5 + gather * 0.5, 0, 1)
  })

  return (
    <>
      <ambientLight intensity={1.5} />
      <directionalLight position={[3, 7, 7]} intensity={2.6} />
      <directionalLight position={[-6, 1, 3]} intensity={0.9} color="#eaffa0" />
      <mesh ref={shadow}><planeGeometry /><meshBasicMaterial map={shadowMap} transparent depthWrite={false} /></mesh>
      {halves.map((h, k) => (
        <group key={k} ref={h}>
          <mesh geometry={geo[k].outer} material={mats.out} />
          <mesh geometry={geo[k].inner} material={mats.inn} />
          <mesh geometry={geo[k].rim} material={mats.rim} />
        </group>
      ))}
      {SLOTS.map((_, i) => (
        <mesh key={i} ref={(el) => (cubes.current[i] = el)}>
          <boxGeometry />
          <meshStandardMaterial map={maps[i]} roughness={0.45} />
        </mesh>
      ))}
      <instancedMesh ref={shards} args={[null, null, SHARDS]} frustumCulled={false}><tetrahedronGeometry /><meshStandardMaterial color="#191a1c" roughness={0.8} flatShading /></instancedMesh>
      <instancedMesh ref={drops} args={[null, null, DROPS]} frustumCulled={false}><sphereGeometry args={[1, 14, 10]} /><meshStandardMaterial color="#ffffff" roughness={0.15} /></instancedMesh>
    </>
  )
}

export default function Crack3D({ film, active, lite }) {
  return (
    <Canvas camera={{ fov: 30, position: [0, 0, 12] }} dpr={lite ? [1, 1.5] : [1, 1.75]} frameloop={active ? 'always' : 'never'} gl={{ alpha: true, antialias: true }}>
      <Shot film={film} />
    </Canvas>
  )
}
