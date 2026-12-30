// Moving illustrations for the project cards: one small scene per project, 480 × 480, drawn in SVG.
// The motion is CSS (see .wa-* in styles.css) and only runs on the card in front.

export const THEMES = {
  lime: { bg: '#d4ff1a', ink: '#0b0b0c', panel: '#0b0b0c', on: '#f3f3f0', pop: '#d4ff1a', soft: '#2a2b2e', popInk: '#0b0b0c' },
  cobalt: { bg: '#2743e8', ink: '#ffffff', panel: '#ffffff', on: '#0b0b0c', pop: '#2743e8', soft: '#dfe3f7', popInk: '#ffffff' },
  paper: { bg: '#f3f3f0', ink: '#0b0b0c', panel: '#0b0b0c', on: '#f3f3f0', pop: '#d4ff1a', soft: '#2a2b2e', popInk: '#0b0b0c' },
  graphite: { bg: '#1e2024', ink: '#f3f3f0', panel: '#f3f3f0', on: '#0b0b0c', pop: '#d4ff1a', soft: '#d9d9d3', popInk: '#0b0b0c' },
}
const LOOK = { onyx: 'lime', sara: 'cobalt', agents: 'paper', workflows: 'graphite', crm: 'lime', apis: 'cobalt', apps: 'paper' }
export const themeOf = (p) => THEMES[LOOK[p.id] || 'paper']

const Label = ({ x, y, size = 17, weight = 700, fill, anchor = 'middle', children }) => (
  <text x={x} y={y} fontSize={size} fontWeight={weight} fill={fill} textAnchor={anchor} dominantBaseline="central">{children}</text>
)
const Tick = ({ x, y, r = 13, c }) => (
  <g>
    <circle cx={x} cy={y} r={r} fill={c.pop} />
    <path d={`M${x - r * 0.42} ${y}l${r * 0.32} ${r * 0.36} ${r * 0.55}-${r * 0.66}`} fill="none" stroke={c.popInk} strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
  </g>
)

// Onyx: candidates are scored, and the best match moves to the top of the list
function Shortlist({ c }) {
  const rows = [[150, 0.5, 'b'], [118, 0.62, 'b'], [170, 0.94, 'a'], [132, 0.36, 'c']]
  return (
    <g>
      <rect x="40" y="38" width="400" height="404" rx="26" fill={c.panel} />
      <Label x="68" y="78" size="21" anchor="start" fill={c.on}>Shortlist</Label>
      <Label x="412" y="78" size="15" weight="600" anchor="end" fill={c.on}>Match</Label>
      {rows.map(([w, m, k], i) => (
        <g key={i} className={`wa-row wa-row--${k}`}>
          <rect x="58" y={108 + i * 78} width="364" height="66" rx="16" fill={c.soft} />
          {k === 'a' && <rect className="wa-best" x="58" y={108 + i * 78} width="364" height="66" rx="16" fill="none" stroke={c.pop} strokeWidth="3" />}
          <circle cx="94" cy={141 + i * 78} r="19" fill={c.on} opacity=".9" />
          <circle cx="94" cy={136 + i * 78} r="7" fill={c.soft} />
          <path d={`M82 ${152 + i * 78}a12 9 0 0 1 24 0z`} fill={c.soft} />
          <rect x="128" y={128 + i * 78} width={w} height="10" rx="5" fill={c.on} opacity=".85" />
          <rect x="128" y={147 + i * 78} width={w * 0.62} height="7" rx="3.5" fill={c.on} opacity=".35" />
          <rect x="320" y={136 + i * 78} width="84" height="10" rx="5" fill={c.on} opacity=".16" />
          <rect className="wa-fill" x="320" y={136 + i * 78} width={84 * m} height="10" rx="5" fill={k === 'a' ? c.pop : c.on} style={{ '--i': i }} />
        </g>
      ))}
    </g>
  )
}

