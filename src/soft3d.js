import * as THREE from 'three'

// A small 3D renderer that runs on the processor and paints into a plain 2D canvas. It stands in for
// WebGL when the browser refuses or loses it, so the scenes keep moving. It covers what this site
// uses: meshes, instances, lines, canvas textures, ambient + directional light, simple transparency.

const MAX_PIXELS = 2.4e6
const { PI, min, max, floor, ceil, abs, sqrt, imul } = Math

// linear light → screen value (0..255), with and without the film curve three.js uses
const LUT = 4096
const TOP = 8
const film = new Float32Array(LUT + 1) // before the final colour mix
const srgb = new Uint8Array(LUT + 1) // 0..1 → 0..255
const toLinear = new Float32Array(256)
for (let i = 0; i <= LUT; i++) {
  const v = i / LUT
  srgb[i] = 255 * (v <= 0.0031308 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - 0.055) + 0.5
  const e = v * TOP
  film[i] = (e * (e + 0.0245786) - 0.000090537) / (e * (0.983729 * e + 0.432951) + 0.238081)
}
for (let i = 0; i < 256; i++) toLinear[i] = i / 255 <= 0.04045 ? i / 3294.6 : ((i / 255 + 0.055) / 1.055) ** 2.4
const curve = (v) => film[v >= TOP ? LUT : v <= 0 ? 0 : (v * (LUT / TOP)) | 0]
const screen = (v) => srgb[v >= 1 ? LUT : v <= 0 ? 0 : (v * LUT) | 0]
// light in, screen colour out (written into `o`)
function develop(o, r, g, b, filmic) {
  if (filmic) {
    r /= 0.6; g /= 0.6; b /= 0.6
    const x = curve(0.59719 * r + 0.35458 * g + 0.04823 * b)
    const y = curve(0.076 * r + 0.90834 * g + 0.01566 * b)
    const z = curve(0.0284 * r + 0.13383 * g + 0.83777 * b)
    r = 1.60475 * x - 0.53108 * y - 0.07367 * z
    g = -0.10208 * x + 1.10813 * y - 0.00605 * z
    b = -0.00327 * x - 0.07276 * y + 1.07602 * z
  }
  o[0] = screen(r); o[1] = screen(g); o[2] = screen(b)
}
const LIT = 0.95 // the light level textures are developed for
const WHITE = [0, 0, 0]
develop(WHITE, LIT, LIT, LIT, true)

// texture pixels at full size, half, quarter… so small lettering stays readable instead of sparkling
const texels = [new WeakMap(), new WeakMap()]
function pixelsOf(tex, filmic) {
  const img = tex.image
  if (!img?.width) return null
  let levels = texels[+filmic].get(img)
  if (!levels) {
    levels = []
    let from = img
    let w = img.width
    let h = img.height
    for (let k = 0; k < 6 && w >= 4 && h >= 4; k++) {
      const c = document.createElement('canvas')
      c.width = w
      c.height = h
      const x = c.getContext('2d', { willReadFrequently: true })
      x.imageSmoothingQuality = 'high'
      x.drawImage(from, 0, 0, w, h)
      const { data: d } = x.getImageData(0, 0, w, h)
      if (filmic) {
        // the film curve deepens dark colours; bake that in, relative to white under the same light
        const o = [0, 0, 0]
        for (let i = 0; i < d.length; i += 4) {
          develop(o, toLinear[d[i]] * LIT, toLinear[d[i + 1]] * LIT, toLinear[d[i + 2]] * LIT, true)
          for (let q = 0; q < 3; q++) d[i + q] = min(255, (o[q] * 255) / WHITE[q])
        }
      }
      levels.push({ w, h, d })
      from = c
      w >>= 1
      h >>= 1
    }
    texels[+filmic].set(img, levels)
  }
  return levels
}

