import { Suspense, useEffect, useRef, useState } from 'react'
import { whyHire } from '../content.js'
import { prefersReducedMotion } from '../scroll.js'
import { lazy3d } from '../lazy3d.js'
import Guard, { hasWebGL } from './Guard.jsx'

const Crack3D = lazy3d(() => import('./Crack3D.jsx'))
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v))
const seg = (v, a, b) => clamp((v - a) / (b - a))
const ss = (k) => k * k * (3 - 2 * k)
const outCubic = (k) => 1 - (1 - k) ** 3
const isPhone = () => window.matchMedia('(max-width: 820px), (max-aspect-ratio: 1/1)').matches

// Scroll (in screens) → film position. 0 closed, 1 cracked open, 2 assembled. Flat stretches are for reading.
const stops = (hold) => [[0, 0], [0.2, 0], [1.3, 1], [1.3 + hold, 1], [2.4 + hold, 2], [2.9 + hold, 2]]
const filmAt = (s, st) => {
  for (let i = 1; i < st.length; i++) {
    const [a, pa] = st[i - 1]
    const [b, pb] = st[i]
    if (s <= b) {
      const k = clamp((s - a) / (b - a))
      return pa + (pb - pa) * (0.45 * k + 0.55 * ss(k))
    }
  }
  return 2
}
const HOLD = { wide: 1.2, phone: 2.6 }

