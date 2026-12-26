import { lazy, Suspense, useEffect, useRef, useState } from 'react'
import Lenis from 'lenis'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { profile, experience, marquee, stats, architectures, expertise, approach, whyHire, certifications, education } from './content.js'
import { scroll, prefersReducedMotion } from './scroll.js'
import { splitText, initCursor, initMagnetic, initSpotlight, initTilt } from './fx.js'
import Archive from './components/Archive.jsx'
import Demos from './components/Demos.jsx'
import Flow from './components/Flow.jsx'
import { CompanyStory, ProcessRace, Savings } from './components/Automate.jsx'
import Icon, { WHY_ICONS, STACK_ICONS } from './components/Icon.jsx'

gsap.registerPlugin(ScrollTrigger)
const Scene = lazy(() => import('./components/Scene.jsx'))

const isLite = () =>
  typeof window !== 'undefined' &&
  (window.matchMedia('(max-width: 768px)').matches || (navigator.hardwareConcurrency || 8) <= 4)

const NAV = [
  ['about', 'About'],
  ['automate', 'Automate'],
  ['experience', 'Experience'],
  ['projects', 'Projects'],
  ['demos', 'AI demos'],
  ['stack', 'Stack'],
  ['why', 'Why me'],
  ['contact', 'Contact'],
]

const pad = (n) => String(n).padStart(2, '0')