// For every triangle, which triangle lies across each of its sides (-1: none). Worked out once per
// shape, and used to find the outline, the only place that needs smoothing.
const across = new WeakMap()
function neighbours(geo) {
  let list = across.get(geo)
  if (list) return list
  const p = geo.attributes.position.array
  const idx = geo.index?.array
  const total = idx ? idx.length : p.length / 3
  const ids = new Map()
  const id = new Int32Array(p.length / 3)
  // a shape that moves every frame shares its corners by number instead of by place
  if (geo.userData.live) for (let i = 0; i < id.length; i++) { id[i] = i; ids.set(i, i) }
  else for (let i = 0; i < id.length; i++) {
    const key = `${Math.round(p[i * 3] * 5000)},${Math.round(p[i * 3 + 1] * 5000)},${Math.round(p[i * 3 + 2] * 5000)}`
    if (!ids.has(key)) ids.set(key, ids.size)
    id[i] = ids.get(key)
  }
  list = new Int32Array(total).fill(-1)
  const open = new Map()
  for (let i = 0; i < total; i++) {
    const t = i - (i % 3)
    // side k of a triangle is the one opposite corner k
    const u = id[idx ? idx[t + ((i + 1) % 3)] : t + ((i + 1) % 3)]
    const v = id[idx ? idx[t + ((i + 2) % 3)] : t + ((i + 2) % 3)]
    const key = min(u, v) * ids.size + max(u, v)
    const o = open.get(key)
    if (o === undefined) open.set(key, i)
    else {
      list[i] = (o / 3) | 0
      list[o] = (i / 3) | 0
      open.delete(key)
    }
  }
  across.set(geo, list)
  return list
}

export class SoftRenderer {
  isSoft = true
  constructor(canvas) {
    this.domElement = canvas
    this.ctx = canvas.getContext('2d')
    this.size = [1, 1]
    this.scale = 1
    this.top = 1
    this.cost = 0
    this.calm = 0
    this.box = [0, 0, 0, 0]
    this.was = [0, 0, 0, 0]
    this.mark = 0
    this.buf = { n: 0 }
    this.areas = new Float32Array(0)
    this.mvp = new THREE.Matrix4()
    this.world = new THREE.Matrix4()
    this.normal = new THREE.Matrix3()
    this.shadowMap = { enabled: false }
    if (!this.ctx) throw new Error('no 2D canvas')
  }
  setPixelRatio() {}
  getPixelRatio() { return this.scale }
  getDrawingBufferSize(v) { return v.set(this.W || 1, this.H || 1) }
  setSize(w, h) {
    this.size = [max(1, w), max(1, h)]
    this.top = min(1.5, max(1, window.devicePixelRatio || 1), sqrt(MAX_PIXELS / (this.size[0] * this.size[1])))
    this.scale = min(1, this.top)
    this.domElement.style.width = `${w}px`
    this.domElement.style.height = `${h}px`
    this.allocate()
  }
  allocate() {
    const W = (this.W = max(1, floor(this.size[0] * this.scale)))
    const H = (this.H = max(1, floor(this.size[1] * this.scale)))
    this.domElement.width = W
    this.domElement.height = H
    this.image = this.ctx.createImageData(W, H)
    this.px = new Uint32Array(this.image.data.buffer)
    this.z = new Float32Array(W * H)
    this.box = [W, H, 0, 0]
    this.was = [0, 0, W, H]
  }
  dispose() {
    this.image = this.px = this.z = null
    this.buf = { n: 0 }
  }
  room(n) {
    if (this.buf.n >= n) return this.buf
    const f = () => new Float32Array(n)
    this.mark = 0
    return (this.buf = { n, seen: new Int32Array(n), x: f(), y: f(), q: f(), r: f(), g: f(), b: f(), s: f(), wx: f(), wy: f(), wz: f() })
  }

  render(scene, camera) {
    if (!this.px) return
    const t0 = performance.now()
    // only the part that was painted last time needs clearing
    const { W, H, box } = this
    for (let y = box[1]; y < box[3]; y++) {
      this.px.fill(0, y * W + box[0], y * W + box[2])
      this.z.fill(0, y * W + box[0], y * W + box[2])
    }
    const old = this.was
    this.was = box[2] > box[0] ? box : [W, H, 0, 0]
    this.box = [W, H, 0, 0]
    if (old[2] - old[0] === W && old[3] - old[1] === H) this.was = old
    scene.updateMatrixWorld()
    if (!camera.parent) camera.updateMatrixWorld()
    this.eye = new THREE.Vector3().setFromMatrixPosition(camera.matrixWorld)
    this.vp = new THREE.Matrix4().multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse)
    this.near = camera.near

