import { useEffect, useRef, useState } from 'react'
import { AnimatePresence, motion, useInView, useMotionValueEvent, useScroll, useTransform } from 'motion/react'
import { BookOpen, Check, CircleDashed, CloudSun, Database, Lock, Network, RefreshCw, Search, ShieldCheck, Sparkles, Timer, TriangleAlert, Zap } from 'lucide-react'
import { EASE, Eyebrow, Frame, PinRail, Reveal, Rise, Spot, Tilt, usePin } from '../components/fx'

function useLoop(n: number, ms: number, active = true) {
  const [i, setI] = useState(0)
  useEffect(() => {
    if (!active) return
    const t = setInterval(() => setI((v) => (v + 1) % n), ms)
    return () => clearInterval(t)
  }, [n, ms, active])
  return i
}

/* ================================================================== RCA AGENTS */
const STAGES = [
  { k: 'Classifier', t: 'line-to-line · 98.7 % · bus 2 / line 2' },
  { k: 'Context', t: 'Neo4j subgraph · weather · 7 documents' },
  { k: 'Lead', t: 'hypothesis: fault on Krishnagiri–Dharmapuri 345 kV' },
  { k: 'Investigator', t: 'checks relay logs, phasors, line loading' },
  { k: 'Synthesis', t: 'advisory report + verification steps' },
]

function StagePanel({ stage }: { stage: number }) {
  if (stage === 0) {
    const rows: Array<[string, number]> = [['Line to line', 98.7], ['Voltage sag', 0.8], ['Normal', 0.3], ['Oscillation', 0.1]]
    return <>
      <div className="sp-head"><CircleDashed size={14} className="spin" /><b>Classifier</b><span>random forest · Platt-calibrated · detector flag on bus 2</span></div>
      <div className="sp-bars">
        {rows.map(([n, v], i) => <div key={n} className="sp-bar">
          <span>{n}</span>
          <div><motion.i initial={{ width: 0 }} animate={{ width: `${Math.max(v, 1.2)}%` }} transition={{ duration: 0.9, delay: 0.1 + i * 0.1, ease: EASE }} className={i === 0 ? 'is-top' : ''} /></div>
          <em>{v.toFixed(1)} %</em>
        </div>)}
      </div>
      <p className="sp-note">Ranked candidates go to the agents as a starting point, not as the answer.</p>
    </>
  }
  if (stage === 1) {
    const src: Array<{ i: typeof Network; h: string; b: string; tag: string }> = [
      { i: Network, h: 'Topology', b: 'Bus 2 subgraph: Line 2 Krishnagiri–Dharmapuri 345 kV and the equipment connected to it', tag: 'Neo4j MCP' },
      { i: CloudSun, h: 'Weather + terrain', b: 'Live conditions, wind gusts and nearby forest at the substation', tag: 'Open-Meteo' },
      { i: BookOpen, h: 'Knowledge', b: '7 passages from grid standards and Tamil Nadu documents', tag: 'Qdrant' },
      { i: Database, h: 'Past incidents', b: 'Similar faults with the operator’s earlier verdicts', tag: 'incident memory' },
    ]
    return <>
      <div className="sp-head"><CircleDashed size={14} className="spin" /><b>Context gatherer</b><span>no LLM · four lookups in parallel</span></div>
      <div className="sp-srcs">
        {src.map(({ i: Icon, h, b, tag }, k) => <motion.div key={h} className="sp-src" initial={{ opacity: 0, scale: 0.92 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: 0.12 + k * 0.14, duration: 0.4, ease: EASE }}>
          <div><Icon size={15} /><b>{h}</b><motion.span initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.5 + k * 0.14 }}><Check size={11} strokeWidth={3} />{tag}</motion.span></div>
          <p>{b}</p>
        </motion.div>)}
      </div>
    </>
  }
  const lines = ['Voltage at bus 2 sagged to 0.57 p.u. while Line 2 loading spiked', 'Phase imbalance points to a line-to-line fault, not a load step', 'Would be disproved by balanced phase currents in the relay records']
  return <>
    <div className="sp-head"><CircleDashed size={14} className="spin" /><b>Lead diagnostic</b><span>forming one falsifiable hypothesis</span></div>
    <div className="sp-lead">
      {lines.map((l, i) => <motion.p key={l} initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.15 + i * 0.35, duration: 0.4 }}><span>{['observe', 'reason', 'falsify'][i]}</span>{l}</motion.p>)}
      <motion.div className="sp-hyp" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 1.2 }}>hypothesis → <b>line-to-line fault on Line 2</b> · confidence 0.6</motion.div>
    </div>
  </>
}

