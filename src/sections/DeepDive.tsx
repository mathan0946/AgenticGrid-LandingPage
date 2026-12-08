import { useEffect, useMemo, useRef, useState } from 'react'
import { AnimatePresence, motion, useInView } from 'motion/react'
import { BookOpen, Check, CloudSun, Cpu, Database, FileJson, History, Lock, Network, Radio, ShieldCheck, Sparkles, type LucideIcon } from 'lucide-react'
import { EASE, Eyebrow, PinRail, Reveal, Rise, Spot, scrollToPinStep, usePin } from '../components/fx'

/* =====================================================================
   1 · MEET THE AGENTS: three LangGraph workflows, explorable
   ===================================================================== */
type GNode = { id: string; x: number; y: number; label: string; kind: 'io' | 'llm' | 'tool' | 'gate'; icon?: LucideIcon
  role: string; reads: string[]; writes: string[]; notes: string[] }
type Graph = { key: string; name: string; sub: string; trigger: string; nodes: GNode[]; edges: Array<[string, string, string?]>; order: string[] }

const GRAPHS: Graph[] = [
  {
    key: 'rca', name: 'RCA pipeline', sub: 'gather_context → lead_diagnostic → investigator → synthesis', trigger: 'Started by the operator on a selected event',
    order: ['event', 'context', 'lead', 'investigator', 'synthesis', 'report'],
    nodes: [
      { id: 'event', x: 70, y: 180, label: 'Event', kind: 'io', role: 'The flagged frame the operator chose to diagnose.', reads: ['PMU snapshot', 'detector errors'], writes: ['anomaly_payload', 'ranked_probabilities', 'bus_id · line_id'], notes: ['Detector and classifier output arrive with the event', 'Nothing runs until an operator asks'] },
      { id: 'context', x: 260, y: 180, label: 'Context gatherer', kind: 'tool', icon: Network, role: 'Collects evidence in parallel. No LLM, so it is fast and cannot hallucinate.', reads: ['bus_id', 'line_id', 'map location'], writes: ['graph_evidence', 'weather_context', 'knowledge_passages', 'similar_incidents'], notes: ['Topology through the Neo4j MCP server', 'Live weather and terrain at the substation', 'Knowledge passages from Qdrant', 'Similar past incidents with the operator’s verdicts', 'Each source may fail; the report says which'] },
      { id: 'lead', x: 450, y: 180, label: 'Lead diagnostic', kind: 'llm', icon: Sparkles, role: 'Forms one falsifiable hypothesis grounded in power-system physics.', reads: ['PMU snapshot', 'classifier ranking', 'knowledge passages', 'past incidents'], writes: ['hypothesis', 'physics_reasoning', 'suspected_fault_type', 'confidence', 'next_checks'], notes: ['Symmetrical components, sag and swell thresholds in the prompt', 'Must name what would disprove it'] },
      { id: 'investigator', x: 640, y: 180, label: 'Investigator', kind: 'llm', icon: Sparkles, role: 'Cross-examines the hypothesis against topology, ratings and weather.', reads: ['lead hypothesis', 'graph evidence', 'weather + terrain'], writes: ['environmental_correlation', 'equipment_vulnerability', 'reweighted_probabilities', 'final_fault_type', 'final_confidence'], notes: ['Re-weights classifier probabilities using weather and vegetation', 'Weather coincidence is never treated as cause'] },
      { id: 'synthesis', x: 830, y: 180, label: 'Synthesis', kind: 'llm', icon: Sparkles, role: 'Writes the operator briefing and advisory next steps.', reads: ['everything above'], writes: ['executive_summary', 'evidence_for', 'evidence_against_or_missing', 'verification_steps', 'primary / secondary action'], notes: ['Never claims an action was executed', 'No breaker, shedding or dispatch command is issued'] },
      { id: 'report', x: 830, y: 320, label: 'Report', kind: 'io', role: 'The advisory report shown on the RCA screen.', reads: ['synthesis_output'], writes: ['RCA case', 'trace of every agent'], notes: ['Operator can mark it reviewed', 'Their verdict becomes a past incident for next time'] },
    ],
    edges: [['event', 'context'], ['context', 'lead'], ['lead', 'investigator'], ['investigator', 'synthesis'], ['synthesis', 'report']],
  },
  {
    key: 'amply', name: 'Amply chat', sub: 'route → plan → execute_mcp → synthesize', trigger: 'Started by any question typed into Amply',
    order: ['q', 'route', 'plan', 'exec', 'synth'],
    nodes: [
      { id: 'q', x: 70, y: 180, label: 'Question', kind: 'io', role: 'What the operator typed, plus the screen they are on and recent chat history.', reads: ['message', 'screen', 'history'], writes: ['question'], notes: ['Follow-ups like “and that line?” are rewritten using history'] },
      { id: 'route', x: 250, y: 180, label: 'Route', kind: 'gate', icon: Radio, role: 'Classifies the intent so simple questions skip the tools.', reads: ['question', 'screen'], writes: ['intent'], notes: ['greeting · screen · graph · knowledge · mixed · general', 'Greetings and “what is on this screen” go straight to the answer'] },
      { id: 'plan', x: 440, y: 110, label: 'Plan', kind: 'llm', icon: Sparkles, role: 'Chooses up to three read-only tool calls from the tools discovered over MCP.', reads: ['intent', 'available_tools'], writes: ['tool_calls (≤ 3)'], notes: ['Clear intents get a fixed plan, others are planned by the model', 'Each call must match a real server and tool'] },
      { id: 'exec', x: 630, y: 110, label: 'Execute MCP', kind: 'tool', icon: Database, role: 'Runs the planned calls through the backend MCP client.', reads: ['tool_calls'], writes: ['tool_results'], notes: ['Cypher is written from the live schema', 'One self-repair pass if a query errors or returns nothing'] },
      { id: 'synth', x: 820, y: 180, label: 'Synthesize', kind: 'llm', icon: Sparkles, role: 'Streams the answer token by token with a label for every source used.', reads: ['tool_results', 'screen'], writes: ['answer', 'sources', 'follow_ups'], notes: ['Streams over Server-Sent Events', 'Suggests follow-up questions'] },
    ],
    edges: [['q', 'route'], ['route', 'plan', 'tools needed'], ['plan', 'exec'], ['exec', 'synth'], ['route', 'synth', 'greeting / screen']],
  },
  {
    key: 'tvad', name: 'TVAD loop', sub: 'propose → verify → revise ↺ → accept or escalate', trigger: 'Runs on a fault to produce a verified diagnosis',
    order: ['case', 'propose', 'verify', 'revise', 'verify', 'm2'],
    nodes: [
      { id: 'case', x: 70, y: 180, label: 'Fault case', kind: 'io', role: 'Measured change at every PMU, plus the operating condition.', reads: ['PMU deltas', 'model mismatch level', 'frames averaged'], writes: ['situation', 'deviation table'], notes: ['A single-fault search seeds the first round'] },
      { id: 'propose', x: 260, y: 180, label: 'Propose', kind: 'llm', icon: Sparkles, role: 'The LLM names typed fault sets, one or two events each, up to five per round.', reads: ['deviation table', 'search seeds'], writes: ['pending hypotheses'], notes: ['Nine event kinds it may name', 'Equipment that does not exist is rejected', 'May answer “undetermined”'] },
      { id: 'verify', x: 470, y: 180, label: 'Verify (twin)', kind: 'tool', icon: Cpu, role: 'Re-simulates each hypothesis with AC power flow and scores the residual. No LLM.', reads: ['pending hypotheses'], writes: ['verified (h, r, residual per bus)'], notes: ['r = RMS of z; about 1 is a perfect fit', 'Magnitudes fitted over five severity levels', 'Stops at r ≤ 1.5, two rounds or 120 solves'] },
      { id: 'revise', x: 470, y: 320, label: 'Revise', kind: 'llm', icon: Sparkles, role: 'The LLM sees the best hypotheses and which buses they leave unexplained.', reads: ['residual tables (top 8)'], writes: ['new hypotheses'], notes: ['Up to two revision rounds'] },
      { id: 'm2', x: 690, y: 180, label: 'M2 accept?', kind: 'gate', icon: ShieldCheck, role: 'Compares the best residual with a threshold calibrated for this operating condition.', reads: ['best r', 'operating bucket'], writes: ['Verified or Escalated'], notes: ['At most 10 % of accepted diagnoses are wrong', 'Otherwise the operator decides'] },
      { id: 'm3', x: 880, y: 180, label: 'M3 remedy', kind: 'tool', icon: Cpu, role: 'Rehearses corrective actions on the twin and picks the safest.', reads: ['diagnosis'], writes: ['remedy (applied only if accepted)'], notes: ['Five candidate action types', 'Shown but never applied when M2 rejects'] },
    ],
    edges: [['case', 'propose'], ['propose', 'verify'], ['verify', 'revise', 'r too high'], ['revise', 'verify'], ['verify', 'm2', 'stop'], ['m2', 'm3']],
  },
]

