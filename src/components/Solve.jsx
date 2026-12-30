import { Suspense, useEffect, useRef, useState } from 'react'
import { approach } from '../content.js'
import { prefersReducedMotion, scroll } from '../scroll.js'
import { lazy3d } from '../lazy3d.js'
import Guard from './Guard.jsx'
import Icon from './Icon.jsx'

const Vortex3D = lazy3d(() => import('./Vortex3D.jsx'))
const N = approach.length
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v))
const seg = (v, a, b) => clamp((v - a) / (b - a))
const smooth = (k) => k * k * (3 - 2 * k)
const lerp = (a, b, k) => a + (b - a) * k

// Lengths in screens: the pour and dive, the circle opening, then one stretch per step.
const DIVE = 1.8
const OPEN = 0.55
const STEP = 0.34
const TAIL = 0.35
const TOTAL = DIVE + OPEN + STEP * (N - 1) + TAIL
const ARC = 36 // degrees between cards

// "How I solve it": a stream pours into a spiral, the problems fly past as tags,
// then a circle opens onto a rotating ring of the ten steps.
export default function Solve({ lite }) {
  const root = useRef(null)
  const stage = useRef(null)
  const state = useRef({ p: 0, dive: 0, fall: 0, amp: 0, stream: 0, tags: 0, still: false })
  const cur = useRef(0)
  const [active, setActive] = useState(false)
  const [idx, setIdx] = useState(0)

  useEffect(() => {
    const io = new IntersectionObserver(([e]) => setActive(e.isIntersecting), { rootMargin: '50% 0px' })
    io.observe(root.current)
    return () => io.disconnect()
  }, [])

  useEffect(() => {
    if (!active) return
    const still = prefersReducedMotion()
    state.current.still = still
    const el = stage.current
    const $ = (q) => el.querySelector(q)
    const head = $('.solve__head')
    const word = $('.solve__word')
    const ring = $('.ringstage')
    const cards = [...el.querySelectorAll('.stepcard')]
    const lines = [...el.querySelectorAll('.orbit path')]
    let geo = {}
    const measure = () => {
      const w = el.clientWidth
      const h = el.clientHeight
      const cw = cards[0].offsetWidth
      const ch = cards[0].offsetHeight
      geo = { w, h, cw, rx: Math.max(cw * 1.95, Math.min(w * 0.5, 730)) }
      // one glowing line: in from the left behind the card, round the front, behind again, out to the right
      const X = w / 2
      const Y = ring.querySelector('.ring3d').offsetTop + ring.querySelector('.ring3d').offsetHeight / 2
      const far = w / 2 + 60
      const P = (x, y) => `${(X + x * cw).toFixed(1)} ${(Y + y * ch).toFixed(1)}`
      const F = (x, y) => `${(X + x).toFixed(1)} ${(Y + y * ch).toFixed(1)}`
      const d = [
        `M${F(-far, -0.3)} C${P(-1.2, -0.62)} ${P(0.4, -0.5)} ${P(0.59, -0.06)}`,
        `M${P(0.59, -0.06)} C${P(0.78, 0.4)} ${P(-0.5, 0.7)} ${P(-0.59, 0.2)}`,
        `M${P(-0.59, 0.2)} C${P(-0.68, -0.26)} ${P(0.5, -0.2)} ${F(far, 0.32)}`,
      ]
      lines.forEach((p) => p.setAttribute('d', d[+p.dataset.k]))
      el.querySelectorAll('.orbit').forEach((s) => s.setAttribute('viewBox', `0 0 ${w} ${h}`))
    }
    measure()
    const ro = new ResizeObserver(measure)
    ro.observe(el)

    let s = null
    let last = performance.now()
    let raf
    let light = null
    const tick = (now) => {
      raf = requestAnimationFrame(tick)
      const dt = Math.min(0.1, (now - last) / 1000)
      last = now
      const top = root.current.getBoundingClientRect().top
      const goal = clamp(-top / geo.h, 0, TOTAL)
      s = s === null || still ? goal : s + (goal - s) * (1 - Math.exp(-dt / 0.09))
      if (Math.abs(goal - s) < 0.0005) s = goal
      const enter = clamp(1 - top / geo.h) // 0..1 while the section scrolls in
      const p = s / DIVE

      const st = state.current
      st.p = p
      st.fall = still ? 1 : smooth(seg(enter, 0.45, 0.95))
      st.amp = still ? 1 : Math.max(smooth(seg(enter, 0.82, 1)) * 0.45, smooth(seg(p, 0, 0.16)) * 0.55 + 0.45 * +(enter >= 1))
      st.stream = 1 - smooth(seg(p, 0.3, 0.46))
      st.dive = smooth(seg(p, 0.12, 1))
      const q = seg(s, DIVE - 0.12, DIVE + OPEN)
      st.tags = still ? 0 : seg(p, 0.58, 1.08)

      const ho = 1 - smooth(seg(p, 0.3, 0.5))
      head.style.opacity = ho
      head.style.transform = `translateY(${(-40 * (1 - ho)).toFixed(1)}px)`
      word.style.opacity = smooth(seg(p, 0.4, 0.5)) * (1 - smooth(seg(p, 0.57, 0.66)))
      word.style.transform = `translate(-50%, -50%) scale(${(1 + 0.14 * seg(p, 0.42, 0.9)).toFixed(3)})`

      // circle reveal
      const full = Math.hypot(geo.w, geo.h) / 2 + 40
      const r = still ? (q > 0.5 ? full : 0) : full * smooth(q) ** 1.35
      ring.style.visibility = r > 0 ? 'visible' : 'hidden'
      ring.style.clipPath = q >= 0.995 ? 'none' : `circle(${r.toFixed(1)}px at 50% 50%)`
      const warm = smooth(seg(s, DIVE + OPEN * 0.7, DIVE + OPEN + 0.12))
      ring.style.setProperty('--warm', warm.toFixed(3))

      // ring of cards: each step has a resting stretch, then turns to the next
      const raw = clamp((s - DIVE - OPEN) / STEP, 0, N - 1)
      const base = Math.min(N - 2, Math.floor(raw))
      const fr = raw - base
      const turn = still ? Math.round(fr) : smooth(seg(fr, 0.22, 0.78))
      const off = base + turn
      cur.current = Math.round(off)
      setIdx((v) => (v === cur.current ? v : cur.current))
      const rise = (1 - (1 - smooth(q)) ** 2 - 1) * -1 // 1 → 0 while the circle opens
      const edge = Math.sin(Math.PI * turn)
      cards.forEach((c, k) => {
        let dlt = k - off
        if (dlt > N / 2) dlt -= N
        if (dlt < -N / 2) dlt += N
        const th = ((dlt * ARC) * Math.PI) / 180 - rise * 0.9
        const cos = Math.cos(th)
        const near = clamp(1 - Math.abs(dlt))
        c.style.transform = `translate(-50%, -50%) translate3d(${(geo.rx * Math.sin(th)).toFixed(1)}px, ${(rise * 90).toFixed(1)}px, ${(geo.rx * 1.35 * (cos - 1)).toFixed(1)}px) rotateY(${((-th * 180) / Math.PI * 0.42 + edge * near * 26 * (dlt > 0 ? -1 : 1)).toFixed(2)}deg)`
        c.style.opacity = smooth(seg(cos, 0.05, 0.72)).toFixed(3)
        c.style.zIndex = Math.round(100 * cos + 100)
        c.style.visibility = cos < 0.05 ? 'hidden' : 'visible'
        c.classList.toggle('is-on', k === cur.current)
      })

      // the line lets go of the leaving card, then draws itself round the next
      let lo = 0
      let hi = smooth(seg(q, 0.55, 1)) * 0.3 + smooth(seg(s, DIVE + OPEN - 0.05, DIVE + OPEN + 0.18)) * 0.7
      if (turn > 0 && turn < 1) {
        if (turn < 0.45) lo = smooth(turn / 0.45)
        else hi = smooth((turn - 0.45) / 0.55)
      }
      const part = [[0, 0.36], [0.36, 0.66], [0.66, 1]]
      lines.forEach((l) => {
        const [a, b] = part[+l.dataset.k]
        const from = clamp((lo - a) / (b - a))
        const to = clamp((hi - a) / (b - a))
        l.style.strokeDasharray = `0 ${from.toFixed(4)} ${Math.max(0, to - from).toFixed(4)} 2`
        l.style.opacity = to - from < 0.002 ? 0 : 1
      })

      const lt = q > 0.93 && top < 40 && top > -(TOTAL + 1) * geo.h + 40
      if (lt !== light) {
        light = lt
        root.current.dataset.light = lt ? '1' : ''
        window.dispatchEvent(new Event('navcheck'))
      }
    }
    raf = requestAnimationFrame(tick)

    // drag or swipe sideways: one step per gesture
    let x0 = null
    const down = (e) => { x0 = e.clientX }
    const move = (e) => {
      if (x0 === null || Math.abs(e.clientX - x0) < 60) return
      jump(cur.current + (e.clientX < x0 ? 1 : -1))
      x0 = null
    }
    const up = () => { x0 = null }
    ring.addEventListener('pointerdown', down)
    ring.addEventListener('pointermove', move)
    window.addEventListener('pointerup', up)
    return () => {
      cancelAnimationFrame(raf)
      ro.disconnect()
      ring.removeEventListener('pointerdown', down)
      ring.removeEventListener('pointermove', move)
      window.removeEventListener('pointerup', up)
    }
  }, [active])

  const jump = (k) => {
    const n = clamp(k, 0, N - 1)
    const y = root.current.getBoundingClientRect().top + window.scrollY + (DIVE + OPEN + STEP * n) * stage.current.clientHeight
    if (scroll.lenis) scroll.lenis.scrollTo(y, { duration: 0.8 })
    else window.scrollTo(0, y)
  }

  const orbit = (ks) => ks.flatMap((k) => ['a', 'b', 'c'].map((l) => <path key={k + l} data-k={k} className={`o-${l}`} pathLength="1" />))
  return (
    <div className="solve" ref={root} style={{ height: `${(TOTAL + 1) * 100}svh` }}>
      <div className="solve__stage" ref={stage}>
        <div className="solve__3d" aria-hidden="true">
          {active && (
            <Guard fallback={<span className="solve__flat" />}>
              <Suspense fallback={null}><Vortex3D state={state} active={active} lite={lite} /></Suspense>
            </Guard>
          )}
        </div>
        <div className="solve__word" aria-hidden="true">Chaos</div>
        <div className="solve__head">
          <h2 className="big"><span className="white">How I</span><br /><span className="chrome">solve it.</span></h2>
          <p className="muted">I don’t treat automation as connecting one app to another. I treat it as an engineering problem.</p>
        </div>

        <div className="ringstage">
          <p className="ringstage__title">Ten steps from chaos to a system that runs</p>
          <svg className="orbit orbit--back" aria-hidden="true">{orbit([0, 2])}</svg>
          <ol className="ring3d">
            {approach.map((a, k) => (
              <li className="stepcard" key={a.title} aria-current={k === idx ? 'step' : undefined}>
                <span className="stepcard__top"><b>{k + 1}</b><Icon name={a.icon} /></span>
                <h3>{a.title}</h3>
                <p>{a.text}</p>
              </li>
            ))}
          </ol>
          <svg className="orbit orbit--front" aria-hidden="true">{orbit([1])}</svg>
          <div className="ringstage__nav">
            <button type="button" aria-label="Previous step" disabled={idx === 0} onClick={() => jump(idx - 1)}>←</button>
            <div className="ringstage__dots">
              {approach.map((a, k) => <button type="button" key={a.title} className={k === idx ? 'is-on' : ''} aria-label={`Step ${k + 1}: ${a.title}`} onClick={() => jump(k)} />)}
            </div>
            <button type="button" aria-label="Next step" disabled={idx === N - 1} onClick={() => jump(idx + 1)}>→</button>
          </div>
        </div>
      </div>
    </div>
  )
}
