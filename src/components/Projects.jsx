import { useEffect, useRef } from 'react'
import { scroll, prefersReducedMotion } from '../scroll.js'
import Flow from './Flow.jsx'
import { CoverArt } from './Tape.jsx'

// ink blots that reveal the poster: cx, cy, delay (ms)
const BLOTS = [[150, 330, 0], [340, 600, 120], [250, 120, 220], [90, 760, 300], [400, 250, 360], [260, 860, 420], [230, 470, 180]]

const insetFrom = (dlg, rect) => {
  const D = dlg.getBoundingClientRect()
  const c = (v) => Math.max(0, v).toFixed(1)
  return `inset(${c(rect.top - D.top)}px ${c(D.right - rect.right)}px ${c(D.bottom - rect.bottom)}px ${c(rect.left - D.left)}px round 4px)`
}

// Full case study. When opened from a tape, the sheet grows out of the cover (clip-path)
// and the poster bleeds in like ink; closing shrinks it back into the cover.
export function CaseStudy({ project, index, getOrigin, onClose }) {
  const dlg = useRef(null)
  const blots = useRef(null)
  const closing = useRef(false)
  const onCloseRef = useRef(onClose)
  onCloseRef.current = onClose

  useEffect(() => {
    const d = dlg.current
    const reduced = prefersReducedMotion()
    const fromCover = !!getOrigin
    if (!d.open) d.showModal()
    scroll.lenis?.stop()
    document.documentElement.classList.add('modal-open')
    d.querySelector('.case__inner').scrollTop = 0

    const anims = []
    if (fromCover && !reduced) {
      anims.push(d.animate([{ clipPath: insetFrom(d, getOrigin()) }, { clipPath: 'inset(0 round 26px)' }], { duration: 1050, easing: 'cubic-bezier(.76,0,.18,1)', fill: 'both' }))
      d.querySelectorAll('[data-rise]').forEach((el, i) => {
        anims.push(el.animate([{ transform: 'translateY(110%)' }, { transform: 'translateY(0)' }], { duration: 900, delay: 620 + i * 75, easing: 'cubic-bezier(.2,.8,.2,1)', fill: 'backwards' }))
      })
    }

    // ink bleed: grow each blot from 0 to r=720 (ease-out cubic)
    const circles = [...blots.current.querySelectorAll('circle')]
    const t0 = performance.now() + (reduced ? -5000 : fromCover ? 520 : 150)
    let raf
    const grow = (now) => {
      let busy = false
      circles.forEach((c, i) => {
        const t = Math.min(1, Math.max(0, (now - t0 - BLOTS[i][2]) / 1250))
        c.setAttribute('r', (720 * (1 - Math.pow(1 - t, 3))).toFixed(1))
        if (t < 1) busy = true
      })
      if (busy) raf = requestAnimationFrame(grow)
    }
    raf = requestAnimationFrame(grow)

    const close = () => onCloseRef.current()
    d.addEventListener('close', close)
    return () => {
      cancelAnimationFrame(raf)
      anims.forEach((a) => a.cancel())
      d.removeEventListener('close', close)
      scroll.lenis?.start()
      document.documentElement.classList.remove('modal-open')
    }
  }, [getOrigin])

  const requestClose = () => {
    const d = dlg.current
    if (closing.current) return
    closing.current = true
    if (!getOrigin || prefersReducedMotion()) return d.close()
    d.getAnimations().forEach((a) => a.cancel())
    d.animate([{ clipPath: 'inset(0 round 26px)' }, { clipPath: insetFrom(d, getOrigin()) }], { duration: 850, easing: 'cubic-bezier(.76,0,.18,1)', fill: 'forwards' }).finished.then(() => d.close())
  }

  const p = project
  return (
    <dialog
      ref={dlg}
      className={`case ${getOrigin ? 'from-cover' : ''}`}
      aria-labelledby="case-title"
      onCancel={(e) => {
        e.preventDefault()
        requestClose()
      }}
      onClick={(e) => e.target === dlg.current && requestClose()}
    >
      <div className="case__inner" data-lenis-prevent>
        <button className="case__close round" onClick={requestClose} aria-label="Close case study">Close ✕</button>

        <div className="case__top">
          <div className="case__intro">
            <div className="mask"><ul className="tags" data-rise>{p.category.map((c) => <li key={c}>{c}</li>)}</ul></div>
            <div className="mask"><h2 id="case-title" className="chrome case__title" data-rise>{p.title}</h2></div>
            <div className="mask"><p className="case__sub" data-rise>{p.subtitle}</p></div>
            {p.role && <div className="mask"><p className="case__role" data-rise><b>My role:</b> {p.role}</p></div>}
            <div className="mask"><p className="case__overview" data-rise>{p.overview}</p></div>
          </div>
          <svg className="case__poster" viewBox="0 0 474 900" aria-hidden="true">
            <defs>
              <filter id="ink" x="-20%" y="-20%" width="140%" height="140%">
                <feTurbulence type="fractalNoise" baseFrequency=".011" numOctaves="3" seed="7" />
                <feDisplacementMap in="SourceGraphic" scale="120" xChannelSelector="R" yChannelSelector="G" />
              </filter>
              <mask id="inkmask" maskUnits="userSpaceOnUse" x="0" y="0" width="474" height="900">
                <g ref={blots} filter="url(#ink)">
                  {BLOTS.map(([cx, cy], i) => <circle key={i} cx={cx} cy={cy} r="0" fill="#fff" />)}
                </g>
              </mask>
            </defs>
            <g mask="url(#inkmask)"><CoverArt project={p} index={index} /></g>
          </svg>
        </div>

        {(p.problem || p.solution) && (
          <section className="case__grid">
            {p.problem && <div><h3>Business problem</h3><p>{p.problem}</p></div>}
            {p.solution && <div><h3>Solution</h3><p>{p.solution}</p></div>}
          </section>
        )}

        {p.flow && (
          <section>
            <h3>Solution architecture</h3>
            <div className="case__flow glass"><Flow flow={p.flow} /></div>
          </section>
        )}

        {p.responsibilities && (
          <section>
            <h3>My contributions</h3>
            <ol className="case__list">{p.responsibilities.map((r) => <li key={r}>{r}</li>)}</ol>
          </section>
        )}

        <section className="case__grid">
          <div>
            <h3>Key capabilities</h3>
            <ul className="tags">{p.capabilities.map((c) => <li key={c}>{c}</li>)}</ul>
          </div>
          <div>
            <h3>Technologies</h3>
            <ul className="tags tags--lime">{p.stack.map((c) => <li key={c}>{c}</li>)}</ul>
          </div>
        </section>

        {p.demonstrates && (
          <section>
            <h3>What this demonstrates</h3>
            <ul className="case__list case__list--check">{p.demonstrates.map((r) => <li key={r}>{r}</li>)}</ul>
          </section>
        )}

        <p className="case__note muted">Screenshots and verified impact metrics will be added as they’re cleared for publication.</p>
      </div>
    </dialog>
  )
}
