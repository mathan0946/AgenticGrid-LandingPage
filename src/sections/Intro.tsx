import { useRef } from 'react'
import { motion, useScroll, useSpring, useTransform, type MotionValue } from 'motion/react'
import { ArrowDown, ArrowUpRight, CheckCircle2, Cpu, TriangleAlert } from 'lucide-react'
import GridCanvas from '../components/GridCanvas'
import { Counter, EASE, Frame, Magnetic, Marquee } from '../components/fx'
import { LiveTicker, scrollToId } from '../components/Shell'
import { LAUNCH_HREF, onLaunch } from '../config'

/* ================================================================== HERO */
export function Hero({ ready }: { ready: boolean }) {
  const ref = useRef<HTMLElement>(null)
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start start', 'end start'] })
  const y = useTransform(scrollYProgress, [0, 1], [0, 220])
  const fade = useTransform(scrollYProgress, [0, 0.7], [1, 0])
  const scale = useTransform(scrollYProgress, [0, 1], [1, 0.92])
  const lines: Array<Array<[string, string?]>> = [
    [['The'], ['grid,']],
    [['explained', 'is-lime']],
    [['as'], ['it'], ['happens.', 'is-outline']],
  ]
  let k = 0
  return <section className="hero" id="top" ref={ref}>
    <GridCanvas />
    <div className="hero-glow" aria-hidden="true" />
    <div className="hero-vignette" aria-hidden="true" />
    <motion.div className="hero-inner" style={{ y, opacity: fade, scale }}>
      <motion.div className="hero-top" initial={{ opacity: 0, y: 20 }} animate={ready ? { opacity: 1, y: 0 } : undefined} transition={{ duration: 0.8, delay: 0.2, ease: EASE }}>
        <LiveTicker />
        <span className="hero-tag">Agentic AI for power-grid operations</span>
      </motion.div>
      <h1 className="hero-title" aria-label="The grid, explained as it happens.">
        {lines.map((line, li) => <span className="hero-line" key={li} aria-hidden="true">
          {line.map(([word, cls]) => {
            const i = k++
            return <span className="hero-word" key={word}>
              <motion.span className={cls} initial={{ y: '115%', rotate: 6 }} animate={ready ? { y: '0%', rotate: 0 } : undefined}
                transition={{ duration: 1.15, ease: EASE, delay: 0.25 + i * 0.08 }}>{word}</motion.span>
            </span>
          })}
        </span>)}
      </h1>
      <motion.div className="hero-bottom" initial={{ opacity: 0, y: 30 }} animate={ready ? { opacity: 1, y: 0 } : undefined} transition={{ duration: 1, delay: 0.95, ease: EASE }}>
        <p>AgenticGrid watches every phasor on the transmission grid, flags what looks wrong, lets AI agents work out <em>why</em>, and checks their answer on a digital twin before an operator acts.</p>
        <div className="hero-cta">
          <Magnetic>
            <a className="btn btn-lime btn-lg" href={LAUNCH_HREF} target="_blank" rel="noreferrer" onClick={onLaunch} data-cursor="launch">
              <span className="btn-roll"><span>Launch AgenticGrid</span><span aria-hidden="true">Launch AgenticGrid</span></span>
              <ArrowUpRight size={20} />
            </a>
          </Magnetic>
          <Magnetic strength={0.2}>
            <button type="button" className="btn btn-ghost btn-lg" onClick={() => scrollToId('pipeline')}>See how it works <ArrowDown size={18} /></button>
          </Magnetic>
        </div>
      </motion.div>
      <motion.dl className="hero-stats" initial={{ opacity: 0 }} animate={ready ? { opacity: 1 } : undefined} transition={{ delay: 1.2, duration: 1 }}>
        <div><dt>Modules, one pipeline</dt><dd>{ready ? <Counter to={7} /> : 0}</dd></div>
        <div><dt>Telemetry rate</dt><dd>{ready ? <Counter to={1} /> : 0}<small>Hz</small></dd></div>
        <div><dt>Recall on an unseen fault</dt><dd>{ready ? <Counter to={99.17} decimals={2} /> : 0}<small>%</small></dd></div>
        <div><dt>Fault kinds the twin can simulate</dt><dd>{ready ? <Counter to={9} /> : 0}</dd></div>
      </motion.dl>
    </motion.div>
    <motion.div className="hero-scroll" initial={{ opacity: 0 }} animate={ready ? { opacity: 1 } : undefined} transition={{ delay: 1.6 }}>
      <span>Scroll</span><i />
    </motion.div>
  </section>
}

