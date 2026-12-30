import { useEffect, useRef } from 'react'

// Opening splash (2.05 s): an onyx and gold ribbon carrying the name spirals in around a
// black glass ball, settles there and dims, then the black clears softly to the page.
const NAME = 'KISHAN SANKAR • '
const DIM = 1.42 // ball and ribbon sink into the black
const FADE = 1.62 // then the black clears to the page
const END = 2.15
const PHI0 = -Math.PI / 2 - 0.7
const UEND = 3.05 * Math.PI + 0.4
// Ribbon layers from the outside in: [share of the width, sideways shift, colour]. 'gold' is the moving metal sheen.
const RIBBON = [
  [1, 0, 'gold'],
  [0.91, 0, '#0d0c0b'],
  [0.8, 0, 'rgba(226,192,132,.55)'],
  [0.775, 0, '#12100e'],
  [0.56, -0.08, 'rgba(255,240,214,.045)'],
  [0.3, -0.17, 'rgba(255,240,214,.06)'],
]
// Polished champagne gold as it turns through the light: dark, mid and flare
const METAL = [[0, [122, 86, 40]], [0.12, [214, 172, 104]], [0.2, [255, 244, 216]], [0.28, [222, 184, 118]], [0.42, [138, 99, 48]], [0.56, [196, 152, 86]], [0.66, [250, 226, 178]], [0.76, [204, 160, 94]], [1, [122, 86, 40]]]
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v))
const seg = (t, a, b) => clamp((t - a) / (b - a))
const smooth = (k) => k * k * (3 - 2 * k)
const lerp = (a, b, k) => a + (b - a) * k
const rgb = (c) => `rgb(${c.map(Math.round).join(',')})`
const goldAt = (angle, t) => {
  let k = (angle / (Math.PI * 2) - t * 0.22) % 1
  if (k < 0) k += 1
  let i = 1
  while (i < METAL.length - 1 && k > METAL[i][0]) i++
  const f = seg(k, METAL[i - 1][0], METAL[i][0])
  return METAL[i][1].map((v, n) => lerp(METAL[i - 1][1][n], v, f))
}
const font = (px) => `800 ${px}px 'Bricolage Grotesque', 'Manrope', sans-serif`

