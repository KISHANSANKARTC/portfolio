import { useCallback, useEffect, useRef, useState } from 'react'
import { projects, profile } from '../content.js'
import { prefersReducedMotion } from '../scroll.js'
import { Cover, Spine, TapeDefs } from './Tape.jsx'
import { CaseStudy } from './Projects.jsx'

const N = projects.length
const COPIES = 5
const TOTAL = N * COPIES
const P = 1400 // must match the shelf's CSS perspective
const START = 2 * N // middle copy, first project
const pad = (n) => String(n).padStart(2, '0')
const smooth = (t) => t * t * (3 - 2 * t)
const rel = (v, s) => {
  let r = (((v - s) % TOTAL) + TOTAL) % TOTAL
  if (r >= TOTAL / 2) r -= TOTAL
  return r
}
const captionFor = (i) => {
  const p = projects[i]
  return {
    title: p.title,
    sub: `${p.subtitle} / ${p.category[0]}`.toUpperCase(),
    meta: `${pad(i + 1)} — ${p.stack.slice(0, 3).join(' · ')}`.toUpperCase(),
  }
}

// Curved, receding VHS shelf of projects. One rAF loop drives everything; the
// centre tape turns 90° in 3D to show its cover, and clicking it opens the case study.
export default function Archive() {
  const sec = useRef(null)
  const shelf = useRef(null)
  const stage = useRef(null)
  const probe = useRef(null)
  const ring = useRef(null)
  const dot = useRef(null)
  const caps = { title: useRef(null), sub: useRef(null), meta: useRef(null) }
  const api = useRef({})
  const [open, setOpen] = useState(null) // { index, v }
  const openRef = useRef(false)

  useEffect(() => {
    const root = sec.current
    const tapes = [...stage.current.querySelectorAll('.tape')]
    const faces = tapes.map((t) => [t.querySelector('.sp'), t.querySelector('.cv')])
    const reduced = prefersReducedMotion()
    let H, ws, d, gap, U, W, cy
    let XS = []

    const measure = () => {
      H = probe.current.getBoundingClientRect().height
      ws = (H * 142) / 840
      d = (H * 474) / 900
      gap = H * 0.035
      U = H * (window.innerWidth < 768 ? 1.05 : 1.3)
      XS = []
      let acc = 0
      for (let u = 0; u <= 3 * U; u += 2) {
        XS.push(acc)
        acc += 2 / (1 + Math.pow(u / U, 1.6))
      }
      root.style.setProperty('--ws', `${ws}px`)
      root.style.setProperty('--d', `${d}px`)
      W = root.clientWidth
      cy = shelf.current.offsetTop + shelf.current.offsetHeight / 2
    }
    const scl = (u) => 1 / (1 + Math.pow(Math.abs(u) / U, 1.6))
    const xsc = (u) => Math.sign(u) * XS[Math.min(XS.length - 1, Math.floor(Math.abs(u) / 2))]
    const B = (r) => (Math.abs(r) < 1 ? (r + Math.sin(Math.PI * r) / Math.PI) / 2 : Math.sign(r) * 0.5)
    const F = (r) => r * (ws + gap) + (d - ws + 1.4 * gap) * B(r)

    let s = START
    let T = START
    let dragging = false
    let tiltX = 0
    let tiltY = 0
    let mx = 0
    let my = 0
    let hovered = -1
    let inside = false // pointer is over this section
    let active = -1
    let dotPos = 0
    const lift = new Float32Array(TOTAL)
    const scrX = new Float32Array(TOTAL).fill(NaN) // on-screen centre x of each tape
    const scrW = new Float32Array(TOTAL) // on-screen half-width
    const hidden = new Uint8Array(TOTAL)

    // ── caption mask-slide ──────────────────────────────
    const swap = (idx, dir, instant) => {
      const text = captionFor(idx)
      for (const [key, ref] of Object.entries(caps)) {
        const el = ref.current
        const old = [...el.children]
        const span = document.createElement('span')
        span.textContent = text[key]
        el.append(span)
        if (instant || reduced) {
          old.forEach((o) => o.remove())
          continue
        }
        const opts = { duration: 650, easing: 'cubic-bezier(.2,.8,.2,1)', fill: 'both' }
        span.animate([{ transform: `translateY(${dir * 105}%)` }, { transform: 'translateY(0)' }], opts)
        old.forEach((o) => {
          const cur = getComputedStyle(o).transform
          o.getAnimations().forEach((a) => a.cancel())
          o.animate([{ transform: cur === 'none' ? 'translateY(0)' : cur }, { transform: `translateY(${-dir * 105}%)` }], opts).finished.then(() => o.remove(), () => {})
        })
      }
    }

    // ── per-frame layout ────────────────────────────────
    let last = performance.now()
    let raf
    const frame = (now) => {
      const dt = Math.min(0.05, (now - last) / 1000)
      last = now
      const k = dragging ? 18 : 5.2
      s = reduced ? T : s + (T - s) * (1 - Math.exp(-k * dt))
      if (Math.abs(T - s) < 1e-4) s = T
      const loops = Math.trunc(s / TOTAL)
      if (Math.abs(loops) >= 4) {
        s -= loops * TOTAL
        T -= loops * TOTAL
      }

      const a = (((Math.round(s) % N) + N) % N)
      if (a !== active) {
        swap(a, Math.sign(T - s) || 1, active === -1)
        active = a
      }

      const isOpen = openRef.current
      const settled = Math.abs(T - s) < 0.3 && !isOpen
      const onCover = inside && settled && Math.abs(mx - W / 2) < 0.55 * d && Math.abs(my - cy) < 0.55 * H
      const tY = onCover ? ((mx - W / 2) / (0.55 * d)) * 8 : ((mx - W / 2) / W) * 4
      const tX = onCover ? (-(my - cy) / (H / 2)) * 5 : 0
      const te = reduced ? 1 : 1 - Math.exp(-7 * dt)
      tiltY += (tY - tiltY) * te
      tiltX += (tX - tiltX) * te
      root.classList.toggle('on-cover', onCover)
      if (inside) document.body.dataset.cursor = onCover ? 'open' : hovered >= 0 ? 'spine' : ''

      const le = reduced ? 1 : 1 - Math.exp(-12 * dt)
      for (let i = 0; i < TOTAL; i++) {
        const r = rel(i, s)
        const o = smooth(Math.max(0, 1 - Math.abs(r)))
        const u = F(r)
        const tape = tapes[i]
        if (Math.abs(u) > U * 1.95) {
          if (!hidden[i]) {
            tape.style.visibility = 'hidden'
            hidden[i] = 1
          }
          scrX[i] = NaN
          continue
        }
        if (hidden[i]) {
          tape.style.visibility = ''
          hidden[i] = 0
        }
        lift[i] += ((i === hovered && Math.abs(r) > 0.5 ? 1 : 0) - lift[i]) * le
        const sc = scl(u)
        const kk = 1 / sc
        // perspective cancels the depth push, so the projected x is exactly xsc(u)
        scrX[i] = W / 2 + xsc(u)
        scrW[i] = ((ws * (1 - o) + d * o) * sc) / 2 + 2
        const z = P * (1 - kk) + o * H * 0.1
        const x = xsc(u) * kk
        const y = (H * 0.5 * (1 - sc) * 0.42 + o * H * 0.012 - lift[i] * H * 0.05) * kk
        const ry = Math.sign(u) * Math.min(1, Math.abs(u) / U) * 26 * (1 - o) - 90 * o + tiltY * o
        tape.style.transform = `translate3d(${x.toFixed(2)}px,${y.toFixed(2)}px,${z.toFixed(2)}px) rotateX(${(tiltX * o).toFixed(3)}deg) rotateY(${ry.toFixed(3)}deg)`
        tape.style.zIndex = Math.round(3000 + z)
        faces[i][0].style.setProperty('--shade', Math.min(0.6, o * 0.55 + (1 - sc) * 0.32).toFixed(3))
        faces[i][1].style.setProperty('--shade', ((1 - o) * 0.82).toFixed(3))
      }

      // play ring on the cover's lower-left corner
      const ps = isOpen ? 0 : smooth(Math.max(0, 1 - Math.abs(T - s) * 3))
      ring.current.style.transform = `translate(${(W / 2 - d / 2 - 6).toFixed(1)}px, ${(cy + 0.36 * H).toFixed(1)}px) translate(-50%,-50%) scale(${ps.toFixed(3)})`

      // timeline dot (jumps at the halfway point of the last → first wrap)
      const f = ((s % N) + N) % N
      const i0 = Math.floor(f)
      const t = f - i0
      const target = i0 === N - 1 ? (t < 0.5 ? N - 1 : 0) : i0 + t
      dotPos = Math.abs(target - dotPos) > (N - 1) / 2 || reduced ? target : dotPos + (target - dotPos) * (1 - Math.exp(-14 * dt))
      dot.current.style.left = `${((dotPos / (N - 1)) * 100).toFixed(3)}%`

      raf = requestAnimationFrame(frame)
    }

    // ── inputs ──────────────────────────────────────────
    const openAt = (v) => {
      T = Math.round(T)
      openRef.current = true
      setOpen({ index: ((v % N) + N) % N, v })
    }
    const step = (n) => {
      if (!openRef.current) T = Math.round(T) + n
    }
    const goTo = (idx) => {
      const cur = Math.round(T)
      let diff = (((idx - cur) % N) + N) % N
      if (diff > N / 2) diff -= N
      T = cur + diff
    }
    api.current = {
      step,
      goTo,
      openActive: () => openAt(Math.round(s)),
      cover: (v) => faces[(((v % TOTAL) + TOTAL) % TOTAL)][1],
      closed: () => (openRef.current = false),
    }

    const pos = (e) => {
      const r = root.getBoundingClientRect()
      mx = e.clientX - r.left
      my = e.clientY - r.top
    }
    // which tape is under the pointer (3D hit-testing is unreliable, so use the projection)
    const pick = () => {
      if (Math.abs(my - cy) > H * 0.6) return -1
      let best = -1
      let bd = Infinity
      for (let i = 0; i < TOTAL; i++) {
        if (Number.isNaN(scrX[i])) continue
        const dd = Math.abs(scrX[i] - mx)
        if (dd <= scrW[i] && dd < bd) {
          bd = dd
          best = i
        }
      }
      return best
    }
    const onMove = (e) => {
      inside = true
      pos(e)
      hovered = pick()
    }
    const onLeave = () => {
      inside = false
      document.body.dataset.cursor = ''
      mx = W / 2
      my = cy
      hovered = -1
    }

    let drag = null
    let justDragged = false
    const onDown = (e) => {
      if (e.button !== 0 || openRef.current) return
      drag = { x: e.clientX, T0: T, moved: false, id: e.pointerId }
    }
    const onDragMove = (e) => {
      if (!drag || e.pointerId !== drag.id) return
      const dx = e.clientX - drag.x
      if (!drag.moved && Math.abs(dx) > 5) {
        drag.moved = true
        dragging = true
        shelf.current.setPointerCapture(e.pointerId)
      }
      if (drag.moved) T = drag.T0 - dx / (ws + gap)
    }
    const onUp = () => {
      if (!drag) return
      if (drag.moved) {
        T = Math.round(T)
        justDragged = true
        setTimeout(() => (justDragged = false), 0)
      }
      dragging = false
      drag = null
    }
    const onClick = (e) => {
      if (justDragged || openRef.current) return
      pos(e)
      const v = pick()
      if (v < 0) return
      const r = rel(v, s)
      if (Math.abs(r) < 0.5 && Math.abs(T - s) < 0.3) openAt(v)
      else T = Math.round(T + r)
    }
    let wheelTimer
    const onWheel = (e) => {
      if (openRef.current || Math.abs(e.deltaX) <= Math.abs(e.deltaY)) return // vertical wheel keeps scrolling the page
      e.preventDefault()
      T += (e.deltaX / (ws + gap)) * 0.5
      clearTimeout(wheelTimer)
      wheelTimer = setTimeout(() => (T = Math.round(T)), 160)
    }
    let inView = false
    const io = new IntersectionObserver(([en]) => (inView = en.intersectionRatio > 0.5), { threshold: [0, 0.5, 1] })
    io.observe(root)
    const onKey = (e) => {
      if (!inView || openRef.current || e.target.closest('input, textarea')) return
      if (e.key === 'ArrowRight') step(1)
      else if (e.key === 'ArrowLeft') step(-1)
      else if (e.key === 'Enter' && e.target === document.body) openAt(Math.round(s))
      else return
      e.preventDefault()
    }

    const sh = shelf.current
    measure()
    mx = W / 2
    my = cy
    root.addEventListener('pointermove', onMove)
    root.addEventListener('pointerleave', onLeave)
    sh.addEventListener('pointerdown', onDown)
    sh.addEventListener('pointermove', onDragMove)
    sh.addEventListener('pointerup', onUp)
    sh.addEventListener('pointercancel', onUp)
    sh.addEventListener('click', onClick)
    sh.addEventListener('wheel', onWheel, { passive: false })
    window.addEventListener('keydown', onKey)
    window.addEventListener('resize', measure)
    raf = requestAnimationFrame(frame)

    return () => {
      cancelAnimationFrame(raf)
      clearTimeout(wheelTimer)
      io.disconnect()
      root.removeEventListener('pointermove', onMove)
      root.removeEventListener('pointerleave', onLeave)
      sh.removeEventListener('pointerdown', onDown)
      sh.removeEventListener('pointermove', onDragMove)
      sh.removeEventListener('pointerup', onUp)
      sh.removeEventListener('pointercancel', onUp)
      sh.removeEventListener('click', onClick)
      sh.removeEventListener('wheel', onWheel)
      window.removeEventListener('keydown', onKey)
      window.removeEventListener('resize', measure)
      delete document.body.dataset.cursor
    }
  }, [])

  const getOrigin = useCallback(() => api.current.cover(open?.v ?? 0).getBoundingClientRect(), [open])
  const onTimeline = (e) => {
    const r = e.currentTarget.getBoundingClientRect()
    const f = Math.min(1, Math.max(0, (e.clientX - r.left) / r.width))
    api.current.goTo(Math.round(f * (N - 1)))
  }

  const tapes = Array.from({ length: TOTAL }, (_, v) => {
    const i = v % N
    return (
      <div className="tape" data-v={v} key={v}>
        <div className="sp"><Spine project={projects[i]} index={i} /></div>
        <div className="cv"><Cover project={projects[i]} index={i} /></div>
      </div>
    )
  })

  return (
    <section ref={sec} className="archive" aria-label="Project archive — drag, use the arrows, or click the cover to open a case study">
      <TapeDefs />
      <div ref={probe} className="archive__probe" aria-hidden="true" />
      <div className="archive__grain" aria-hidden="true" />
      <div className="archive__bar">
        <span className="lbl">{profile.name} <i /> Project archive</span>
        <span className="lbl archive__hint">Drag · ← → · Click the cover</span>
      </div>
      <div className="archive__ht archive__ht--l" aria-hidden="true">WORK</div>
      <div className="archive__ht archive__ht--r" aria-hidden="true">ARCHIVE</div>
      <div className="archive__floor" aria-hidden="true" />

      <div ref={shelf} className="archive__shelf">
        <div ref={stage} className="archive__stage">{tapes}</div>
      </div>

      <button ref={ring} className="archive__play" aria-label="Open case study" onClick={() => api.current.openActive()}>
        <svg viewBox="0 0 12 12" aria-hidden="true"><path d="M2 1l9 5-9 5z" /></svg>
      </button>

      <div className="archive__cap" aria-live="polite">
        <div className="archive__mask archive__title" ref={caps.title} />
        <div className="archive__mask archive__sub lbl" ref={caps.sub} />
        <div className="archive__rule" />
        <div className="archive__mask archive__meta" ref={caps.meta} />
      </div>
      <button className="archive__arrow archive__arrow--l" aria-label="Previous project" onClick={() => api.current.step(-1)}>
        <svg viewBox="0 0 25 12" aria-hidden="true"><path d="M6 1L1 6l5 5M1 6h23" /></svg>
      </button>
      <button className="archive__arrow archive__arrow--r" aria-label="Next project" onClick={() => api.current.step(1)}>
        <svg viewBox="0 0 25 12" aria-hidden="true"><path d="M19 1l5 5-5 5M24 6H1" /></svg>
      </button>

      <div className="archive__time">
        <div className="archive__line" />
        {projects.map((p, i) => (
          <span key={p.id} className="archive__tick" style={{ left: `${(i / (N - 1)) * 100}%` }}>
            <b>{pad(i + 1)}</b>
          </span>
        ))}
        {Array.from({ length: (N - 1) * 4 }, (_, j) => (j % 4 ? <span key={'m' + j} className="archive__tick archive__tick--minor" style={{ left: `${(j / ((N - 1) * 4)) * 100}%` }} /> : null))}
        <span ref={dot} className="archive__dot" />
        <button className="archive__hit" aria-label="Jump to a project on the timeline" onClick={onTimeline} />
      </div>
      <div className="archive__foot lbl">
        <span>© {profile.name} — selected builds</span>
        <span>{N} projects</span>
      </div>

      {open && (
        <CaseStudy
          project={projects[open.index]}
          index={open.index}
          getOrigin={getOrigin}
          onClose={() => {
            api.current.closed()
            setOpen(null)
          }}
        />
      )}
    </section>
  )
}
