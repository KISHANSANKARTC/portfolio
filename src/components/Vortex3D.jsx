import { useEffect, useMemo, useRef, useState } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import Stage3D, { useSoft } from './Stage3D.jsx'

const { clamp, lerp } = THREE.MathUtils
const seg = (v, a, b) => clamp((v - a) / (b - a), 0, 1)
const eout = (k) => 1 - (1 - k) ** 3

// A lime liquid funnel, ray-marched as a height field, with the stream that feeds it.
const FRAG = `
precision highp float;
uniform vec2 uRes; uniform float uT, uP, uAmp, uFall, uStream;
float field(vec2 q, out float ridge){
  float r = length(q);
  float a = atan(q.y, q.x);
  float ph = 3.*a + 6.5*log(r + .16) + uT*1.9;
  ridge = .5 + .5*sin(ph);
  float fine = sin(6.*a + 15.*log(r + .16) + uT*3.1);
  float body = smoothstep(.02,.35,r) * exp(-r*.42);
  return uAmp*(-1.35*exp(-r*1.75) + (.17*ridge + .022*fine)*body);
}
float H(vec2 q){ float k; return field(q,k); }
void main(){
  float m = min(uRes.x, uRes.y);
  vec2 uv = (gl_FragCoord.xy - .5*uRes)/m;
  float d = smoothstep(0.,1.,uP);
  vec3 ro = mix(vec3(0.,2.15,3.5), vec3(0.,1.15,.95), d);
  vec3 ta = mix(vec3(0.,.12,0.), vec3(0.,-.75,0.), d);
  float roll = d*.5;
  uv = mat2(cos(roll),-sin(roll),sin(roll),cos(roll))*uv;
  vec3 f = normalize(ta-ro), s = normalize(cross(f,vec3(0.,1.,0.))), u = cross(s,f);
  vec3 rd = normalize(uv.x*s + uv.y*u + 1.25*f);
  vec4 col = vec4(0.);
  if(rd.y < -.02){
    float t0 = max((.3 - ro.y)/rd.y, 0.), t1 = (-1.5 - ro.y)/rd.y;
    float dt = (t1-t0)/30., t = t0, pt = t0; bool hit = false;
    for(int i=0;i<31;i++){ vec3 p = ro + rd*t; if(p.y < H(p.xz)){ hit = true; break; } pt = t; t += dt; }
    if(hit){
      for(int i=0;i<8;i++){ float mt = .5*(pt+t); vec3 p = ro+rd*mt; if(p.y < H(p.xz)) t = mt; else pt = mt; }
      vec3 p = ro + rd*t; float r = length(p.xz), k; float h = field(p.xz,k);
      float e = .012 + .004*t; float kk;
      vec3 n = normalize(vec3(h - field(p.xz+vec2(e,0.),kk), e, h - field(p.xz+vec2(0.,e),kk)));
      vec3 l = normalize(vec3(-.45,.8,.5));
      float dif = .35 + .75*max(dot(n,l),0.);
      float sp = pow(max(dot(reflect(rd,n), l),0.), 38.);
      vec3 lime = vec3(.80,1.,.06), deep = vec3(.045,.058,.012);
      vec3 c = mix(deep, lime, smoothstep(.42,.80,k)*uAmp);
      c = c*dif + vec3(1.,1.,.88)*sp*.85*uAmp;
      c *= mix(1., .12, exp(-r*5.)*uAmp);
      float edge = smoothstep(3.3, 1.5, r)*(.25+.75*uAmp);
      col = vec4(c, 1.)*edge;
    }
  }
  // falling stream: glossy column from the top edge into the eye of the spiral
  if(uStream > .001){
    vec2 q = (gl_FragCoord.xy - .5*uRes)/m; float top = .5*uRes.y/m;
    float base = -.045; float bottom = mix(top, base, uFall);
    float x = q.x + sin(q.y*7. - uT*5.)*.008*(1.-.6*uFall);
    float w = .021 + .006*sin(q.y*11. - uT*8.) + .012*smoothstep(base+.35, top, q.y);
    float tip = 1.-clamp((q.y-bottom)/.034,0.,1.); w = max(w*sqrt(1.-tip*tip),.0001);
    float a = (1.-smoothstep(max(w-.0025,0.),w,abs(x)))*step(bottom,q.y)*uStream;
    float z = clamp(x/w,-1.,1.);
    vec3 c = mix(vec3(.42,.53,0.), vec3(.83,1.,.1), sqrt(max(0.,1.-z*z)));
    c += vec3(1.)*smoothstep(.16,.0,abs(z+.38))*.75;
    col = mix(col, vec4(c,1.), a);
  }
  gl_FragColor = vec4(col.rgb, clamp(col.a,0.,1.));
}`

