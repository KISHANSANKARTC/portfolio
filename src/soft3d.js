import * as THREE from 'three'

// A small 3D renderer that runs on the processor and paints into a plain 2D canvas. It stands in for
// WebGL when the browser refuses or loses it, so the scenes keep moving. It covers what this site
// uses: meshes, instances, lines, canvas textures, ambient + directional light, simple transparency.

const MAX_PIXELS = 1.1e6
const { PI, min, max, floor, ceil, abs, sqrt, imul } = Math

// linear light → screen value (0..255), with and without the film curve three.js uses
const LUT = 4096
const TOP = 8
const film = new Uint8Array(LUT + 1)
const plain = new Uint8Array(LUT + 1)
for (let i = 0; i <= LUT; i++) {
  const v = (i / LUT) * TOP
  const srgb = (x) => 255 * (x <= 0.0031308 ? x * 12.92 : 1.055 * x ** (1 / 2.4) - 0.055)
  const e = v / 0.6
  film[i] = srgb(min(1, max(0, (e * (e + 0.0245786) - 0.000090537) / (e * (0.983729 * e + 0.432951) + 0.238081))))
  plain[i] = srgb(min(1, v))
}
const tone = (table, v) => table[v >= TOP ? LUT : v <= 0 ? 0 : (v * (LUT / TOP)) | 0]

const texels = new WeakMap()
function pixelsOf(tex) {
  const img = tex.image
  if (!img?.width) return null
  let t = texels.get(img)
  if (!t) {
    let c = img
    if (!img.getContext) {
      c = document.createElement('canvas')
      c.width = img.width
      c.height = img.height
      c.getContext('2d').drawImage(img, 0, 0)
    }
    t = { w: c.width, h: c.height, d: c.getContext('2d').getImageData(0, 0, c.width, c.height).data }
    texels.set(img, t)
  }
  return t
}

export class SoftRenderer {
  isSoft = true
  constructor(canvas) {
    this.domElement = canvas
    this.ctx = canvas.getContext('2d')
    this.size = [1, 1]
    this.scale = 1
    this.cost = 0
    this.calm = 0
    this.buf = { n: 0 }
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
    this.scale = min(1.25, sqrt(MAX_PIXELS / (this.size[0] * this.size[1])))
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
  }
  dispose() {
    this.image = this.px = this.z = null
    this.buf = { n: 0 }
  }
  room(n) {
    if (this.buf.n >= n) return this.buf
    const f = () => new Float32Array(n)
    return (this.buf = { n, x: f(), y: f(), q: f(), r: f(), g: f(), b: f(), wx: f(), wy: f(), wz: f() })
  }

