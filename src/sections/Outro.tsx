import { useEffect, useRef, useState } from 'react'
import { motion, useScroll, useTransform } from 'motion/react'
import { Activity, ArrowUpRight, BellRing, Bot, Cpu, FileCheck2, FlaskConical, Gauge, Hand, Lock, Map, MonitorCog, ShieldAlert, Sparkles, Wrench } from 'lucide-react'
import GridCanvas from '../components/GridCanvas'
import { Eyebrow, Magnetic, Reveal, Rise, Spot } from '../components/fx'
import { Logo } from '../components/Shell'
import { LAUNCH_HREF, onLaunch } from '../config'

/* ================================================================== FEATURES (bento) */
export function Features() {
  return <section className="features" id="features">
    <div className="wrap">
      <div className="sec-head">
        <Eyebrow index="07" text="INSIDE THE PLATFORM" />
        <Reveal as="h2" text="Everything an operator needs, in one control room." />
      </div>
      <div className="bento">
        <Rise className="b-map"><Spot className="cell cell-img">
          <div className="cell-copy"><Map size={22} /><h3>Live grid map of Tamil Nadu</h3><p>The network drawn on OpenStreetMap from Ennore to Kudankulam. Lines turn amber above 85 % loading; click any substation for live voltage, power and the weather at that point.</p></div>
          <img src="/shots/map.webp" alt="Tamil Nadu grid map" loading="lazy" />
        </Spot></Rise>
        <Rise className="b-ov" delay={0.05}><Spot className="cell">
          <Activity size={22} /><h3>Grid overview</h3><p>Network buses, voltage, frequency and peak loading with live sparklines, the schematic network and the PMU signal traces.</p>
          <div className="spark"><svg viewBox="0 0 200 50" preserveAspectRatio="none"><path d="M0,30 L10,28 L20,32 L30,26 L40,29 L50,24 L60,30 L70,27 L80,33 L90,22 L100,28 L110,25 L120,31 L130,24 L140,29 L150,20 L160,27 L170,23 L180,30 L190,26 L200,28" /></svg></div>
        </Spot></Rise>
        <Rise className="b-ev" delay={0.1}><Spot className="cell">
          <BellRing size={22} /><h3>Event desk</h3><p>Every simulated event, with where its root-cause analysis and twin verification stand, and what the operator confirmed.</p>
        </Spot></Rise>
        <Rise className="b-lab"><Spot className="cell cell-lime">
          <FlaskConical size={22} /><h3>Scenario lab</h3><p>Run what-if studies before they happen: the network after the change, limit violations, ways to fix it, demand headroom and single-outage screening.</p>
          <div className="lab-tags"><span>What-if</span><span>N-1 screening</span><span>Headroom</span><span>Fixes</span></div>
        </Spot></Rise>
        <Rise className="b-ops" delay={0.05}><Spot className="cell">
          <Wrench size={22} /><h3>Fault operations</h3><p>Inject a controlled fault on any bus or line, choose severity and duration, and watch the whole pipeline react.</p>
        </Spot></Rise>
        <Rise className="b-eng" delay={0.1}><Spot className="cell">
          <Cpu size={22} /><h3>Site-wide AI engine</h3><p>Pick the model that runs every agent from one switch.</p>
          <div className="engines"><span className="is-on"><Sparkles size={13} />Claude</span><span>Gemini</span><span>Ollama · local</span></div>
        </Spot></Rise>
        <Rise className="b-health"><Spot className="cell">
          <Gauge size={22} /><h3>System health</h3><p>Persisted operations data, service status and the detector’s calibration suite in one place.</p>
        </Spot></Rise>
        <Rise className="b-cmd" delay={0.05}><Spot className="cell">
          <MonitorCog size={22} /><h3>Command palette</h3><p>Jump anywhere or run any action with <kbd>Ctrl</kbd> <kbd>K</kbd>. Day and night themes included.</p>
        </Spot></Rise>
        <Rise className="b-amp" delay={0.1}><Spot className="cell">
          <Bot size={22} /><h3>Amply on every screen</h3><p>The assistant sits one click away and knows which screen you are on.</p>
        </Spot></Rise>
      </div>
    </div>
  </section>
}