// [text, angle°, inner radius, outer radius, how much nearer the outer end is, width]
const BARS = [
  ['COPY AND PASTE', 17.7, 113, 226, -400, 42],
  ['MISSED EMAILS', 4, 239, 370, -350, 36],
  ['MANUAL REPORTS', -170.4, 198, 351, -380, 40],
  ['SLOW APPROVALS', -27, 171, 346, -360, 40],
  ['', 154, 199, 370, -250, 9],
  ['', -10, 60, 120, -250, 8],
  ['', 75, 70, 150, -250, 7],
]

function barTexture(text, w, len) {
  const c = document.createElement('canvas')
  c.width = 1536
  c.height = Math.max(24, Math.round((1536 * w) / len))
  const x = c.getContext('2d')
  const g = x.createLinearGradient(0, 0, c.width, 0)
  ;[[0, 0], [0.03, 0.97], [0.97, 0.97], [1, 0]].forEach(([p, a]) => g.addColorStop(p, `rgba(243,243,240,${a})`))
  x.fillStyle = g
  x.fillRect(0, 0, c.width, c.height)
  if (text) {
    x.font = `800 ${Math.round(c.height * 0.72)}px 'Bricolage Grotesque', sans-serif`
    x.fillStyle = '#0b0b0c'
    x.textAlign = 'center'
    x.textBaseline = 'middle'
    const tw = x.measureText(text).width
    x.save()
    x.translate(c.width / 2, c.height * 0.54)
    x.scale(Math.min(1, (c.width * 0.9) / tw), 1)
    x.fillText(text, 0, 0)
    x.restore()
  }
  const t = new THREE.CanvasTexture(c)
  t.colorSpace = THREE.SRGBColorSpace
  t.anisotropy = 8
  return t
}

function Tags({ state }) {
  const refs = useRef([])
  const bars = useMemo(() => BARS.map(([text, a, rf, rn, dn, w]) => {
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(12), 3))
    g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array([0, 1, 0, 0, 1, 1, 1, 0]), 2))
    g.setIndex([0, 1, 2, 1, 3, 2])
    return { a: (a * Math.PI) / 180, rf, rn, dn, w, g, map: barTexture(text, w, Math.hypot(rn - rf, dn)) }
  }), [])
  useEffect(() => () => bars.forEach((b) => { b.g.dispose(); b.map.dispose() }), [bars])
  const v = useMemo(() => Array.from({ length: 6 }, () => new THREE.Vector3()), [])

  useFrame(({ size, camera }) => {
    const fov = size.width < size.height * 0.9 ? 50 : 34
    if (camera.fov !== fov) { camera.fov = fov; camera.updateProjectionMatrix() }
    const k = state.current.tags // 0..1 across their flight
    const on = k > 0 && k < 1
    const op = eout(seg(k, 0, 0.14)) * (1 - seg(k, 0.72, 1))
    const Z = k < 0.32 ? lerp(2600, 1150, eout(k / 0.32)) : k < 0.66 ? lerp(1150, 700, seg(k, 0.32, 0.66)) : lerp(700, 380, seg(k, 0.66, 1))
    const spin = (k - 0.3) * 0.36
    const sq = size.width < size.height * 0.9 ? 0.62 : 1
    const [A, B, D, N, V, Q] = v
    bars.forEach((b, i) => {
      const m = refs.current[i]
      if (!m) return
      m.visible = on
      if (!on) return
      m.material.opacity = op
      const an = b.a + spin
      A.set(Math.cos(an) * sq * b.rf, Math.sin(an) * b.rf, -Z)
      B.set(Math.cos(an) * sq * b.rn, Math.sin(an) * b.rn, -(Z + b.dn))
      D.subVectors(B, A).normalize()
      N.addVectors(A, B).multiplyScalar(-0.5).normalize()
      V.crossVectors(D, N).normalize().multiplyScalar(b.w / 2)
      const p = b.g.attributes.position
      ;[[A, 1], [A, -1], [B, 1], [B, -1]].forEach(([e, s], j) => { Q.copy(e).addScaledVector(V, s); p.setXYZ(j, Q.x, Q.y, Q.z) })
      p.needsUpdate = true
      // always readable: left to right, right way up
      const flipU = B.x / -B.z < A.x / -A.z
      const flipV = V.y < 0
      b.map.wrapS = b.map.wrapT = THREE.RepeatWrapping
      b.map.repeat.set(flipU ? -1 : 1, flipV ? -1 : 1)
      b.map.offset.set(flipU ? 1 : 0, flipV ? 1 : 0)
    })
  })
  return bars.map((b, i) => (
    <mesh key={i} ref={(el) => (refs.current[i] = el)} geometry={b.g} frustumCulled={false} renderOrder={2}>
      <meshBasicMaterial map={b.map} transparent side={THREE.DoubleSide} depthTest={false} depthWrite={false} toneMapped={false} />
    </mesh>
  ))
}

