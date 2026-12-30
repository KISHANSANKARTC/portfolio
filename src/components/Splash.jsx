import { useEffect, useRef } from 'react'

// Opening splash (2.05 s): a liquid ribbon carrying the name spirals in around a drop,
// tightens into a ring, then bursts outward with the page inside it.
const NAME = 'KISHAN SANKAR • '
const END = 2.05
const PHI0 = -Math.PI / 2 - 0.7
const UEND = 3.05 * Math.PI + 0.4
const KNOTS = [[1.16, 0.157], [1.24, 0.383], [1.32, 0.436], [1.4, 0.523], [1.48, 0.575], [1.56, 0.784], [1.64, 0.871], [1.8, 1.08], [2.05, 1.4]]
const LIQUID = [[1, 0, '#6d8700'], [0.86, -0.03, '#c4ec00'], [0.52, -0.1, '#d8ff3a'], [0.1, -0.33, 'rgba(255,255,255,.85)']]
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v))
const seg = (t, a, b) => clamp((t - a) / (b - a))
const smooth = (k) => k * k * (3 - 2 * k)
const lerp = (a, b, k) => a + (b - a) * k
const knot = (t) => {
  for (let i = 1; i < KNOTS.length; i++) if (t <= KNOTS[i][0]) return lerp(KNOTS[i - 1][1], KNOTS[i][1], seg(t, KNOTS[i - 1][0], KNOTS[i][0]))
  return 1.4
}
const font = (px) => `800 ${px}px 'Bricolage Grotesque', 'Manrope', sans-serif`

