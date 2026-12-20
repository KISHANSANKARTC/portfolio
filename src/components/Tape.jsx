// VHS-style tape art for the project archive, drawn entirely in SVG (no image files).
// Cover: 474 × 900 user units. Spine: 142 × 840.

const PAL = [
  { bg: '#F1E6CF', ink: '#141414', a: '#1F3FB0', b: '#E2492F' },
  { bg: '#1F3FB0', ink: '#F1E6CF', a: '#E2492F', b: '#F1E6CF' },
  { bg: '#141414', ink: '#F1E6CF', a: '#d4ff1a', b: '#1F3FB0' },
  { bg: '#E2492F', ink: '#141414', a: '#F1E6CF', b: '#1F3FB0' },
  { bg: '#D9D2C1', ink: '#141414', a: '#141414', b: '#E2492F' },
  { bg: '#23324F', ink: '#F1E6CF', a: '#d4ff1a', b: '#E2492F' },
  { bg: '#F1E6CF', ink: '#141414', a: '#E2492F', b: '#1F3FB0' },
]
const ART = { onyx: 'sun', sara: 'bars', agents: 'nodes', workflows: 'grid', crm: 'stack', apis: 'waves', apps: 'orbit' }

export const palette = (i) => PAL[i % PAL.length]
export const artKind = (p) => ART[p.id] || 'sun'

// Shared <defs>: halftone, wear gradient and the clip boxes the art is drawn into.
export function TapeDefs() {
  return (
    <svg width="0" height="0" style={{ position: 'absolute' }} aria-hidden="true" focusable="false">
      <defs>
        <pattern id="tp-ht" width="7" height="7" patternUnits="userSpaceOnUse">
          <circle cx="3.5" cy="3.5" r="1.5" fill="#000" opacity=".22" />
        </pattern>
        <linearGradient id="tp-wear" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#fff" stopOpacity=".16" />
          <stop offset=".5" stopColor="#fff" stopOpacity="0" />
          <stop offset="1" stopColor="#000" stopOpacity=".28" />
        </linearGradient>
        <clipPath id="tp-art"><rect x="40" y="330" width="394" height="420" rx="4" /></clipPath>
        <clipPath id="tp-sart"><rect x="18" y="20" width="106" height="106" rx="53" /></clipPath>
      </defs>
    </svg>
  )
}

// Illustration motifs, drawn into box (x, y, w, h).
function Art({ kind, c, x, y, w, h }) {
  const cx = x + w / 2
  const cy = y + h / 2
  const s = Math.min(w, h)
  switch (kind) {
    case 'bars': {
      const n = 15
      const bw = w / (n * 1.6)
      return (
        <g>
          <rect x={x} y={y} width={w} height={h} fill={c.b} opacity=".18" />
          {Array.from({ length: n }, (_, i) => {
            const bh = h * (0.18 + 0.62 * Math.abs(Math.sin(i * 1.7) * Math.cos(i * 0.6)))
            return <rect key={i} x={x + w * 0.1 + i * bw * 1.6} y={cy - bh / 2} width={bw} height={bh} rx={bw / 2} fill={i % 4 === 0 ? c.b : c.a} />
          })}
        </g>
      )
    }
    case 'nodes': {
      const pts = [[0.2, 0.3], [0.55, 0.18], [0.82, 0.38], [0.35, 0.62], [0.7, 0.72], [0.18, 0.85], [0.52, 0.45]].map(([px, py]) => [x + px * w, y + py * h])
      const links = [[0, 1], [1, 2], [0, 6], [6, 2], [6, 3], [3, 4], [4, 2], [3, 5], [6, 4]]
      return (
        <g>
          {links.map(([a, b], i) => <line key={i} x1={pts[a][0]} y1={pts[a][1]} x2={pts[b][0]} y2={pts[b][1]} stroke={c.ink} strokeWidth={s * 0.012} opacity=".7" />)}
          {pts.map(([px, py], i) => <circle key={i} cx={px} cy={py} r={s * (i === 6 ? 0.11 : 0.06)} fill={i === 6 ? c.a : i % 2 ? c.b : c.ink} />)}
        </g>
      )
    }
    case 'grid': {
      const vx = cx
      const vy = y + h * 0.28
      return (
        <g stroke={c.a} strokeWidth={s * 0.008} fill="none">
          <rect x={x} y={y} width={w} height={h * 0.28} fill={c.b} stroke="none" opacity=".85" />
          <circle cx={vx} cy={vy} r={s * 0.13} fill={c.ink} stroke="none" />
          {Array.from({ length: 13 }, (_, i) => <line key={'v' + i} x1={vx} y1={vy} x2={x - w * 0.6 + i * (w * 2.2) / 12} y2={y + h} />)}
          {Array.from({ length: 9 }, (_, i) => {
            const t = (i + 1) / 9
            const yy = vy + (y + h - vy) * t * t
            return <line key={'h' + i} x1={x} y1={yy} x2={x + w} y2={yy} />
          })}
        </g>
      )
    }
    case 'stack':
      return (
        <g>
          {Array.from({ length: 6 }, (_, i) => (
            <rect key={i} x={x + w * 0.12 + i * w * 0.05} y={y + h * 0.12 + i * h * 0.12} width={w * 0.56} height={h * 0.22} rx="6" fill={i % 2 ? c.a : c.b} stroke={c.ink} strokeWidth="3" />
          ))}
        </g>
      )
    case 'waves':
      return (
        <g fill="none" stroke={c.a} strokeWidth={s * 0.018}>
          {Array.from({ length: 9 }, (_, i) => <circle key={i} cx={x} cy={y + h} r={s * (0.15 + i * 0.13)} stroke={i % 3 === 0 ? c.b : c.a} />)}
          <circle cx={x + w * 0.78} cy={y + h * 0.25} r={s * 0.1} fill={c.ink} stroke="none" />
        </g>
      )
    case 'orbit':
      return (
        <g fill="none">
          {[0.18, 0.3, 0.42].map((r, i) => <ellipse key={i} cx={cx} cy={cy} rx={s * r * 1.15} ry={s * r * 0.55} stroke={c.ink} strokeWidth="3" transform={`rotate(-18 ${cx} ${cy})`} />)}
          <circle cx={cx} cy={cy} r={s * 0.14} fill={c.a} />
          <circle cx={cx + s * 0.4} cy={cy - s * 0.1} r={s * 0.05} fill={c.b} />
          <circle cx={cx - s * 0.3} cy={cy + s * 0.14} r={s * 0.035} fill={c.ink} />
        </g>
      )
    default: // sun over a striped horizon
      return (
        <g>
          <rect x={x} y={y} width={w} height={h} fill={c.a} opacity=".14" />
          <circle cx={cx} cy={y + h * 0.5} r={s * 0.3} fill={c.a} />
          {Array.from({ length: 8 }, (_, i) => <rect key={i} x={x} y={y + h * 0.56 + i * h * 0.056} width={w} height={2 + i * 2.2} fill={c.bg} />)}
          <rect x={x} y={y + h * 0.82} width={w} height={h * 0.18} fill={c.b} />
        </g>
      )
  }
}