function edgePath(a: GNode, b: GNode) {
  if (a.y === b.y) return `M${a.x},${a.y} L${b.x},${b.y}`
  const mx = (a.x + b.x) / 2
  if (a.x === b.x) {
    const off = a.y < b.y ? 34 : -34
    return `M${a.x + off},${a.y} C${a.x + off * 2.2},${(a.y + b.y) / 2} ${b.x + off * 2.2},${(a.y + b.y) / 2} ${b.x + off},${b.y}`
  }
  return `M${a.x},${a.y} C${mx},${a.y} ${mx},${b.y} ${b.x},${b.y}`
}

const STARTS = [0, 6, 11]
const ROSTER_STEPS = 17

export function AgentRoster() {
  const [g0, setG] = useState(0)
  const pin = usePin(ROSTER_STEPS, 24, { mobile: false })
  const g = pin.enabled ? (pin.step >= STARTS[2] ? 2 : pin.step >= STARTS[1] ? 1 : 0) : g0
  const graph = GRAPHS[g]
  const box = useRef<HTMLDivElement>(null)
  const inView = useInView(box, { margin: '-20% 0px' })
  const [tick0, setTick] = useState(0)
  const [picked, setPicked] = useState<string | null>(null)
  useEffect(() => { setTick(0); setPicked(null) }, [g])
  useEffect(() => { setPicked(null) }, [pin.step])
  useEffect(() => {
    if (!inView || picked || pin.enabled) return
    const t = setInterval(() => setTick((v) => v + 1), 1400)
    return () => clearInterval(t)
  }, [inView, picked, g, pin.enabled])
  const tick = pin.enabled ? pin.step - STARTS[g] : tick0
  const activeId = picked ?? graph.order[tick % graph.order.length]
  const node = graph.nodes.find((n) => n.id === activeId)!
  const byId = useMemo(() => Object.fromEntries(graph.nodes.map((n) => [n.id, n])), [graph])
  const prevId = picked || (pin.enabled && tick === 0) ? null : graph.order[(tick - 1 + graph.order.length) % graph.order.length]
  // phones: the graph is wider than the card, so keep the highlighted node in view
  const card = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const el = card.current
    if (!el || el.scrollWidth <= el.clientWidth + 4) return
    const n = graph.nodes.find((x) => x.id === activeId)
    if (!n) return
    const scale = el.scrollWidth / 950
    el.scrollTo({ left: Math.max(0, n.x * scale - el.clientWidth / 2), behavior: 'smooth' })
  }, [activeId, graph])
  const pickGraph = (i: number) => (pin.enabled ? scrollToPinStep(pin.ref.current, STARTS[i], ROSTER_STEPS) : setG(i))

  return <section className={`roster ${pin.enabled ? 'has-pin' : ''}`} id="agents-roster">
    <div ref={pin.ref as never} className={`pin-zone ${pin.enabled ? 'is-on' : ''}`} style={{ height: pin.height }}>
    <div className="pin-inner">
    {pin.enabled && <PinRail progress={pin.progress} step={pin.step} steps={ROSTER_STEPS} label={graph.name} />}
    <div className="wrap">
      <div className="sec-head">
        <Eyebrow index="03·B" text="MEET THE AGENTS" />
        <Reveal as="h2" text="Three agent workflows, each a graph you can read." />
        <Rise delay={0.2}><p className="lede">Every agent is a node in a LangGraph state machine: it reads from a shared state, writes its structured output back, and hands over to the next node. Scroll to walk each workflow, or click any node to see what it reads, writes and may not do.</p></Rise>
      </div>
      <div className="tabs" role="tablist">
        {GRAPHS.map((x, i) => <button key={x.key} role="tab" aria-selected={g === i} className={g === i ? 'is-on' : ''} onClick={() => pickGraph(i)}>
          {g === i && <motion.span layoutId="tab-pill" className="tab-pill" transition={{ type: 'spring', stiffness: 380, damping: 30 }} />}
          <span>{x.name}</span>
        </button>)}
      </div>
      <div className="roster-grid" ref={box}>
        <div className="graph-card" ref={card}>
          <div className="graph-head"><span className="kicker">{graph.trigger}</span><code>{graph.sub}</code></div>
          <AnimatePresence mode="wait">
            <motion.svg key={graph.key} viewBox="0 50 950 340" className="graph-svg" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.35 }}>
              {graph.edges.map(([a, b, label], i) => {
                const d = edgePath(byId[a], byId[b])
                const hot = prevId === a && activeId === b
                return <g key={i}>
                  <path d={d} className="g-edge" markerEnd="url(#arrow)" />
                  <motion.path d={d} className="g-edge-hot" initial={{ pathLength: 0, opacity: 0 }} animate={{ pathLength: hot ? 1 : 0, opacity: hot ? 1 : 0 }} transition={{ duration: 0.7, ease: EASE }} />
                  {label && <text x={(byId[a].x + byId[b].x) / 2} y={(byId[a].y + byId[b].y) / 2 + (byId[a].y === byId[b].y ? -12 : byId[a].x === byId[b].x ? 0 : -10)} dx={byId[a].x === byId[b].x ? 92 : 0} className="g-edge-label">{label}</text>}
                </g>
              })}
              <defs><marker id="arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0,0 L10,5 L0,10 z" fill="#3a433d" /></marker></defs>
              {graph.nodes.map((n) => {
                const on = n.id === activeId
                return <g key={n.id} className={`g-node k-${n.kind} ${on ? 'is-on' : ''}`} transform={`translate(${n.x},${n.y})`} onClick={() => setPicked(n.id === picked ? null : n.id)} data-cursor="inspect">
                  {on && <motion.circle r="46" className="g-halo" initial={{ scale: 0.6, opacity: 0.9 }} animate={{ scale: 1.25, opacity: 0 }} transition={{ duration: 1.3, repeat: Infinity }} />}
                  {n.kind === 'gate'
                    ? <rect x="-30" y="-30" width="60" height="60" rx="10" transform="rotate(45)" className="g-shape" />
                    : <rect x="-62" y="-26" width="124" height="52" rx={n.kind === 'io' ? 26 : 14} className="g-shape" />}
                  <text y="5" className="g-label">{n.label}</text>
                  <text y={n.kind === 'gate' ? 58 : 44} className="g-kind">{n.kind === 'llm' ? 'LLM agent' : n.kind === 'tool' ? 'tools · no LLM' : n.kind === 'gate' ? 'decision' : 'input / output'}</text>
                </g>
              })}
            </motion.svg>
          </AnimatePresence>
          <div className="graph-legend"><span><i className="k-llm" />LLM agent</span><span><i className="k-tool" />tools, no LLM</span><span><i className="k-gate" />decision</span><span><i className="k-io" />input / output</span>
            <em>{picked ? 'Click the node again to resume' : 'Click a node to inspect it'}</em></div>
        </div>
        <AnimatePresence mode="wait">
          <motion.aside key={graph.key + node.id} className="inspector" initial={{ opacity: 0, x: 24 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -24 }} transition={{ duration: 0.4, ease: EASE }}>
            <span className={`insp-kind k-${node.kind}`}>{node.kind === 'llm' ? 'LLM agent' : node.kind === 'tool' ? 'Tool node · no LLM' : node.kind === 'gate' ? 'Decision node' : 'Input / output'}</span>
            <h3>{node.label}</h3>
            <p className="insp-role">{node.role}</p>
            <div className="insp-io">
              <div><b>Reads</b>{node.reads.map((r) => <code key={r}>{r}</code>)}</div>
              <div><b>Writes</b>{node.writes.map((r) => <code key={r} className="is-w">{r}</code>)}</div>
            </div>
            <ul>{node.notes.map((t) => <li key={t}><Check size={14} />{t}</li>)}</ul>
          </motion.aside>
        </AnimatePresence>
      </div>
    </div>
    </div>
    </div>
  </section>
}

