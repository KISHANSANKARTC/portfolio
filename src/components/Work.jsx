import { useCallback, useEffect, useRef, useState } from 'react'
import { projects } from '../content.js'
import { prefersReducedMotion } from '../scroll.js'
import WorkArt, { themeOf } from './WorkArt.jsx'
import { CaseStudy } from './Projects.jsx'

const N = projects.length
const wrap = (v) => ((v % N) + N) % N
const clamp = (v, a, b) => Math.min(b, Math.max(a, v))
// signed distance from the front card, the short way round the loop
const away = (i, s) => {
  const r = wrap(i - s)
  return r > N / 2 ? r - N : r
}

// Featured work: a loop of large cards. Drag, swipe, scroll sideways, use the arrows or pick a name.
export default function Work() {
  const root = useRef(null)
  const track = useRef(null)
  const names = useRef(null)
  const api = useRef({})
  const [idx, setIdx] = useState(0)
  const [seen, setSeen] = useState(false)
  const [open, setOpen] = useState(null)
  const openRef = useRef(false)
  openRef.current = open !== null

  useEffect(() => {
    const tr = track.current
    const cards = [...tr.querySelectorAll('.wcard')]
    const inner = cards.map((c) => [c.querySelector('.wcard__art'), c.querySelector('.wcard__text')])
    const reduced = prefersReducedMotion()
    let s = 0 // where the loop is, in cards
    let to = 0 // where it is heading
    let v = 0 // cards per second
    let step = 1
    let drag = null
    let raf = 0
    let last = 0
    let visible = false
    let front = 0

    const draw = () => {
      const lean = clamp(v, -5, 5)
      cards.forEach((c, i) => {
        const r = away(i, s)
        const a = Math.abs(r)
        c.style.visibility = a > 2.4 ? 'hidden' : 'visible'
        if (a > 2.4) return
        const k = Math.min(a, 1)
        c.style.transform = `translate(-50%, -50%) translate3d(${(r * step).toFixed(1)}px, ${(k * k * 16).toFixed(1)}px, 0) rotate(${(clamp(r, -1.5, 1.5) * 2.2 + lean * 0.35).toFixed(2)}deg) scale(${(1 - 0.09 * k).toFixed(4)})`
        c.style.zIndex = String(20 - Math.round(a * 4))
        c.style.setProperty('--dim', (k * 0.42).toFixed(3))
        // the picture and the words travel at different speeds, which gives the swipe its depth
        inner[i][0].style.transform = `translate3d(${(r * step * 0.16).toFixed(1)}px,0,0) rotate(${(-lean * 0.5).toFixed(2)}deg)`
        inner[i][1].style.transform = `translate3d(${(r * step * 0.05).toFixed(1)}px,0,0)`
      })
      const now = wrap(Math.round(s))
      if (now !== front) {
        front = now
        setIdx(now)
      }
    }
    const tick = (t) => {
      const dt = Math.min(0.032, (t - last) / 1000 || 0.016)
      last = t
      if (!drag) {
        // critically damped spring: quick, no wobble
        const w = 11
        v += (w * w * (to - s) - 2 * w * v) * dt
        s += v * dt
        if (Math.abs(to - s) < 0.0006 && Math.abs(v) < 0.004) {
          s = to = wrap(to)
          v = 0
        }
      } else {
        v *= 0.9
      }
      draw()
      raf = drag || v !== 0 || s !== to ? requestAnimationFrame(tick) : 0
    }
    const wake = () => {
      if (raf) return
      last = performance.now()
      raf = requestAnimationFrame(tick)
    }
    const go = (n) => {
      to = n
      if (reduced) {
        s = to = wrap(n)
        v = 0
        draw()
      } else wake()
    }
    const measure = () => {
      step = cards[0].offsetWidth + Math.max(14, tr.clientWidth * 0.018)
      draw()
    }

    const down = (e) => {
      if (e.button) return
      drag = { x: e.clientX, y: e.clientY, s, id: e.pointerId, moved: false, pts: [[e.timeStamp, e.clientX]] }
    }
    const move = (e) => {
      if (!drag || e.pointerId !== drag.id) return
      const dx = e.clientX - drag.x
      if (!drag.moved) {
        if (Math.abs(dx) < 6) return
        drag.moved = true
        drag.x = e.clientX // start from here so the card does not jump
        drag.s = s
        tr.setPointerCapture(e.pointerId)
        tr.classList.add('is-drag')
        wake()
        return
      }
      const before = s
      s = drag.s - dx / step
      v = v * 0.7 + (s - before) * 60 * 0.3
      drag.pts.push([e.timeStamp, e.clientX])
      if (drag.pts.length > 6) drag.pts.shift()
    }
    const up = (e) => {
      if (!drag || e.pointerId !== drag.id) return
      const d = drag
      drag = null
      tr.classList.remove('is-drag')
      if (!d.moved) return
      const [t0, x0] = d.pts[0]
      const [t1, x1] = d.pts[d.pts.length - 1]
      const speed = t1 > t0 && e.timeStamp - t1 < 90 ? -((x1 - x0) / (t1 - t0)) * 1000 / step : 0
      v = clamp(speed, -9, 9)
      // a flick or a short pull moves one card, a long pull can cross several; a nudge springs back
      const base = Math.round(d.s)
      const far = s - base
      let n = Math.round(s)
      if (n === base && Math.abs(speed) > 0.45) n = base + Math.sign(speed)
      else if (n === base && Math.abs(far) > 0.13 && speed * far >= 0) n = base + Math.sign(far)
      go(n)
      suppress = performance.now()
    }
    let suppress = -1000
    const click = (e) => {
      if (performance.now() - suppress < 250) {
        e.preventDefault()
        e.stopPropagation()
        return
      }
      const c = e.target.closest('.wcard')
      if (!c) return
      const i = cards.indexOf(c)
      const r = Math.round(away(i, s))
      if (r) {
        e.preventDefault()
        e.stopPropagation()
        go(Math.round(s) + r)
      }
    }
    // trackpads: a sideways scroll moves one card, vertical scrolling is left alone
    let sum = 0
    let rest = 0
    const wheel = (e) => {
      if (Math.abs(e.deltaX) <= Math.abs(e.deltaY)) return
      e.preventDefault()
      e.stopPropagation()
      const now = performance.now()
      if (now - rest < 420) return
      sum += e.deltaX
      if (Math.abs(sum) > 40) {
        go(Math.round(to) + Math.sign(sum))
        sum = 0
        rest = now
      }
    }
    const key = (e) => {
      if (!visible || openRef.current || e.target.closest?.('input, textarea, select, [role="slider"]')) return
      if (e.key === 'ArrowRight') go(Math.round(to) + 1)
      else if (e.key === 'ArrowLeft') go(Math.round(to) - 1)
      else return
      e.preventDefault()
    }
    api.current = {
      next: (n) => go(Math.round(to) + n),
      pick: (i) => go(Math.round(to) + Math.round(away(i, Math.round(to)))),
      rect: () => cards[front].getBoundingClientRect(),
    }

    measure()
    const ro = new ResizeObserver(measure)
    ro.observe(tr)
    const io = new IntersectionObserver(([e]) => {
      visible = e.intersectionRatio > 0.5
      setSeen(e.intersectionRatio > 0.2)
    }, { threshold: [0, 0.2, 0.5, 0.8] })
    io.observe(tr)
    tr.addEventListener('pointerdown', down)
    tr.addEventListener('pointermove', move)
    tr.addEventListener('pointerup', up)
    tr.addEventListener('pointercancel', up)
    tr.addEventListener('click', click, true)
    tr.addEventListener('wheel', wheel, { passive: false })
    window.addEventListener('keydown', key)
    return () => {
      cancelAnimationFrame(raf)
      ro.disconnect()
      io.disconnect()
      tr.removeEventListener('pointerdown', down)
      tr.removeEventListener('pointermove', move)
      tr.removeEventListener('pointerup', up)
      tr.removeEventListener('pointercancel', up)
      tr.removeEventListener('click', click, true)
      tr.removeEventListener('wheel', wheel)
      window.removeEventListener('keydown', key)
    }
  }, [])

  // keep the current name in view on narrow screens
  useEffect(() => {
    const el = names.current
    const b = el.children[idx]
    el.scrollTo({ left: b.offsetLeft - (el.clientWidth - b.offsetWidth) / 2, behavior: prefersReducedMotion() ? 'auto' : 'smooth' })
  }, [idx])

  const getOrigin = useCallback(() => api.current.rect(), [])

  return (
    <div className="work" ref={root} role="region" aria-roledescription="carousel" aria-label="Featured projects">
      <div className="work__track" ref={track}>
        {projects.map((p, i) => {
          const c = themeOf(p)
          const on = i === idx
          return (
            <article
              key={p.id}
              className={`wcard ${on ? 'is-front' : ''} ${on && seen && open === null ? 'is-on' : ''}`}
              style={{ '--c-bg': c.bg, '--c-ink': c.ink, '--c-panel': c.panel, '--c-on': c.on }}
              aria-hidden={!on}
            >
              <div className="wcard__text">
                <p className="wcard__sub">{p.subtitle}</p>
                <h3>{p.title}</h3>
                <p className="wcard__about">{p.short}</p>
                <ul>{(p.stack || p.capabilities).slice(0, 4).map((t) => <li key={t}>{t}</li>)}</ul>
                <button type="button" className="wcard__open" tabIndex={on ? 0 : -1} onClick={() => setOpen(i)}>View case study <span aria-hidden="true">→</span></button>
              </div>
              <div className="wcard__art"><WorkArt project={p} /></div>
            </article>
          )
        })}
      </div>

      <div className="work__nav">
        <button type="button" className="work__arrow" aria-label="Previous project" onClick={() => api.current.next(-1)}>←</button>
        <div className="work__names" ref={names} data-lenis-prevent-touch>
          {projects.map((p, i) => (
            <button type="button" key={p.id} className={i === idx ? 'is-on' : ''} aria-current={i === idx} onClick={() => api.current.pick(i)}>{p.title}</button>
          ))}
        </div>
        <button type="button" className="work__arrow" aria-label="Next project" onClick={() => api.current.next(1)}>→</button>
      </div>
      <p className="sr-only" aria-live="polite">{projects[idx].title}</p>

      {open !== null && <CaseStudy project={projects[open]} getOrigin={getOrigin} onClose={() => setOpen(null)} />}
    </div>
  )
}