// "Eight reasons": one pinned shot scrubbed by scrolling. A black box breaks open,
// eight numbered blocks fly to their reasons, then assemble into a single cube.
export default function Reasons({ lite, onContact }) {
  const root = useRef(null)
  const stage = useRef(null)
  const film = useRef({ p: 0, w: Array(8).fill(0), spots: [], phone: false, still: false })
  const [phone, setPhone] = useState(isPhone)
  const [active, setActive] = useState(false)
  const [loaded, setLoaded] = useState(false)

  useEffect(() => {
    const mq = window.matchMedia('(max-width: 820px), (max-aspect-ratio: 1/1)')
    const f = () => setPhone(mq.matches)
    mq.addEventListener('change', f)
    const io = new IntersectionObserver(([e]) => { setActive(e.isIntersecting); if (e.isIntersecting) setLoaded(true) }, { rootMargin: '60% 0px' })
    io.observe(root.current)
    return () => { mq.removeEventListener('change', f); io.disconnect() }
  }, [])

  // where each block parks: the empty square beside every reason
  useEffect(() => {
    film.current.phone = phone
    film.current.still = prefersReducedMotion()
    const el = stage.current
    const measure = () => {
      film.current.spots = [...el.querySelectorAll('.reason__spot')].map((n) => {
        let x = n.offsetWidth / 2
        let y = n.offsetHeight / 2
        for (let e = n; e && e !== el; e = e.offsetParent) { x += e.offsetLeft; y += e.offsetTop }
        return [x / el.clientWidth, y / el.clientHeight]
      })
    }
    measure()
    const ro = new ResizeObserver(measure)
    ro.observe(el)
    document.fonts?.ready.then(measure)
    return () => ro.disconnect()
  }, [phone])

  useEffect(() => {
    if (!active) return
    const still = prefersReducedMotion()
    const el = stage.current
    const hold = phone ? HOLD.phone : HOLD.wide
    const st = stops(hold)
    const end = st[5][0]
    const lines = [0, 1, 2].map((n) => [...el.querySelectorAll(`[data-scene="${n}"] .ln`)])
    const items = [...el.querySelectorAll('.reason')]
    const fill = el.querySelector('.film__line i')
    const count = el.querySelector('.film__count b')
    // `keep` leaves an unseen item readable for screen readers
    const put = (n, a, dy, blur, keep) => {
      n.style.opacity = a.toFixed(3)
      if (!keep) n.style.visibility = a < 0.01 ? 'hidden' : 'visible'
      n.style.transform = still ? 'none' : `translateY(${dy.toFixed(1)}px)`
      n.style.filter = still || blur < 0.1 ? 'none' : `blur(${blur.toFixed(1)}px)`
    }
    let s = null
    let last = performance.now()
    let raf
    const tick = (now) => {
      raf = requestAnimationFrame(tick)
      const dt = Math.min(0.1, (now - last) / 1000)
      last = now
      const goal = clamp(-root.current.getBoundingClientRect().top / el.offsetHeight, 0, end)
      s = s === null || still ? goal : s + (goal - s) * (1 - Math.exp(-dt / 0.08))
      if (Math.abs(goal - s) < 0.0004) s = goal
      let p = filmAt(s, st)
      if (still) p = Math.round(p)
      film.current.p = p

      lines.forEach((ls, n) => ls.forEach((ln, k) => {
        const d = p - n
        const inn = n === 0 ? 1 : outCubic(1 - seg(-d, 0.04, 0.34 - 0.04 * k))
        const out = n === 2 ? 0 : seg(d, 0.03 + 0.02 * k, 0.26 + 0.02 * k)
        put(ln, inn * (1 - out), (1 - inn) * 26 - out * 30, (1 - inn) * 10 + out * 8)
      }))
      // wide: all eight stay up together. phone: two at a time while the shot holds.
      const beat = clamp((s - 1.3) / hold, 0, 0.9999) * 4
      items.forEach((it, i) => {
        const inn = outCubic(seg(p, 0.6 + (phone ? 0 : i) * 0.035, 0.76 + (phone ? 0 : i) * 0.035))
        const out = seg(p, 1.02, 1.2)
        let a = inn * (1 - out)
        let dy = (1 - inn) * 26 - out * 30
        if (phone) {
          const pair = i >> 1
          const come = pair === 0 ? 1 : ss(seg(beat, pair - 0.14, pair + 0.12))
          const go = pair === 3 ? 0 : ss(seg(beat, pair + 0.8, pair + 0.98))
          a *= come * (1 - go)
          dy += (1 - come) * 24 - go * 24
          film.current.w[i] = come * (1 - go)
        }
        put(it, a, dy, (1 - a) * 6, true)
      })
      fill.style.transform = `scaleX(${s / end})`
      count.textContent = `0${Math.round(p) + 1}`
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [active, phone])

  const hold = phone ? HOLD.phone : HOLD.wide
  return (
    <div className="film" ref={root} style={{ height: `${(2.9 + hold + 1) * 100}svh` }}>
      <div className="film__stage" ref={stage}>
        <div className="film__3d" aria-hidden="true">
          {loaded && (
            <Guard fallback={<span className="film__flat">8</span>}>
              <Suspense fallback={null}><Crack3D film={film} active={active} lite={lite} /></Suspense>
            </Guard>
          )}
        </div>
        <div className="film__text" data-scene="0">
          <h3 className="ln">Eight reasons to choose me</h3>
          <p className="ln">Every business has a black box nobody can explain. Scroll to break it open.</p>
        </div>
        <div className="film__text film__text--open" data-scene="1">
          <h3 className="ln">Here is what you get</h3>
        </div>
        <ol className="reasons">
          {whyHire.map((r, i) => (
            <li className="reason" key={r.title}>
              <span className="reason__spot" aria-hidden="true">{hasWebGL() ? null : i + 1}</span>
              <div>
                <h4>{r.title}</h4>
                <p>{r.text}</p>
              </div>
            </li>
          ))}
        </ol>
        <div className="film__text film__text--end" data-scene="2">
          <h3 className="ln">Eight reasons, one engineer</h3>
          <p className="ln">Put them together and you have one person who can take a problem from first conversation to a system that runs.</p>
          <div className="ln film__cta">
            <a className="btn btn--ink" href="#contact" onClick={onContact}>Hire me ↗</a>
          </div>
        </div>
        <div className="film__base" aria-hidden="true">
          <span className="film__count"><b>01</b> / 03</span>
          <span className="film__line"><i /></span>
        </div>
      </div>
    </div>
  )
}