export default function Splash({ onReveal, onDone }) {
  const ref = useRef(null)
  useEffect(() => {
    const cv = ref.current
    const c = cv.getContext('2d')
    let s = 7
    const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647
    const tail = Array.from({ length: 12 }, () => ({ u: rnd() * 1.4, v: 0.3 + rnd() * 0.7, s: 0.05 + rnd() * 0.08, j: rnd() - 0.5 }))
    const dust = Array.from({ length: 46 }, () => ({ a: rnd() * Math.PI * 2, r: 0.12 + rnd() * 0.9, s: 0.5 + rnd() * 1.3, p: rnd() * 6 }))
    let W, H
    let gold = '#d9b777'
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
    const band = (pts) => {
      const max = pts.reduce((m, p) => Math.max(m, p[4]), 0)
      RIBBON.forEach(([k, sh, col], i) => {
        c.beginPath()
        const side = (sgn, rev) => {
          for (let q = 0; q < pts.length; q++) {
            const p = pts[rev ? pts.length - 1 - q : q]
            const o = ((sgn * k) / 2 + sh) * p[4]
            const m = q === 0 && !rev ? 'moveTo' : 'lineTo'
            c[m](p[0] + p[2] * o, p[1] + p[3] * o)
          }
        }
        side(1, false)
        side(-1, true)
        c.closePath()
        c.fillStyle = col === 'gold' ? gold : col
        c.shadowColor = i ? 'transparent' : 'rgba(0,0,0,.55)'
        c.shadowBlur = i ? 0 : max * 0.45
        c.fill()
      })
      c.shadowColor = 'transparent'
    }
    // rounded leading end of the ribbon
    const cap = (pts) => {
      const [x, y, , , w] = pts[0]
      const a = Math.atan2(y - pts[1][1], x - pts[1][0])
      RIBBON.slice(0, 4).forEach(([k, , col]) => {
        c.beginPath()
        c.arc(x, y, (k * w) / 2, a - Math.PI / 2 - 0.02, a + Math.PI / 2 + 0.02)
        c.fillStyle = col === 'gold' ? gold : col
        c.fill()
      })
    }
    // gold letters riding a path; their size follows the ribbon width
    const ride = (pts, t) => {
      c.textAlign = 'center'
      c.textBaseline = 'middle'
      let next = 0
      let run = 0
      let n = 0
      for (let i = 1; i < pts.length; i++) {
        const [x0, y0] = pts[i - 1]
        const [x1, y1, nx, ny, w] = pts[i]
        const l = Math.hypot(x1 - x0, y1 - y0)
        const px = w * 0.5
        while (run + l >= next) {
          const ch = NAME[n % NAME.length]
          c.font = font(px)
          const adv = c.measureText(ch).width + px * 0.17
          const at = next + adv / 2
          next += adv
          n++
          if (px > 4) {
            const k = l ? (at - run) / l : 0
            c.save()
            c.translate(x0 + (x1 - x0) * k, y0 + (y1 - y0) * k)
            c.rotate(Math.atan2(y1 - y0, x1 - x0))
            c.fillStyle = rgb(goldAt(Math.atan2(ny, nx), t).map((v) => lerp(v, 236, 0.3)))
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
    let shown = false
    const frame = (now) => {
      if (t0 === null) {
        t0 = now
        cv.style.background = 'transparent'
      }
      const t = (now - t0) / 1000
      if (!shown && t > FADE) {
        shown = true
        onReveal()
      }
      if (t >= END) return onDone()
      raf = requestAnimationFrame(frame)

      const cx = W / 2
      const cy = H / 2
      const diag = Math.hypot(W, H) / 2
      const mn = Math.min(W, H)
      const Rd = Math.min(Math.max(W * 0.06, mn * 0.09), mn * 0.11) * 1.3
      cv.style.opacity = 1 - smooth(seg(t, FADE, END - 0.05))

      // dark screen
      c.globalAlpha = 1
      c.clearRect(0, 0, W, H)
      c.fillStyle = '#090807'
      c.fillRect(0, 0, W, H)
      const vg = c.createRadialGradient(cx, cy - 0.12 * diag, 0, cx, cy, diag)
      vg.addColorStop(0, 'rgba(196,150,88,.17)')
      vg.addColorStop(0.32, 'rgba(120,88,48,.07)')
      vg.addColorStop(0.75, 'rgba(0,0,0,0)')
      c.fillStyle = vg
      c.fillRect(0, 0, W, H)
      gold = '#d9b777'
      if (c.createConicGradient) {
        gold = c.createConicGradient(0, cx, cy)
        for (let i = 0; i <= 36; i++) gold.addColorStop(i / 36, rgb(goldAt((i / 36) * Math.PI * 2, t)))
      }
      // fine gold dust hanging in the light
      dust.forEach((d) => {
        const a = d.a - t * 0.12
        c.globalAlpha = smooth(seg(t, 0.05, 0.5)) * (0.22 + 0.3 * Math.sin(d.p + t * 5))
        if (c.globalAlpha <= 0.02) return
        c.fillStyle = '#f0d6a4'
        c.beginPath()
        c.arc(cx + Math.cos(a) * d.r * diag, cy + Math.sin(a) * d.r * diag * 0.8, d.s, 0, Math.PI * 2)
        c.fill()
      })
      c.globalAlpha = 1
      // the drop
      const da = smooth(seg(t, 0, 0.25))
      if (da > 0) {
        c.save()
        c.globalAlpha = da
        const rr = Rd * lerp(0.7, 1, smooth(seg(t, 0, 0.35)))
        const disc = (r, fill) => {
          c.beginPath()
          c.arc(cx, cy, r, 0, Math.PI * 2)
          c.fillStyle = fill
          c.fill()
        }
        c.shadowColor = 'rgba(0,0,0,.7)'
        c.shadowBlur = rr * 0.5
        c.shadowOffsetY = rr * 0.14
        disc(rr, gold)
        c.shadowColor = 'transparent'
        disc(rr * 0.955, '#0b0a09')
        disc(rr * 0.915, 'rgba(226,192,132,.4)')
        const g = c.createRadialGradient(cx - 0.25 * rr, cy - 0.45 * rr, 0, cx, cy, rr)
        g.addColorStop(0, '#3b352c')
        g.addColorStop(0.45, '#191613')
        g.addColorStop(1, '#080706')
        disc(rr * 0.9, g)
        c.beginPath()
        c.arc(cx, cy, rr * 0.9, 0, Math.PI * 2)
        c.clip()
        // warm light bouncing up from below, and a soft window reflection above
        const low = c.createRadialGradient(cx, cy + 1.15 * rr, 0, cx, cy + 1.15 * rr, rr * 0.95)
        low.addColorStop(0, 'rgba(226,180,108,.42)')
        low.addColorStop(1, 'rgba(226,180,108,0)')
        c.fillStyle = low
        c.fillRect(cx - rr, cy - rr, rr * 2, rr * 2)
        const top = c.createLinearGradient(0, cy - 0.86 * rr, 0, cy - 0.2 * rr)
        top.addColorStop(0, 'rgba(255,248,234,.34)')
        top.addColorStop(1, 'rgba(255,248,234,0)')
        c.fillStyle = top
        c.beginPath()
        c.ellipse(cx, cy - 0.52 * rr, rr * 0.6, rr * 0.33, 0, 0, Math.PI * 2)
        c.fill()
        const ink = c.createLinearGradient(cx - 0.5 * rr, cy - 0.4 * rr, cx + 0.5 * rr, cy + 0.4 * rr)
        const sweep = clamp(0.1 + t * 0.75, 0.1, 0.9)
        ink.addColorStop(0, '#c99f5f')
        ink.addColorStop(Math.max(0.01, sweep - 0.18), '#dcb878')
        ink.addColorStop(sweep, '#fff6df')
        ink.addColorStop(Math.min(0.99, sweep + 0.18), '#dcb878')
        ink.addColorStop(1, '#b98d4d')
        c.fillStyle = ink
        c.textAlign = 'center'
        c.textBaseline = 'middle'
        c.font = font(rr * 0.78)
        c.fillText('KS', cx, cy + rr * 0.06)
        c.restore()
      }

      // the spiral stream
      const spR = (u) => Rd * (1.5 + 3.4 * Math.exp(-u / 1.5))
      const thick = 1 + 0.12 * smooth(seg(t, 1, 1.35))
      const spW = (u) => Rd * (0.3 + 0.32 * smooth(clamp((u - 0.8 * Math.PI - 0.4) / (1.6 * Math.PI)))) * thick
      const U0 = -1.2
      const head = t < 0.3 ? U0 : t < 0.42 ? lerp(U0, 0, seg(t, 0.3, 0.42)) : UEND * seg(t, 0.42, 1.14) ** 1.1
      const tailU = lerp(U0, 1.1 * Math.PI + 0.4, smooth(seg(t, 0.95, 1.35)))
      if (head > tailU + 0.02) {
        const n = Math.max(10, Math.ceil((head - tailU) / 0.04))
        const pts = []
        for (let i = 0; i <= n; i++) {
          const u = lerp(head, tailU, i / n) // from the head backwards = clockwise, so letters read upright
          const a = PHI0 - u
          const r = spR(u)
          const taper = Math.max(0.35, (t > 0.95 ? smooth(clamp((u - tailU) / 0.5)) : 1) * (0.75 + 0.25 * smooth(clamp((head - u) / 0.25))))
          pts.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r, Math.cos(a), Math.sin(a), spW(u) * taper])
        }
        const mid = pts.map((p) => [p[0], p[1]])
        pts.forEach((p, i) => {
          const a = mid[Math.max(0, i - 1)]
          const b = mid[Math.min(n, i + 1)]
          const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1
          p[2] = (b[1] - a[1]) / l
          p[3] = -(b[0] - a[0]) / l
        })
        band(pts)
        cap(pts)
        ride(pts, t)
      }

      // drops shed by the tail
      const k1 = seg(t, 0.95, 1.5)
      if (k1 > 0 && k1 < 1)
        tail.forEach((d) => {
          const a = PHI0 - d.u + d.j * 0.3
          const r = spR(d.u) + Rd * d.v * 2.5 * k1
          c.globalAlpha = 1 - k1
          c.fillStyle = gold
          c.beginPath()
          c.arc(cx + Math.cos(a) * r, cy + Math.sin(a) * r + 1.6 * Rd * k1 * k1, Rd * d.s * (1 - 0.6 * k1), 0, Math.PI * 2)
          c.fill()
        })

      c.globalAlpha = smooth(seg(t, DIM, FADE + 0.08))
      c.fillStyle = '#090807'
      c.fillRect(0, 0, W, H)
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
