import { lazy, Suspense, useEffect, useRef, useState } from 'react'
import Lenis from 'lenis'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { profile, experience, services, skills, education, certifications, marquee, stats, whyHire, steps } from './content.js'
import { splitText, initCursor, initMagnetic, initSpotlight } from './fx.js'
import { scroll, prefersReducedMotion } from './scroll.js'

gsap.registerPlugin(ScrollTrigger)
const Scene = lazy(() => import('./components/Scene.jsx'))

const isLite = () =>
  typeof window !== 'undefined' &&
  (window.matchMedia('(max-width: 768px)').matches || (navigator.hardwareConcurrency || 8) <= 4)

const NAV = [
  ['about', 'About'],
  ['why', 'Why me'],
  ['services', 'Services'],
  ['experience', 'Experience'],
  ['engine', 'Toolkit'],
  ['contact', 'Contact'],
]

// short brand-style label for the work card, e.g. "Msquare Automation Solutions" → "Msquare"
const shortName = (name) => name.replace(/\.ai$/i, '').split(' ')[0]

export default function App() {
  const root = useRef(null)
  const [lite] = useState(isLite)
  const [menuOpen, setMenuOpen] = useState(false)
  const [openService, setOpenService] = useState(0)
  const [showLoader] = useState(() => !prefersReducedMotion())

  useEffect(() => {
    const reduced = prefersReducedMotion()
    const intro = reduced ? 0 : 1.7 // hero waits for the loader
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

    const bar = document.querySelector('.progress')
    const onScroll = () => {
      const max = document.documentElement.scrollHeight - window.innerHeight
      scroll.progress = max > 0 ? Math.min(1, Math.max(0, window.scrollY / max)) : 0
      if (bar) bar.style.transform = `scaleX(${scroll.progress})`
      // dark nav text while it sits over the white hero
      const hero = document.querySelector('.hero')
      document.querySelector('.nav')?.classList.toggle('on-light', !!hero && window.scrollY < hero.offsetHeight - 60)
    }
    window.addEventListener('scroll', onScroll, { passive: true })
    onScroll()

    const ctx = gsap.context(() => {
      // stat counters (also run under reduced motion, just instantly)
      gsap.utils.toArray('[data-count]').forEach((el) => {
        const end = Number(el.dataset.count)
        const obj = { v: reduced ? end : 0 }
        el.textContent = obj.v
        if (reduced) return
        gsap.to(obj, {
          v: end,
          duration: 1.6,
          ease: 'power2.out',
          snap: { v: 1 },
          scrollTrigger: { trigger: el, start: 'top 85%' },
          onUpdate: () => (el.textContent = obj.v),
        })
      })
      if (reduced) return

      // intro loader: count to 100, then lift the curtain
      if (document.querySelector('.loader')) {
        lenis?.stop()
        const n = { v: 0 }
        gsap
          .timeline()
          .to(n, { v: 100, duration: 1.1, ease: 'power2.inOut', onUpdate: () => (document.querySelector('.loader__n').textContent = Math.round(n.v)) })
          .to('.loader__name', { opacity: 0, duration: 0.25 }, '-=0.2')
          .to('.loader', { yPercent: -100, duration: 0.8, ease: 'power4.inOut', onComplete: () => { document.querySelector('.loader').style.display = 'none'; lenis?.start() } })
      }

      // big headings reveal letter by letter
      gsap.utils.toArray('[data-split]').forEach((el) => {
        gsap.from(splitText(el), {
          yPercent: 115,
          rotate: 6,
          opacity: 0,
          duration: 0.9,
          stagger: 0.025,
          ease: 'power4.out',
          scrollTrigger: { trigger: el, start: 'top 85%' },
        })
      })

      // process line draws as you scroll through it
      gsap.from('.steps__line i', { scaleX: 0, ease: 'none', scrollTrigger: { trigger: '.steps', start: 'top 75%', end: 'bottom 55%', scrub: true } })
      gsap.utils.toArray('.steps__item').forEach((el, i) => {
        gsap.from(el, { y: 50, opacity: 0, duration: 0.8, ease: 'power3.out', scrollTrigger: { trigger: '.steps', start: `top ${75 - i * 6}%` } })
      })

      gsap.utils.toArray('[data-reveal]').forEach((el) => {
        gsap.from(el, { y: 60, opacity: 0, duration: 1.1, ease: 'power3.out', scrollTrigger: { trigger: el, start: 'top 86%' } })
      })
      gsap.utils.toArray('[data-stagger]').forEach((wrap) => {
        gsap.from(wrap.children, {
          y: 40,
          opacity: 0,
          duration: 0.9,
          stagger: 0.08,
          ease: 'power3.out',
          scrollTrigger: { trigger: wrap, start: 'top 84%' },
        })
      })
      // work rows slide in from their side
      gsap.utils.toArray('.work__row').forEach((row, i) => {
        gsap.from(row.querySelector('.work__visual'), {
          x: i % 2 ? 120 : -120,
          rotateY: i % 2 ? -18 : 18,
          opacity: 0,
          duration: 1.2,
          ease: 'power3.out',
          scrollTrigger: { trigger: row, start: 'top 80%' },
        })
      })
      // hero: name rises, portrait lifts, then everything parallaxes out
      gsap.from('.hero__word span', { y: 160, opacity: 0, duration: 1.5, ease: 'expo.out', delay: intro + 0.05 })
      gsap.from('.hero__fig', { y: 120, opacity: 0, duration: 1.5, ease: 'expo.out', delay: intro + 0.25 })
      gsap.from('.hero__foot > *, .hero__bar', { y: 20, opacity: 0, duration: 1, stagger: 0.08, delay: intro + 0.8, ease: 'power3.out' })
      gsap.to('.hero__word span', { yPercent: -35, scale: 0.92, ease: 'none', scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true } })
      gsap.to('.hero__fig', { yPercent: 12, ease: 'none', scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true } })
      // giant footer name scrubs in
      gsap.from('.giant span', { yPercent: 100, ease: 'none', stagger: 0.04, scrollTrigger: { trigger: '.giant', start: 'top bottom', end: 'bottom bottom', scrub: true } })
    }, root)

    const offs = [initSpotlight(root.current)]
    if (!reduced) offs.push(initCursor(), initMagnetic(root.current))
    document.fonts?.ready.then(() => ScrollTrigger.refresh())

    return () => {
      offs.forEach((f) => f())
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

  const [first] = profile.name.split(' ')
  const img = `${import.meta.env.BASE_URL}kishan.png`
  const ticker = [...marquee, ...marquee]

  return (
    <div ref={root}>
      <a className="skip" href="#main">Skip to content</a>
      <div className="progress" aria-hidden="true" />
      {showLoader && (
        <div className="loader" aria-hidden="true">
          <span className="loader__name">{profile.name} — {profile.role}</span>
          <span className="loader__n">0</span>
        </div>
      )}
      <Suspense fallback={<div className="scene" />}>
        <Scene lite={lite} />
      </Suspense>

      <header className="nav">
        <a className="nav__logo" href="#top" onClick={go('top')}>
          <span className="nav__mark">KS</span><span>{first}<b>.</b></span>
        </a>
        <button className="nav__toggle" aria-expanded={menuOpen} aria-controls="menu" onClick={() => setMenuOpen((v) => !v)}>
          {menuOpen ? 'Close' : 'Menu'}
        </button>
        <nav id="menu" className={menuOpen ? 'open' : ''} aria-label="Primary">
          {NAV.map(([id, label]) => (
            <a key={id} href={`#${id}`} onClick={go(id)}>{label}</a>
          ))}
        </nav>
      </header>

      <main id="main">
        {/* ── Hero ───────────────────────────────────────── */}
        <section id="top" className="hero" onPointerMove={heroMove} onPointerLeave={heroLeave}>
          <div className="hero__halo" aria-hidden="true" />
          <h1 className="hero__word chrome" aria-label={`${profile.name}, ${profile.role}`}>
            <span aria-hidden="true">{first}</span>
          </h1>
          <div className="hero__fig">
            <img className="hero__me" src={img} alt={`Portrait of ${profile.name}`} width="367" height="732" fetchpriority="high" />
          </div>
          <div className="hero__foot">
            <div className="hero__role">
              <p><b>AI Automation</b> <i>Engineer</i></p>
              <span className="muted">@ {profile.company}</span>
            </div>
            <a className="round" data-magnetic href="#contact" onClick={go('contact')}>Contact <span aria-hidden="true">↗</span></a>
          </div>
          <div className="hero__bar" aria-hidden="true">
            <span>● Open to new roles & projects</span>
            <span>Scroll to explore ↓</span>
            <span>{profile.location}</span>
          </div>
        </section>

        {/* ── Intro ──────────────────────────────────────── */}
        <section id="about" className="intro">
          <div className="intro__head">
            <span className="eyebrow">01 — About me</span>
            <h2 className="chrome big" data-split>Intro</h2>
            <p className="intro__lead" data-reveal>
              I turn slow, manual business processes into <span className="lime">AI-powered systems that run themselves.</span>
            </p>
          </div>
          <div className="glass intro__card" data-spot data-stagger>
            <p>
              Hey, I'm <b>{first}</b> — an <b className="lime">{profile.role}</b> at {profile.company} with 3+ years turning
              manual business processes into intelligent, automated systems.
            </p>
            {profile.about.slice(1).map((p, i) => <p key={i}>{p}</p>)}
            <p>
              <b>Education:</b> {education[0].degree}, {education[0].school} ({education[0].period}).
            </p>
            <a className="link" href="#contact" onClick={go('contact')}>Work with me ↗</a>
          </div>
        </section>

        <div className="ticker" aria-hidden="true">
          <div className="ticker__track">
            {[...ticker, ...ticker].map((m, i) => <span key={i}>{m}<i>✦</i></span>)}
          </div>
        </div>

        {/* ── Why hire me ─────────────────────────────────── */}
        <section id="why" className="block">
          <div className="block__head split">
            <h2 className="big" data-split><span className="white">Why hire</span><br /><span className="chrome">Kishan?</span></h2>
            <p className="muted" data-reveal>What a team gets when I join: someone who connects AI to the systems you already run — and ships it.</p>
          </div>
          <div className="why" data-stagger>
            {whyHire.map((w, i) => (
              <article className="why__card glass" data-spot key={w.title}>
                <span className="why__n">{String(i + 1).padStart(2, '0')}</span>
                <h3>{w.title}</h3>
                <p>{w.text}</p>
                <span className="why__proof">✦ {w.proof}</span>
              </article>
            ))}
          </div>

          <div className="steps">
            <h3 className="steps__title eyebrow">How I work</h3>
            <div className="steps__line" aria-hidden="true"><i /></div>
            <ol className="steps__list">
              {steps.map((st, i) => (
                <li className="steps__item" key={st.step}>
                  <span className="steps__dot" aria-hidden="true">{i + 1}</span>
                  <h4>{st.step}</h4>
                  <p>{st.text}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>

        {/* ── Services accordion ─────────────────────────── */}
        <section id="services" className="block">
          <div className="block__head">
            <span className="eyebrow">What I can do</span>
            <h2 className="chrome big right" data-split>What I<br />can do</h2>
          </div>
          <ul className="acc">
            {services.map((s, i) => {
              const open = openService === i
              return (
                <li key={s.title} className={open ? 'is-open' : ''}>
                  <button aria-expanded={open} aria-controls={`svc-${i}`} onClick={() => setOpenService(open ? -1 : i)}>
                    <span className="acc__n">{String(i + 1).padStart(2, '0')}</span>
                    <span className="acc__t">{s.title}</span>
                    <span className="acc__i" aria-hidden="true">{open ? '−' : '+'}</span>
                  </button>
                  <div id={`svc-${i}`} className="acc__panel" role="region" hidden={!open}>
                    <p>{s.description}</p>
                    <ul className="tags">{s.tools.map((t) => <li key={t}>{t}</li>)}</ul>
                  </div>
                </li>
              )
            })}
          </ul>
        </section>

        {/* ── Experience as "selected work" rows ─────────── */}
        <section id="experience" className="block">
          <div className="block__head split">
            <h2 className="big" data-split><span className="white">Selected</span> <span className="chrome">Journey.</span></h2>
            <p className="muted" data-reveal>Where I've designed and shipped automations, agents and AI systems — from Kerala to Dubai.</p>
          </div>
          <div className="work">
            {experience.map((x, i) => (
              <article className="work__row" key={x.company + x.period}>
                <div className="work__visual glass" aria-hidden="true">
                  <span className="work__mono chrome">{shortName(x.company)}</span>
                  <svg className="flow" viewBox="0 0 300 80">
                    <path d="M30 40 C 90 0, 120 80, 150 40 S 230 0, 270 40" />
                    <circle cx="30" cy="40" r="7" /><circle cx="150" cy="40" r="7" /><circle cx="270" cy="40" r="7" />
                  </svg>
                  <span className="work__period">{x.period}</span>
                </div>
                <div className="work__text">
                  <span className="eyebrow">{String(i + 1).padStart(2, '0')} — {x.place || 'Community'}</span>
                  <h3>{x.company}</h3>
                  <p className="work__role">{x.role}</p>
                  {x.period.includes('Present') && <span className="pill">Current role ●</span>}
                </div>
              </article>
            ))}
          </div>
        </section>

        {/* ── Stats + toolkit ────────────────────────────── */}
        <section id="engine" className="block">
          <div className="block__head split">
            <h2 className="big" data-split><span className="white">Inside the</span><br /><span className="chrome">AI engine.</span></h2>
            <p className="muted" data-reveal>The numbers and the stack behind the workflows, agents and voice assistants I build.</p>
          </div>
          <div className="stats" data-stagger>
            {stats.map((s) => (
              <div className="stat glass" data-spot key={s.label}>
                <b><span data-count={s.value}>{s.value}</span>{s.suffix}</b>
                <span>{s.label}</span>
              </div>
            ))}
          </div>
          <div className="toolkit">
            <div className="glass">
              <h3>Toolkit</h3>
              <ul className="tags" data-stagger>{skills.map((s) => <li key={s}>{s}</li>)}</ul>
            </div>
            <div className="glass">
              <h3>Certifications</h3>
              <ul className="certs" data-stagger>{certifications.map((c) => <li key={c}>{c}</li>)}</ul>
            </div>
          </div>
        </section>

        {/* ── Contact ────────────────────────────────────── */}
        <section id="contact" className="contact">
          <h2 className="big chrome" data-split>Get in touch.</h2>
          <p className="muted" data-reveal>Have a process that should run itself? Let's automate it.</p>
          <a className="mail" href={`mailto:${profile.email}`} data-reveal>{profile.email}</a>
          <div className="contact__row" data-stagger>
            <a className="btn" data-magnetic href={`mailto:${profile.email}?subject=Let's%20build%20something`}>Send a message ↗</a>
            {profile.links.map((l) => (
              <a key={l.label} className="round" data-magnetic href={l.href} target="_blank" rel="noreferrer">{l.label} ↗</a>
            ))}
          </div>
        </section>

        <footer className="foot">
          <div className="foot__row">
            <span>© {new Date().getFullYear()} {profile.name}</span>
            <span>{profile.role} · {profile.location}</span>
            <a href="#top" onClick={go('top')}>Back to top ↑</a>
          </div>
          <div className="giant chrome" aria-hidden="true">
            {'KISHAN'.split('').map((c, i) => <span key={i}>{c}</span>)}
          </div>
        </footer>
      </main>
    </div>
  )
}
