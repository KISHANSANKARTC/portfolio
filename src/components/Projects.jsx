import { useEffect, useRef, useState } from 'react'
import { projects } from '../content.js'
import { scroll } from '../scroll.js'
import Flow from './Flow.jsx'

function CaseStudy({ project, onClose }) {
  const dlg = useRef(null)
  const onCloseRef = useRef(onClose)
  onCloseRef.current = onClose

  useEffect(() => {
    const d = dlg.current
    if (!d.open) d.showModal()
    scroll.lenis?.stop()
    document.documentElement.classList.add('modal-open')
    const close = () => onCloseRef.current()
    d.addEventListener('close', close)
    return () => {
      d.removeEventListener('close', close)
      scroll.lenis?.start()
      document.documentElement.classList.remove('modal-open')
    }
  }, [])

  const p = project
  return (
    <dialog ref={dlg} className="case" aria-labelledby="case-title" onClick={(e) => e.target === dlg.current && dlg.current.close()}>
      <div className="case__inner" data-lenis-prevent>
        <button className="case__close round" onClick={() => dlg.current.close()} aria-label="Close case study">Close ✕</button>
        <ul className="tags">{p.category.map((c) => <li key={c}>{c}</li>)}</ul>
        <h2 id="case-title" className="chrome case__title">{p.title}</h2>
        <p className="case__sub">{p.subtitle}</p>
        {p.role && <p className="case__role"><b>My role:</b> {p.role}</p>}

        <section className="case__grid">
          <div>
            <h3>Overview</h3>
            <p>{p.overview}</p>
          </div>
          {p.problem && (
            <div>
              <h3>Business problem</h3>
              <p>{p.problem}</p>
            </div>
          )}
          {p.solution && (
            <div>
              <h3>Solution</h3>
              <p>{p.solution}</p>
            </div>
          )}
        </section>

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

export default function Projects() {
  const [open, setOpen] = useState(null)
  const project = projects.find((p) => p.id === open)

  return (
    <>
      <div className="projects" data-stagger>
        {projects.map((p, i) => (
          <button
            key={p.id}
            className={`proj glass ${p.flagship ? 'proj--flag' : ''}`}
            data-spot
            data-tilt
            onClick={() => setOpen(p.id)}
            aria-haspopup="dialog"
          >
            <span className="proj__n" aria-hidden="true">{String(i + 1).padStart(2, '0')}</span>
            {p.flagship && <span className="pill">Flagship project</span>}
            <span className="proj__cat">{p.category.slice(0, 2).join(' · ')}</span>
            <span className="proj__title">{p.title}</span>
            <span className="proj__sub">{p.subtitle}</span>
            {p.flagship && p.flow && <span className="proj__flow" aria-hidden="true"><Flow flow={p.flow} compact /></span>}
            <span className="proj__stack">{p.stack.slice(0, p.flagship ? 8 : 4).join(' · ')}</span>
            <span className="proj__cta">View case study <span aria-hidden="true">→</span></span>
          </button>
        ))}
      </div>
      {project && <CaseStudy project={project} onClose={() => setOpen(null)} />}
    </>
  )
}