export default function App() {
  const root = useRef(null)
  const [lite] = useState(isLite)
  const [menuOpen, setMenuOpen] = useState(false)
  const [arch, setArch] = useState(0)
  const [openJob, setOpenJob] = useState(0)
  const [showLoader] = useState(() => !prefersReducedMotion())

  useEffect(() => {
    const reduced = prefersReducedMotion()
    const intro = reduced ? 0 : 1.7 // hero waits for the loader
    let lenis
    let raf
    if (!reduced) {
      lenis = new Lenis({ lerp: 0.085, smoothWheel: true })
      scroll.lenis = lenis
      lenis.on('scroll', (e) => {
        ScrollTrigger.update()
        scroll.velocity = Math.abs(e.velocity)
      })
      const ticker = document.querySelector('.ticker')
      let skew = 0
      const tick = (t) => {
        lenis.raf(t)
        // the tool strip leans with scroll speed
        skew += (Math.max(-12, Math.min(12, lenis.velocity * 0.35)) - skew) * 0.12
        if (ticker) ticker.style.transform = `skewY(${(-skew * 0.25).toFixed(2)}deg) skewX(${(-skew).toFixed(2)}deg)`
        raf = requestAnimationFrame(tick)
      }
      raf = requestAnimationFrame(tick)
    }

    const bar = document.querySelector('.progress')
    const nav = document.querySelector('.nav')
    const hero = document.querySelector('.hero')
    const onScroll = () => {
      const max = document.documentElement.scrollHeight - window.innerHeight
      scroll.progress = max > 0 ? Math.min(1, Math.max(0, window.scrollY / max)) : 0
      if (bar) bar.style.transform = `scaleX(${scroll.progress})`
      const ar = document.querySelector('.archive')?.getBoundingClientRect()
      nav?.classList.toggle('on-light', (!!hero && window.scrollY < hero.offsetHeight - 60) || (!!ar && ar.top < 40 && ar.bottom > 40))
    }
    window.addEventListener('scroll', onScroll, { passive: true })
    onScroll()

    const ctx = gsap.context(() => {
      // stat counters (instant under reduced motion)
      gsap.utils.toArray('[data-count]').forEach((el) => {
        const end = Number(el.dataset.count)
        const fmt = (v) => Math.round(v).toLocaleString('en-US')
        if (reduced) return void (el.textContent = fmt(end))
        const obj = { v: 0 }
        el.textContent = '0'
        gsap.to(obj, { v: end, duration: 1.8, ease: 'power2.out', scrollTrigger: { trigger: el, start: 'top 88%' }, onUpdate: () => (el.textContent = fmt(obj.v)) })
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
          .to('.loader', {
            yPercent: -100,
            duration: 0.8,
            ease: 'power4.inOut',
            onComplete: () => {
              document.querySelector('.loader').style.display = 'none'
              lenis?.start()
            },
          })
      }

      gsap.utils.toArray('[data-reveal]').forEach((el) => {
        gsap.from(el, { y: 60, opacity: 0, duration: 1.1, ease: 'power3.out', scrollTrigger: { trigger: el, start: 'top 88%' } })
      })
      gsap.utils.toArray('[data-stagger]').forEach((wrap) => {
        gsap.from(wrap.children, { y: 50, opacity: 0, duration: 0.9, stagger: 0.07, ease: 'power3.out', scrollTrigger: { trigger: wrap, start: 'top 86%' } })
      })
      // career rows slide in from alternating sides
      gsap.utils.toArray('.job').forEach((row, i) => {
        gsap.from(row, { x: i % 2 ? 80 : -80, opacity: 0, duration: 1.1, ease: 'power3.out', scrollTrigger: { trigger: row, start: 'top 88%' } })
      })
      // hero
      gsap.from('.hero__word span', { y: 160, opacity: 0, duration: 1.5, ease: 'expo.out', delay: intro + 0.05 })
      gsap.from('.hero__fig', { y: 120, opacity: 0, duration: 1.5, ease: 'expo.out', delay: intro + 0.25 })
      gsap.from('.hero__foot > *, .hero__bar', { y: 20, opacity: 0, duration: 1, stagger: 0.08, delay: intro + 0.8, ease: 'power3.out' })
      gsap.to('.hero__word span', { yPercent: -35, scale: 0.92, ease: 'none', scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true } })
      gsap.to('.hero__fig', { yPercent: 12, ease: 'none', scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true } })
      // line icons draw themselves in
      gsap.utils.toArray('.icon').forEach((ic) => {
        gsap.fromTo(ic.querySelectorAll('path'), { strokeDashoffset: 1 }, { strokeDashoffset: 0, duration: 1.4, stagger: 0.12, ease: 'power2.inOut', scrollTrigger: { trigger: ic, start: 'top 90%' } })
      })
      // giant footer name
      gsap.from('.giant span', { yPercent: 100, ease: 'none', stagger: 0.04, scrollTrigger: { trigger: '.giant', start: 'top bottom', end: 'bottom bottom', scrub: true } })
    }, root)

    // Split headings into letters only once the web fonts have loaded; splitting earlier
    // leaves Chrome painting stale glyphs from the fallback font.
    let alive = true
    const fontsReady = document.fonts ? document.fonts.ready : Promise.resolve()
    fontsReady.then(() => {
      if (!alive || reduced) return
      ctx.add(() => {
        // chrome headings rise out of a clip mask as one piece (per-letter gradient text mis-paints in Chrome)
        gsap.utils.toArray('[data-split]:not(.quote)').forEach((el) => {
          gsap.fromTo(el, { clipPath: 'inset(0% 0% 100% 0%)', y: 70 }, { clipPath: 'inset(-10% -10% -15% -10%)', y: 0, duration: 1.1, ease: 'power4.out', scrollTrigger: { trigger: el, start: 'top 88%' } })
        })
        // philosophy quote lights up letter by letter as you scroll
        const quote = document.querySelector('.quote')
        if (quote) {
          gsap.fromTo(splitText(quote), { opacity: 0.15 }, { opacity: 1, stagger: 0.02, ease: 'none', scrollTrigger: { trigger: quote, start: 'top 85%', end: 'bottom 45%', scrub: true } })
        }
      })
      ScrollTrigger.refresh()
    })

    const offs = [initSpotlight(root.current)]
    if (!reduced) offs.push(initCursor(), initMagnetic(root.current), initTilt(root.current))

    return () => {
      alive = false
      offs.forEach((f) => f())
      ctx.revert()
      window.removeEventListener('scroll', onScroll)
      cancelAnimationFrame(raf)
      lenis?.destroy()
      scroll.lenis = null
    }
  }, [])

  const go = (id) => (e) => {
    e.preventDefault()
    setMenuOpen(false)
    const el = document.getElementById(id)
    if (!el) return
    if (scroll.lenis) scroll.lenis.scrollTo(el, { offset: -20 })
    else el.scrollIntoView()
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
  const ticker = [...marquee, ...marquee]

  return (
    <div ref={root}>
      <a className="skip" href="#main">Skip to content</a>
      <div className="progress" aria-hidden="true" />
      {showLoader && (
        <div className="loader" aria-hidden="true">
          <span className="loader__name">{profile.name} — {profile.titles.join(' · ')}</span>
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
          {NAV.map(([id, label]) => <a key={id} href={`#${id}`} onClick={go(id)}>{label}</a>)}
        </nav>
      </header>

      <main id="main">
        {/* 1 ── Hero ─────────────────────────────────────── */}
        <section id="top" className="hero" onPointerMove={heroMove} onPointerLeave={heroLeave}>
          <div className="hero__halo" aria-hidden="true" />
          <div className="hero__fig">
            <img className="hero__me" src={`${import.meta.env.BASE_URL}kishan.webp`} alt={`Portrait of ${profile.name}`} width="1200" height="1568" fetchpriority="high" />
          </div>
          <h1 className="hero__word chrome" aria-label={`${profile.name} — ${profile.titles.join(', ')}`}>
            <span aria-hidden="true">{first}</span>
          </h1>
          <div className="hero__foot">
            <div className="hero__role">
              <p><b>Forward Deployed</b> <i>AI Engineer</i></p>
              <span className="muted">AI automation · Agentic AI · Voice AI</span>
            </div>
            <a className="round" data-magnetic href="#contact" onClick={go('contact')}>Hire me <span aria-hidden="true">↗</span></a>
          </div>
          <div className="hero__bar" aria-hidden="true">
            <span>● Open to new roles & projects</span>
            <span>Scroll to explore ↓</span>
            <span>{profile.location}</span>
          </div>
        </section>

        {/* 2 ── Intro ────────────────────────────────────── */}
        <section id="about" className="intro">
          <div className="intro__head">
            <span className="eyebrow">01 — Who I am</span>
            <h2 className="chrome big" data-split>Intro</h2>
            <p className="intro__lead" data-reveal>
              I engineer <span className="lime">AI systems that run business operations</span> — agents, voice AI and automation at scale.
            </p>
          </div>
          <div className="glass intro__card" data-spot data-stagger>
            {profile.intro.map((p, i) => <p key={i}>{p}</p>)}
            <a className="link" href="#projects" onClick={go('projects')}>See my work ↗</a>
          </div>
        </section>

        <div className="ticker" aria-hidden="true">
          <div className="ticker__track">{[...ticker, ...ticker].map((m, i) => <span key={i}>{m}<i>✦</i></span>)}</div>
        </div>

        <section className="block block--tight" aria-label="Highlights">
          <div className="stats" data-stagger>
            {stats.map((s) => (
              <div className="stat glass" data-spot key={s.label}>
                <b><span data-count={s.value}>{s.value}</span>{s.suffix}</b>
                <span>{s.label}</span>
              </div>
            ))}
          </div>
          <blockquote className="quote" data-split>“{profile.philosophy}”</blockquote>
        </section>

        {/* Your company, automated: 3D story + graphs */}
        <section id="automate">
          <div className="block block--head">
            <div className="block__head split">
              <h2 className="big" data-split><span className="white">Your company,</span><br /><span className="chrome">automated.</span></h2>
              <p className="muted" data-reveal>Hire me and this is what changes. Scroll through a company before, during and after I join it.</p>
            </div>
          </div>
          <CompanyStory lite={lite} />
          <div className="block panels">
            <ProcessRace />
            <Savings />
            <div className="panels__cta">
              <p>Which process would you hand over first?</p>
              <a className="btn" data-magnetic href="#contact" onClick={go('contact')}>Tell me about it ↗</a>
            </div>
          </div>
        </section>

        {/* 3 ── Experience ───────────────────────────────── */}
        <section id="experience" className="block">
          <div className="block__head split">
            <h2 className="big" data-split><span className="white">Career</span><br /><span className="chrome">Journey.</span></h2>
            <p className="muted" data-reveal>From client automation projects in Kerala to AI recruitment systems and voice agents in Dubai.</p>
          </div>
          <ol className="jobs">
            {experience.map((x, i) => {
              const open = openJob === i
              return (
                <li key={x.company} className={`job glass ${open ? 'is-open' : ''}`} data-spot>
                  <button className="job__head" aria-expanded={open} aria-controls={`job-${i}`} onClick={() => setOpenJob(open ? -1 : i)}>
                    <span className="job__n">{pad(i + 1)}</span>
                    <span className="job__main">
                      <span className="job__company">{x.company}</span>
                      <span className="job__role">{x.role}</span>
                    </span>
                    <span className="job__meta">
                      <span>{x.period}</span>
                      <span className="muted">{x.place}</span>
                    </span>
                    <span className="job__i" aria-hidden="true">{open ? '−' : '+'}</span>
                  </button>
                  <div id={`job-${i}`} className="job__body" hidden={!open}>
                    <p>{x.summary}</p>
                    <ul>{x.points.map((pt) => <li key={pt}>{pt}</li>)}</ul>
                  </div>
                </li>
              )
            })}
          </ol>
        </section>

        {/* 4 ── Projects ─────────────────────────────────── */}
        <section id="projects" className="block">
          <div className="block__head split">
            <h2 className="big" data-split><span className="white">Featured</span><br /><span className="chrome">Work.</span></h2>
            <p className="muted" data-reveal>Seven major projects, shelved like an archive. Drag or use the arrows, then click the cover to open the full case study.</p>
          </div>
        </section>
        <Archive />

        {/* 5 ── AI demos ─────────────────────────────────── */}
        <section id="demos" className="block">
          <div className="block__head split">
            <h2 className="big" data-split><span className="white">AI agents</span><br /><span className="chrome">& voice AI.</span></h2>
            <p className="muted" data-reveal>How Sara runs a screening call and how an agent works through a task with tools and a human checkpoint.</p>
          </div>
          <Demos />
        </section>

        {/* 6 ── Architecture ─────────────────────────────── */}
        <section id="architecture" className="block">
          <div className="block__head split">
            <h2 className="big" data-split><span className="white">Under</span><br /><span className="chrome">the hood.</span></h2>
            <p className="muted" data-reveal>Production automation is more than one successful run. Every system is designed for reliability: retries, fallbacks and human approval.</p>
          </div>
          <div className="tabs" role="tablist" aria-label="Architecture examples">
            {architectures.map((a, i) => (
              <button key={a.title} role="tab" aria-selected={arch === i} className={arch === i ? 'is-on' : ''} onClick={() => setArch(i)}>
                {a.title.split(' — ')[0]}
              </button>
            ))}
          </div>
          <div className="arch glass" role="tabpanel">
            <Flow key={arch} flow={architectures[arch]} />
          </div>
        </section>

        {/* 7 ── Stack ────────────────────────────────────── */}
        <section id="stack" className="block">
          <div className="block__head split">
            <h2 className="big" data-split><span className="white">The</span><br /><span className="chrome">stack.</span></h2>
            <p className="muted" data-reveal>The models, platforms and code I use to connect a business end to end.</p>
          </div>
          <div className="stack" data-stagger>
            {expertise.map((g, i) => (
              <div className="stack__group glass" data-spot key={g.area}>
                <span className="why__top"><Icon name={STACK_ICONS[i]} /><span className="stack__n">{pad(i + 1)}</span></span>
                <h3>{g.area}</h3>
                <ul className="tags">{g.items.map((t) => <li key={t}>{t}</li>)}</ul>
              </div>
            ))}
          </div>

          {/* 8 ── Credentials ─────────────────────────────── */}
          <div className="creds" data-stagger>
            {certifications.map((c) => (
              <div className="cred glass" data-spot key={c.name}>
                <span className="eyebrow">Certification</span>
                <h3>{c.name}</h3>
                <p className="muted">{c.note}</p>
              </div>
            ))}
            <div className="cred glass" data-spot>
              <span className="eyebrow">Education</span>
              <h3>{education.degree}</h3>
              <p className="muted">{education.school} · Graduated {education.year}</p>
            </div>
          </div>
        </section>

        {/* 9 ── Approach ─────────────────────────────────── */}
        <section id="approach" className="block">
          <div className="block__head split">
            <h2 className="big" data-split><span className="white">How I</span><br /><span className="chrome">solve it.</span></h2>
            <p className="muted" data-reveal>I don’t treat automation as connecting one app to another. I treat it as an engineering problem.</p>
          </div>
          <div className="steps">
            <ol className="steps__list">
              {approach.map((st, i) => (
                <li className="steps__item" key={st} data-reveal>
                  <span className="steps__dot">{pad(i + 1)}</span>
                  <p>{st}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>

        {/* 10 ── Why hire me ─────────────────────────────── */}
        <section id="why" className="block">
          <div className="block__head split">
            <h2 className="big" data-split><span className="white">Why hire</span><br /><span className="chrome">Kishan?</span></h2>
            <p className="muted" data-reveal>Eight reasons teams bring me in to design, build and run their AI systems.</p>
          </div>
          <div className="why" data-stagger>
            {whyHire.map((w, i) => (
              <article className="why__card glass" data-spot key={w.title}>
                <span className="why__top"><Icon name={WHY_ICONS[i]} /><span className="why__n">{pad(i + 1)}</span></span>
                <h3>{w.title}</h3>
                <p>{w.text}</p>
              </article>
            ))}
          </div>
        </section>

        {/* 11 ── Contact ─────────────────────────────────── */}
        <section id="contact" className="contact">
          <p className="statement" data-reveal>{profile.statement}</p>
          <h2 className="big chrome" data-split>Let’s build it.</h2>
          <a className="mail" href={`mailto:${profile.email}`} data-reveal>{profile.email}</a>
          <div className="contact__row" data-stagger>
            <a className="btn" data-magnetic href={`mailto:${profile.email}?subject=Let's%20talk%20about%20AI%20automation`}>Send a message ↗</a>
            {profile.links.map((l) => <a key={l.label} className="round" data-magnetic href={l.href} target="_blank" rel="noreferrer">{l.label} ↗</a>)}
          </div>
        </section>

        <footer className="foot">
          <div className="foot__row">
            <span>© {new Date().getFullYear()} {profile.name}</span>
            <span>{profile.titles.join(' · ')}</span>
            <a href="#top" onClick={go('top')}>Back to top ↑</a>
          </div>
          <div className="giant chrome" aria-hidden="true">{'KISHAN'.split('').map((c, i) => <span key={i}>{c}</span>)}</div>
        </footer>
      </main>
    </div>
  )
}