/* =====================================================================
   2 · ENGINE ROOM: what happens inside every agent call
   ===================================================================== */
const TRACE = [
  { t: '00.00', k: 'state', m: 'investigator ← lead_hypothesis, graph_evidence, weather_context' },
  { t: '00.02', k: 'prompt', m: 'system prompt + case data + “one JSON object, ≤ 90 words per field”' },
  { t: '00.03', k: 'engine', m: 'site-wide engine → Claude · Sonnet 5.5' },
  { t: '01.40', k: 'stream', m: 'token deltas → SSE → RCA screen (live typing)' },
  { t: '09.41', k: 'parse', m: 'JSON parsed · 6 fields · schema v2' },
  { t: '09.42', k: 'trace', m: 'engine, model, 9.4 s, tokens in / out, raw response kept' },
  { t: '09.42', k: 'state', m: 'investigator → final_fault_type, final_confidence, reweighted_probabilities' },
]

export function EngineRoom() {
  const box = useRef<HTMLDivElement>(null)
  const inView = useInView(box, { margin: '-20% 0px' })
  const [n, setN] = useState(0)
  useEffect(() => {
    if (!inView) return
    const t = setInterval(() => setN((v) => (v >= TRACE.length + 3 ? 0 : v + 1)), 700)
    return () => clearInterval(t)
  }, [inView])
  const steps: Array<{ i: LucideIcon; h: string; b: string }> = [
    { i: Database, h: 'Read shared state', b: 'Each agent receives only the state keys it needs, never the whole conversation.' },
    { i: FileJson, h: 'Strict JSON contract', b: 'One JSON object, concise fields, short lists. Shorter answers stream faster and are easier to check.' },
    { i: Cpu, h: 'Site-wide engine', b: 'Claude, Gemini or a local Ollama model, chosen once for the whole site from the header.' },
    { i: ShieldCheck, h: 'Deterministic fallback', b: 'If no engine answers or the JSON will not parse, a conservative template fills every field and says so.' },
    { i: Radio, h: 'Live trace', b: 'Every agent’s output, raw response, engine, model, timing and token counts are kept and streamed to the UI.' },
  ]
  return <section className="engine" id="engine">
    <div className="wrap engine-grid">
      <div>
        <Eyebrow index="03·C" text="INSIDE EVERY AGENT CALL" />
        <Reveal as="h2" className="engine-title" text="The same disciplined loop, every time." />
        <div className="engine-steps">
          {steps.map(({ i: Icon, h, b }, k) => <Rise key={h} delay={k * 0.06}><div className="estep"><span><Icon size={18} /></span><div><b>{h}</b><p>{b}</p></div></div></Rise>)}
        </div>
      </div>
      <Rise>
        <div className="term" ref={box}>
          <div className="term-bar"><span className="frame-dots"><i /><i /><i /></span><span>example trace · rca · investigator</span><i className="pulse-dot" /></div>
          <div className="term-body">
            {TRACE.slice(0, Math.min(n, TRACE.length)).map((l, i) => <motion.div key={i + '-' + l.t} className="term-line" initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.3 }}>
              <span className="tl-t">{l.t}s</span><span className={`tl-k k-${l.k}`}>{l.k}</span><span className="tl-m">{l.m}</span>
            </motion.div>)}
            {n <= TRACE.length && <span className="term-caret" />}
          </div>
          <div className="term-engines">
            {['Claude', 'Gemini', 'Ollama', 'Template'].map((e, i) => <span key={e} className={i === 0 ? 'is-on' : ''}>{i === 3 ? <History size={12} /> : <Sparkles size={12} />}{e}{i === 3 ? ' fallback' : ''}</span>)}
          </div>
        </div>
      </Rise>
    </div>
  </section>
}