    const amb = [0, 0, 0]
    this.lights = []
    const solid = []
    const clear = []
    const a = new THREE.Vector3()
    const b = new THREE.Vector3()
    scene.traverseVisible((o) => {
      if (o.isAmbientLight) {
        amb[0] += o.color.r * o.intensity; amb[1] += o.color.g * o.intensity; amb[2] += o.color.b * o.intensity
      } else if (o.isDirectionalLight) {
        a.setFromMatrixPosition(o.matrixWorld).sub(b.setFromMatrixPosition(o.target.matrixWorld)).normalize()
        this.lights.push([a.x, a.y, a.z, o.color.r * o.intensity, o.color.g * o.intensity, o.color.b * o.intensity])
      } else if (o.isMesh || o.isLineSegments) {
        const mats = Array.isArray(o.material) ? o.material : [o.material]
        mats.forEach((m, i) => {
          if (!m.visible || m.isShaderMaterial || (m.transparent && m.opacity <= 0.003)) return
          const group = mats.length > 1 ? o.geometry.groups.filter((g) => g.materialIndex === i) : null
          const d = a.setFromMatrixPosition(o.matrixWorld).distanceToSquared(this.eye)
          ;(m.transparent ? clear : solid).push([o, m, group, d])
        })
      }
    })
    this.amb = amb
    solid.sort((p, q) => q[3] - p[3]).forEach((e) => this.draw(...e))
    clear.sort((p, q) => p[0].renderOrder - q[0].renderOrder || q[3] - p[3]).forEach((e) => this.draw(...e))
    const n = this.box
    const l = min(n[0], this.was[0])
    const t = min(n[1], this.was[1])
    const w = max(n[2], this.was[2]) - l
    const h = max(n[3], this.was[3]) - t
    if (w > 0 && h > 0) this.ctx.putImageData(this.image, 0, 0, l, t, w, h)

