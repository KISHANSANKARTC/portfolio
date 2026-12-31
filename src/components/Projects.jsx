import { useEffect, useRef } from 'react'
import { scroll, prefersReducedMotion } from '../scroll.js'
import Flow from './Flow.jsx'
import WorkArt, { themeOf } from './WorkArt.jsx'

const insetFrom = (dlg, rect) => {
  const D = dlg.getBoundingClientRect()
  const c = (v) => Math.max(0, v).toFixed(1)
  return `inset(${c(rect.top - D.top)}px ${c(D.right - rect.right)}px ${c(D.bottom - rect.bottom)}px ${c(rect.left - D.left)}px round 28px)`
}

// Full case study. The sheet grows out of the project card (clip-path) and
// closing shrinks it back into the card.
export function CaseStudy({ project, getOrigin, onClose }) {
  const dlg = useRef(null)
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

    const close = () => onCloseRef.current()
    d.addEventListener('close', close)
    return () => {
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
          <div className="case__poster is-on" style={{ '--c-bg': themeOf(p).bg }}><WorkArt project={p} /></div>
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

        <section className={p.stack ? 'case__grid' : undefined}>
          <div>
            <h3>Key capabilities</h3>
            <ul className="tags">{p.capabilities.map((c) => <li key={c}>{c}</li>)}</ul>
          </div>
          {p.stack && (
            <div>
              <h3>Technologies</h3>
              <ul className="tags tags--lime">{p.stack.map((c) => <li key={c}>{c}</li>)}</ul>
            </div>
          )}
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
