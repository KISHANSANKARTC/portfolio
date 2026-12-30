import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Canvas, useFrame } from '@react-three/fiber'
import * as THREE from 'three'

const { lerp, smoothstep, clamp } = THREE.MathUtils
const R = 1.5
const OUT = 1.2 // half the width of the box
const INNER = 1.03
const SHARDS = 64
const DROPS = 44
const SLOTS = Array.from({ length: 8 }, (_, i) => [i % 2 ? 0.5 : -0.5, i % 4 < 2 ? 0.5 : -0.5, i < 4 ? 0.5 : -0.5])

const rand = (seed) => { const x = Math.sin(seed * 127.1) * 43758.5453; return x - Math.floor(x) }
// Jagged break line. Both halves share it, so they close without a gap.
const zig = (a) => Math.sin(a * 5 + 0.6) * 0.12 + Math.sin(a * 13 + 1) * 0.05 + Math.sin(a * 29 + 2) * 0.02

// One half of a rounded black box: thick walls and a broken rim between inside and outside.
function halfBox(sign) {
  const seg = 240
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
  const at = (h, v, a) => {
    const t = (v * Math.PI) / 2
    const d = [Math.cos(a) * Math.sin(t), Math.cos(t), Math.sin(a) * Math.sin(t)]
    // rounded cube: the p-norm pulls the sphere out to flat faces with soft corners
    const n = h / (Math.abs(d[0]) ** 14 + Math.abs(d[1]) ** 14 + Math.abs(d[2]) ** 14) ** (1 / 14)
    return [d[0] * n, sign * d[1] * n + zig(a) * v ** 6, d[2] * n]
  }
  const outer = make(90, (v, a) => at(OUT, v, a)).toNonIndexed()
  // the "?" is projected straight onto each face
  const p = outer.attributes.position
  const uv = new Float32Array(p.count * 2)
  for (let i = 0; i < p.count; i += 3) {
    const m = [0, 1, 2].map((k) => (p.array[i * 3 + k] + p.array[i * 3 + 3 + k] + p.array[i * 3 + 6 + k]) / 3)
    const f = m.map(Math.abs).indexOf(Math.max(...m.map(Math.abs)))
    for (let q = 0; q < 3; q++) {
      const [x, y, z] = [p.getX(i + q), p.getY(i + q), p.getZ(i + q)]
      const [u, w] = f === 0 ? [-z * Math.sign(m[0]), y] : f === 1 ? [x, -z * Math.sign(m[1])] : [x * Math.sign(m[2]), y]
      uv[(i + q) * 2] = u / (2 * OUT) + 0.5
      uv[(i + q) * 2 + 1] = w / (2 * OUT) + 0.5
    }
  }
  outer.setAttribute('uv', new THREE.BufferAttribute(uv, 2))
  return { outer, inner: make(40, (v, a) => at(INNER, v, a)), rim: make(1, (v, a) => at(lerp(INNER, OUT, v), 1, a)) }
}