export function Agents() {
  const box = useRef<HTMLDivElement>(null)
  const inView = useInView(box, { margin: '-20% 0px' })
  const pin = usePin(STAGES.length + 1, 40)
  const timed = useLoop(STAGES.length + 2, 1300, inView && !pin.enabled)
  const shown = Math.min(pin.enabled ? pin.step : timed, STAGES.length)
  const ref = useRef<HTMLDivElement>(null)
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start end', 'end start'] })
  const shotY = useTransform(scrollYProgress, [0, 1], [80, -80])
  return <section className={`agents ${pin.enabled ? 'has-pin' : ''}`} id="agents">
    <div ref={pin.ref as never} className={`pin-zone ${pin.enabled ? 'is-on' : ''}`} style={{ height: pin.height }}>
      <div className="pin-inner">
        {pin.enabled && <PinRail progress={pin.progress} step={pin.step} steps={STAGES.length + 1} label="RCA run" />}
        <div className="wrap rca" ref={box}>
          <div className="rca-left">
            <div className="sec-head">
              <Eyebrow index="03" text="EXPLAIN" />
              <Reveal as="h2" text="A flag becomes a cause, with evidence you can check." />
              <Rise delay={0.2}><p className="lede">The operator picks an event. A fixed LangGraph gathers context, frames a hypothesis, investigates it against the grid graph, documents and weather, and writes an advisory report that says what it knows, what it doesn’t, and what to check next.</p></Rise>
            </div>
            <div className="rca-stages">
              {STAGES.map((s, i) => {
                const state = i < shown ? 'done' : i === shown ? 'run' : 'wait'
                return <div key={s.k} className={`stage is-${state}`}>
                  <span className="stage-dot">{state === 'done' ? <Check size={14} strokeWidth={3} /> : state === 'run' ? <CircleDashed size={14} className="spin" /> : null}</span>
                  <div><b>{s.k}</b><span>{s.t}</span></div>
                  {i < STAGES.length - 1 && <i className="stage-line"><motion.i animate={{ scaleY: i < shown ? 1 : 0 }} transition={{ duration: 0.6, ease: EASE }} /></i>}
                </div>
              })}
            </div>
          </div>
          <Tilt className="report" max={4}>
            <div className="report-top"><span className="kicker">Root cause · AI-generated · advisory</span><span className="report-conf">confidence {shown >= 3 ? '60 %' : '—'}</span></div>
            <div className="rca-mini" aria-hidden="true">
              <div>{STAGES.map((s, i) => <i key={s.k} className={i < shown ? 'is-done' : i === shown ? 'is-run' : ''} />)}</div>
              <span>{shown < STAGES.length ? <>Stage {shown + 1}/{STAGES.length} · <b>{STAGES[shown].k}</b></> : <b>Report ready</b>}</span>
            </div>
            <AnimatePresence mode="wait">
              {shown < 3
                ? <motion.div key={`stage-${shown}`} className="stage-panel" initial={{ opacity: 0, y: 14, filter: 'blur(6px)' }} animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }} exit={{ opacity: 0, y: -10, filter: 'blur(6px)' }} transition={{ duration: 0.45, ease: EASE }}>
                  <StagePanel stage={shown} />
                </motion.div>
                : <motion.div key="report" initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.5, ease: EASE }}>
                  <h3>A line-to-line short circuit on the Krishnagiri–Dharmapuri line at bus 2 is the most likely cause.</h3>
                  <div className="report-cols">
                    <motion.div animate={{ opacity: shown >= 4 ? 1 : 0.15 }} transition={{ duration: 0.5 }}>
                      <b className="lime">Supports</b>
                      <p>Voltage at bus 2 fell to 0.57 p.u.</p><p>Line loading jumped to 390 %</p><p>Relay log matches the frame window</p>
                    </motion.div>
                    <motion.div animate={{ opacity: shown >= 4 ? 1 : 0.15 }} transition={{ duration: 0.5, delay: 0.15 }}>
                      <b>Against / missing</b>
                      <p>No per-phase currents</p><p>Weather shows no lightning</p><p>Single snapshot, no time series</p>
                    </motion.div>
                  </div>
                </motion.div>}
            </AnimatePresence>
            <motion.div className="report-verify" animate={{ opacity: shown >= 5 ? 1 : 0.15 }} transition={{ duration: 0.5 }}>
              <b>Verify next</b>
              <ol><li>Pull breaker records for the 10 s window</li><li>Check negative-sequence components at bus 2</li><li>Dispatch a line patrol if relays agree</li></ol>
            </motion.div>
          </Tilt>
        </div>
      </div>
    </div>
    <div className="wrap">
      <motion.div ref={ref} className="agents-shot" style={{ y: shotY }}>
        <Frame src="/shots/rca.webp" alt="RCA agents screen with stage tracker, root cause, supporting and conflicting evidence" label="agenticgrid / rca-agents" />
      </motion.div>
    </div>
  </section>
}