function Liquid({ state }) {
  const uniforms = useMemo(() => ({ uRes: { value: new THREE.Vector2(1, 1) }, uT: { value: 0 }, uP: { value: 0 }, uAmp: { value: 0 }, uFall: { value: 0 }, uStream: { value: 0 } }), [])
  useFrame(({ gl, clock }) => {
    const s = state.current
    gl.getDrawingBufferSize(uniforms.uRes.value)
    uniforms.uT.value = (s.still ? 4 : clock.elapsedTime) + s.p * 3
    uniforms.uP.value = s.dive
    uniforms.uFall.value = s.fall
    uniforms.uAmp.value = s.amp
    uniforms.uStream.value = s.stream
  })
  return (
    <mesh frustumCulled={false} renderOrder={1}>
      <planeGeometry args={[2, 2]} />
      <shaderMaterial uniforms={uniforms} vertexShader="void main(){ gl_Position = vec4(position.xy, 0., 1.); }" fragmentShader={FRAG} transparent depthTest={false} depthWrite={false} />
    </mesh>
  )
}

// The same spiral as a coloured mesh, for browsers without WebGL. Its columns follow the arms of the
// spiral, so each arm stays smooth, and every point is lit the way the shader above does it.
const RINGS = 110
const COLS = 156 // around the spiral, 52 per arm
const FALL = 64
const ACROSS = [-1, -0.9, -0.72, -0.54, -0.46, -0.38, -0.3, -0.22, 0, 0.3, 0.6, 0.82, 0.94, 1]
const smooth = (v, a, b) => { const k = seg(v, a, b); return k * k * (3 - 2 * k) }
const SUN = new THREE.Vector3(-0.45, 0.8, 0.5).normalize()

