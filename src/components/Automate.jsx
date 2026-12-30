import { Suspense, useEffect, useMemo, useRef, useState } from 'react'
import { story, processes, savingsDefaults, architectures } from '../content.js'
import { prefersReducedMotion } from '../scroll.js'

import Flow from './Flow.jsx'
import { lazy3d } from '../lazy3d.js'
import Guard from './Guard.jsx'

const Company3D = lazy3d(() => import('./Company3D.jsx'))
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v))
const nf = (v) => Math.round(v).toLocaleString('en-US')

function useInView(margin = '0px', once = false) {
  const ref = useRef(null)
  const [seen, setSeen] = useState(false)
  useEffect(() => {
    const io = new IntersectionObserver(([e]) => {
      if (e.isIntersecting) { setSeen(true); if (once) io.disconnect() } else if (!once) setSeen(false)
    }, { rootMargin: margin })
    io.observe(ref.current)
    return () => io.disconnect()
  }, [margin, once])
  return [ref, seen]
}

/* ── 1. Scroll story: a 3D company goes from manual to automated ── */
export function CompanyStory({ lite }) {
  const [near, active] = useInView('100px')
  const [loaded, setLoaded] = useState(false)
  const progress = useRef(0)
  const meters = useRef([])
  const [step, setStep] = useState(0)

  useEffect(() => { if (active) setLoaded(true) }, [active])
  useEffect(() => {
    const el = near.current
    const onScroll = () => {
      const r = el.getBoundingClientRect()
      const p = clamp(-r.top / (r.height - window.innerHeight))
      progress.current = p
      setStep(Math.min(story.length - 1, Math.floor(p * story.length)))
      const auto = clamp((p - 0.5) / 0.32)
      ;[1 - auto * 0.88, 1 - auto * 0.85, 0.06 + auto * 0.82].forEach((v, i) => {
        if (meters.current[i]) meters.current[i].style.transform = `scaleX(${v})`
      })
    }
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    window.addEventListener('resize', onScroll)
    return () => {
      window.removeEventListener('scroll', onScroll)
      window.removeEventListener('resize', onScroll)
    }
  }, [near])

  const jump = (i) => {
    const el = near.current
    const top = el.getBoundingClientRect().top + window.scrollY
    const y = top + ((i + 0.6) / story.length) * (el.offsetHeight - window.innerHeight)
    window.scrollTo({ top: y, behavior: prefersReducedMotion() ? 'auto' : 'smooth' })
  }

  return (
    <div className="co" ref={near}>
      <div className="co__pin">
        <div className="co__text">
          <ol className="co__steps">
            {story.map((s, i) => (
              <li key={s.title} className={i === step ? 'is-on' : ''} aria-current={i === step ? 'step' : undefined}>
                <h3>{s.title}</h3>
                <p>{s.text}</p>
              </li>
            ))}
          </ol>
          <div className="co__nav">
            {story.map((s, i) => (
              <button key={s.title} className={i === step ? 'is-on' : ''} onClick={() => jump(i)} aria-label={`Step ${i + 1}: ${s.title}`} />
            ))}
          </div>
          <div className="co__meters">
            {['Work waiting', 'Handoffs by hand', 'Running automatically'].map((l, i) => (
              <div key={l} className={i === 2 ? 'good' : ''}>
                <span>{l}</span>
                <em><i ref={(el) => (meters.current[i] = el)} /></em>
              </div>
            ))}
            <small className="muted">Illustrative model of a typical company.</small>
          </div>
        </div>
        <div className="co__stage" role="img" aria-label="3D model of a company: six departments passing work by hand become connected through one AI hub">
          {loaded && <Guard fallback={<div className="co__flat"><Flow flow={architectures[1]} /></div>}><Suspense fallback={null}><Company3D progress={progress} active={active} lite={lite} /></Suspense></Guard>}
        </div>
      </div>
    </div>
  )
}