// Sara: a live call that turns speech into structured answers
function Call({ c }) {
  const bars = Array.from({ length: 23 }, (_, i) => 26 + 92 * Math.abs(Math.sin(i * 1.3) * Math.cos(i * 0.45)))
  return (
    <g>
      <circle cx="240" cy="150" r="128" fill={c.ink} opacity=".1" className="wa-ripple" />
      <circle cx="240" cy="150" r="128" fill={c.ink} opacity=".1" className="wa-ripple wa-ripple--2" />
      <circle cx="240" cy="150" r="112" fill={c.panel} />
      <g>
        {bars.map((h, i) => <rect key={i} className="wa-bar" style={{ '--i': i }} x={156 + i * 7.5} y={150 - h / 2} width="4" height={h} rx="2" fill={c.pop} />)}
      </g>
      <g className="wa-say wa-say--1">
        <rect x="40" y="290" width="272" height="52" rx="26" fill={c.panel} />
        <Label x="66" y="317" size="17" anchor="start" fill={c.on}>When could you start?</Label>
      </g>
      <g className="wa-say wa-say--2">
        <rect x="246" y="354" width="194" height="52" rx="26" fill="#d4ff1a" />
        <Label x="272" y="381" size="17" anchor="start" fill="#0b0b0c">In four weeks.</Label>
      </g>
      <g className="wa-say wa-say--3">
        <rect x="40" y="418" width="230" height="44" rx="12" fill="none" stroke={c.ink} strokeWidth="2.5" />
        <Label x="58" y="441" size="16" anchor="start" fill={c.ink}>Notice period saved</Label>
        <path d="M238 440l6 7 11-13" fill="none" stroke="#d4ff1a" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
      </g>
    </g>
  )
}

// AI agents: the agent uses each tool in turn, and a person approves
function Agent({ c }) {
  const tools = [['Email', 96, 104], ['CRM', 384, 104], ['Calendar', 384, 376], ['You approve', 96, 376]]
  return (
    <g>
      {tools.map(([t, x, y], i) => (
        <g key={t}>
          <path d={`M240 240L${x} ${y}`} stroke={c.ink} strokeOpacity=".22" strokeWidth="3" />
          <path className="wa-dash wa-turn" style={{ '--i': i }} d={`M240 240L${x} ${y}`} pathLength="1" stroke={c.ink} strokeWidth="7" strokeLinecap="round" fill="none" />
        </g>
      ))}
      <circle cx="240" cy="240" r="104" fill="none" stroke={c.ink} strokeOpacity=".25" strokeWidth="2.5" strokeDasharray="4 14" strokeLinecap="round" className="wa-spin" />
      <circle cx="240" cy="240" r="74" fill={c.panel} />
      <Label x="240" y="241" size="27" weight="800" fill={c.pop}>Agent</Label>
      {tools.map(([t, x, y], i) => {
        const w = i === 3 ? 160 : 132
        return (
          <g key={t} className="wa-tool" style={{ '--i': i }}>
            <rect x={x - w / 2} y={y - 34} width={w} height="68" rx="20" fill={i === 3 ? c.pop : c.panel} />
            <Label x={x} y={y + 1} size="19" fill={i === 3 ? c.popInk : c.on}>{t}</Label>
          </g>
        )
      })}
    </g>
  )
}

// Workflow automation: work travels the route by itself
function Route({ c }) {
  const d = 'M118 62H362Q400 62 400 100V142Q400 180 362 180H118Q80 180 80 218V260Q80 298 118 298H362Q400 298 400 336V378Q400 416 362 416H118'
  const stops = [['New request', 130, 62], ['Check the data', 330, 180], ['Update systems', 158, 298], ['Done', 116, 416]]
  return (
    <g>
      <path d={d} fill="none" stroke={c.ink} strokeOpacity=".2" strokeWidth="8" strokeLinecap="round" />
      <path className="wa-route" d={d} pathLength="1" fill="none" stroke={c.pop} strokeWidth="8" strokeLinecap="round" />
      {stops.map(([t, x, y], i) => {
        const w = t.length * 10.4 + 40
        return (
          <g key={t} className="wa-stop" style={{ '--i': i }}>
            <rect x={x - w / 2} y={y - 30} width={w} height="60" rx="18" fill={i === 3 ? c.pop : c.panel} />
            <Label x={x} y={y + 1} size="19" fill={i === 3 ? c.popInk : c.on}>{t}</Label>
          </g>
        )
      })}
    </g>
  )
}

// Internal CRM: contracts and invoices write themselves
function Papers({ c }) {
  const sheet = (title, lines) => (
    <g>
      <rect width="236" height="306" rx="20" fill={c.panel} />
      <Label x="26" y="42" size="22" weight="800" anchor="start" fill={c.on}>{title}</Label>
      {lines.map((w, i) => <rect key={i} className="wa-line" style={{ '--i': i }} x="26" y={78 + i * 25} width={w} height="9" rx="4.5" fill={c.on} opacity=".5" />)}
    </g>
  )
  return (
    <g>
      <g className="wa-paper wa-paper--back"><g transform="translate(206 44) rotate(7 118 153)">{sheet('Invoice', [150, 184, 120, 168, 96])}<rect x="26" y="232" width="184" height="46" rx="12" fill={c.soft} /><Label x="118" y="256" size="18" fill={c.on}>Sent</Label></g></g>
      <g className="wa-paper"><g transform="translate(38 112) rotate(-5 118 153)">
        <rect x="-4" y="-4" width="244" height="314" rx="24" fill={c.bg} />
        {sheet('Contract', [184, 160, 178, 132, 172])}
        <path className="wa-sign" d="M34 252c16-34 26-34 22-6s18 14 26-6 16-4 14 8 22 2 34-8 26-2 40 0" pathLength="1" fill="none" stroke={c.pop} strokeWidth="5" strokeLinecap="round" />
        <rect x="26" y="272" width="184" height="2.5" fill={c.on} opacity=".4" />
        <g className="wa-pop"><Tick x={206} y={40} r={18} c={c} /></g>
      </g></g>
    </g>
  )
}