    // hold a steady speed: give up a little detail when slow, take it back only if there is plenty of time
    this.cost += (performance.now() - t0 - this.cost) * 0.12
    this.calm++
    if (this.calm > 30 && this.cost > 26 && this.scale > 0.6) {
      this.top = this.scale * 0.95
      this.rescale(max(0.6, this.scale * 0.86))
    } else if (this.calm > 50 && this.cost < 8 && this.scale < this.top - 0.02) this.rescale(min(this.top, this.scale * 1.25))
  }
  rescale(k) {
    this.scale = k
    this.calm = 0
    // carry the last picture over, so changing the resolution does not flash
    const old = document.createElement('canvas')
    old.width = this.W
    old.height = this.H
    old.getContext('2d').drawImage(this.domElement, 0, 0)
    this.allocate()
    this.ctx.drawImage(old, 0, 0, this.W, this.H)
  }

  draw(o, m, groups) {
    if (!o.isInstancedMesh) return this.object(o, m, groups, o.matrixWorld, m.color)
    const c = new THREE.Color()
    for (let i = 0; i < o.count; i++) {
      o.getMatrixAt(i, this.world)
      const e = this.world.elements
      if (abs(e[0]) + abs(e[1]) + abs(e[2]) < 0.001) continue
      if (o.instanceColor) {
        o.getColorAt(i, c)
        c.multiply(m.color)
      } else c.copy(m.color)
      this.object(o, m, groups, this.world.premultiply(o.matrixWorld), c)
    }
  }

  object(o, m, groups, world, color) {
    const geo = o.geometry
    const pos = geo.attributes.position
    const nor = geo.attributes.normal
    const n = pos.count
    const { W, H, vp, eye, lights, amb, near } = this
    const B = this.room(n)
    const p = pos.array
    const w = world.elements
    if (abs(w[0]) + abs(w[1]) + abs(w[2]) + abs(w[4]) + abs(w[5]) + abs(w[6]) < 0.004) return // shrunk to nothing
    const v = this.mvp.multiplyMatrices(vp, world).elements
    const lit = !!m.isMeshStandardMaterial
    const smooth = lit && nor && !m.flatShading
    const filmic = m.toneMapped !== false
    const twoSided = m.side === THREE.DoubleSide
    const metal = lit ? 1 - m.metalness : 1
    const glow = lit ? m.emissiveIntensity : 0
    const shine = lit ? 2 / max(0.03, m.roughness ** 4) - 2 : 0
    const gloss = lit ? (0.04 + 0.5 * m.metalness) * min(3, (shine + 8) / 25) : 0
    const wide = shine * 0.16 + 1 // the soft halo around a highlight
    const ink = m.vertexColors ? geo.attributes.color?.array : null
    const nm = smooth ? this.normal.getNormalMatrix(world).elements : null
    const na = smooth ? nor.array : null
    const out = [0, 0, 0, 0]
    const shade = (nx, ny, nz, x, y, z) => {
      let ex = eye.x - x
      let ey = eye.y - y
      let ez = eye.z - z
      const el = 1 / sqrt(ex * ex + ey * ey + ez * ez || 1)
      ex *= el; ey *= el; ez *= el
      if (twoSided && nx * ex + ny * ey + nz * ez < 0) { nx = -nx; ny = -ny; nz = -nz }
      let r = amb[0]
      let g = amb[1]
      let b = amb[2]
      let sr = 0
      let sg = 0
      let sb = 0
      for (const L of lights) {
        const d = nx * L[0] + ny * L[1] + nz * L[2]
        if (d <= 0) continue
        r += d * L[3]; g += d * L[4]; b += d * L[5]
        const hx = L[0] + ex
        const hy = L[1] + ey
        const hz = L[2] + ez
        const f = max(0, (nx * hx + ny * hy + nz * hz) / sqrt(hx * hx + hy * hy + hz * hz || 1))
        if (f < 0.6) continue
        const s = d * gloss * (f ** shine + 0.16 * f ** wide)
        sr += s * L[3]; sg += s * L[4]; sb += s * L[5]
      }
      sr /= 2 * PI; sg /= 2 * PI; sb /= 2 * PI
      r = (color.r * r * metal) / PI + m.emissive.r * glow
      g = (color.g * g * metal) / PI + m.emissive.g * glow
      b = (color.b * b * metal) / PI + m.emissive.b * glow
      if (m.map) {
        // on a texture the highlight sits on top instead of being tinted by it
        develop(out, r, g, b, filmic)
        out[3] = max(0, 170 * sqrt(min(1, sr)) - 9)
      } else {
        develop(out, r + sr * (0.5 + color.r), g + sg * (0.5 + color.g), b + sb * (0.5 + color.b), filmic)
        out[3] = 0
      }
    }
    const flat = [0, 0, 0]
    if (!lit) develop(flat, color.r, color.g, color.b, filmic)

    for (let i = 0; i < n; i++) {
      const x = p[i * 3]
      const y = p[i * 3 + 1]
      const z = p[i * 3 + 2]
      const cw = v[3] * x + v[7] * y + v[11] * z + v[15]
      const q = cw > near ? 1 / cw : 0
      B.q[i] = q
      if (!q) continue
      B.x[i] = ((v[0] * x + v[4] * y + v[8] * z + v[12]) * q * 0.5 + 0.5) * W
      B.y[i] = (0.5 - (v[1] * x + v[5] * y + v[9] * z + v[13]) * q * 0.5) * H
      if (lit) {
        B.wx[i] = w[0] * x + w[4] * y + w[8] * z + w[12]
        B.wy[i] = w[1] * x + w[5] * y + w[9] * z + w[13]
        B.wz[i] = w[2] * x + w[6] * y + w[10] * z + w[14]
      } else if (ink) {
        B.r[i] = ink[i * 3] * 255; B.g[i] = ink[i * 3 + 1] * 255; B.b[i] = ink[i * 3 + 2] * 255
      } else {
        B.r[i] = flat[0]; B.g[i] = flat[1]; B.b[i] = flat[2]; B.s[i] = 0
      }
    }

    // light a corner the first time a visible triangle uses it
    const { seen } = B
    const mark = ++this.mark
    const light = (i) => {
      if (seen[i] === mark) return
      seen[i] = mark
      const ax = na[i * 3]
      const ay = na[i * 3 + 1]
      const az = na[i * 3 + 2]
      const nx = nm[0] * ax + nm[3] * ay + nm[6] * az
      const ny = nm[1] * ax + nm[4] * ay + nm[7] * az
      const nz = nm[2] * ax + nm[5] * ay + nm[8] * az
      const l = 1 / sqrt(nx * nx + ny * ny + nz * nz || 1)
      shade(nx * l, ny * l, nz * l, B.wx[i], B.wy[i], B.wz[i])
      B.r[i] = out[0]; B.g[i] = out[1]; B.b[i] = out[2]; B.s[i] = out[3]
    }

    const idx = geo.index?.array
    const total = idx ? idx.length : n
    const alpha = m.transparent ? min(1, m.opacity) : 1
    const at = idx ? (i) => idx[i] : (i) => i
    const range = geo.drawRange
    if (o.isLineSegments) {
      for (let i = 0; i + 1 < total; i += 2) this.line(at(i), at(i + 1), alpha)
      return
    }
    const tex = m.map ? pixelsOf(m.map, filmic) : null
    const uv = tex ? geo.attributes.uv.array : null
    // vertices are stored mirrored in y, so a front face has a positive area here
    const mirror = world.determinant() < 0 ? -1 : 1
    const cull = twoSided ? 0 : m.side === THREE.BackSide ? -mirror : mirror
    // which way every triangle faces: 1 towards us, -1 away, 0 not drawable
    const tris = (total / 3) | 0
    if (this.areas.length < tris) this.areas = new Float32Array(tris)
    const { areas } = this
    for (let t = 0; t < tris; t++) {
      const a = at(t * 3)
      const b = at(t * 3 + 1)
      const c = at(t * 3 + 2)
      areas[t] = B.q[a] && B.q[b] && B.q[c] ? (B.x[c] - B.x[a]) * (B.y[b] - B.y[a]) - (B.x[b] - B.x[a]) * (B.y[c] - B.y[a]) : 0
    }
    const next = m.transparent || m.wireframe ? null : neighbours(geo)
    const parts = groups || [{ start: 0, count: Infinity }]
    for (const part of parts) {
      const from = max(part.start, range.start)
      const to = min(total, part.start + part.count, range.start + range.count)
      for (let i = from; i + 2 < to; i += 3) {
        const a = at(i)
        const b = at(i + 1)
        const c = at(i + 2)
        if (m.wireframe) {
          this.line(a, b, alpha); this.line(b, c, alpha); this.line(c, a, alpha)
          continue
        }
        const area = areas[(i / 3) | 0]
        let rim = 0
        if (next) {
          if (next[i] < 0 || areas[next[i]] * area <= 0) rim |= 1
          if (next[i + 1] < 0 || areas[next[i + 1]] * area <= 0) rim |= 2
          if (next[i + 2] < 0 || areas[next[i + 2]] * area <= 0) rim |= 4
        }
        if (area === 0 || (cull && area * cull < 0)) continue
        if (max(B.x[a], B.x[b], B.x[c]) < 0 || min(B.x[a], B.x[b], B.x[c]) > W || max(B.y[a], B.y[b], B.y[c]) < 0 || min(B.y[a], B.y[b], B.y[c]) > H) continue
        if (smooth) { light(a); light(b); light(c) }
        if (lit && !smooth) {
          const ux = B.wx[b] - B.wx[a]
          const uy = B.wy[b] - B.wy[a]
          const uz = B.wz[b] - B.wz[a]
          const sx = B.wx[c] - B.wx[a]
          const sy = B.wy[c] - B.wy[a]
          const sz = B.wz[c] - B.wz[a]
          const nx = uy * sz - uz * sy
          const ny = uz * sx - ux * sz
          const nz = ux * sy - uy * sx
          const l = 1 / sqrt(nx * nx + ny * ny + nz * nz || 1)
          shade(nx * l, ny * l, nz * l, B.wx[a], B.wy[a], B.wz[a])
          this.tri(a, b, c, area, alpha, out, tex, uv, m, rim)
        } else this.tri(a, b, c, area, alpha, null, tex, uv, m, rim)
      }
    }
  }

  // `rim`: which sides are on the outline (1 opposite a, 2 opposite b, 4 opposite c)
  tri(a, b, c, area, alpha, one, levels, uv, m, rim) {
    const { W, H, px, z, box, buf: B } = this
    const xa = B.x[a], ya = B.y[a], xb = B.x[b], yb = B.y[b], xc = B.x[c], yc = B.y[c]
    const edge = rim ? 1 : 0
    const x0 = max(0, ceil(min(xa, xb, xc) - 0.5 - edge))
    const x1 = min(W - 1, floor(max(xa, xb, xc) - 0.5 + edge))
    const y0 = max(0, ceil(min(ya, yb, yc) - 0.5 - edge))
    const y1 = min(H - 1, floor(max(ya, yb, yc) - 0.5 + edge))
    if (x0 > x1 || y0 > y1) return
    if (x0 < box[0]) box[0] = x0
    if (y0 < box[1]) box[1] = y0
    if (x1 >= box[2]) box[2] = x1 + 1
    if (y1 >= box[3]) box[3] = y1 + 1
    const k = 1 / area
    // weights of b and c, stepped along x and y; the weight of a is what is left
    const bx = -(yc - ya) * k
    const by = (xc - xa) * k
    const cx = (yb - ya) * k
    const cy = -(xb - xa) * k
    const ax = -bx - cx
    // one pixel of distance from each side, measured in weight
    const gb = sqrt(bx * bx + by * by)
    const gc = sqrt(cx * cx + cy * cy)
    const ga = sqrt(ax * ax + (by + cy) * (by + cy))
    const eb = rim & 2 ? -gb : -1e-5
    const ec = rim & 4 ? -gc : -1e-5
    const ea = rim & 1 ? -ga : -1e-5
    const qa = B.q[a], qb = B.q[b] - qa, qc = B.q[c] - qa
    const r0 = one ? one[0] : B.r[a], g0 = one ? one[1] : B.g[a], b0 = one ? one[2] : B.b[a]
    const rb = one ? 0 : B.r[b] - r0, gB = one ? 0 : B.g[b] - g0, bb = one ? 0 : B.b[b] - b0
    const rc = one ? 0 : B.r[c] - r0, gC = one ? 0 : B.g[c] - g0, bc = one ? 0 : B.b[c] - b0
    const s0 = one ? 0 : B.s[a], sB = one ? 0 : B.s[b] - s0, sC = one ? 0 : B.s[c] - s0
    let u0, ub, uc, v0, vb, vc, tex, tw, th
    if (levels) {
      const { repeat: R, offset: O } = m.map
      const U = (i) => uv[i * 2] * R.x + O.x
      const V = (i) => uv[i * 2 + 1] * R.y + O.y
      const dense = abs((U(b) - U(a)) * (V(c) - V(a)) - (U(c) - U(a)) * (V(b) - V(a))) * levels[0].w * levels[0].h * abs(k)
      tex = levels[max(0, min(levels.length - 1, Math.round(Math.log2(dense || 1) / 2)))]
      tw = tex.w
      th = tex.h
      u0 = U(a) * B.q[a]; ub = U(b) * B.q[b] - u0; uc = U(c) * B.q[c] - u0
      v0 = V(a) * B.q[a]; vb = V(b) * B.q[b] - v0; vc = V(c) * B.q[c] - v0
    }
    const quick = !rim && !levels && alpha === 1 && m.depthTest !== false && m.depthWrite !== false
    const qx = bx * qb + cx * qc
    const rx = bx * rb + cx * rc
    const gx = bx * gB + cx * gC
    const lx = bx * bb + cx * bc
    const wrap = levels && (m.map.wrapS === THREE.RepeatWrapping)
    const testZ = m.depthTest !== false
    const writeZ = m.depthWrite !== false
    for (let y = y0; y <= y1; y++) {
      const dy = y + 0.5 - ya
      const b1 = dy * by - (xa - 0.5) * bx
      const c1 = dy * cy - (xa - 0.5) * cx
      const a1 = 1 - b1 - c1
      // the stretch of this row that lies inside all three sides
      let lo = x0
      let hi = x1
      if (bx > 0) lo = max(lo, ceil((eb - b1) / bx)); else if (bx < 0) hi = min(hi, floor((eb - b1) / bx)); else if (b1 < eb) continue
      if (cx > 0) lo = max(lo, ceil((ec - c1) / cx)); else if (cx < 0) hi = min(hi, floor((ec - c1) / cx)); else if (c1 < ec) continue
      if (ax > 0) lo = max(lo, ceil((ea - a1) / ax)); else if (ax < 0) hi = min(hi, floor((ea - a1) / ax)); else if (a1 < ea) continue
      let wb = b1 + lo * bx
      let wc = c1 + lo * cx
      let i = y * W + lo
      if (quick) {
        // plain shaded surface: everything changes by a fixed step along the row
        let q = qa + wb * qb + wc * qc
        let r = r0 + wb * rb + wc * rc
        let g = g0 + wb * gB + wc * gC
        let l = b0 + wb * bb + wc * bc
        for (const end = i + hi - lo; i <= end; i++) {
          if (q > z[i]) {
            z[i] = q
            px[i] = 0xff000000 | (l << 16) | (g << 8) | r
          }
          q += qx; r += rx; g += gx; l += lx
        }
        continue
      }
      for (let x = lo; x <= hi; x++, i++, wb += bx, wc += cx) {
        let kb = wb
        let kc = wc
        let al = alpha
        let out = false
        if (rim && (wb < 0 || wc < 0 || wb + wc > 1)) {
          // outside, within a pixel of the outline: fade out, using the colour at the nearest point inside
          al = 1 + min(wb / gb, wc / gc, (1 - wb - wc) / ga)
          if (al <= 0.02) continue
          out = true
          if (kb < 0) kb = 0
          if (kc < 0) kc = 0
          if (kb + kc > 1) { const f = 1 / (kb + kc); kb *= f; kc *= f }
        }
        const q = qa + kb * qb + kc * qc
        if (testZ && q <= z[i]) continue
        let r = r0 + kb * rb + kc * rc
        let g = g0 + kb * gB + kc * gC
        let bl = b0 + kb * bb + kc * bc
        if (levels) {
          let tu = (u0 + kb * ub + kc * uc) / q
          let tv = (v0 + kb * vb + kc * vc) / q
          if (wrap) { tu -= floor(tu); tv -= floor(tv) }
          const fx = min(tw - 1.001, max(0, tu * tw - 0.5))
          const fy = min(th - 1.001, max(0, (1 - tv) * th - 0.5))
          const ix = fx | 0
          const iy = fy | 0
          const sx = fx - ix
          const sy = fy - iy
          const t = (imul(iy, tw) + ix) * 4
          const e = t + tw * 4
          const d = tex.d
          const p = (1 - sx) * (1 - sy), o = sx * (1 - sy), n = (1 - sx) * sy, l = sx * sy
          r *= (d[t] * p + d[t + 4] * o + d[e] * n + d[e + 4] * l) / 255
          g *= (d[t + 1] * p + d[t + 5] * o + d[e + 1] * n + d[e + 5] * l) / 255
          bl *= (d[t + 2] * p + d[t + 6] * o + d[e + 2] * n + d[e + 6] * l) / 255
          const hi = s0 + kb * sB + kc * sC
          if (hi > 1) { r = min(255, r + hi); g = min(255, g + hi); bl = min(255, bl + hi) }
          if (m.transparent) al *= (d[t + 3] * p + d[t + 7] * o + d[e + 3] * n + d[e + 7] * l) / 255
        }
        if (al >= 0.996) px[i] = 0xff000000 | (bl << 16) | (g << 8) | r
        else if (al > 0.004) this.mix(i, r, g, bl, al)
        if (writeZ && !out) z[i] = q
      }
    }
  }

  mix(i, r, g, b, a) {
    const o = this.px[i]
    const oa = ((o >>> 24) / 255) * (1 - a)
    const na = a + oa
    const f = oa / na
    const e = a / na
    this.px[i] = (((na * 255) | 0) << 24) | ((((o >> 16) & 255) * f + b * e) << 16) | (((((o >> 8) & 255) * f + g * e) | 0) << 8) | (((o & 255) * f + r * e) | 0)
  }

  line(a, b, alpha) {
    const { W, H, z, box, buf: B } = this
    if (!B.q[a] || !B.q[b]) return
    const dx = B.x[b] - B.x[a]
    const dy = B.y[b] - B.y[a]
    const n = min(4000, ceil(max(abs(dx), abs(dy), 1)))
    for (let s = 0; s <= n; s++) {
      const t = s / n
      const x = (B.x[a] + dx * t) | 0
      const y = (B.y[a] + dy * t) | 0
      if (x < 0 || y < 0 || x >= W || y >= H) continue
      const i = y * W + x
      if (x < box[0]) box[0] = x
      if (y < box[1]) box[1] = y
      if (x >= box[2]) box[2] = x + 1
      if (y >= box[3]) box[3] = y + 1
      if (B.q[a] + (B.q[b] - B.q[a]) * t >= z[i] * 0.999) this.mix(i, B.r[a], B.g[a], B.b[a], alpha)
    }
  }
}
