import { useEffect, useId, useMemo, useRef, useState } from 'react'
import { prefersReducedMotion } from '../scroll.js'

// Where everything sits. `wide` is a 1000-unit canvas, `tall` a 360-unit one for phones.
// Edges name a side of each box and how far along it: 't.38' is 38% along the top.
const X = [10, 273, 537, 800]
const wide = { w: 190, h: 104, vb: '0 0 1000 312', at: (c, r) => [X[c], 8 + r * 192] }
const tall = { w: 160, h: 100, vb: '0 0 360 548', at: (c, r) => [c ? 199 : 1, 4 + r * 146] }
const LAYOUT = {
  agent: {
    wide: {
      ...wide,
      paper: [0, 0, 190],
      spot: { trig: [0, 1], llm: [1, 1], out: [2, 1], human: [3, 1], tools: [1, 0], err: [2, 0], act: [3, 0] },
      edges: { 'trig>llm': 'r l', 'llm>tools': 't.3 b.3', 'tools>llm': 'b.55 t.55', 'tools>err': 'r l', 'err>llm': 'b.4 t.86', 'llm>out': 'r l', 'out>human': 'r l', 'human>act': 't b' },
    },
    tall: {
      ...tall,
      paper: [1, 0, 160],
      spot: { trig: [0, 0], llm: [0, 1], tools: [1, 1], err: [1, 2], out: [0, 2], human: [0, 3], act: [1, 3] },
      edges: { 'trig>llm': 'b t', 'llm>tools': 'r.32 l.32', 'tools>llm': 'l.68 r.68', 'tools>err': 'b.6 t.6', 'err>llm': 't.14 b.84', 'llm>out': 'b.35 t.35', 'out>human': 'b t', 'human>act': 'r l' },
    },
  },
  workflow: {
    wide: {
      ...wide,
      paper: [0, 1, 453],
      spot: { ev: [0, 0], hook: [1, 0], route: [2, 0], doc: [3, 0], mon: [2, 1], sync: [3, 1] },
      edges: { 'ev>hook': 'r l', 'hook>route': 'r l', 'route>mon': 'b.35 t.35', 'mon>route': 't.65 b.65', 'route>doc': 'r l', 'doc>sync': 'b t' },
    },
    tall: {
      ...tall,
      paper: [1, 0, 160],
      spot: { ev: [0, 0], hook: [0, 1], route: [0, 2], mon: [1, 2], doc: [0, 3], sync: [1, 3] },
      edges: { 'ev>hook': 'b t', 'hook>route': 'b t', 'route>mon': 'r.32 l.32', 'mon>route': 'l.68 r.68', 'route>doc': 'b t', 'doc>sync': 'r l' },
    },
  },
}
const OUT = { t: [0, -1], b: [0, 1], l: [-1, 0], r: [1, 0] }

function port(L, id, spec) {
  const [side, f = '.5'] = [spec[0], spec.slice(1) || '.5']
  const [x, y] = L.at(...L.spot[id])
  const k = Number(f)
  return [side === 'l' ? x : side === 'r' ? x + L.w : x + L.w * k, side === 't' ? y : side === 'b' ? y + L.h : y + L.h * k, OUT[side]]
}
function edgePath(L, key) {
  const [a, b] = key.split('>')
  const [pa, pb] = L.edges[key].split(' ')
  const [x1, y1, n1] = port(L, a, pa)
  const [ex, ey, n2] = port(L, b, pb)
  const x2 = ex + n2[0] * 9 // stop short of the box, so the arrow shows when the step grows
  const y2 = ey + n2[1] * 9
  const k = Math.max(16, Math.hypot(x2 - x1, y2 - y1) * 0.42)
  return `M${x1} ${y1}C${x1 + n1[0] * k} ${y1 + n1[1] * k} ${x2 + n2[0] * k} ${y2 + n2[1] * k} ${x2} ${y2}`
}