/* ================================================================== GALLERY (drag) */
const SHOTS = [
  { src: '/shots/overview.webp', t: 'Grid overview' },
  { src: '/shots/map.webp', t: 'Tamil Nadu grid map' },
  { src: '/shots/rca.webp', t: 'RCA agents' },
  { src: '/shots/twin.webp', t: 'Twin verification' },
  { src: '/shots/amply.webp', t: 'Event desk + Amply' },
  { src: '/shots/landing.webp', t: 'Platform landing' },
]
export function Gallery() {
  const outer = useRef<HTMLDivElement>(null)
  const inner = useRef<HTMLDivElement>(null)
  const [left, setLeft] = useState(0)
  useEffect(() => {
    const m = () => { if (outer.current && inner.current) setLeft(-(inner.current.scrollWidth - outer.current.clientWidth)) }
    m(); window.addEventListener('resize', m)
    return () => window.removeEventListener('resize', m)
  }, [])
  return <section className="gallery">
    <div className="wrap">
      <div className="gallery-head">
        <Eyebrow index="08" text="SCREENS" />
        <h2>Drag through the console.</h2>
      </div>
    </div>
    <div className="gallery-outer" ref={outer} data-cursor="drag">
      <motion.div className="gallery-track" ref={inner} drag="x" dragConstraints={{ left, right: 0 }} dragElastic={0.08} dragTransition={{ power: 0.3, timeConstant: 260 }}>
        {SHOTS.map((s, i) => <motion.figure key={s.src} className="g-item" whileHover={{ y: -10 }} transition={{ type: 'spring', stiffness: 260, damping: 20 }}>
          <img src={s.src} alt={s.t} draggable={false} loading="lazy" />
          <figcaption><span>{String(i + 1).padStart(2, '0')}</span>{s.t}</figcaption>
        </motion.figure>)}
      </motion.div>
    </div>
  </section>
}

/* ================================================================== TRUST */
export function Trust() {
  const items = [
    { i: Hand, h: 'Advisory, never autonomous', b: 'Reports and remedies are suggestions. Nothing is dispatched to equipment without a person.' },
    { i: Lock, h: 'Read-only by design', b: 'Agents read the grid graph and documents through read-only tools. Writes are filtered out before the model sees them.' },
    { i: ShieldAlert, h: 'Escalates when unsure', b: 'If the twin cannot confirm a diagnosis inside its error bound, the case goes to the operator instead.' },
    { i: FileCheck2, h: 'Every claim has a source', b: 'Evidence for and against, missing data and verification steps are part of every report. If the model fails, a template keeps every field and says so.' },
  ]
  return <section className="trust">
    <div className="wrap">
      <div className="sec-head">
        <Eyebrow index="09" text="BUILT TO BE CHECKED" />
        <Reveal as="h2" text="Trust is designed in, not promised." />
      </div>
      <div className="trust-grid">
        {items.map(({ i: Icon, h, b }, k) => <Rise key={h} delay={k * 0.08}><Spot className="trust-card">
          <span className="trust-n">{String(k + 1).padStart(2, '0')}</span><Icon size={26} strokeWidth={1.6} /><h3>{h}</h3><p>{b}</p>
        </Spot></Rise>)}
      </div>
    </div>
  </section>
}

/* ================================================================== CTA */
export function Cta() {
  const ref = useRef<HTMLElement>(null)
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start end', 'end end'] })
  const scale = useTransform(scrollYProgress, [0, 1], [0.86, 1])
  const radius = useTransform(scrollYProgress, [0, 1], [80, 0])
  return <section className="cta" ref={ref}>
    <motion.div className="cta-card" style={{ scale, borderRadius: radius }}>
      <GridCanvas density={0.8} />
      <div className="cta-glow" aria-hidden="true" />
      <div className="cta-in">
        <Logo size={54} />
        <Reveal as="h2" className="cta-title" text="Open the control room." />
        <Rise delay={0.2}><p>Watch the grid live, inject a fault, and follow it from the first anomalous frame to a verified diagnosis.</p></Rise>
        <Rise delay={0.3}>
          <Magnetic strength={0.4}>
            <a className="btn btn-lime btn-xl" href={LAUNCH_HREF} target="_blank" rel="noreferrer" onClick={onLaunch} data-cursor="launch">
              <span className="btn-roll"><span>Launch AgenticGrid</span><span aria-hidden="true">Launch AgenticGrid</span></span><ArrowUpRight size={24} />
            </a>
          </Magnetic>
        </Rise>
      </div>
    </motion.div>
  </section>
}

/* ================================================================== FOOTER */
export function Footer() {
  return <footer className="footer">
    <div className="wrap">
      <div className="footer-big" aria-hidden="true">Agentic<em>Grid</em></div>
      <div className="footer-row">
        <div className="footer-brand"><Logo size={26} /><span>Detect · Explain · Verify · Ask</span></div>
        <div className="footer-team">
          <span>Mathanaguru Sabareesan S · Mhokesh P · Nithin Pranav S S · Kishore Sachin</span>
          <span>Supervisor: Dr. Rahul Satheesh</span>
        </div>
        <a className="footer-launch" href={LAUNCH_HREF} target="_blank" rel="noreferrer" onClick={onLaunch}>Launch platform <ArrowUpRight size={15} /></a>
      </div>
      <p className="fine">All grid data shown is simulated on IEEE benchmark networks mapped onto Tamil Nadu. AgenticGrid is advisory and not connected to real equipment.</p>
    </div>
  </footer>
}