export function TechStrip() {
  return <section className="strip" aria-label="Built with">
    <Marquee items={['Synchrophasor telemetry', 'VAE-GAN', 'Open-set detection', 'LangGraph agents', 'Model Context Protocol', 'Neo4j grid graph', 'Qdrant knowledge base', 'pandapower digital twin', 'Claude', 'Gemini', 'Ollama', 'Kafka stream']} />
    <Marquee reverse speed={55} items={['Detect', 'Explain', 'Verify', 'Ask', 'Act with evidence', 'Escalate when unsure', 'Read-only by design', 'Operator in the loop']} />
  </section>
}

/* ================================================================== PRODUCT REVEAL */
function Chip({ p, range, from, className, children }: { p: MotionValue<number>; range: [number, number]; from: number; className: string; children: React.ReactNode }) {
  const o = useTransform(p, range, [0, 1])
  const y = useTransform(p, [range[0], 1], [from, -from * 0.6])
  return <motion.div className={`float-chip ${className}`} style={{ opacity: o, y }}>{children}</motion.div>
}

export function ProductReveal() {
  const ref = useRef<HTMLElement>(null)
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start end', 'end end'] })
  const p = useSpring(scrollYProgress, { stiffness: 90, damping: 24, mass: 0.4 })
  const rotateX = useTransform(p, [0, 0.55], [38, 0])
  const scale = useTransform(p, [0, 0.55], [0.72, 1])
  const y = useTransform(p, [0, 0.55], [120, 0])
  const glow = useTransform(p, [0.3, 0.7], [0, 1])
  const titleY = useTransform(p, [0, 0.4], [60, 0])
  const titleO = useTransform(p, [0, 0.3], [0, 1])
  return <section className="reveal-sec" ref={ref}>
    <div className="reveal-sticky">
      <motion.div className="reveal-head" style={{ y: titleY, opacity: titleO }}>
        <span className="kicker">One console</span>
        <h2>Every signal, agent and verdict in <span className="lime">one control room.</span></h2>
      </motion.div>
      <div className="reveal-stage">
        <motion.div className="reveal-frame" style={{ rotateX, scale, y, transformPerspective: 1400 }}>
          <motion.div className="reveal-glow" style={{ opacity: glow }} />
          <Frame src="/shots/overview.webp" alt="AgenticGrid grid overview with live network, PMU signals and power flow" label="agenticgrid / overview" />
        </motion.div>
        <Chip p={p} range={[0.35, 0.55]} from={80} className="is-a"><TriangleAlert size={16} /><span><b>Anomaly flagged</b>Bus 16 · voltage sag</span></Chip>
        <Chip p={p} range={[0.45, 0.65]} from={120} className="is-b"><Cpu size={16} /><span><b>RCA agents</b>Classifier → Context → Synthesis</span></Chip>
        <Chip p={p} range={[0.55, 0.75]} from={100} className="is-c"><CheckCircle2 size={16} /><span><b>Twin verified</b>residual r = 1.12</span></Chip>
      </div>
    </div>
  </section>
}

/* ================================================================== STATEMENT (scroll-lit words) */
function Word({ p, i, n, children }: { p: MotionValue<number>; i: number; n: number; children: string }) {
  const start = i / n * 0.8
  const o = useTransform(p, [start, start + 0.12], [0.12, 1])
  const lime = children.startsWith('*')
  return <motion.span className={lime ? 'lime' : undefined} style={{ opacity: o }}>{lime ? children.slice(1) : children} </motion.span>
}

export function Statement() {
  const ref = useRef<HTMLElement>(null)
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start 80%', 'end 45%'] })
  const words = 'A detector can flag a frame. Operators still need a *reason, *evidence they can *check, and the confidence to *act. AgenticGrid gives them all three.'.split(' ')
  return <section className="statement" ref={ref}>
    <p>{words.map((w, i) => <Word key={i} p={scrollYProgress} i={i} n={words.length}>{w}</Word>)}</p>
  </section>
}