function questionTexture() {
  const c = document.createElement('canvas')
  c.width = c.height = 512
  const x = c.getContext('2d')
  x.fillStyle = '#17181a'
  x.fillRect(0, 0, 512, 512)
  x.strokeStyle = '#34363b'
  x.lineWidth = 8
  x.strokeRect(52, 52, 408, 408)
  x.fillStyle = '#d4ff1a'
  x.font = "800 300px 'Bricolage Grotesque', sans-serif"
  x.textAlign = 'center'
  x.textBaseline = 'middle'
  x.fillText('?', 256, 276)
  const t = new THREE.CanvasTexture(c)
  t.colorSpace = THREE.SRGBColorSpace
  t.anisotropy = 8
  return t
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
  const geo = useMemo(() => [halfBox(1), halfBox(-1)], [])
  const maps = useMemo(() => SLOTS.map((_, i) => numberTexture(i + 1)), [])
  const mats = useMemo(() => ({
    out: new THREE.MeshStandardMaterial({ map: questionTexture(), roughness: 0.42, metalness: 0.15, side: THREE.DoubleSide }),
    inn: new THREE.MeshStandardMaterial({ color: '#3a3c41', roughness: 0.6, side: THREE.DoubleSide }),
    rim: new THREE.MeshStandardMaterial({ color: '#8f9298', roughness: 0.5, metalness: 0.3, side: THREE.DoubleSide }),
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
    const S = Math.min(vh * (phone ? 0.17 : 0.235), vw * 0.33) / R // world scale of the box
    const open = smoothstep(p, 0.2, 0.95)
    const burst = smoothstep(p, 0.26, 0.98)
    const gather = smoothstep(p, 1.06, 1.86)
    const float = Math.sin(t * 1.1) * 0.05 * (1 - gather)

    const cy = lerp(-vh * (phone ? 0.075 : 0.09), vh * (phone ? 0.135 : -0.075), open) // shot centre
    const end = { x: phone ? 0 : vw * 0.2, y: -vh * (phone ? 0.17 : 0.035) }

    // the box trembles, then splits
    const shake = still ? 0 : smoothstep(p, 0.04, 0.16) * (1 - smoothstep(p, 0.2, 0.34)) * 0.035
    halves.forEach((h, k) => {
      const dir = k ? -1 : 1
      const sc = S * lerp(1, phone ? 0.42 : 0.6, open)
      const gap = open * (phone ? 0.7 : 1.25) * S * R * 0.72
      const x2 = end.x + dir * (phone ? 0.3 * vw : Math.min(vw * 0.17, vh * 0.34))
      const y2 = end.y - vh * (phone ? 0.09 : 0.2)
      const lean = -0.14
      h.current.position.set(
        lerp(-Math.sin(lean) * dir * gap + Math.sin(t * 61) * shake, x2, gather),
        lerp(cy + Math.cos(lean) * dir * gap + float + Math.cos(t * 73) * shake, y2, gather),
        lerp(0, -0.6, gather)
      )
      // half 1 opens downwards, half 2 opens upwards; at the end both lie open towards the viewer
      h.current.rotation.set(
        lerp(0.34 + open * (k ? 0.5 : -0.75), k ? 0.85 : Math.PI + 0.85, gather),
        lerp(-0.55 + (still ? 0 : Math.sin(t * 0.5) * 0.12) * (1 - open) + p * 0.5, dir * 0.4, gather),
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

    // frozen burst: black fragments and white bits, then drawn into the cube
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
      <instancedMesh ref={shards} args={[null, null, SHARDS]} frustumCulled={false}><boxGeometry args={[1.3, 1.3, 1.3]} /><meshStandardMaterial color="#191a1c" roughness={0.8} flatShading /></instancedMesh>
      <instancedMesh ref={drops} args={[null, null, DROPS]} frustumCulled={false}><boxGeometry args={[1.35, 1.35, 1.35]} /><meshStandardMaterial color="#ffffff" roughness={0.15} /></instancedMesh>
    </>
  )
}

export default function Crack3D({ film, active, lite }) {
  // if the browser drops the graphics context (many 3D scenes, low memory), start this one again
  const [run, setRun] = useState(0)
  const live = useRef(true)
  useEffect(() => {
    live.current = true
    return () => { live.current = false }
  }, [])
  const watch = useCallback(({ gl }) => {
    gl.domElement.addEventListener('webglcontextlost', () => {
      setTimeout(() => { if (live.current && gl.domElement.isConnected) setRun((n) => (n < 4 ? n + 1 : n)) }, 400)
    }, { once: true })
  }, [])
  return (
    <Canvas key={run} onCreated={watch} camera={{ fov: 30, position: [0, 0, 12] }} dpr={lite ? [1, 1.5] : [1, 1.75]} frameloop={active ? 'always' : 'never'} gl={{ alpha: true, antialias: true }}>
      <Shot film={film} />
    </Canvas>
  )
}