// API integrations: two systems trading messages through one connection
function Bridge({ c }) {
  const wires = [150, 200, 250, 300, 350]
  return (
    <g>
      {wires.map((y, i) => {
        const d = `M150 ${y}C210 ${y} 200 ${240 + (y - 250) * 0.22} 240 ${240 + (y - 250) * 0.22}S270 ${y} 330 ${y}`
        return (
          <g key={y} fill="none" strokeLinecap="round">
            <path d={d} stroke={c.ink} strokeOpacity=".28" strokeWidth="3" />
            <path className={`wa-dash ${i % 2 ? 'wa-dash--back' : ''}`} style={{ '--i': i }} d={d} pathLength="1" stroke="#d4ff1a" strokeWidth="8" />
          </g>
        )
      })}
      {[['Your tools', 30], ['AI model', 326]].map(([t, x]) => (
        <g key={t}>
          <rect x={x} y="106" width="124" height="288" rx="24" fill={c.panel} />
          <Label x={x + 62} y="364" size="18" fill={c.on}>{t}</Label>
          {[0, 1, 2].map((k) => <rect key={k} x={x + 24} y={138 + k * 62} width="76" height="46" rx="12" fill={c.soft} className="wa-blink" style={{ '--i': k + (x > 100 ? 1.5 : 0) }} />)}
        </g>
      ))}
      <rect x="196" y="200" width="88" height="88" rx="26" fill="#d4ff1a" className="wa-beat" />
      <Label x="240" y="245" size="25" weight="800" fill="#0b0b0c">API</Label>
    </g>
  )
}

// AI applications: a screen assembles itself, then answers a click
function Screen({ c }) {
  return (
    <g>
      <rect x="30" y="70" width="420" height="330" rx="24" fill={c.panel} />
      {[0, 1, 2].map((i) => <circle key={i} cx={58 + i * 20} cy="96" r="6" fill={c.on} opacity=".35" />)}
      <g className="wa-part" style={{ '--i': 0 }}>
        <rect x="50" y="122" width="96" height="256" rx="14" fill={c.soft} />
        {[0, 1, 2, 3].map((i) => <rect key={i} x="66" y={144 + i * 32} width={[64, 48, 58, 40][i]} height="9" rx="4.5" fill={i ? c.on : c.pop} opacity={i ? 0.4 : 1} />)}
      </g>
      <g className="wa-part" style={{ '--i': 1 }}>
        <rect x="160" y="122" width="270" height="150" rx="14" fill={c.soft} />
        {[0.4, 0.62, 0.5, 0.8, 0.68, 0.95].map((h, i) => <rect key={i} className="wa-grow" style={{ '--i': i }} x={182 + i * 39} y={254 - 112 * h} width="24" height={112 * h} rx="6" fill={i === 5 ? c.pop : c.on} />)}
      </g>
      <g className="wa-part" style={{ '--i': 2 }}>
        <rect x="160" y="286" width="270" height="92" rx="14" fill={c.soft} />
        <rect x="180" y="308" width="120" height="9" rx="4.5" fill={c.on} opacity=".8" />
        <rect x="180" y="328" width="84" height="8" rx="4" fill={c.on} opacity=".35" />
        <g className="wa-press"><rect x="318" y="310" width="94" height="44" rx="22" fill={c.pop} /><Label x="365" y="333" size="17" fill={c.popInk}>Ask AI</Label></g>
      </g>
      <path className="wa-cursor" d="M372 336l0 34 9-8 7 15 8-4-7-14 12-1z" fill="#fff" stroke="#0b0b0c" strokeWidth="2.5" strokeLinejoin="round" />
    </g>
  )
}

const SCENES = { onyx: Shortlist, sara: Call, agents: Agent, workflows: Route, crm: Papers, apis: Bridge, apps: Screen }

export default function WorkArt({ project }) {
  const Scene = SCENES[project.id] || Agent
  return (
    <svg className="wa" viewBox="16 20 448 448" aria-hidden="true" focusable="false">
      <Scene c={themeOf(project)} />
    </svg>
  )
}