function SoftLiquid({ state }) {
  const g = useMemo(() => {
    const A = ACROSS.length
    const base = (RINGS + 1) * COLS
    const n = base + (FALL + 1) * A
    const geo = new THREE.BufferGeometry()
    const idx = []
    for (let j = 0; j < RINGS; j++)
      for (let i = 0; i < COLS; i++) {
        const [a, b] = [j * COLS + i, j * COLS + ((i + 1) % COLS)]
        idx.push(a, b, b + COLS, a, b + COLS, a + COLS) // split the short way: slivers would show as stripes
      }
    for (let j = 0; j < FALL; j++)
      for (let i = 0; i < A - 1; i++) {
        const a = base + j * A + i
        idx.push(a, a + 1, a + A, a + 1, a + A + 1, a + A)
      }
    geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3))
    geo.setAttribute('color', new THREE.BufferAttribute(new Float32Array(n * 3), 3))
    geo.setIndex(idx)
    geo.userData.live = true // reshaped every frame
    return geo
  }, [])
  const v = useMemo(() => Array.from({ length: 5 }, () => new THREE.Vector3()), [])
  useFrame(({ clock, size, camera }) => {
    const s = state.current
    const { amp } = s
    const T = (s.still ? 4 : clock.elapsedTime) + s.p * 3
    const d = smooth(s.dive, 0, 1)
    const [ro, f, sd, up, q] = v
    ro.set(0, lerp(2.15, 1.15, d), lerp(3.5, 0.95, d))
    f.set(0, lerp(0.12, -0.75, d), 0).sub(ro).normalize()
    sd.crossVectors(f, q.set(0, 1, 0)).normalize()
    up.crossVectors(sd, f)
    const cos = Math.cos(d * 0.5)
    const sin = Math.sin(d * 0.5)
    const m = Math.min(size.width, size.height)
    const zoom = ((1.25 * 2 * m) / size.height) * Math.tan((camera.fov * Math.PI) / 360) * 100
    const P = g.attributes.position.array
    const C = g.attributes.color.array
    let k = 0
    for (let j = 0; j <= RINGS; j++) {
      // even steps along the arms: close together in the eye, wide apart at the rim
      const lr = lerp(Math.log(0.165), Math.log(3.5), j / RINGS)
      const r = Math.exp(lr) - 0.16
      const e1 = smooth(r, 0.02, 0.35)
      const fade = Math.exp(-r * 0.42)
      const body = e1 * fade
      const x1 = seg(r, 0.02, 0.35)
      const dBody = (6 * x1 * (1 - x1)) / 0.33 * fade - 0.42 * body
      const well = Math.exp(-r * 1.75)
      const hole = lerp(1, 0.12, Math.exp(-r * 5) * amp)
      const edge = (1 - smooth(r, 1.5, 3.3)) * (0.25 + 0.75 * amp)
      const turn = (-6.5 * lr - T * 1.9) / 3
      for (let i = 0; i < COLS; i++, k += 3) {
        const ph = (i / COLS) * Math.PI * 6
        const a = ph / 3 + turn
        const ca = Math.cos(a)
        const sa = Math.sin(a)
        const ridge = 0.5 + 0.5 * Math.sin(ph)
        const slope = 0.17 * 0.5 * Math.cos(ph) * body
        const h = amp * (-1.35 * well + 0.17 * ridge * body)
        // how the height changes outwards and around, which gives the surface direction
        const dr = amp * (1.35 * 1.75 * well + 0.17 * ridge * dBody + (slope * 6.5) / (r + 0.16))
        const da = (amp * slope * 3) / Math.max(r, 0.02)
        let nx = -(dr * ca - da * sa)
        let nz = -(dr * sa + da * ca)
        const nl = 1 / Math.sqrt(nx * nx + 1 + nz * nz)
        nx *= nl
        nz *= nl
        q.set(ca * r, h, sa * r).sub(ro)
        const x = q.dot(sd)
        const y = q.dot(up)
        P[k] = (x * cos + y * sin) * zoom
        P[k + 1] = (y * cos - x * sin) * zoom
        P[k + 2] = -q.dot(f) * 100
        const nd = nx * SUN.x + nl * SUN.y + nz * SUN.z
        const dif = 0.35 + 0.75 * Math.max(0, nd)
        q.normalize()
        const dn = 2 * (q.x * nx + q.y * nl + q.z * nz)
        const sp = Math.max(0, (q.x - dn * nx) * SUN.x + (q.y - dn * nl) * SUN.y + (q.z - dn * nz) * SUN.z) ** 38 * 0.85 * amp
        const t = smooth(ridge, 0.42, 0.8) * amp
        const e = edge * edge
        const back = 0.031 * (1 - edge) // the page's black shows through at the rim
        C[k] = Math.min(1, (lerp(0.045, 0.8, t) * dif + sp) * hole * e + back)
        C[k + 1] = Math.min(1, (lerp(0.058, 1, t) * dif + sp) * hole * e + back)
        C[k + 2] = Math.min(1, (lerp(0.012, 0.06, t) * dif + sp * 0.88) * hole * e + back)
      }
    }
    // the stream from the top edge, drawn just in front of the camera
    const top = (0.5 * size.height) / m + 0.01
    const low = lerp(top, -0.045, s.fall)
    const near = 2 * Math.tan((camera.fov * Math.PI) / 360) * (m / size.height) * 3
    for (let j = 0; j <= FALL; j++) {
      const y = lerp(top, low, 1 - (1 - j / FALL) ** 1.6)
      const full = 0.021 + 0.006 * Math.sin(y * 11 - T * 8) + 0.012 * smooth(y, 0.305, top)
      const tip = seg(y - low, 0, 0.034)
      const w = full * Math.sqrt(1 - (1 - tip) ** 2) * (s.stream > 0.02 ? s.stream : 0)
      const x = -Math.sin(y * 7 - T * 5) * 0.008 * (1 - 0.6 * s.fall)
      for (const o of ACROSS) {
        const c = Math.sqrt(1 - o * o)
        const shine = (1 - smooth(Math.abs(o + 0.38), 0, 0.16)) * 0.75
        P[k] = (x + o * w) * near
        P[k + 1] = y * near
        P[k + 2] = -3
        C[k] = Math.min(1, lerp(0.42, 0.83, c) + shine)
        C[k + 1] = Math.min(1, lerp(0.53, 1, c) + shine)
        C[k + 2] = Math.min(1, lerp(0, 0.1, c) + shine)
        k += 3
      }
    }
  })
  return <mesh geometry={g} frustumCulled={false}><meshBasicMaterial vertexColors toneMapped={false} side={THREE.DoubleSide} /></mesh>
}
const Pour = ({ state }) => (useSoft() ? <SoftLiquid state={state} /> : <Liquid state={state} />)
const PLAIN = { premultipliedAlpha: false }

export default function Vortex3D({ state, active, lite }) {
  const [font, setFont] = useState(false)
  useEffect(() => {
    let on = true
    const ok = () => on && setFont(true)
    document.fonts ? document.fonts.load("800 40px 'Bricolage Grotesque'").then(ok, ok) : ok()
    return () => { on = false }
  }, [])
  return (
    <Stage3D active={active} camera={{ fov: 34, near: 1, far: 20000, position: [0, 0, 0] }} dpr={lite ? 0.8 : 1} gl={PLAIN}>
      <Pour state={state} />
      {font && <Tags state={state} />}
    </Stage3D>
  )
}
