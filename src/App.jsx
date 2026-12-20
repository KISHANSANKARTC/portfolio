import { lazy, Suspense, useEffect, useRef, useState } from 'react'
import Lenis from 'lenis'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { profile, experience, services, skills, education, certifications, marquee } from './content.js'
import { scroll, prefersReducedMotion } from './scroll.js'
import Transform from './components/Transform.jsx'

gsap.registerPlugin(ScrollTrigger)
const Scene = lazy(() => import('./components/Scene.jsx'))

const isLite = () =>
  typeof window !== 'undefined' &&
  (window.matchMedia('(max-width: 768px)').matches || (navigator.hardwareConcurrency || 8) <= 4)

export default function App() {
  const root = useRef(null)
  const [lite] = useState(isLite)
  const [menuOpen, setMenuOpen] = useState(false)

  useEffect(() => {
    const reduced = prefersReducedMotion()
    let lenis
    let raf
    if (!reduced) {
      lenis = new Lenis({ lerp: 0.085, smoothWheel: true })
      lenis.on('scroll', (e) => {
        ScrollTrigger.update()
        scroll.velocity = Math.abs(e.velocity)
      })
      const tick = (t) => {
        lenis.raf(t)
        raf = requestAnimationFrame(tick)
      }
      raf = requestAnimationFrame(tick)
    }

    const onScroll = () => {
      const max = document.documentElement.scrollHeight - window.innerHeight
      scroll.progress = max > 0 ? Math.min(1, Math.max(0, window.scrollY / max)) : 0
    }
    window.addEventListener('scroll', onScroll, { passive: true })
    onScroll()

    const tilts = []
    if (!reduced && window.matchMedia('(hover: hover)').matches) {
      document.querySelectorAll('[data-tilt]').forEach((el) => {
        const move = (e) => {
          const r = el.getBoundingClientRect()
          const x = (e.clientX - r.left) / r.width - 0.5
          const y = (e.clientY - r.top) / r.height - 0.5
          el.style.transform = `perspective(800px) rotateX(${(-y * 12).toFixed(2)}deg) rotateY(${(x * 12).toFixed(2)}deg) translateZ(10px)`
          el.style.setProperty('--mx', `${(x + 0.5) * 100}%`)
          el.style.setProperty('--my', `${(y + 0.5) * 100}%`)
        }
        const leave = () => { el.style.transform = '' }
        el.addEventListener('pointermove', move)
        el.addEventListener('pointerleave', leave)
        tilts.push(() => { el.removeEventListener('pointermove', move); el.removeEventListener('pointerleave', leave) })
      })
    }

    const ctx = gsap.context(() => {
      if (reduced) return
      gsap.utils.toArray('[data-reveal]').forEach((el) => {
        gsap.from(el, {
          y: 48,
          opacity: 0,
          duration: 1,
          ease: 'power3.out',
          scrollTrigger: { trigger: el, start: 'top 85%' },
        })
      })
      gsap.utils.toArray('[data-stagger]').forEach((wrap) => {
        gsap.from(wrap.children, {
          y: 40,
          opacity: 0,
          duration: 0.9,
          stagger: 0.12,
          ease: 'power3.out',
          scrollTrigger: { trigger: wrap, start: 'top 82%' },
        })
      })
      gsap.to('.hero__me', { yPercent: 8, scale: 1.08, ease: 'none', scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true } })
      gsap.to('.hero__title', { yPercent: -18, ease: 'none', scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true } })
      gsap.from('.hero__me', { opacity: 0, y: 80, duration: 1.4, ease: 'expo.out', delay: 0.4 })
      gsap.from('.hero__title span', { yPercent: 110, duration: 1.3, stagger: 0.12, ease: 'expo.out', delay: 0.2 })
      gsap.from('.hero__meta > *', { y: 20, opacity: 0, duration: 1, stagger: 0.1, delay: 0.8, ease: 'power3.out' })
    }, root)

    return () => {
      tilts.forEach((f) => f())
      ctx.revert()
      window.removeEventListener('scroll', onScroll)
      cancelAnimationFrame(raf)
      lenis?.destroy()
    }
  }, [])

  const go = (id) => (e) => {
    e.preventDefault()
    setMenuOpen(false)
    document.getElementById(id)?.scrollIntoView({ behavior: prefersReducedMotion() ? 'auto' : 'smooth' })
  }

  const heroMove = (e) => {
    if (prefersReducedMotion() || e.pointerType === 'touch') return
    const el = e.currentTarget
    const r = el.getBoundingClientRect()
    el.style.setProperty('--px', (((e.clientX - r.left) / r.width) * 2 - 1).toFixed(3))
    el.style.setProperty('--py', (((e.clientY - r.top) / r.height) * 2 - 1).toFixed(3))
  }
  const heroLeave = (e) => {
    e.currentTarget.style.setProperty('--px', 0)
    e.currentTarget.style.setProperty('--py', 0)
  }

  const [first, ...rest] = profile.name.split(' ')

  return (
    <div ref={root}>
      <a className="skip" href="#main">Skip to content</a>
      <Suspense fallback={<div className="scene" />}>
        <Scene lite={lite} />
      </Suspense>

      <header className="nav">
        <a className="nav__logo" href="#top" onClick={go('top')}>{first}<b>.</b></a>
        <button className="nav__toggle" aria-expanded={menuOpen} aria-controls="menu" onClick={() => setMenuOpen((v) => !v)}>
          {menuOpen ? 'Close' : 'Menu'}
        </button>
        <nav id="menu" className={menuOpen ? 'open' : ''} aria-label="Primary">
          {['about', 'work', 'experience', 'skills', 'contact'].map((id) => (
            <a key={id} href={`#${id}`} onClick={go(id)}>{id}</a>
          ))}
        </nav>
      </header>

      <main id="main">
        <section id="top" className="hero" onPointerMove={heroMove} onPointerLeave={heroLeave}>
          <p className="eyebrow hero__loc">{profile.location}</p>
          <h1 className="hero__title" aria-label={profile.name}>
            <em aria-hidden="true"><span>{first}</span></em>
            <em aria-hidden="true"><span>{rest.join(' ')}</span></em>
          </h1>
          <div className="hero__glow" aria-hidden="true" />
          <img className="hero__me" src={`${import.meta.env.BASE_URL}kishan.png`} alt={`Portrait of ${profile.name}`} width="373" height="741" fetchpriority="high" />
          <div className="hero__meta">
            <p>{profile.role} <span className="muted">@ {profile.company}</span></p>
            <p className="muted">{profile.tagline}</p>
            <a className="btn" href="#contact" onClick={go('contact')}>Get in touch</a>
          </div>
          <div className="hero__scroll" aria-hidden="true">Scroll</div>
        </section>

        <div className="marquee" aria-hidden="true">
          <div className="marquee__track">
            {[...marquee, ...marquee, ...marquee, ...marquee].map((m, i) => <span key={i}>{m} <i>✦</i></span>)}
          </div>
        </div>

        <Transform />

        <section id="about" className="panel panel--right">
          <div className="card" data-reveal>
            <h2>About</h2>
            {profile.about.map((p, i) => <p key={i}>{p}</p>)}
          </div>
        </section>

        <section id="experience" className="panel panel--left">
          <div className="card">
            <h2 data-reveal>Experience</h2>
            <ol className="timeline" data-stagger>
              {experience.map((x, i) => (
                <li key={i}>
                  <span className="muted">{x.period}{x.place ? ` · ${x.place}` : ''}</span>
                  <h3>{x.role} <span className="muted">· {x.company}</span></h3>
                </li>
              ))}
            </ol>
            <h3 className="sub" data-reveal>Education</h3>
            <ul className="plain" data-stagger>
              {education.map((e, i) => (
                <li key={i}>{e.degree} <span className="muted">· {e.school} · {e.period}</span></li>
              ))}
            </ul>
          </div>
        </section>

        <section id="work" className="wide">
          <h2 data-reveal>What I <em>build</em></h2>
          <div className="grid" data-stagger>
            {services.map((p, i) => (
              <article key={i} className="project" data-tilt>
                <span className="project__n">{String(i + 1).padStart(2, '0')}</span>
                <h3>{p.title}</h3>
                <p>{p.description}</p>
              </article>
            ))}
          </div>
        </section>

        <section id="skills" className="panel panel--center">
          <div className="card">
            <h2 data-reveal>Skills</h2>
            <ul className="chips" data-stagger>
              {skills.map((s, i) => <li key={i}>{s}</li>)}
            </ul>
            <h3 className="sub" data-reveal>Certifications</h3>
            <ul className="plain" data-stagger>
              {certifications.map((c, i) => <li key={i}>{c}</li>)}
            </ul>
          </div>
        </section>

        <section id="contact" className="contact">
          <p className="eyebrow" data-reveal>Let’s talk</p>
          <a className="contact__mail" href={`mailto:${profile.email}`} data-reveal>{profile.email}</a>
          <ul className="links" data-stagger>
            {profile.links.map((l) => (
              <li key={l.label}><a href={l.href} target="_blank" rel="noreferrer">{l.label} ↗</a></li>
            ))}
          </ul>
          <footer>© {new Date().getFullYear()} {profile.name}</footer>
        </section>
      </main>
    </div>
  )
}