/* ================================================================== MCP */
export function Mcp() {
  const paths = {
    a1: 'M190,90 C290,90 300,170 400,170',
    a2: 'M190,250 C290,250 300,170 400,170',
    b1: 'M550,170 C650,170 660,90 760,90',
    b2: 'M550,170 C650,170 660,250 760,250',
  }
  return <section className="mcp" id="mcp">
    <div className="wrap">
      <div className="sec-head">
        <Eyebrow index="04" text="MODEL CONTEXT PROTOCOL" />
        <Reveal as="h2" text="Agents reach data through one guarded gateway." />
        <Rise delay={0.2}><p className="lede">The knowledge base and the grid graph are exposed as typed, read-only MCP tools. The backend discovers them, filters out anything that writes, and makes every call itself, so the language model never touches a database directly.</p></Rise>
      </div>
      <Rise>
        <div className="mcp-map">
          <svg viewBox="0 0 950 340" className="mcp-svg" aria-hidden="true">
            {Object.entries(paths).map(([k, d]) => <g key={k}>
              <path d={d} className="mcp-path" />
              <path d={d} className="mcp-path-glow" />
              {[0, 1, 2].map((j) => <circle key={j} r="3.5" className="mcp-packet">
                <animateMotion dur={`${2.4 + j * 0.15}s`} begin={`${j * 0.8}s`} repeatCount="indefinite" path={d} keyPoints={k.startsWith('a') ? '0;1' : '0;1'} keyTimes="0;1" />
              </circle>)}
            </g>)}
          </svg>
          <div className="mcp-node is-l1"><Sparkles size={18} /><b>RCA context gatherer</b><span>bus subgraph lookup</span></div>
          <div className="mcp-node is-l2"><Search size={18} /><b>Amply</b><span>planned tool calls</span></div>
          <div className="mcp-core">
            <span className="mcp-core-ring" /><span className="mcp-core-ring is-2" />
            <ShieldCheck size={26} />
            <b>MCP client</b>
            <span>discover · allow-list · call</span>
          </div>
          <div className="mcp-node is-r1"><BookOpen size={18} /><b>Qdrant MCP</b><span>search_grid_knowledge · get_document_context · list_knowledge_sources</span></div>
          <div className="mcp-node is-r2"><Network size={18} /><b>Neo4j MCP</b><span>get_neo4j_schema · read_neo4j_cypher</span></div>
        </div>
      </Rise>
      <div className="guards">
        {[
          { i: Timer, h: 'Discovery cache', b: 'Tool names and schemas cached for 30 s; every call times out at 60 s.' },
          { i: Lock, h: 'Allow-list', b: 'Write tools are filtered out before the model ever sees them. The Neo4j server runs read-only.' },
          { i: Database, h: 'Bounded calls', b: 'At most three tool calls per question; generated Cypher has no write clauses and LIMIT ≤ 50.' },
          { i: RefreshCw, h: 'Fails soft', b: 'If a server is down, RCA falls back to the in-memory grid model and retries in 60 s.' },
        ].map(({ i: Icon, h, b }, k) => <Rise key={h} delay={k * 0.08}><Spot className="guard"><Icon size={22} /><b>{h}</b><p>{b}</p></Spot></Rise>)}
      </div>
    </div>
  </section>
}