export default function Splash({ onBurst, onDone }) {
  const ref = useRef(null)
  useEffect(() => {
    const cv = ref.current
    const c = cv.getContext('2d')
    let s = 7
    const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647
    const tail = Array.from({ length: 12 }, () => ({ u: rnd() * 1.4, v: 0.3 + rnd() * 0.7, s: 0.05 + rnd() * 0.08, j: rnd() - 0.5 }))
    const fling = Array.from({ length: 34 }, (_, i) => ({ a: rnd() * Math.PI * 2, v: 0.25 + rnd() * 0.6, s: 0.2 + rnd() * 0.42, d: rnd() * 0.25, r: rnd() * 4 - 2, ch: 'KISHANSANKAR'[i % 12] }))
    let W, H
    const fit = () => {
      const d = Math.min(window.devicePixelRatio || 1, 2)
      W = window.innerWidth
      H = window.innerHeight
      cv.width = W * d
      cv.height = H * d
      c.setTransform(d, 0, 0, d, 0, 0)
    }
    fit()
    window.addEventListener('resize', fit)

    // points: [x, y, normal x, normal y, width]
    const band = (pts, closed) => {
      const max = pts.reduce((m, p) => Math.max(m, p[4]), 0)
      LIQUID.forEach(([k, sh, col], i) => {
        c.beginPath()
        const side = (sgn, rev) => {
          for (let q = 0; q < pts.length; q++) {
            const p = pts[rev ? pts.length - 1 - q : q]
            const o = ((sgn * k) / 2 + sh) * p[4]
            const m = q === 0 && (closed || !rev) ? 'moveTo' : 'lineTo'
            c[m](p[0] + p[2] * o, p[1] + p[3] * o)
          }
          if (closed) c.closePath()
        }
        side(1, false)
        side(-1, true)
        c.closePath()
        c.fillStyle = col
        c.shadowColor = i ? 'transparent' : 'rgba(0,0,0,.4)'
        c.shadowBlur = i ? 0 : max * 0.35
        c.fill('evenodd')
      })
      c.shadowColor = 'transparent'
    }
    // letters riding a path; `size` scales with the band width
    const ride = (pts, stretch = 1) => {
      c.fillStyle = '#0b0b0c'
      c.textAlign = 'center'
      c.textBaseline = 'middle'
      let next = 0
      let run = 0
      let n = 0
      for (let i = 1; i < pts.length; i++) {
        const [x0, y0] = pts[i - 1]
        const [x1, y1, , , w] = pts[i]
        const l = Math.hypot(x1 - x0, y1 - y0)
        const px = w * 0.78
        while (run + l >= next) {
          const ch = NAME[n % NAME.length]
          c.font = font(px)
          const adv = (c.measureText(ch).width + px * 0.05) * stretch
          const at = next + adv / 2
          next += adv
          n++
          if (px > 6 && at <= run + l + adv) {
            const k = l ? (at - run) / l : 0
            c.save()
            c.translate(x0 + (x1 - x0) * k, y0 + (y1 - y0) * k)
            c.rotate(Math.atan2(y1 - y0, x1 - x0))
            c.fillText(ch, 0, px * 0.06)
            c.restore()
          }
          if (adv < 0.5) return
        }
        run += l
      }
    }

    let t0 = null
    let raf
    let burst = false
    const frame = (now) => {
      if (t0 === null) {
        t0 = now
        cv.style.background = 'transparent'
      }
      const t = (now - t0) / 1000
      if (!burst && t > 1.16) {
        burst = true
        onBurst()
      }
      if (t >= END) return onDone()
      raf = requestAnimationFrame(frame)

      const cx = W / 2
      const cy = H / 2
      const diag = Math.hypot(W, H) / 2
      const mn = Math.min(W, H)
      const Rd = Math.min(Math.max(W * 0.06, mn * 0.09), mn * 0.11) * 1.3
      const R = t < 1.16 ? 1.5 * Rd : Math.max(1.5 * Rd, knot(t) * diag)
      const ringW = t < 1.16 ? 0 : lerp(0.5 * Rd, diag * lerp(0.12, 0.19, seg(t, 1.24, 1.9)), seg(t, 1.16, 1.24))
      const S = R / (1.5 * Rd)

      // dark screen with the page showing inside the ring
      c.globalCompositeOperation = 'source-over'
      c.globalAlpha = 1
      c.clearRect(0, 0, W, H)
      c.fillStyle = '#0b0b0c'
      c.fillRect(0, 0, W, H)
      const vg = c.createRadialGradient(cx, cy, 0.05 * diag, cx, cy, diag)
      vg.addColorStop(0, 'rgba(212,255,26,.10)')
      vg.addColorStop(0.5, 'rgba(212,255,26,0)')
      c.fillStyle = vg
      c.fillRect(0, 0, W, H)
      if (t > 1.16) {
        c.globalCompositeOperation = 'destination-out'
        c.fillStyle = '#000'
        c.beginPath()
        c.arc(cx, cy, Math.max(0, R - ringW * 0.3), 0, Math.PI * 2)
        c.fill()
        c.fillStyle = `rgba(0,0,0,${smooth(seg(t, 1.22, 1.55))})`
        c.fillRect(0, 0, W, H)
        c.globalCompositeOperation = 'source-over'
      }

      // the drop
      const da = smooth(seg(t, 0, 0.25)) * (1 - smooth(seg(t, 1.16, 1.26)))
      if (da > 0) {
        c.save()
        c.globalAlpha = da
        const rr = Rd * lerp(0.7, 1, smooth(seg(t, 0, 0.35)))
        const g = c.createRadialGradient(cx - 0.3 * rr, cy - 0.35 * rr, 0.1 * rr, cx, cy, rr)
        g.addColorStop(0, '#f0ff9e')
        g.addColorStop(0.45, '#d4ff1a')
        g.addColorStop(1, '#8cab00')
        c.fillStyle = g
        c.beginPath()
        c.arc(cx, cy, rr, 0, Math.PI * 2)
        c.fill()
        c.strokeStyle = 'rgba(255,255,255,.75)'
        c.lineWidth = Math.max(1, 0.04 * rr)
        c.lineCap = 'round'
        c.beginPath()
        c.arc(cx, cy, rr * 0.9, 0.98 * Math.PI, 1.5 * Math.PI)
        c.stroke()
        c.fillStyle = '#0b0b0c'
        c.textAlign = 'center'
        c.textBaseline = 'middle'
        c.font = font(rr * 0.95)
        c.fillText('KS', cx, cy + rr * 0.06)
        c.restore()
      }

      // the spiral stream
      const spR = (u) => Rd * (1.5 + 3.4 * Math.exp(-u / 1.5)) * S
      const thick = (1 + 0.45 * seg(t, 1, 1.2)) * S ** 0.55
      const spW = (u) => Rd * (0.24 + 0.36 * smooth(clamp((u - 0.8 * Math.PI - 0.4) / (1.6 * Math.PI)))) * thick
      const U0 = -1.2
      const head = t < 0.3 ? U0 : t < 0.42 ? lerp(U0, 0, seg(t, 0.3, 0.42)) : UEND * seg(t, 0.42, 1.14) ** 1.1
      const tailU = lerp(U0, 1.1 * Math.PI + 0.4, smooth(seg(t, 0.95, 1.35)))
      const sa = 1 - smooth(seg(t, 1.24, 1.5))
      if (head > tailU + 0.02 && sa > 0) {
        const n = Math.max(10, Math.ceil((head - tailU) / 0.04))
        const pts = []
        for (let i = 0; i <= n; i++) {
          const u = lerp(head, tailU, i / n) // from the head backwards = clockwise, so letters read upright
          const a = PHI0 - u
          const r = spR(u)
          const taper = Math.max(0.35, (t > 0.95 ? smooth(clamp((u - tailU) / 0.5)) : 1) * (0.75 + 0.25 * smooth(clamp((head - u) / 0.25))))
          pts.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r, Math.cos(a), Math.sin(a), spW(u) * taper])
        }
        c.globalAlpha = sa
        band(pts, false)
        ride(pts)
        const h = pts[0]
        c.fillStyle = '#c4ec00'
        c.globalAlpha = sa
        c.beginPath()
        c.arc(h[0], h[1], h[4] * 0.12, 0, Math.PI * 2)
        c.fill()
      }

      // drops shed by the tail
      const k1 = seg(t, 0.95, 1.5)
      if (k1 > 0 && k1 < 1)
        tail.forEach((d) => {
          const a = PHI0 - d.u + d.j * 0.3
          const r = spR(d.u) + Rd * d.v * 2.5 * k1
          c.globalAlpha = 1 - k1
          c.fillStyle = '#c4ec00'
          c.beginPath()
          c.arc(cx + Math.cos(a) * r, cy + Math.sin(a) * r + 1.6 * Rd * k1 * k1, Rd * d.s * (1 - 0.6 * k1) * 1.4, 0, Math.PI * 2)
          c.fill()
        })

      // the ring and the letters it flings off
      const ra = seg(t, 1.12, 1.16)
      if (ra > 0) {
        const pts = []
        const spin = t * 1.1
        for (let i = 0; i <= 160; i++) {
          const f = -Math.PI / 2 + (i / 160) * Math.PI * 2 + spin
          const r = R * (1 + 0.035 * Math.sin(3 * f + 5 * t) + 0.02 * Math.sin(5 * f - 3 * t))
          pts.push([cx + Math.cos(f) * r, cy + Math.sin(f) * r, Math.cos(f), Math.sin(f), Math.max(0.55 * Rd, ringW) * (1 + 0.16 * Math.sin(2 * f + 1.3 + 2 * t))])
        }
        c.globalAlpha = ra
        band(pts.slice(0, -1), true)
        ride(pts)
        c.fillStyle = '#c4ec00'
        c.textAlign = 'center'
        c.textBaseline = 'middle'
        fling.forEach((d) => {
          const k = clamp((t - 1.2 - 0.5 * d.d) / 0.7)
          if (k <= 0 || k >= 1) return
          const r = R + ringW / 2 + diag * d.v * k * 0.6
          c.save()
          c.globalAlpha = 1
          c.translate(cx + Math.cos(d.a) * r, cy + Math.sin(d.a) * r)
          c.rotate(d.r + k * 3 * Math.sign(d.r))
          c.font = font(Rd * d.s * (1 - 0.5 * k) * S ** 0.3 * 1.6)
          c.fillText(d.ch, 0, 0)
          c.restore()
        })
      }
      c.globalAlpha = 1
    }
    // wait briefly for the heading font so the letters are right from the first frame
    let live = true
    const go = () => {
      if (!live || raf) return
      raf = requestAnimationFrame(frame)
    }
    document.fonts?.load("800 40px 'Bricolage Grotesque'", 'KISHAN').then(go, go)
    const guard = setTimeout(go, 500)
    return () => {
      live = false
      clearTimeout(guard)
      cancelAnimationFrame(raf)
      window.removeEventListener('resize', fit)
    }
  }, []) // eslint-disable-line
  return <canvas ref={ref} className="splash" aria-hidden="true" />
}
