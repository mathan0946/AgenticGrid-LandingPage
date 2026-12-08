import { useEffect, useMemo, useRef, useState } from 'react'
import { AnimatePresence, animate, motion, useMotionValue, useMotionValueEvent, useScroll, useSpring, useTransform } from 'motion/react'
import { Activity, Bot, BrainCircuit, Monitor, Network, Target, Zap, type LucideIcon } from 'lucide-react'
import { Counter, EASE, Eyebrow, PinRail, Reveal, Rise, Spot, useMedia, usePin } from '../components/fx'

/* ================================================================== PIPELINE (sticky horizontal) */
const MODULES: Array<{ m: string; icon: LucideIcon; title: string; tech: string; body: string; tag: 'continuous' | 'on request' }> = [
  { m: 'M1', icon: Zap, title: 'Grid simulator', tech: 'pandapower · IEEE-14 / 39 · Tamil Nadu layer', body: 'AC power flow on IEEE benchmark grids mapped onto Tamil Nadu, from Ennore to Kudankulam. Inject line-to-line, overcurrent, sag, swell or oscillation faults on any bus or line.', tag: 'continuous' },
  { m: 'M2', icon: Activity, title: 'Telemetry stream', tech: '1 Hz PMU-like frames · WebSocket · archive', body: 'Every tick becomes a synchrophasor-style frame: voltage, power and frequency per bus, loading per line. 64 or 187 features, archived and streamed live to the console.', tag: 'continuous' },
  { m: 'M3', icon: BrainCircuit, title: 'Anomaly detector', tech: 'VAE-GAN · convex hull + score OR-gate', body: 'Trained only on a healthy grid. Anything it cannot reconstruct is suspicious, so it flags fault types it has never seen before.', tag: 'continuous' },
  { m: 'M4', icon: Target, title: 'Fault classifier', tech: 'Random forest · Platt-calibrated', body: 'Ranks the likely fault type with a probability an operator can read, handing calibrated candidates to the agents.', tag: 'continuous' },
  { m: 'M5', icon: Network, title: 'Context layer', tech: 'Neo4j graph · Qdrant docs · live weather', body: 'Topology, standards, Tamil Nadu grid documents and the weather at the fault, each a source the agents can query, and each allowed to fail soft.', tag: 'on request' },
  { m: 'M6', icon: Bot, title: 'Agentic RCA', tech: 'LangGraph · lead → investigator → synthesis', body: 'Three agents turn a flag into a cause: a hypothesis, the evidence for and against it, what is uncertain, and the checks to run next.', tag: 'on request' },
  { m: 'M7', icon: Monitor, title: 'Console + Amply', tech: 'React control room · MCP assistant', body: 'One control room for the live grid, events, agents and the twin, plus Amply, an assistant that answers from tools rather than memory.', tag: 'on request' },
]