/* ================================================================== TWIN (TVAD) */
const ROUNDS = [
  { label: 'Round 0 · LLM proposes', hyp: 'Line 16–17 out of service', r: 3.84, bars: [0.92, 0.75, 0.66, 0.58, 0.41, 0.3], verdict: null as null | 'ok' | 'esc' },
  { label: 'Round 1 · LLM revises', hyp: 'Line 16–17 out + load step at bus 21 (×1.4)', r: 1.12, bars: [0.2, 0.16, 0.22, 0.12, 0.18, 0.1], verdict: null },
  { label: 'M2 · accept or escalate', hyp: 'Line 16–17 out + load step at bus 21 (×1.4)', r: 1.12, bars: [0.2, 0.16, 0.22, 0.12, 0.18, 0.1], verdict: 'ok' as const },
]
const LOOP = [
  { i: Sparkles, t: 'Propose', s: 'LLM names a typed fault set' },
  { i: Zap, t: 'Simulate', s: 'AC power flow on the twin' },
  { i: TriangleAlert, t: 'Score', s: 'residual per PMU bus' },
  { i: RefreshCw, t: 'Revise', s: 'LLM sees what is unexplained' },
]

export function Twin() {
  const box = useRef<HTMLDivElement>(null)
  const inView = useInView(box, { margin: '-15% 0px' })
  const pin = usePin(6, 42)
  const timedK = useLoop(ROUNDS.length, 2600, inView && !pin.enabled)
  const timedLoop = useLoop(LOOP.length, 1100, inView && !pin.enabled)
  const k = pin.enabled ? [0, 0, 0, 1, 1, 2][pin.step] : timedK
  const loopStep = pin.enabled ? [0, 1, 2, 3, 1, 2][pin.step] : timedLoop
  const R = ROUNDS[k]
  return <section className={`twin ${pin.enabled ? 'has-pin' : ''}`} id="twin">
    <div className="twin-bg" aria-hidden="true" />
    <div ref={pin.ref as never} className={`pin-zone ${pin.enabled ? 'is-on' : ''}`} style={{ height: pin.height }}>
    <div className="pin-inner">
    {pin.enabled && <PinRail progress={pin.progress} step={pin.step} steps={6} label="TVAD loop" />}
    <div className="wrap">
      <div className="sec-head">
        <Eyebrow index="05" text="VERIFY · TVAD" />
        <Reveal as="h2" text="The AI may guess. The twin decides." />
        <Rise delay={0.2}><p className="lede">Every cause an agent proposes is re-simulated on a pandapower digital twin of the grid. The twin scores how well it explains the measurements, sends the unexplained buses back for revision, and only a diagnosis inside a calibrated error bound is shown as verified. Otherwise it goes to a person.</p></Rise>
      </div>
      <div className="twin-grid" ref={box}>
        <div className="loop">
          <div className="loop-ring">
            <motion.span className="loop-orb" animate={{ rotate: loopStep * 90 }} transition={{ duration: 0.9, ease: EASE }}><i /></motion.span>
          </div>
          {LOOP.map(({ i: Icon, t, s }, j) => <div key={t} className={`loop-node n${j} ${j === loopStep ? 'is-on' : ''}`}>
            <span><Icon size={18} /></span><b>{t}</b><small>{s}</small>
          </div>)}
          <div className="loop-core"><b>TVAD</b><span>twin-verified<br />agentic diagnosis</span></div>
        </div>
        <div className="residual">
          <div className="residual-head">
            <AnimatePresence mode="wait"><motion.span key={R.label} className="kicker" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }}>{R.label}</motion.span></AnimatePresence>
            <span className="residual-r"><small>illustrative case</small> r = <motion.b key={R.r} initial={{ opacity: 0 }} animate={{ opacity: 1 }}>{R.r.toFixed(2)}</motion.b></span>
          </div>
          <AnimatePresence mode="wait"><motion.h3 key={R.hyp} initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 10 }} transition={{ duration: 0.4 }}>{R.hyp}</motion.h3></AnimatePresence>
          <div className="bars">
            {R.bars.map((v, j) => <div key={j} className="bar">
              <span>Bus {[16, 17, 21, 15, 24, 14][j]}</span>
              <div><motion.i animate={{ width: `${v * 100}%` }} className={v > 0.35 ? 'is-bad' : ''} transition={{ duration: 0.8, ease: EASE }} /></div>
              <small>{v > 0.35 ? 'unexplained' : 'explained'}</small>
            </div>)}
          </div>
          <AnimatePresence mode="wait">
            {R.verdict === 'ok'
              ? <motion.div key="v" className="verdict is-ok" initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0 }} transition={{ type: 'spring', stiffness: 300, damping: 18 }}>
                <ShieldCheck size={20} /><div><b>Verified</b><span>r is below the threshold calibrated for this operating condition</span></div></motion.div>
              : <motion.div key="w" className="verdict" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
                <CircleDashed size={20} className="spin" /><div><b>Checking</b><span>too many buses unexplained, sending the residual table back to the LLM</span></div></motion.div>}
          </AnimatePresence>
        </div>
      </div>
    </div>
    </div>
    </div>
    <div className="wrap">
      <div className="twin-pillars">
        {[
          { m: 'M1', h: 'Propose · verify · revise', b: 'Typed hypotheses only. Equipment that does not exist is rejected before it can reach the simulator.' },
          { m: 'M2', h: 'Accept or escalate', b: 'Thresholds calibrated per operating condition, so at most 10 % of accepted diagnoses are wrong.' },
          { m: 'M3', h: 'Check the remedy', b: 'Corrective actions are rehearsed in the twin, and withheld whenever the diagnosis was not accepted.' },
        ].map((x, j) => <Rise key={x.m} delay={j * 0.1}><Spot className="pillar"><span className="pillar-m">{x.m}</span><b>{x.h}</b><p>{x.b}</p></Spot></Rise>)}
      </div>
      <Rise><Frame src="/shots/twin.webp" alt="Twin verification screen showing the diagnosis, plausible set, residual per PMU bus and remedy" label="agenticgrid / twin-agents" className="twin-shot" /></Rise>
    </div>
  </section>
}