/* =====================================================================
   3 · ANATOMY OF A TOOL CALL: sequence diagram, step by step
   ===================================================================== */
const LANES = ['Amply graph', 'MCP client', 'Neo4j MCP server', 'Neo4j Aura']
const SEQ: Array<{ from: number; to: number; label: string; detail: string; code?: string }> = [
  { from: 1, to: 2, label: 'tools/list', detail: 'The backend asks each MCP server which tools it has. The answer is cached for 30 seconds.', code: '{ "jsonrpc": "2.0", "id": 1, "method": "tools/list" }' },
  { from: 2, to: 1, label: 'get_neo4j_schema · read_neo4j_cypher', detail: 'The server runs with --read-only, so the write tool is not even registered.' },
  { from: 1, to: 0, label: 'allow-listed tools only', detail: 'Anything that looks like a write (create, delete, set…) is filtered out before the model sees the list.' },
  { from: 0, to: 1, label: 'plan: read_neo4j_cypher', detail: 'The planner picks at most three calls. Cypher is written from the live schema, with no write clauses and LIMIT ≤ 50.' },
  { from: 1, to: 2, label: 'tools/call', detail: 'Sent as JSON-RPC over Streamable HTTP, with a 60-second timeout.', code: '{ "method": "tools/call", "params": { "name": "read_neo4j_cypher",\n  "arguments": { "query": "MATCH (b:Substation {bus_id: 2})-[r]-(e)\\n    RETURN labels(e), e.id, type(r) LIMIT 50" } } }' },
  { from: 2, to: 3, label: 'EXPLAIN, then READ', detail: 'The server explains the query first and refuses it if the plan writes. Then it runs with READ routing.' },
  { from: 3, to: 2, label: 'rows', detail: 'The graph returns the connected lines, transformers, generator and PMU.' },
  { from: 2, to: 1, label: 'result', detail: 'Returned to the backend. If it errored or came back empty, the client repairs the query once and retries.', code: '[ { "labels(e)": ["TransmissionLine"], "e.id": "Line_2", "type(r)": "FEEDS" },\n  { "labels(e)": ["PMUSensor"], "e.id": "PMU_2", "type(r)": "MONITORS" }, … ]' },
  { from: 1, to: 0, label: 'tool_results → synthesize', detail: 'The answer is written from these rows only, with “Neo4j · grid graph” as its source label.' },
]