export function Pipeline() {
  const ref = useRef<HTMLElement>(null)
  const track = useRef<HTMLDivElement>(null)
  const [dist, setDist] = useState(0)
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start start', 'end end'] })
  const p = useSpring(scrollYProgress, { stiffness: 80, damping: 22, mass: 0.3 })
  const smooth = useTransform(p, [0.06, 0.84], [0, -dist])
  const fill = useTransform(p, [0.06, 0.84], [0, 1])
  const [step, setStep] = useState(0)
  useMotionValueEvent(p, 'change', (v) => setStep(Math.max(0, Math.min(6, Math.floor(((v - 0.06) / 0.78) * 7)))))
  // phones: one card at a time, snapped to the left edge
  const phone = useMedia('(max-width: 899px)')
  const [stride, setStride] = useState(0)
  const snapped = useSpring(0, { stiffness: 170, damping: 26 })
  useEffect(() => { snapped.set(-Math.min(dist, step * stride)) }, [step, stride, dist, snapped])
  const x = phone ? snapped : smooth
  useEffect(() => {
    const measure = () => {
      if (!track.current) return
      const cards = track.current.children
      if (cards.length > 1) setStride((cards[1] as HTMLElement).offsetLeft - (cards[0] as HTMLElement).offsetLeft)
      setDist(Math.max(0, track.current.scrollWidth - window.innerWidth + (window.innerWidth < 900 ? 18 : 64)))
    }
    measure()
    window.addEventListener('resize', measure)
    return () => window.removeEventListener('resize', measure)
  }, [])
  return <section className="pipeline" id="pipeline" ref={ref}>
    <div className="pipeline-sticky">
      <div className="pipeline-head">
        <Eyebrow index="01" text="END TO END" />
        <h2>Seven modules. <span className="dim">One pipeline from</span> <span className="lime">phasor to verdict.</span></h2>
        <div className="pipeline-rail">
          <motion.i style={{ scaleX: fill }} />
          {MODULES.map((m, i) => <span key={m.m} className={i <= step ? 'is-on' : ''}>{m.m}</span>)}
        </div>
      </div>
      <motion.div className="pipeline-track" ref={track} style={{ x }}>
        {MODULES.map((m, i) => {
          const Icon = m.icon
          return <Spot as="article" key={m.m} className={`mod ${i === step ? 'is-current' : ''}`}>
            <div className="mod-top">
              <span className="mod-m">{m.m}</span>
              <span className={`mod-tag ${m.tag === 'continuous' ? 'is-cont' : ''}`}>{m.tag}</span>
            </div>
            <div className="mod-icon"><Icon size={30} strokeWidth={1.6} /></div>
            <h3>{m.title}</h3>
            <p className="mod-tech">{m.tech}</p>
            <p>{m.body}</p>
            <span className="mod-n">{String(i + 1).padStart(2, '0')}</span>
          </Spot>
        })}
        <article className="mod mod-end">
          <span className="kicker">In development</span>
          <h3>TVAD</h3>
          <p>A twin-verified diagnosis loop beside M6: every cause an agent proposes is re-simulated before it is trusted.</p>
        </article>
      </motion.div>
    </div>
  </section>
}

/* ================================================================== DETECT */
function wave(n: number, anomaly: boolean) {
  const pts: Array<[number, number]> = []
  for (let i = 0; i <= n; i++) {
    const t = i / n
    let v = Math.sin(t * Math.PI * 9) * 10 + Math.sin(t * Math.PI * 23 + 1) * 3 + Math.sin(i * 12.9898) * 1.6
    if (anomaly && t > 0.58 && t < 0.74) v += -Math.sin(((t - 0.58) / 0.16) * Math.PI) * 46 + Math.sin(i * 3.1) * 6
    pts.push([t * 1000, 120 - v])
  }
  return 'M' + pts.map(([a, b]) => `${a.toFixed(1)},${b.toFixed(1)}`).join(' L')
}