  render(scene, camera) {
    if (!this.px) return
    const t0 = performance.now()
    this.px.fill(0)
    this.z.fill(0)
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
    solid.forEach((e) => this.draw(...e))
    clear.sort((p, q) => p[0].renderOrder - q[0].renderOrder || q[3] - p[3]).forEach((e) => this.draw(...e))
    this.ctx.putImageData(this.image, 0, 0)

    // hold a steady speed: drop detail quickly when slow, add it back slowly when there is time
    this.cost += (performance.now() - t0 - this.cost) * 0.12
    this.calm++
    if (this.calm > 24 && this.cost > 17 && this.scale > 0.4) this.rescale(0.82)
    else if (this.calm > 150 && this.cost < 6 && this.scale < 1.25 && this.W * this.H < MAX_PIXELS * 0.75) this.rescale(1.12)
  }
  rescale(k) {
    this.scale = min(1.25, max(0.4, this.scale * k))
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
    const v = this.mvp.multiplyMatrices(vp, world).elements
    const lit = !!m.isMeshStandardMaterial
    const smooth = lit && nor && !m.flatShading
    const table = m.toneMapped === false ? plain : film
    const twoSided = m.side === THREE.DoubleSide
    const metal = lit ? 1 - m.metalness : 1
    const glow = lit ? m.emissiveIntensity : 0
    const shine = lit ? 2 / max(0.03, m.roughness ** 4) - 2 : 0
    const gloss = lit ? (0.04 + 0.5 * m.metalness) * min(3, (shine + 8) / 25) : 0
    const ink = m.vertexColors ? geo.attributes.color?.array : null
    const nm = smooth ? this.normal.getNormalMatrix(world).elements : null
    const na = smooth ? nor.array : null
    const out = [0, 0, 0]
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
        const s = d * gloss * max(0, (nx * hx + ny * hy + nz * hz) / sqrt(hx * hx + hy * hy + hz * hz || 1)) ** shine
        sr += s * L[3]; sg += s * L[4]; sb += s * L[5]
      }
      out[0] = tone(table, (color.r * (r * metal + sr * 0.5)) / PI + (sr * 0.5) / PI + m.emissive.r * glow)
      out[1] = tone(table, (color.g * (g * metal + sg * 0.5)) / PI + (sg * 0.5) / PI + m.emissive.g * glow)
      out[2] = tone(table, (color.b * (b * metal + sb * 0.5)) / PI + (sb * 0.5) / PI + m.emissive.b * glow)
    }
    const flat = lit ? null : [tone(table, color.r), tone(table, color.g), tone(table, color.b)]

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
        const wx = (B.wx[i] = w[0] * x + w[4] * y + w[8] * z + w[12])
        const wy = (B.wy[i] = w[1] * x + w[5] * y + w[9] * z + w[13])
        const wz = (B.wz[i] = w[2] * x + w[6] * y + w[10] * z + w[14])
        if (smooth) {
          const ax = na[i * 3]
          const ay = na[i * 3 + 1]
          const az = na[i * 3 + 2]
          const nx = nm[0] * ax + nm[3] * ay + nm[6] * az
          const ny = nm[1] * ax + nm[4] * ay + nm[7] * az
          const nz = nm[2] * ax + nm[5] * ay + nm[8] * az
          const l = 1 / sqrt(nx * nx + ny * ny + nz * nz || 1)
          shade(nx * l, ny * l, nz * l, wx, wy, wz)
          B.r[i] = out[0]; B.g[i] = out[1]; B.b[i] = out[2]
        }
      } else if (ink) {
        B.r[i] = ink[i * 3] * 255; B.g[i] = ink[i * 3 + 1] * 255; B.b[i] = ink[i * 3 + 2] * 255
      } else {
        B.r[i] = flat[0]; B.g[i] = flat[1]; B.b[i] = flat[2]
      }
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
    const tex = m.map ? pixelsOf(m.map) : null
    const uv = tex ? geo.attributes.uv.array : null
    // vertices are stored mirrored in y, so a front face has a positive area here
    const mirror = world.determinant() < 0 ? -1 : 1
    const cull = twoSided ? 0 : m.side === THREE.BackSide ? -mirror : mirror
    const parts = groups || [{ start: 0, count: Infinity }]
    for (const part of parts) {
      const from = max(part.start, range.start)
      const to = min(total, part.start + part.count, range.start + range.count)
      for (let i = from; i + 2 < to; i += 3) {
        const a = at(i)
        const b = at(i + 1)
        const c = at(i + 2)
        if (!B.q[a] || !B.q[b] || !B.q[c]) continue
        if (m.wireframe) {
          this.line(a, b, alpha); this.line(b, c, alpha); this.line(c, a, alpha)
          continue
        }
        const area = (B.x[c] - B.x[a]) * (B.y[b] - B.y[a]) - (B.x[b] - B.x[a]) * (B.y[c] - B.y[a])
        if (area === 0 || (cull && area * cull < 0)) continue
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
          this.tri(a, b, c, area, alpha, out, tex, uv, m)
        } else this.tri(a, b, c, area, alpha, null, tex, uv, m)
      }
    }
  }

  tri(a, b, c, area, alpha, one, tex, uv, m) {
    const { W, H, px, z, buf: B } = this
    const xa = B.x[a], ya = B.y[a], xb = B.x[b], yb = B.y[b], xc = B.x[c], yc = B.y[c]
    const x0 = max(0, ceil(min(xa, xb, xc) - 0.5))
    const x1 = min(W - 1, floor(max(xa, xb, xc) - 0.5))
    const y0 = max(0, ceil(min(ya, yb, yc) - 0.5))
    const y1 = min(H - 1, floor(max(ya, yb, yc) - 0.5))
    if (x0 > x1 || y0 > y1) return
    const k = 1 / area
    // weights of b and c, stepped along x and y
    const bx = -(yc - ya) * k
    const by = (xc - xa) * k
    const cx = (yb - ya) * k
    const cy = -(xb - xa) * k
    const qa = B.q[a], qb = B.q[b] - qa, qc = B.q[c] - qa
    const r0 = one ? one[0] : B.r[a], g0 = one ? one[1] : B.g[a], b0 = one ? one[2] : B.b[a]
    const rb = one ? 0 : B.r[b] - r0, gb = one ? 0 : B.g[b] - g0, bb = one ? 0 : B.b[b] - b0
    const rc = one ? 0 : B.r[c] - r0, gc = one ? 0 : B.g[c] - g0, bc = one ? 0 : B.b[c] - b0
    let u0, ub, uc, v0, vb, vc
    if (tex) {
      const { repeat: R, offset: O } = m.map
      const U = (i) => (uv[i * 2] * R.x + O.x) * B.q[i]
      const V = (i) => (uv[i * 2 + 1] * R.y + O.y) * B.q[i]
      u0 = U(a); ub = U(b) - u0; uc = U(c) - u0
      v0 = V(a); vb = V(b) - v0; vc = V(c) - v0
    }
    const testZ = m.depthTest !== false
    const writeZ = m.depthWrite !== false
    const E = -1e-5
    for (let y = y0; y <= y1; y++) {
      const dy = y + 0.5 - ya
      let wb = (x0 + 0.5 - xa) * bx + dy * by
      let wc = (x0 + 0.5 - xa) * cx + dy * cy
      let i = y * W + x0
      for (let x = x0; x <= x1; x++, i++, wb += bx, wc += cx) {
        if (wb < E || wc < E || wb + wc > 1.00001) continue
        const q = qa + wb * qb + wc * qc
        if (testZ && q <= z[i]) continue
        let r = r0 + wb * rb + wc * rc
        let g = g0 + wb * gb + wc * gc
        let bl = b0 + wb * bb + wc * bc
        let al = alpha
        if (tex) {
          let tu = (u0 + wb * ub + wc * uc) / q
          let tv = (v0 + wb * vb + wc * vc) / q
          tu -= floor(tu)
          tv -= floor(tv)
          const t = (imul(min(tex.h - 1, ((1 - tv) * tex.h) | 0), tex.w) + min(tex.w - 1, (tu * tex.w) | 0)) * 4
          const d = tex.d
          r = (r * d[t]) / 255; g = (g * d[t + 1]) / 255; bl = (bl * d[t + 2]) / 255
          if (m.transparent) al *= d[t + 3] / 255
        }
        if (al >= 0.996) px[i] = 0xff000000 | (bl << 16) | (g << 8) | r
        else if (al > 0.004) this.mix(i, r, g, bl, al)
        if (writeZ) z[i] = q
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
    const { W, H, z, buf: B } = this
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
      if (B.q[a] + (B.q[b] - B.q[a]) * t >= z[i] * 0.999) this.mix(i, B.r[a], B.g[a], B.b[a], alpha)
    }
  }
}