/* ── 2. Race: the same request handled by hand vs automated ── */
export function ProcessRace() {
  const [ref, seen] = useInView('-20% 0px', true)
  const [tab, setTab] = useState(0)
  const [run, setRun] = useState(0)
  const [t, setT] = useState(0) // minutes on the shared clock
  const proc = processes[tab]
  const total = (steps) => steps.reduce((a, s) => a + s[1], 0)
  const max = total(proc.manual)
  const autoTotal = total(proc.auto)

  useEffect(() => {
    if (!seen) return
    if (prefersReducedMotion()) return void setT(max)
    let raf
    const t0 = performance.now()
    const tick = (now) => {
      const k = clamp((now - t0) / 4200)
      setT(k * max)
      if (k < 1) raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [seen, tab, run, max])

  const lane = (steps, kind) => {
    let at = 0
    return (
      <div className={`race__lane race__lane--${kind}`}>
        <div className="race__name">
          <b>{kind === 'manual' ? 'By hand' : 'Automated'}</b>
          <span>{nf(Math.min(t, total(steps)))} min{t >= total(steps) ? ' · done' : ''}</span>
        </div>
        <div className="race__track">
          {steps.map(([label, mins, human]) => {
            const start = at
            at += mins
            const fill = clamp((t - start) / mins)
            return <i key={label} className={human ? 'is-human' : ''} style={{ width: `${(mins / max) * 100}%` }}><u style={{ transform: `scaleX(${fill})` }} /></i>
          })}
        </div>
        <ol className="race__steps">
          {steps.reduce((acc, [label, mins, human]) => {
            const start = acc.at
            acc.at += mins
            acc.out.push(<li key={label} className={`${t >= acc.at ? 'is-done' : t >= start ? 'is-now' : ''} ${human ? 'is-human' : ''}`}><span>{label}</span><b>{mins} min</b></li>)
            return acc
          }, { at: 0, out: [] }).out}
        </ol>
      </div>
    )
  }

  return (
    <div className="panel glass" ref={ref}>
      <header className="panel__head">
        <div>
          <h3>Same request, two companies</h3>
          <p className="muted">Pick a department and watch one request go through.</p>
        </div>
        <button className="link" onClick={() => setRun((r) => r + 1)}>Replay ↺</button>
      </header>
      <div className="tabs" role="group" aria-label="Department">
        {processes.map((p, i) => <button key={p.dept} aria-pressed={tab === i} className={tab === i ? 'is-on' : ''} onClick={() => { setT(0); setTab(i) }}>{p.dept}</button>)}
      </div>
      <p className="race__event">{proc.event}</p>
      <div className="race">{lane(proc.manual, 'manual')}{lane(proc.auto, 'auto')}</div>
      <footer className="panel__foot">
        <p><b className="lime">{max} min → {autoTotal} min</b> in this example. A person still makes the decision.</p>
        <small className="muted">Illustrative timings. I measure your real process before building anything.</small>
      </footer>
    </div>
  )
}

/* ── 3. Calculator: the visitor's own numbers ── */
function useTween(target) {
  const [v, setV] = useState(target)
  const cur = useRef(target)
  const key = JSON.stringify(target)
  useEffect(() => {
    const to = JSON.parse(key)
    if (prefersReducedMotion()) { cur.current = to; return void setV(to) }
    const from = cur.current
    const t0 = performance.now()
    let raf
    const tick = (now) => {
      const k = clamp((now - t0) / 450)
      const e = 1 - (1 - k) ** 3
      cur.current = to.map((x, i) => (from[i] ?? x) + (x - (from[i] ?? x)) * e)
      setV(cur.current)
      if (k < 1) raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [key])
  return v
}

const FIELDS = [
  ['people', 'People doing repetitive work', 1, 100, 1, ''],
  ['hours', 'Hours each spends on it per week', 1, 30, 1, ' h'],
  ['rate', 'Cost per hour', 20, 400, 5, ' AED'],
  ['share', 'Share that could be automated', 10, 90, 5, '%'],
]

export function Savings() {
  const [ref, seen] = useInView('-15% 0px', true)
  const box = useRef(null)
  const [w, setW] = useState(640)
  const [f, setF] = useState(savingsDefaults)

  useEffect(() => {
    const ro = new ResizeObserver(([e]) => setW(Math.max(260, e.contentRect.width)))
    ro.observe(box.current)
    return () => ro.disconnect()
  }, [])

  // month 1: build, no change · month 2: half live · month 3 on: fully live
  const calc = useMemo(() => {
    const month = (f.people * f.hours * 52) / 12
    const ramp = Array.from({ length: 12 }, (_, i) => (i === 0 ? 0 : i === 1 ? 0.5 : 1))
    let a = 0
    let b = 0
    const manual = [0]
    const auto = [0]
    ramp.forEach((k) => {
      a += month
      b += month * (1 - (k * f.share) / 100)
      manual.push(a)
      auto.push(b)
    })
    return { manual, auto, saved: a - b, cost: (a - b) * f.rate, monthly: (month * f.share) / 100 }
  }, [f])

  const m = useTween(calc.manual)
  const a = useTween(calc.auto)
  const [saved, cost, monthly] = useTween([calc.saved, calc.cost, calc.monthly])

  const H = 300
  const L = 52
  const B = 30
  const top = calc.manual[12]
  const step = [1, 2, 2.5, 5, 10].map((k) => k * 10 ** Math.floor(Math.log10(top / 4))).find((s) => top / s <= 4.5)
  const max = Math.ceil(top / step) * step
  const x = (i) => L + (i / 12) * (w - L - 12)
  const y = (v) => H - B - (v / max) * (H - B - 16)
  const line = (d) => d.map((v, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)} ${y(v).toFixed(1)}`).join(' ')
  const area = `${line(m)} ${a.map((v, i) => [v, i]).reverse().map(([v, i]) => `L${x(i).toFixed(1)} ${y(v).toFixed(1)}`).join(' ')} Z`

  return (
    <div className="panel glass" ref={ref}>
      <header className="panel__head">
        <div>
          <h3>Try it with your numbers</h3>
          <p className="muted">Move the sliders to match your team.</p>
        </div>
      </header>
      <div className="save">
        <div className="save__in">
          {FIELDS.map(([k, label, min, mx, st, unit]) => (
            <label key={k} htmlFor={`f-${k}`}>
              <span>{label}<output htmlFor={`f-${k}`}>{f[k]}{unit}</output></span>
              <input id={`f-${k}`} type="range" min={min} max={mx} step={st} value={f[k]} style={{ '--v': `${((f[k] - min) / (mx - min)) * 100}%` }} onChange={(e) => setF({ ...f, [k]: Number(e.target.value) })} />
            </label>
          ))}
        </div>
        <div className="save__out">
          <dl>
            <div><dt>Hours given back, year one</dt><dd>{nf(saved)}</dd></div>
            <div><dt>Worth in year one</dt><dd>AED {nf(cost)}</dd></div>
            <div><dt>Hours back per month once live</dt><dd>{nf(monthly)}</dd></div>
          </dl>
          <div ref={box} className={`save__chart ${seen ? 'is-in' : ''}`}>
            <svg width={w} height={H} role="img" aria-label={`Hours spent over 12 months: ${nf(calc.manual[12])} by hand, ${nf(calc.auto[12])} automated`}>
              {Array.from({ length: Math.round(max / step) + 1 }, (_, i) => (
                <g key={i}>
                  <line x1={L} x2={w - 12} y1={y(i * step)} y2={y(i * step)} className="ax" />
                  <text x={L - 8} y={y(i * step) + 4} textAnchor="end">{nf(i * step)}</text>
                </g>
              ))}
              {[1, 3, 6, 9, 12].map((i) => <text key={i} x={x(i)} y={H - 8} textAnchor={i === 12 ? 'end' : 'middle'}>{i === 1 ? 'Month 1' : i}</text>)}
              <path d={area} className="gap" />
              <path d={line(m)} className="ln ln--m" pathLength="1" />
              <path d={line(a)} className="ln ln--a" pathLength="1" />
              <circle cx={x(12)} cy={y(m[12])} r="4.5" className="pt--m" />
              <circle cx={x(12)} cy={y(a[12])} r="4.5" className="pt--a" />
            </svg>
          </div>
          <p className="save__key"><span className="k--m">Hours by hand</span><span className="k--a">Hours with automation</span><span className="k--g">Hours given back</span></p>
        </div>
      </div>
      <footer className="panel__foot">
        <small className="muted">An estimate from your inputs, not a promise. It assumes month one is build time, half is live in month two and all of it from month three. Build and tool costs are not included.</small>
      </footer>
    </div>
  )
}
