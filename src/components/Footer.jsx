import { useEffect, useRef, useState } from 'react'
import { profile } from '../content.js'
import { prefersReducedMotion } from '../scroll.js'

// The email address, with a button that copies it.
export function Mail() {
  const [done, setDone] = useState(false)
  const timer = useRef(0)
  useEffect(() => () => clearTimeout(timer.current), [])
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(profile.email)
    } catch {
      window.location.href = `mailto:${profile.email}` // copying is blocked here: open the mail app instead
      return
    }
    setDone(true)
    clearTimeout(timer.current)
    timer.current = setTimeout(() => setDone(false), 2200)
  }
  return (
    <div className="mailrow" data-reveal>
      <a className="mail" href={`mailto:${profile.email}`}>{profile.email}</a>
      <button type="button" className={`copy ${done ? 'is-done' : ''}`} onClick={copy} aria-label="Copy email address">
        <svg viewBox="0 0 24 24" aria-hidden="true">
          {done ? <path d="M5 12.5l4.5 4.5L19 7.5" /> : <><rect x="8.5" y="8.5" width="11" height="11" rx="2.5" /><path d="M15.5 8.5V7A2.5 2.5 0 0 0 13 4.5H7A2.5 2.5 0 0 0 4.5 7v6A2.5 2.5 0 0 0 7 15.5h1.5" /></>}
        </svg>
        <span aria-live="polite">{done ? 'Copied' : 'Copy'}</span>
      </button>
    </div>
  )
}

const clock = new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Dubai', hour: '2-digit', minute: '2-digit' })
function DubaiTime() {
  const [now, setNow] = useState(() => clock.format(new Date()))
  useEffect(() => {
    const t = setInterval(() => setNow(clock.format(new Date())), 5000)
    return () => clearInterval(t)
  }, [])
  const [h, m] = now.split(':')
  return <b className="foot__time">{h}<i>:</i>{m}</b>
}

// The name, always exactly as wide as the footer. Letters stretch up as the pointer passes over them.
const SIDE = [0.042, 0.029] // empty space beside the first and last letter, in ems
function Giant({ text }) {
  const box = useRef(null)
  useEffect(() => {
    const el = box.current
    const line = el.firstElementChild
    const fit = () => {
      line.style.fontSize = '100px'
      const w = line.getBoundingClientRect().width - (SIDE[0] + SIDE[1]) * 100
      if (w > 0) line.style.fontSize = `${((100 * el.clientWidth) / w).toFixed(2)}px`
    }
    fit()
    document.fonts?.ready.then(fit)
    const ro = new ResizeObserver(fit)
    ro.observe(el)

    let raf = 0
    let off = () => {}
    if (!prefersReducedMotion() && window.matchMedia('(hover: hover) and (pointer: fine)').matches) {
      const letters = [...line.querySelectorAll('i')]
      const cur = letters.map(() => 0)
      let px = null
      const tick = () => {
        raf = 0
        let busy = false
        const step = el.clientWidth / letters.length
        const left = el.getBoundingClientRect().left
        letters.forEach((l, i) => {
          const c = left + l.parentElement.offsetLeft - line.offsetLeft + l.parentElement.offsetWidth / 2
          const goal = px === null ? 0 : Math.exp(-(((px - c) / (step * 0.95)) ** 2))
          cur[i] += (goal - cur[i]) * 0.14
          if (Math.abs(goal - cur[i]) > 0.002) busy = true
          l.style.transform = `scaleY(${(1 + cur[i] * 0.3).toFixed(4)})`
        })
        if (busy) raf = requestAnimationFrame(tick)
      }
      const wake = () => { raf ||= requestAnimationFrame(tick) }
      const move = (e) => { px = e.clientX; wake() }
      const leave = () => { px = null; wake() }
      el.addEventListener('pointermove', move)
      el.addEventListener('pointerleave', leave)
      off = () => { el.removeEventListener('pointermove', move); el.removeEventListener('pointerleave', leave) }
    }
    return () => { ro.disconnect(); off(); cancelAnimationFrame(raf) }
  }, [])
  return (
    <div className="giant" ref={box} aria-hidden="true">
      <div className="giant__line" style={{ marginLeft: `${-SIDE[0]}em` }}>{[...text].map((c, i) => <span key={i}><i>{c}</i></span>)}</div>
    </div>
  )
}

export default function Footer({ nav, go }) {
  return (
    <footer className="foot">
      <div className="foot__top" data-stagger>
        <div className="foot__lead">
          <p>AI agents, voice AI and automation, built end to end.</p>
          <span className="foot__open">Open to new roles &amp; projects</span>
        </div>
        <nav className="foot__col foot__col--two" aria-label="Footer">
          <h3>Explore</h3>
          <ul>{nav.map(([id, label]) => <li key={id}><a href={`#${id}`} onClick={go(id)}>{label}</a></li>)}</ul>
        </nav>
        <div className="foot__col">
          <h3>Connect</h3>
          <ul>
            <li><a href={`mailto:${profile.email}`}>Email</a></li>
            {profile.links.map((l) => <li key={l.label}><a href={l.href} target="_blank" rel="noreferrer">{l.label} ↗</a></li>)}
            <li><a href={profile.cv} target="_blank" rel="noreferrer">CV ↗</a></li>
          </ul>
        </div>
        <div className="foot__col foot__col--time">
          <h3>Dubai, UAE</h3>
          <DubaiTime />
          <span className="foot__zone">My local time</span>
        </div>
      </div>
      <Giant text="KISHAN" />
      <div className="foot__row">
        <span>© {new Date().getFullYear()} {profile.name}</span>
        <span className="foot__titles">{profile.titles.slice(0, 2).join(' · ')}</span>
        <a className="foot__up" href="#top" onClick={go('top')}>Back to top <b aria-hidden="true">↑</b></a>
      </div>
    </footer>
  )
}