// 24 × 24 line icons; the fi-* parts move while their step is running
const D = (d, k = 0, c = 'fi-draw') => <path key={d} className={c} d={d} pathLength={c === 'fi-draw' ? 1 : undefined} style={{ '--k': k }} />
const ICONS = {
  trig: <g className="fi-drop"><rect x="2.5" y="5" width="19" height="14" rx="3" />{D('M3.5 7.5l8.5 6 8.5-6')}</g>,
  llm: <>{D('M12 7.5l1.3 3.2 3.2 1.3-3.2 1.3L12 16.5l-1.3-3.2L7.5 12l3.2-1.3z', 0, 'fi-beat')}<g className="fi-spin"><circle cx="12" cy="12" r="10" strokeDasharray="13 7.94" /></g></>,
  tools: <g><ellipse cx="12" cy="5.5" rx="8" ry="3" />{D('M4 5.5v13c0 1.7 3.6 3 8 3s8-1.3 8-3v-13')}{D('M4 12c0 1.7 3.6 3 8 3s8-1.3 8-3', 1)}</g>,
  err: <g className="fi-back"><path d="M4 12a8 8 0 1 0 2.6-5.9L3.5 9" /><path d="M3.5 3.5V9H9" /></g>,
  out: <>{D('M3 6l2 2 3-4', 0)}{D('M12 6h9', 0)}{D('M3 13l2 2 3-4', 1)}{D('M12 13h9', 1)}{D('M3 20l2 2 3-4', 2)}{D('M12 20h9', 2)}</>,
  human: <><circle cx="10" cy="7.5" r="4" />{D('M2.5 21c.5-4.5 3.5-7 7.5-7 1.5 0 2.8.3 3.9.9', 0)}{D('M14.5 18.500l2.5 2.5 5-5.5', 3)}</>,
  act: <g className="fi-fly"><path d="M21.5 2.500L10.5 13.5" /><path d="M21.5 2.500l-6.5 19-4.5-8-8-4.500z" /></g>,
  ev: <g className="fi-drop">{D('M5 21V3.500h13.500l-3 4.5 3 4.500H5')}</g>,
  hook: <g className="fi-beat"><path d="M13 2L4.5 13.500H12L11 22l8.5-11.500H12z" /></g>,
  route: <>{D('M2.5 12h6c4 0 4-6.5 8-6.500h4.5', 0)}{D('M8.5 12c4 0 4 6.5 8 6.500h4.5', 1)}{D('M18.5 2.500l3 3-3 3', 1)}{D('M18.5 15.500l3 3-3 3', 2)}</>,
  mon: D('M2 12h4l3-8 5 16 3-8h5', 0),
  doc: <><path d="M5 2.500h9.500l5 5v14H5z" />{D('M8.5 9.500h5', 0)}{D('M8.5 13.500h7.5', 1)}{D('M8.5 17.500h6', 2)}</>,
  sync: <g className="fi-spin"><path d="M20 11a8 8 0 0 0-14.5-3.500L3.5 10" /><path d="M3.5 4.500V10H9" /><path d="M4 13a8 8 0 0 0 14.5 3.500l2-2.5" /><path d="M20.5 19.500V14H15" /></g>,
}

const GO = 720 // ms on the way to a step
const STAY = 1350 // ms at a step
const END = 3000 // ms before it starts again
const START = { i: 0, at: false }
const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2)