export function ToolCall() {
  const box = useRef<HTMLDivElement>(null)
  const inView = useInView(box, { margin: '-20% 0px' })
  const [s0, setS] = useState(0)
  const [auto, setAuto] = useState(true)
  const pin = usePin(SEQ.length, 30, { mobile: false })
  const s = pin.enabled ? pin.step : s0
  const go = (i: number) => { if (pin.enabled) scrollToPinStep(pin.ref.current, (i + SEQ.length) % SEQ.length, SEQ.length); else { setS((i + SEQ.length) % SEQ.length); setAuto(false) } }
  useEffect(() => {
    if (!inView || !auto || pin.enabled) return
    const t = setInterval(() => setS((v) => (v + 1) % SEQ.length), 2300)
    return () => clearInterval(t)
  }, [inView, auto, pin.enabled])
  const lastCode = [...SEQ.slice(0, s + 1)].reverse().find((x) => x.code)?.code
  const laneX = (i: number) => 12.5 + i * 25
  return <section className={`seq ${pin.enabled ? 'has-pin' : ''}`} id="tool-call">
    <div ref={pin.ref as never} className={`pin-zone ${pin.enabled ? 'is-on' : ''}`} style={{ height: pin.height }}>
    <div className="pin-inner">
    {pin.enabled && <PinRail progress={pin.progress} step={pin.step} steps={SEQ.length} label="Tool call" />}
    <div className="wrap">
      <div className="sec-head">
        <Eyebrow index="04·B" text="ANATOMY OF A TOOL CALL" />
        <Reveal as="h2" text="One question, nine hops, zero writes." />
        <Rise delay={0.2}><p className="lede">Follow a real Amply lookup, “what is connected to bus 2?”, from the graph to the database and back. Scroll to follow it hop by hop, or click any step.</p></Rise>
      </div>
      <div className="seq-grid" ref={box}>
        <div className="seq-diagram">
          <div className="lanes">{LANES.map((l, i) => <div key={l} className="lane" style={{ left: `${laneX(i)}%` }}><span>{l}</span><i /></div>)}</div>
          <div className="msgs">
            {SEQ.map((m, i) => {
              const left = Math.min(laneX(m.from), laneX(m.to)), width = Math.abs(laneX(m.to) - laneX(m.from))
              const rtl = m.to < m.from
              return <button key={i} className={`msg-row ${i === s ? 'is-on' : ''} ${i < s ? 'is-past' : ''}`} onClick={() => go(i)} style={{ top: `calc(58px + ${i} * ((100% - 84px) / ${SEQ.length}))` }}>
                <span className="msg-n">{i + 1}</span>
                <span className={`msg-arrow ${rtl ? 'is-rtl' : ''}`} style={{ left: `${left}%`, width: `${width}%` }}>
                  <i />
                  <em>{m.label}</em>
                  {i === s && <motion.b className="msg-packet" initial={{ left: rtl ? '100%' : '0%' }} animate={{ left: rtl ? '0%' : '100%' }} transition={{ duration: 0.9, ease: EASE }} />}
                </span>
              </button>
            })}
          </div>
        </div>
        <div className="seq-side">
          <AnimatePresence mode="wait">
            <motion.div key={s} className="seq-detail" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -12 }} transition={{ duration: 0.35 }}>
              <span className="kicker">Step {s + 1} of {SEQ.length} · {LANES[SEQ[s].from]} → {LANES[SEQ[s].to]}</span>
              <h3>{SEQ[s].label}</h3>
              <p>{SEQ[s].detail}</p>
            </motion.div>
          </AnimatePresence>
          <div className="code">
            <div className="code-bar"><FileJson size={13} />JSON-RPC · Streamable HTTP</div>
            <AnimatePresence mode="wait"><motion.pre key={lastCode} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>{lastCode}</motion.pre></AnimatePresence>
          </div>
          <div className="seq-ctrl">
            <button onClick={() => go(s - 1)}>Prev</button>
            {!pin.enabled && <button className={auto ? 'is-on' : ''} onClick={() => setAuto((a) => !a)}>{auto ? 'Pause' : 'Play'}</button>}
            <button onClick={() => go(s + 1)}>Next</button>
          </div>
        </div>
      </div>
    </div>
    </div>
    </div>
  </section>
}

