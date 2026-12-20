import { useEffect, useRef, useState } from 'react'
import { saraDemo, agentDemo } from '../content.js'
import { prefersReducedMotion } from '../scroll.js'

// Plays `count` steps one by one once the element scrolls into view.
function useSequence(count, interval) {
  const ref = useRef(null)
  const [shown, setShown] = useState(prefersReducedMotion() ? count : 0)
  const [run, setRun] = useState(0)
  const started = useRef(false)

  useEffect(() => {
    if (prefersReducedMotion()) return
    const io = new IntersectionObserver(([e]) => {
      if (e.isIntersecting && !started.current) {
        started.current = true
        setRun((r) => r + 1)
      }
    }, { threshold: 0.4 })
    io.observe(ref.current)
    return () => io.disconnect()
  }, [])

  useEffect(() => {
    if (!run) return
    setShown(0)
    let i = 0
    const t = setInterval(() => {
      i += 1
      setShown(i)
      if (i >= count) clearInterval(t)
    }, interval)
    return () => clearInterval(t)
  }, [run, count, interval])

  return { ref, shown, replay: () => setRun((r) => r + 1), done: shown >= count }
}

function SaraDemo() {
  const total = saraDemo.lines.length + 1 // + structured output
  const { ref, shown, replay, done } = useSequence(total, 1500)
  const speaking = !done && shown > 0 && saraDemo.lines[shown - 1]?.[0] === 'sara'

  return (
    <article ref={ref} className="demo glass" data-spot>
      <header className="demo__head">
        <div className={`sara__orb ${speaking ? 'is-speaking' : ''}`} aria-hidden="true">
          {Array.from({ length: 5 }, (_, i) => <i key={i} style={{ animationDelay: `${i * 0.12}s` }} />)}
        </div>
        <div>
          <h3>Sara · AI voice recruiter</h3>
          <p className="muted">In-house calling system · LLM · structured output</p>
        </div>
        <span className={`live ${done ? 'is-done' : ''}`}>{done ? 'Call ended' : '● Live'}</span>
      </header>
      <ol className="chat" aria-live="polite">
        {saraDemo.lines.slice(0, shown).map(([who, text], i) => (
          <li key={i} className={`chat__msg chat__msg--${who}`}>
            <span className="chat__who">{who === 'sara' ? 'Sara' : 'Candidate'}</span>
            {text}
          </li>
        ))}
      </ol>
      {shown > saraDemo.lines.length && (
        <pre className="json" aria-label="Structured output sent to the recruitment backend">
          {JSON.stringify(saraDemo.output, null, 2)}
        </pre>
      )}
      <footer className="demo__foot">
        <span className="muted">Illustrative demo — sample conversation, not a recording.</span>
        <button className="link" onClick={replay}>Replay ↺</button>
      </footer>
    </article>
  )
}

function AgentDemo() {
  const { ref, shown, replay, done } = useSequence(agentDemo.steps.length, 1100)
  const icon = { tool: '⚙', think: '◆', human: '☺' }

  return (
    <article ref={ref} className="demo glass" data-spot>
      <header className="demo__head">
        <div className="agent__badge" aria-hidden="true">AI</div>
        <div>
          <h3>Agent run · tool calling</h3>
          <p className="muted">Claude / OpenAI · tools · human approval</p>
        </div>
        <span className={`live ${done ? 'is-done' : ''}`}>{done ? 'Completed' : '● Running'}</span>
      </header>
      <p className="agent__task"><span className="eyebrow">Task</span>{agentDemo.task}</p>
      <ol className="trace" aria-live="polite">
        {agentDemo.steps.map((s, i) => {
          const state = i < shown ? 'done' : i === shown ? 'active' : 'wait'
          return (
            <li key={i} className={`trace__step is-${state} trace__step--${s.kind}`}>
              <span className="trace__icon" aria-hidden="true">{icon[s.kind]}</span>
              <code>{s.text}</code>
              <span className="trace__res">{state === 'done' ? `→ ${s.result}` : state === 'active' ? 'working…' : ''}</span>
            </li>
          )
        })}
      </ol>
      <footer className="demo__foot">
        <span className="muted">Illustrative demo — simplified trace of a typical agent run.</span>
        <button className="link" onClick={replay}>Replay ↺</button>
      </footer>
    </article>
  )
}

export default function Demos() {
  return (
    <div className="demos">
      <SaraDemo />
      <AgentDemo />
    </div>
  )
}