export function Detect() {
  const measured = useMemo(() => wave(220, true), [])
  const recon = useMemo(() => wave(220, false), [])
  const ref = useRef<HTMLDivElement>(null)
  const pin = usePin(3, 55)
  const scan = useMotionValue(0)
  const [flag, setFlag] = useState(false)
  useMotionValueEvent(scan, 'change', (v) => setFlag(v > 640))
  useMotionValueEvent(pin.progress, 'change', (v) => { if (pin.enabled) scan.set(Math.max(0, Math.min(1, (v - 0.04) / 0.62)) * 1000) })
  useEffect(() => {
    if (pin.enabled) { scan.set(Math.max(0, Math.min(1, (pin.progress.get() - 0.04) / 0.62)) * 1000); return }
    const c = animate(scan, [0, 1000], { duration: 5.4, ease: 'linear', repeat: Infinity, repeatDelay: 1.1 })
    return () => c.stop()
  }, [pin.enabled, pin.progress, scan])
  const scanX = useTransform(scan, (v) => v)
  return <section className={`detect ${pin.enabled ? 'has-pin' : ''}`} id="detect">
    <div ref={pin.ref as never} className={`pin-zone ${pin.enabled ? 'is-on' : ''}`} style={{ height: pin.height }}>
    <div className="pin-inner">
    {pin.enabled && <PinRail progress={pin.progress} step={pin.step} steps={3} label="Detector" />}
    <div className="wrap">
      <div className="sec-head">
        <Eyebrow index="02" text="DETECT" />
        <Reveal as="h2" text="It learned what a healthy grid looks like." />
        <Rise delay={0.2}><p className="lede">A VAE-GAN is trained only on normal frames. When a frame arrives that it cannot reconstruct, two independent errors light up, and either one is enough to raise a flag.</p></Rise>
      </div>
      <Rise>
        <div className="scope" ref={ref}>
          <div className="scope-head">
            <span><i className="pulse-dot" />PMU · bus 16 · |V| p.u.</span>
            <span className="scope-legend"><i className="is-m" />measured <i className="is-r" />reconstructed</span>
          </div>
          <svg viewBox="0 0 1000 240" preserveAspectRatio="none" className="scope-svg">
            <defs>
              <linearGradient id="scan" x1="0" x2="1"><stop offset="0" stopColor="#C5F74F" stopOpacity="0" /><stop offset="1" stopColor="#C5F74F" stopOpacity="0.28" /></linearGradient>
              <clipPath id="reveal-clip"><motion.rect x="0" y="0" height="240" style={{ width: scanX }} /></clipPath>
            </defs>
            {[40, 80, 120, 160, 200].map((y) => <line key={y} x1="0" x2="1000" y1={y} y2={y} className="scope-grid" />)}
            <rect x="580" y="0" width="160" height="240" className={`scope-zone ${flag ? 'is-on' : ''}`} />
            <g clipPath="url(#reveal-clip)">
              <path d={recon} className="scope-recon" />
              <path d={measured} className="scope-meas" />
            </g>
            <motion.g style={{ x: scanX }}>
              <rect x="-90" y="0" width="90" height="240" fill="url(#scan)" />
              <line x1="0" x2="0" y1="0" y2="240" className="scope-cursor" />
            </motion.g>
          </svg>
          <div className="gate">
            <div className={`gate-in ${flag ? 'is-on' : ''}`}><span>e<sub>rec</sub></span><b>reconstruction error</b><i style={{ width: flag ? '88%' : '18%' }} /></div>
            <div className={`gate-in ${flag ? 'is-on' : ''}`}><span>e<sub>disc</sub></span><b>discriminator feature error</b><i style={{ width: flag ? '72%' : '14%' }} /></div>
            <div className="gate-or">OR</div>
            <AnimatePresence mode="wait">
              {flag
                ? <motion.div key="f" className="gate-out is-flag" initial={{ scale: 0.8, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ opacity: 0 }} transition={{ type: 'spring', stiffness: 380, damping: 18 }}>
                  <b>ANOMALY</b><span>voltage sag · 0.94 candidate</span></motion.div>
                : <motion.div key="n" className="gate-out" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}><b>NORMAL</b><span>inside the healthy envelope</span></motion.div>}
            </AnimatePresence>
          </div>
        </div>
      </Rise>
    </div>
    </div>
    </div>
    <div className="wrap">
      <div className="stat-row">
        {[
          { v: 99.17, d: 2, s: '%', l: 'recall on a fault type withheld from training' },
          { v: 99.62, d: 2, s: '%', l: 'overall accuracy on 1,600 IEEE-39 samples' },
          { v: 187, d: 0, s: '', l: 'features read from every IEEE-39 frame' },
          { v: 5, d: 0, s: '', l: 'fault signatures ranked by a calibrated classifier' },
        ].map((x, i) => <Rise key={i} delay={i * 0.08} className="stat">
          <b><Counter to={x.v} decimals={x.d} suffix={x.s} /></b><span>{x.l}</span>
        </Rise>)}
      </div>
      <p className="fine">Frame-level results on seeded simulations, not field-validated. A flag says something is wrong, never why: that is the agents’ job.</p>
    </div>
  </section>
}

export { EASE }
