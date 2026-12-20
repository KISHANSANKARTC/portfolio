import { useEffect, useRef, useState } from 'react'
import { prefersReducedMotion } from '../scroll.js'

const W = 170
const H = 64

// connection point + curve between two node boxes
function edgePath(a, b, offset = 0) {
  const sameRow = Math.abs(a.y - b.y) < 20
  if (sameRow) {
    const ltr = b.x > a.x
    const x1 = ltr ? a.x + W : a.x
    const x2 = ltr ? b.x : b.x + W
    const y1 = a.y + H / 2 + offset
    const y2 = b.y + H / 2 + offset
    const mx = (x1 + x2) / 2
    return `M${x1} ${y1} C ${mx} ${y1}, ${mx} ${y2}, ${x2} ${y2}`
  }
  const down = b.y > a.y
  const x1 = a.x + W / 2 + offset
  const x2 = b.x + W / 2 + offset
  const y1 = down ? a.y + H : a.y
  const y2 = down ? b.y : b.y + H
  const my = (y1 + y2) / 2
  return `M${x1} ${y1} C ${x1} ${my}, ${x2} ${my}, ${x2} ${y2}`
}

// Animated architecture diagram: edges draw in when visible, data packets travel along them.
export default function Flow({ flow, compact = false }) {
  const ref = useRef(null)
  const [inView, setInView] = useState(false)
  const reduced = prefersReducedMotion()
  const byId = Object.fromEntries(flow.nodes.map((n) => [n.id, n]))
  const pairs = new Set(flow.edges.map(([a, b]) => `${a}>${b}`))

  useEffect(() => {
    const io = new IntersectionObserver(([e]) => e.isIntersecting && setInView(true), { threshold: 0.25 })
    io.observe(ref.current)
    return () => io.disconnect()
  }, [])

  return (
    <figure ref={ref} className={`flow-fig ${inView || reduced ? 'is-in' : ''} ${compact ? 'is-compact' : ''}`}>
      <svg viewBox="0 0 1000 380" role="img" aria-label={`${flow.title}: ${flow.edges.map(([a, b]) => `${byId[a].label} to ${byId[b].label}`).join(', ')}`}>
        <defs>
          <marker id="arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
            <path d="M0 0 L10 5 L0 10 z" fill="#d4ff1a" />
          </marker>
        </defs>
        {flow.edges.map(([a, b], i) => {
          const twoWay = pairs.has(`${b}>${a}`)
          const d = edgePath(byId[a], byId[b], twoWay ? (a < b ? -7 : 7) : 0)
          return (
            <g key={`${a}-${b}`}>
              <path className="flow-edge" d={d} pathLength="1" markerEnd="url(#arrow)" style={{ transitionDelay: `${i * 0.15}s` }} />
              {!reduced && inView && (
                <circle r="0" className="flow-packet">
                  <set attributeName="r" to="4" begin={`${1 + i * 0.35}s`} />
                  <animateMotion dur="2.6s" repeatCount="indefinite" path={d} begin={`${1 + i * 0.35}s`} />
                </circle>
              )}
            </g>
          )
        })}
        {flow.nodes.map((n, i) => (
          <g key={n.id} className="flow-node" style={{ transitionDelay: `${0.1 + i * 0.08}s` }} transform={`translate(${n.x} ${n.y})`}>
            <rect width={W} height={H} rx="14" />
            <text x={W / 2} y="28" textAnchor="middle" className="flow-label">{n.label}</text>
            <text x={W / 2} y="47" textAnchor="middle" className="flow-sub">{n.sub}</text>
          </g>
        ))}
      </svg>
      {!compact && <figcaption className="eyebrow">{flow.title}</figcaption>}
    </figure>
  )
}
