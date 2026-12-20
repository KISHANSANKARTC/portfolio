import { useEffect, useRef } from 'react'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { prefersReducedMotion } from '../scroll.js'

gsap.registerPlugin(ScrollTrigger)

const GLYPHS = '01AI{}<>/=+*#n8nLLM'
const CELL = 6
const LIME = '212,255,26'

// Scroll-driven "human → AI" portrait: a scan beam sweeps down the photo and
// rebuilds the person as a glowing matrix of code glyphs.
export default function Transform() {
  const section = useRef(null)
  const canvas = useRef(null)
  const humanRef = useRef(null)
  const aiRef = useRef(null)

  useEffect(() => {
    const cv = canvas.current
    const ctx = cv.getContext('2d')
    const img = new Image()
    let cells = []
    let W = 0
    let H = 0
    let progress = 0
    let ready = false
    let trigger

    const setup = () => {
      const h = Math.min(window.innerHeight * 0.84, 840)
      const w = h * (img.naturalWidth / img.naturalHeight)
      const dpr = Math.min(window.devicePixelRatio || 1, 2)
      W = Math.round(w)
      H = Math.round(h)
      cv.width = W * dpr
      cv.height = H * dpr
      cv.style.width = `${W}px`
      cv.style.height = `${H}px`
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)

      // sample the portrait into a grid of cells (alpha + luminance)
      const off = document.createElement('canvas')
      off.width = W
      off.height = H
      const o = off.getContext('2d', { willReadFrequently: true })
      o.drawImage(img, 0, 0, W, H)
      const d = o.getImageData(0, 0, W, H).data
      cells = []
      for (let y = 0; y < H; y += CELL) {
        for (let x = 0; x < W; x += CELL) {
          const i = ((y + (CELL >> 1)) * W + x + (CELL >> 1)) * 4
          if (d[i + 3] < 140) continue
          const lum = (d[i] * 0.3 + d[i + 1] * 0.59 + d[i + 2] * 0.11) / 255
          cells.push({ x, y, lum, g: GLYPHS[(x * 7 + y * 13) % GLYPHS.length] })
        }
      }
      ready = true
      draw(progress)
    }

    const draw = (p) => {
      if (!ready) return
      ctx.clearRect(0, 0, W, H)
      const scanY = p * (H + 40) - 20

      // 1) the real photo, fading out above the scan line
      ctx.save()
      ctx.beginPath()
      ctx.rect(0, Math.max(scanY, 0), W, H)
      ctx.clip()
      ctx.drawImage(img, 0, 0, W, H)
      ctx.restore()
      ctx.save()
      ctx.globalAlpha = Math.max(0, 0.12)
      ctx.beginPath()
      ctx.rect(0, 0, W, Math.max(scanY, 0))
      ctx.clip()
      ctx.drawImage(img, 0, 0, W, H)
      ctx.restore()

      // 2) the AI version above the scan line
      ctx.font = `700 ${CELL + 2}px "Space Grotesk", monospace`
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'
      for (const c of cells) {
        if (c.y > scanY) continue
        const age = Math.min(1, (scanY - c.y) / 90)
        // brightness from the photo, boosted so dark shirt areas still read
        const a = (0.16 + Math.min(1, Math.pow(c.lum * 1.5, 0.9)) * 0.84) * age
        ctx.fillStyle = `rgba(${LIME},${(0.07 * age).toFixed(3)})`
        ctx.fillRect(c.x, c.y, CELL, CELL)
        ctx.fillStyle = `rgba(${LIME},${a.toFixed(3)})`
        ctx.fillText(c.g, c.x + CELL / 2, c.y + CELL / 2)
      }

      // 3) the scan beam
      if (p > 0.001 && p < 0.999) {
        const g = ctx.createLinearGradient(0, scanY - 26, 0, scanY + 6)
        g.addColorStop(0, `rgba(${LIME},0)`)
        g.addColorStop(1, `rgba(${LIME},0.45)`)
        ctx.fillStyle = g
        ctx.fillRect(0, scanY - 26, W, 32)
        ctx.fillStyle = `rgba(${LIME},1)`
        ctx.shadowColor = `rgba(${LIME},1)`
        ctx.shadowBlur = 18
        ctx.fillRect(0, scanY, W, 2)
        ctx.shadowBlur = 0
      }

      // label crossfade
      if (humanRef.current && aiRef.current) {
        const t = Math.min(1, Math.max(0, (p - 0.35) / 0.3))
        humanRef.current.style.opacity = 1 - t
        aiRef.current.style.opacity = t
      }
    }

    img.onload = setup
    img.src = `${import.meta.env.BASE_URL}kishan.png`
    const onResize = () => img.complete && setup()
    window.addEventListener('resize', onResize)

    if (prefersReducedMotion()) {
      progress = 1
    } else {
      trigger = ScrollTrigger.create({
        trigger: section.current,
        start: 'top top',
        end: '+=170%',
        pin: true,
        scrub: 0.6,
        onUpdate: (self) => {
          progress = self.progress
          draw(progress)
        },
      })
    }
    return () => {
      window.removeEventListener('resize', onResize)
      trigger?.kill()
    }
  }, [])

  return (
    <section ref={section} id="transform" className="morph" aria-label="Human to AI transformation">
      <div className="morph__words" aria-hidden="true">
        <span ref={humanRef} className="morph__word morph__word--human">Human</span>
        <span ref={aiRef} className="morph__word morph__word--ai">AI</span>
      </div>
      <canvas ref={canvas} className="morph__canvas" role="img" aria-label="Portrait of Kishan Sankar turning into an AI made of code" />
      <p className="morph__cap eyebrow">Scroll · human → AI automation engineer</p>
    </section>
  )
}