const lines = (title) => title.toUpperCase().split(' ')

export function CoverArt({ project, index }) {
  const c = palette(index)
  const words = lines(project.title)
  const longest = Math.max(...words.map((w) => w.length))
  const fs = Math.min(88, 394 / (longest * 0.64))
  return (
    <>
      <rect width="474" height="900" fill={c.bg} />
      <rect x="18" y="18" width="438" height="864" fill="none" stroke={c.ink} strokeOpacity=".35" strokeWidth="2" />
      <text x="40" y="74" fill={c.ink} fontFamily="Bricolage Grotesque, Manrope, sans-serif" fontWeight="600" fontSize="17" letterSpacing="4">A KISHAN SANKAR BUILD</text>
      {words.map((w, i) => (
        <text key={i} x="38" y={150 + fs * 0.92 * i} fill={c.ink} fontFamily="Bricolage Grotesque, Manrope, sans-serif" fontWeight="800" fontSize={fs} letterSpacing="-2">{w}</text>
      ))}
      <g clipPath="url(#tp-art)">
        <rect x="40" y="330" width="394" height="420" fill={c.bg} />
        <Art kind={artKind(project)} c={c} x={40} y={330} w={394} h={420} />
        <rect x="40" y="330" width="394" height="420" fill="url(#tp-ht)" />
      </g>
      <text x="40" y="815" fill={c.ink} fontFamily="Bricolage Grotesque, Manrope, sans-serif" fontWeight="600" fontSize="16" letterSpacing="3" {...(project.category[0].length > 20 ? { textLength: 310, lengthAdjust: 'spacingAndGlyphs' } : {})}>{project.category[0].toUpperCase()}</text>
      <text x="40" y="845" fill={c.ink} fillOpacity=".7" fontFamily="Bricolage Grotesque, Manrope, sans-serif" fontWeight="500" fontSize="14" letterSpacing="3">NO. {String(index + 1).padStart(2, '0')}</text>
      <rect x="366" y="796" width="68" height="40" fill="none" stroke={c.ink} strokeWidth="3" />
      <text x="400" y="824" textAnchor="middle" fill={c.ink} fontFamily="Bricolage Grotesque, Manrope, sans-serif" fontWeight="800" fontSize="22">AI</text>
      <rect width="474" height="900" fill="url(#tp-wear)" />
    </>
  )
}

export function Cover({ project, index }) {
  return (
    <svg viewBox="0 0 474 900" preserveAspectRatio="none" aria-hidden="true">
      <CoverArt project={project} index={index} />
    </svg>
  )
}

export function Spine({ project, index }) {
  const c = palette(index)
  const t = project.title.toUpperCase()
  const fs = Math.min(66, 540 / (t.length * 0.62))
  return (
    <svg viewBox="0 0 142 840" preserveAspectRatio="none" aria-hidden="true">
      <rect width="142" height="840" fill={c.bg} />
      <rect x="6" y="6" width="130" height="828" fill="none" stroke={c.ink} strokeOpacity=".3" strokeWidth="2" />
      <g clipPath="url(#tp-sart)">
        <rect x="18" y="20" width="106" height="106" fill={c.bg} />
        <Art kind={artKind(project)} c={c} x={18} y={20} w={106} h={106} />
      </g>
      <text transform={`translate(${71 + fs * 0.35} 160) rotate(90)`} fill={c.ink} fontFamily="Bricolage Grotesque, Manrope, sans-serif" fontWeight="800" fontSize={fs} letterSpacing="-1">{t}</text>
      <text x="71" y="742" textAnchor="middle" fill={c.ink} fontFamily="Bricolage Grotesque, Manrope, sans-serif" fontWeight="600" fontSize="15" letterSpacing="3">KISHAN</text>
      <rect x="45" y="764" width="52" height="34" fill="none" stroke={c.ink} strokeWidth="2.5" />
      <text x="71" y="788" textAnchor="middle" fill={c.ink} fontFamily="Bricolage Grotesque, Manrope, sans-serif" fontWeight="800" fontSize="18">AI</text>
      <rect width="142" height="840" fill="url(#tp-wear)" />
    </svg>
  )
}
