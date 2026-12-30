import { Suspense, useEffect, useRef, useState } from 'react'
import { problems, profile } from '../content.js'
import { prefersReducedMotion, scroll } from '../scroll.js'
import { lazy3d } from '../lazy3d.js'
import Guard from './Guard.jsx'
import Icon from './Icon.jsx'
import { HUB, PARTS, meshed, outline } from './gear.js'

const Gears3D = lazy3d(() => import('./Gears3D.jsx'))

// Flat version of the machine for browsers without WebGL.
function GearsFlat({ on }) {
  const path = (n) => `M${outline(n).map(([x, y]) => `${x.toFixed(3)} ${y.toFixed(3)}`).join('L')}Z`
  return (
    <svg className={`gears-flat ${on ? 'is-on' : ''}`} viewBox="-3.7 -3.7 7.4 7.4" aria-hidden="true">
      {PARTS.map((p) => (
        <g key={p.label} transform={`translate(${p.x} ${-p.y})`}>
          <g transform={`rotate(${(-meshed(p, 0) * 180) / Math.PI})`}>
            <path d={path(p.n)} style={{ animationDuration: `${(11 * p.n) / HUB.n}s` }} className="rev" />
          </g>
          <text textAnchor="middle" y=".08">{p.label}</text>
        </g>
      ))}
      <g className="hub"><path d={path(HUB.n)} style={{ animationDuration: '11s' }} /><text textAnchor="middle" y=".1">Kishan</text></g>
    </svg>
  )
}

export function MissingGear({ lite }) {
  const box = useRef(null)
  const touched = useRef(false)
  const [active, setActive] = useState(false)
  const [loaded, setLoaded] = useState(false)
  const [on, setOn] = useState(prefersReducedMotion())

  useEffect(() => {
    const near = new IntersectionObserver(([e]) => { setActive(e.isIntersecting); if (e.isIntersecting) setLoaded(true) }, { rootMargin: '200px' })
    // Let visitors see the stuck machine first, then drop the gear in.
    let timer
    const seen = new IntersectionObserver(([e]) => {
      clearTimeout(timer)
      if (e.isIntersecting && !touched.current) timer = setTimeout(() => { if (!touched.current) { touched.current = true; setOn(true) } }, 1900)
    }, { threshold: 0.55 })
    near.observe(box.current)
    seen.observe(box.current)
    return () => { clearTimeout(timer); near.disconnect(); seen.disconnect() }
  }, [])

  return (
    <div className="gear">
      <div className="gear__text">
        <h3>Your business has every part except one</h3>
        <p>Good people, good software and access to AI are not enough if nobody makes them work together. That is my job: I join your team, connect the parts and keep them running.</p>
        <button
          type="button"
          role="switch"
          aria-checked={on}
          className="switch"
          onClick={() => { touched.current = true; setOn((v) => !v) }}
        >
          <i aria-hidden="true" />
          <span>{on ? 'With me on your team' : 'Without me'}</span>
        </button>
        <p className="gear__state" aria-live="polite">
          {on ? 'Every part turns together. Work moves without being pushed.' : 'Every part is good, but nothing moves unless someone pushes it.'}
        </p>
      </div>
      <div ref={box} className="gear__stage" role="img" aria-label={`Five gears: ${PARTS.map((p) => p.label.toLowerCase()).join(', ')}. ${on ? 'The Kishan gear is in the middle and all of them turn.' : 'The middle gear is missing and none of them turn.'}`}>
        {loaded && (
          <Guard fallback={<GearsFlat on={on} />}>
            <Suspense fallback={null}><Gears3D on={on} active={active} lite={lite} /></Suspense>
          </Guard>
        )}
      </div>
    </div>
  )
}

export function HowIHelp() {
  const [i, setI] = useState(0)
  const out = useRef(null)
  const p = problems[i]
  const pick = (k) => {
    setI(k)
    // on small screens the answer sits below the list, so bring it into view
    if (!window.matchMedia('(max-width: 900px)').matches) return
    if (scroll.lenis) scroll.lenis.scrollTo(out.current, { offset: -100 })
    else out.current.scrollIntoView({ block: 'start' })
  }
  const mail = `mailto:${profile.email}?subject=${encodeURIComponent(`Can you help? ${p.pain}`)}`
  return (
    <div className="panel glass help">
      <header className="panel__head">
        <div>
          <h3>What is slowing you down?</h3>
          <p className="muted">Pick the one that sounds like your company.</p>
        </div>
      </header>
      <div className="help__grid">
        <div className="help__list" role="group" aria-label="Problems">
          {problems.map((q, k) => (
            <button key={q.pain} type="button" aria-pressed={k === i} className={k === i ? 'is-on' : ''} onClick={() => pick(k)}>
              <Icon name={q.icon} />
              <span>{q.pain}</span>
            </button>
          ))}
        </div>
        <div ref={out} className="help__anchor">
        <div className="help__out" key={i} aria-live="polite">
          <h4>{p.title}</h4>
          <p>{p.text}</p>
          <ol className="help__flow">
            {p.flow.map(([label, who], k) => (
              <li key={label} className={who ? 'is-person' : ''} style={{ '--k': k }}>
                <span>{label}</span>
                {who && <small>{who}</small>}
              </li>
            ))}
          </ol>
          <div className="help__end">
            <p><b className="lime">What you get:</b> {p.result}</p>
            <a className="btn" href={mail}>Ask me about this ↗</a>
          </div>
        </div>
        </div>
      </div>
    </div>
  )
}