/* ================================================================== AMPLY */
const CHATS = [
  { q: 'Which lines near Madurai are most exposed to heavy rain tonight?', tools: ['route · grid question', 'read_neo4j_cypher', 'weather · Open-Meteo'], a: 'The grid graph tags the lines out of Madurai that are EXPOSED_TO flooding, and the forecast for the district is checked live. The more heavily loaded of those lines is the one to watch tonight.', src: ['Neo4j · grid graph', 'Open-Meteo'] },
  { q: 'What does the grid code say about voltage limits on a 400 kV bus?', tools: ['route · standards question', 'search_grid_knowledge', 'get_document_context'], a: 'The indexed CEA grid standards give an operating band for 400 kV buses and a tighter one for emergencies. The passage is on the page cited below, with the surrounding pages available for context.', src: ['Qdrant · CEA standards', 'page context'] },
]

export function Amply() {
  const box = useRef<HTMLDivElement>(null)
  const inView = useInView(box, { margin: '-20% 0px' })
  const [c, setC] = useState(0)
  const [phase, setPhase] = useState(0) // 0 typing q, 1 tools, 2 answer
  const [typed, setTyped] = useState('')
  const [ans, setAns] = useState('')
  const [tools, setTools] = useState(0)
  const pin = usePin(6, 45)
  useMotionValueEvent(pin.progress, 'change', (v) => {
    if (!pin.enabled) return
    const ci = v < 0.5 ? 0 : 1
    const lp = Math.max(0, Math.min(1, (v - ci * 0.5) / 0.5))
    const ch = CHATS[ci]
    const cl = (x: number) => Math.max(0, Math.min(1, x))
    const words = ch.a.split(' ')
    setC(ci)
    setTyped(ch.q.slice(0, Math.round(ch.q.length * cl(lp / 0.22))))
    setPhase(lp < 0.26 ? 0 : lp < 0.5 ? 1 : 2)
    setTools(Math.floor(cl((lp - 0.26) / 0.22) * ch.tools.length + (lp >= 0.48 ? ch.tools.length : 0)))
    setAns(words.slice(0, Math.round(words.length * cl((lp - 0.5) / 0.32))).join(' '))
  })
  useEffect(() => {
    if (!inView || pin.enabled) return
    const chat = CHATS[c]
    let alive = true
    const timers: number[] = []
    const at = (ms: number, f: () => void) => timers.push(window.setTimeout(() => alive && f(), ms))
    setPhase(0); setTyped(''); setAns(''); setTools(0)
    chat.q.split('').forEach((_, i) => at(i * 28, () => setTyped(chat.q.slice(0, i + 1))))
    const t0 = chat.q.length * 28 + 300
    at(t0, () => setPhase(1))
    chat.tools.forEach((_, i) => at(t0 + 200 + i * 650, () => setTools(i + 1)))
    const t1 = t0 + 200 + chat.tools.length * 650 + 200
    at(t1, () => setPhase(2))
    const words = chat.a.split(' ')
    words.forEach((_, i) => at(t1 + i * 55, () => setAns(words.slice(0, i + 1).join(' '))))
    at(t1 + words.length * 55 + 3200, () => setC((v) => (v + 1) % CHATS.length))
    return () => { alive = false; timers.forEach(clearTimeout) }
  }, [c, inView, pin.enabled])
  const chat = CHATS[c]
  return <section className={`amply ${pin.enabled ? 'has-pin' : ''}`} id="amply">
    <div ref={pin.ref as never} className={`pin-zone ${pin.enabled ? 'is-on' : ''}`} style={{ height: pin.height }}>
    <div className="pin-inner">
    {pin.enabled && <PinRail progress={pin.progress} step={pin.step} steps={6} label="Amply" />}
    <div className="wrap amply-grid">
      <div className="sec-head is-left">
        <Eyebrow index="06" text="ASK · AMPLY" />
        <Reveal as="h2" text="Ask the grid anything. It answers from tools, not memory." />
        <Rise delay={0.2}><p className="lede">Amply is a second LangGraph for free-form questions. It routes the question, plans up to three read-only tool calls over MCP, and streams an answer that labels every source it used.</p></Rise>
        <Rise delay={0.3}>
          <ul className="amply-steps">
            {['Route', 'Plan', 'Execute', 'Synthesize'].map((s, i) => <li key={s} className={(phase === 0 && i === 0) || (phase === 1 && (i === 1 || i === 2)) || (phase === 2 && i === 3) ? 'is-on' : ''}><span>{String(i + 1).padStart(2, '0')}</span>{s}</li>)}
          </ul>
        </Rise>
      </div>
      <Tilt className="chat" max={5}>
        <div ref={box} className="chat-in">
          <div className="chat-head"><span className="chat-av"><Sparkles size={16} /></span><div><b>Amply</b><span>illustrative conversation · read-only tools</span></div><i className="pulse-dot" /></div>
          <div className="chat-body">
            <div className="msg is-user">{typed}<i className="caret" /></div>
            <AnimatePresence>
              {phase >= 1 && <motion.div className="tools" initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0 }}>
                {chat.tools.map((t, i) => <motion.span key={t} className={`tool ${i < tools ? 'is-done' : ''}`} initial={{ opacity: 0, x: -8 }} animate={{ opacity: i < tools + 1 ? 1 : 0, x: 0 }}>
                  {i < tools ? <Check size={12} strokeWidth={3} /> : <CircleDashed size={12} className="spin" />}{t}
                </motion.span>)}
              </motion.div>}
            </AnimatePresence>
            {phase >= 2 && <motion.div className="msg is-bot" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
              {ans}
              {ans.length === chat.a.length && <motion.div className="srcs" initial={{ opacity: 0 }} animate={{ opacity: 1 }}>{chat.src.map((s) => <span key={s}>{s.includes('Open') ? <CloudSun size={11} /> : <Database size={11} />}{s}</span>)}</motion.div>}
            </motion.div>}
          </div>
          <div className="chat-input"><span>Ask about this screen or the grid</span><i><Sparkles size={14} /></i></div>
        </div>
      </Tilt>
    </div>
    </div>
    </div>
  </section>
}