// Architecture diagram that plays a real run: a job travels from step to step, one step fails and
// recovers, and the line below says what is happening. Any step can be clicked.
export default function Flow({ flow }) {
  const fig = useRef(null)
  const dot = useRef(null)
  const trail = useRef(null)
  const paths = useRef({})
  const clock = useRef({ ...START, t: 0 })
  const uid = useId().replace(/:/g, '')
  const [reduced] = useState(prefersReducedMotion)
  const [small, setSmall] = useState(() => window.innerWidth < 700)
  const [seen, setSeen] = useState(false)
  const [paused, setPaused] = useState(false)
  const [now, setNow] = useState(reduced ? { i: flow.run.length - 1, at: true } : START)

  const L = LAYOUT[flow.id][small ? 'tall' : 'wide']
  const edges = useMemo(() => Object.keys(L.edges).map((k) => [k, edgePath(L, k)]), [L])
  const { run } = flow
  const last = run.length - 1
  const edgeTo = (i) => (i > 0 ? `${run[i - 1].to}>${run[i].to}` : null)

  useEffect(() => {
    const ro = new ResizeObserver(([e]) => setSmall(e.contentRect.width < 600))
    ro.observe(fig.current)
    const io = new IntersectionObserver(([e]) => setSeen(e.isIntersecting), { threshold: 0.25 })
    io.observe(fig.current)
    return () => {
      ro.disconnect()
      io.disconnect()
    }
  }, [])

  useEffect(() => {
    if (reduced || !seen || paused) return undefined
    let raf
    let prev = performance.now()
    const c = clock.current
    const change = (i, at) => {
      Object.assign(c, { i, at, t: 0 })
      setNow({ i, at })
    }
    const tick = (time) => {
      c.t += Math.min(60, time - prev)
      prev = time
      const key = edgeTo(c.i)
      const el = key && paths.current[key]
      if (!c.at) {
        const t = key ? Math.min(1, c.t / GO) : 1
        if (el) {
          const len = el.getTotalLength()
          const e = ease(t)
          const p = el.getPointAtLength(len * e)
          dot.current.setAttribute('transform', `translate(${p.x.toFixed(1)} ${p.y.toFixed(1)})`)
          dot.current.style.opacity = t < 1 ? 1 : 0
          // a tail that stretches with speed
          const tail = Math.min(e, 0.5 * Math.sin(Math.PI * t)) * len
          trail.current.setAttribute('d', el.getAttribute('d'))
          trail.current.style.strokeDasharray = `${tail.toFixed(1)} ${(len * 2).toFixed(1)}`
          trail.current.style.strokeDashoffset = (tail - e * len).toFixed(1)
          trail.current.style.opacity = t < 1 ? '' : 0
          el.style.strokeDashoffset = Math.min(Number(el.dataset.off ?? 1), 1 - e)
        }
        if (t >= 1) change(c.i, true)
      } else if (c.t > (c.i === last ? END : STAY)) {
        change(c.i === last ? 0 : c.i + 1, false)
      }
      raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [seen, paused, reduced, flow, small])

  // edges already travelled stay lit; the current one is drawn by the loop above
  const upto = now.at ? now.i : now.i - 1
  const lit = new Set()
  for (let i = 1; i <= upto; i++) lit.add(edgeTo(i))
  useEffect(() => {
    Object.entries(paths.current).forEach(([k, el]) => {
      if (!el) return
      el.dataset.off = lit.has(k) ? 0 : 1
      if (now.at || k !== edgeTo(now.i) || lit.has(k)) el.style.strokeDashoffset = el.dataset.off
    })
    if (now.at) {
      dot.current.style.opacity = 0
      trail.current.style.opacity = 0
    }
  }, [now, small])

  const visited = {}
  run.slice(0, upto + 1).forEach((s) => (visited[s.to] = s))
  const pick = (id) => {
    const i = run.reduce((f, s, k) => (s.to === id && !s.bad ? k : f), 0)
    Object.assign(clock.current, { i, at: true, t: 0 })
    setNow({ i, at: true })
  }
  const cur = run[Math.max(0, upto)]
  const finished = now.at && now.i === last
  const bad = !now.at && !!run[now.i - 1]?.bad
  const [px, py] = L.at(...L.paper)
  const pw = L.paper[2]

  return (
    <figure ref={fig} className={`flow-fig ${small ? 'is-tall' : ''} ${bad ? 'is-badrun' : ''} ${finished ? 'is-finished' : ''}`}>
      <svg viewBox={L.vb} role="group" aria-label={`${flow.title}. ${run.map((s) => s.say).join(' ')}`}>
        <defs>
          <marker id={`a${uid}`} viewBox="0 0 10 10" refX="8.5" refY="5" markerWidth="11" markerHeight="11" markerUnits="userSpaceOnUse" orient="auto">
            <path d="M1.5 1L8.5 5l-7 4" fill="none" stroke="#8e8e94" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
          </marker>
          <marker id={`b${uid}`} viewBox="0 0 10 10" refX="8.5" refY="5" markerWidth="13" markerHeight="13" markerUnits="userSpaceOnUse" orient="auto">
            <path d="M1.5 1L8.5 5l-7 4" fill="none" stroke="#d4ff1a" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
          </marker>
        </defs>

        <g className={`fp ${upto >= 0 ? 'is-live' : ''}`} transform={`translate(${px} ${py})`} aria-hidden="true">
          <rect className="fp__sheet" width={pw} height={L.h} rx="16" />
          <text className="fp__title" x="16" y="28">{flow.paper.title}</text>
          {flow.paper.rows.map((from, k) => {
            const w = (pw - 32) * [1, 0.82, 0.6][k]
            return (
              <g key={k}>
                <rect className="fp__line" x="16" y={43 + k * 17} width={w} height="7" rx="3.5" />
                <rect className={`fp__ink ${upto >= from ? 'is-in' : ''}`} x="16" y={43 + k * 17} width={w} height="7" rx="3.5" style={{ transitionDelay: `${k * 0.12}s` }} />
              </g>
            )
          })}
          <g className="fp__badge"><rect x={pw - 88} y={L.h - 36} width="82" height="32" rx="16" /><text x={pw - 47} y={L.h - 15} textAnchor="middle">{flow.paper.done}</text></g>
        </g>

        {edges.map(([k, d]) => (
          <g key={k}>
            <path className="fe fe--base" d={d} markerEnd={`url(#a${uid})`} />
            <path className="fe fe--lit" d={d} pathLength="1" ref={(el) => (paths.current[k] = el)} markerEnd={lit.has(k) ? `url(#b${uid})` : undefined} style={{ strokeDashoffset: 1 }} />
          </g>
        ))}
        <path ref={trail} className="fe fe--trail" style={{ opacity: 0 }} />

        {flow.nodes.map((n, i) => {
          const [x, y] = L.at(...L.spot[n.id])
          const v = visited[n.id]
          const on = now.at && run[now.i].to === n.id
          return (
            <g
              key={n.id}
              className={`fn ${on && !(finished && reduced) ? 'is-now' : ''} ${v ? (v.bad ? 'is-bad' : 'is-done') : ''} ${v?.wait ? 'is-wait' : ''}`}
              style={{ '--n': i }}
              transform={`translate(${x} ${y})`}
              role="button"
              tabIndex={0}
              aria-label={`${n.label}: ${n.sub}`}
              onClick={() => pick(n.id)}
              onKeyDown={(e) => {
                if (e.key !== 'Enter' && e.key !== ' ') return
                e.preventDefault()
                pick(n.id)
              }}
            >
              <g className="fn__card"><g className="fn__shake">
                <rect className="fn__ring" width={L.w} height={L.h} rx="18" />
                <rect className="fn__bg" width={L.w} height={L.h} rx="18" />
                <g className="fn__icon" transform="translate(15 14) scale(1.15)">{ICONS[n.id]}</g>
                <g transform={`translate(${L.w - 26} 27)`}><g className="fn__mark">
                  <circle r="11" />
                  <path d={v?.bad ? 'M-3.5-3.500l7 7M3.5-3.500l-7 7' : 'M-4.5 0l3 3.5 6-7'} />
                </g></g>
                <text className="fn__label" x="15" y={L.h - 36}>{n.label}</text>
                <text className="fn__sub" x="15" y={L.h - 16}>{n.sub}</text>
              </g></g>
            </g>
          )
        })}
        <g ref={dot} className="fe-dot" style={{ opacity: 0 }}><circle r="15" /><circle r="7" /></g>
      </svg>

      <figcaption className="flow-say">
        <p><span key={upto < 0 ? 0 : upto}>{cur.say}</span></p>
        {!reduced && <button type="button" onClick={() => setPaused((v) => !v)}>{paused ? 'Play' : 'Pause'}</button>}
        <div className="flow-pips" aria-hidden="true">{run.map((s, i) => <i key={i} className={i <= upto ? (s.bad ? 'is-bad' : 'is-in') : ''} />)}</div>
      </figcaption>
    </figure>
  )
}
