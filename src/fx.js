// Small DOM effects used by App: split-text headings, custom cursor, magnetic buttons, spotlight cards.

// Wrap every character of an element's text in spans (keeping nested elements),
// so headings can be revealed letter by letter. Screen readers get the plain text.
export function splitText(el) {
  if (el.dataset.splitDone) return el.querySelectorAll('.ch')
  if (!el.getAttribute('aria-label')) el.setAttribute('aria-label', el.textContent.replace(/\s+/g, ' ').trim())
  const walk = (node) => {
    ;[...node.childNodes].forEach((n) => {
      if (n.nodeType === 3) {
        const frag = document.createDocumentFragment()
        n.textContent.split(/(\s+)/).forEach((part) => {
          if (!part) return
          if (/^\s+$/.test(part)) return frag.append(document.createTextNode(' '))
          const w = document.createElement('span')
          w.className = 'w'
          w.setAttribute('aria-hidden', 'true')
          for (const c of part) {
            const s = document.createElement('span')
            s.className = 'ch'
            s.textContent = c
            w.append(s)
          }
          frag.append(w)
        })
        n.replaceWith(frag)
      } else if (n.nodeType === 1 && n.tagName !== 'BR') {
        walk(n)
      }
    })
  }
  walk(el)
  el.dataset.splitDone = '1'
  return el.querySelectorAll('.ch')
}

// Lime ring that follows the pointer and grows over links/buttons. Desktop only.
export function initCursor() {
  if (!window.matchMedia('(hover: hover) and (pointer: fine)').matches) return () => {}
  const dot = document.createElement('div')
  dot.className = 'cursor'
  dot.innerHTML = '<span class="cursor__lbl">Open<br />case</span>'
  document.body.append(dot)
  let x = innerWidth / 2
  let y = innerHeight / 2
  let cx = x
  let cy = y
  let raf
  const move = (e) => {
    x = e.clientX
    y = e.clientY
    const hot = e.target.closest('a, button, [data-magnetic]')
    dot.classList.toggle('is-hot', !!hot)
  }
  const tick = () => {
    cx += (x - cx) * 0.2
    cy += (y - cy) * 0.2
    dot.style.transform = `translate3d(${cx}px, ${cy}px, 0)`
    const mode = document.body.dataset.cursor
    dot.classList.toggle('is-open', mode === 'open')
    dot.classList.toggle('is-spine', mode === 'spine')
    raf = requestAnimationFrame(tick)
  }
  const leave = () => dot.classList.add('is-gone')
  const enter = () => dot.classList.remove('is-gone')
  window.addEventListener('pointermove', move)
  document.addEventListener('pointerleave', leave)
  document.addEventListener('pointerenter', enter)
  tick()
  return () => {
    cancelAnimationFrame(raf)
    window.removeEventListener('pointermove', move)
    document.removeEventListener('pointerleave', leave)
    document.removeEventListener('pointerenter', enter)
    dot.remove()
  }
}

// Buttons drift toward the pointer. Uses the CSS `translate` property so it never
// fights GSAP, which animates `transform`.
export function initMagnetic(root) {
  if (!window.matchMedia('(hover: hover) and (pointer: fine)').matches) return () => {}
  const offs = []
  root.querySelectorAll('[data-magnetic]').forEach((el) => {
    const move = (e) => {
      const r = el.getBoundingClientRect()
      const dx = e.clientX - (r.left + r.width / 2)
      const dy = e.clientY - (r.top + r.height / 2)
      el.style.translate = `${dx * 0.3}px ${dy * 0.4}px`
    }
    const leave = () => (el.style.translate = '0 0')
    el.addEventListener('pointermove', move)
    el.addEventListener('pointerleave', leave)
    offs.push(() => {
      el.removeEventListener('pointermove', move)
      el.removeEventListener('pointerleave', leave)
    })
  })
  return () => offs.forEach((f) => f())
}

// Cards light up where the pointer is (reads --mx/--my in CSS).
export function initSpotlight(root) {
  const move = (e) => {
    const card = e.target.closest('[data-spot]')
    if (!card) return
    const r = card.getBoundingClientRect()
    card.style.setProperty('--mx', `${e.clientX - r.left}px`)
    card.style.setProperty('--my', `${e.clientY - r.top}px`)
  }
  root.addEventListener('pointermove', move)
  return () => root.removeEventListener('pointermove', move)
}

// 3D tilt toward the pointer. Uses the CSS `rotate` property (axis + angle),
// so it composes with GSAP's `transform` instead of overwriting it.
export function initTilt(root) {
  if (!window.matchMedia('(hover: hover) and (pointer: fine)').matches) return () => {}
  let current = null
  const move = (e) => {
    const el = e.target.closest('[data-tilt]')
    if (current && current !== el) current.style.rotate = 'none'
    current = el
    if (!el) return
    const r = el.getBoundingClientRect()
    const nx = (e.clientX - r.left) / r.width - 0.5
    const ny = (e.clientY - r.top) / r.height - 0.5
    const mag = Math.hypot(nx, ny)
    if (mag < 0.01) return
    el.style.rotate = `${(-ny / mag).toFixed(3)} ${(nx / mag).toFixed(3)} 0 ${(mag * 9).toFixed(2)}deg`
  }
  const leave = () => {
    if (current) current.style.rotate = 'none'
    current = null
  }
  root.addEventListener('pointermove', move)
  root.addEventListener('pointerleave', leave)
  return () => {
    root.removeEventListener('pointermove', move)
    root.removeEventListener('pointerleave', leave)
  }
}