/* =====================================================================
   4 · THE TWO MCP SERVERS, in detail
   ===================================================================== */
const LABELS = ['Substation', 'TransmissionLine', 'Transformer', 'Generator', 'PMUSensor', 'District', 'Hazard', 'FaultType', 'Incident', 'KnowledgeDocument', 'PowerStation']
const RELS = ['FEEDS', 'SERVES', 'MONITORS', 'GENERATES', 'CONNECTED_TO', 'LOCATED_IN', 'EXPOSED_TO', 'CAN_CAUSE', 'DOCUMENTED_IN']

export function McpServers() {
  return <section className="servers" id="mcp-servers">
    <div className="wrap">
      <div className="sec-head">
        <Eyebrow index="04·C" text="THE MCP SERVERS" />
        <Reveal as="h2" text="Two servers. Typed tools. Read-only, four times over." />
      </div>
      <div className="srv-grid">
        <Rise><Spot className="srv">
          <div className="srv-top"><span className="srv-ic"><BookOpen size={22} /></span><div><span className="kicker">MCP 1 · custom FastMCP</span><h3>AgenticGrid Knowledge</h3></div><code className="srv-port">:8001/mcp</code></div>
          <p className="srv-lede">Semantic search over Indian grid standards and authored Tamil Nadu grid documents, backed by a Qdrant Cloud collection and MiniLM embeddings.</p>
          <div className="tools-list">
            {[
              { sig: 'search_grid_knowledge(query, limit = 5)', b: 'Passages with source PDF, page, chunk and similarity score.', c: 'query ≤ 2,000 chars · limit 1–10' },
              { sig: 'get_document_context(source, page, before = 1, after = 1)', b: 'Every passage around a page, in reading order, so a citation can be read in context.', c: 'up to ±10 pages' },
              { sig: 'list_knowledge_sources()', b: 'Indexed PDFs with page and chunk counts, so Amply can say what it actually knows.', c: 'no arguments' },
            ].map((t) => <div key={t.sig} className="tool-row"><code>{t.sig}</code><p>{t.b}</p><span>{t.c}</span></div>)}
          </div>
          <div className="srv-facts"><span>Streamable HTTP · stateless JSON</span><span>384-D embeddings</span><span>every argument range-checked</span></div>
        </Spot></Rise>
        <Rise delay={0.1}><Spot className="srv">
          <div className="srv-top"><span className="srv-ic"><Network size={22} /></span><div><span className="kicker">MCP 2 · official mcp-neo4j-cypher</span><h3>Grid graph</h3></div><code className="srv-port">:8002/mcp</code></div>
          <p className="srv-lede">The IEEE-39 network and its Tamil Nadu layer as a property graph in Neo4j Aura: assets, districts, hazards, fault types, incidents and the documents behind them.</p>
          <div className="schema">
            <div className="schema-labels">{LABELS.map((l, i) => <motion.span key={l} initial={{ opacity: 0, scale: 0.8 }} whileInView={{ opacity: 1, scale: 1 }} viewport={{ once: true }} transition={{ delay: i * 0.04 }}>{l}</motion.span>)}</div>
            <div className="schema-rels">{RELS.map((r) => <span key={r}>{r}</span>)}</div>
          </div>
          <div className="tools-list">
            <div className="tool-row"><code>get_neo4j_schema()</code><p>Labels, properties and relationships, so Cypher is written against the real graph.</p></div>
            <div className="tool-row"><code>read_neo4j_cypher(query, params)</code><p>Runs a read query with READ routing.</p></div>
            <div className="tool-row is-off"><code>write_neo4j_cypher</code><p>Not registered: the server is started with --read-only.</p></div>
          </div>
        </Spot></Rise>
      </div>
      <div className="layers">
        <div className="layers-head"><Lock size={18} /><b>Four layers between an agent and a write</b></div>
        {[
          ['Server', 'Started --read-only: the write tool does not exist.'],
          ['Query plan', 'EXPLAIN check refuses any query whose plan writes.'],
          ['Client', 'Allow-list: only read tools are callable; write-like names are dropped.'],
          ['Generator', 'Generated Cypher has no write clauses and LIMIT ≤ 50.'],
        ].map(([h, b], i) => <Rise key={h} delay={i * 0.08} className="layer"><span>{i + 1}</span><b>{h}</b><p>{b}</p></Rise>)}
      </div>
      <Rise><div className="srv-note"><CloudSun size={18} /><p><b>Not everything is MCP.</b> Live weather (Open-Meteo) and terrain are called directly, and the RCA context gatherer reads Qdrant directly for speed. MCP is used where an agent needs to discover and choose tools.</p></div></Rise>
    </div>
  </section>
}
