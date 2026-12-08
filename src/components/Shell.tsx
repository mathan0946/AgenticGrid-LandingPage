import { useEffect, useState } from 'react'
import { AnimatePresence, motion, useMotionValueEvent, useScroll, useSpring } from 'motion/react'
import { ArrowUpRight } from 'lucide-react'
import { NAV, LAUNCH_HREF, onLaunch } from '../config'
import { EASE, Magnetic } from './fx'

export function Logo({ size = 30, draw = false }: { size?: number; draw?: boolean }) {
  return <svg className="logo" width={size} height={size} viewBox="0 0 32 32" aria-hidden="true">
    <rect width="32" height="32" rx="9" fill="#C5F74F" />
    <motion.path d="M19.5 6.5 10.5 15l11 2-9 8.5" fill="none" stroke="#060807" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round"
      initial={draw ? { pathLength: 0 } : false} animate={{ pathLength: 1 }} transition={{ duration: 1.1, ease: EASE, delay: 0.15 }} />
    {[[19.5, 6.5], [10.5, 15], [21.5, 17], [12.5, 25.5]].map(([cx, cy], i) =>
      <motion.circle key={i} cx={cx} cy={cy} r="2.6" fill="#060807"
        initial={draw ? { scale: 0 } : false} animate={{ scale: 1 }} transition={{ delay: 0.25 + i * 0.22, type: 'spring', stiffness: 400, damping: 14 }} />)}
  </svg>
}

/* ------------------------------------------------------------------ intro loader */
export function Loader({ onDone }: { onDone: () => void }) {
  const [n, setN] = useState(0)
  const [leaving, setLeaving] = useState(false)
  useEffect(() => {
    const start = performance.now()
    let raf = 0
    const tick = (t: number) => {
      const p = Math.min(1, (t - start) / 1500)
      setN(Math.round((1 - (1 - p) ** 3) * 100))
      if (p < 1) raf = requestAnimationFrame(tick)
      else setTimeout(() => setLeaving(true), 220)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [])
  useEffect(() => { if (leaving) { const t = setTimeout(onDone, 900); return () => clearTimeout(t) } }, [leaving, onDone])
  return <div className="loader" aria-hidden="true">
    <motion.div className="loader-panel is-top" animate={leaving ? { y: '-100%' } : { y: 0 }} transition={{ duration: 0.9, ease: [0.76, 0, 0.24, 1] }} />
    <motion.div className="loader-panel is-bottom" animate={leaving ? { y: '100%' } : { y: 0 }} transition={{ duration: 0.9, ease: [0.76, 0, 0.24, 1] }} />
    <motion.div className="loader-core" animate={leaving ? { opacity: 0, scale: 0.9, filter: 'blur(6px)' } : { opacity: 1 }} transition={{ duration: 0.4 }}>
      <Logo size={64} draw />
      <div className="loader-word">Agentic<em>Grid</em></div>
      <div className="loader-bar"><motion.i style={{ scaleX: n / 100 }} /></div>
      <div className="loader-n">{String(n).padStart(3, '0')}<span>synchronising phasors</span></div>
    </motion.div>
  </div>
}

/* ------------------------------------------------------------------ nav */
export function scrollToId(id: string) {
  const el = document.getElementById(id)
  if (!el) return
  const lenis = (window as unknown as { __lenis?: { scrollTo: (t: HTMLElement, o: object) => void } }).__lenis
  if (lenis) lenis.scrollTo(el, { offset: -20, duration: 1.6 })
  else el.scrollIntoView({ behavior: 'smooth' })
}

export function Nav({ ready }: { ready: boolean }) {
  const { scrollY, scrollYProgress } = useScroll()
  const [hidden, setHidden] = useState(false)
  const [solid, setSolid] = useState(false)
  const [active, setActive] = useState('')
  const progress = useSpring(scrollYProgress, { stiffness: 120, damping: 30 })
  useMotionValueEvent(scrollY, 'change', (v) => {
    const prev = scrollY.getPrevious() ?? 0
    setHidden(v > prev && v > 400)
    setSolid(v > 40)
  })
  useEffect(() => {
    const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) setActive(e.target.id) }), { rootMargin: '-45% 0px -50% 0px' })
    NAV.forEach(({ id }) => { const el = document.getElementById(id); if (el) io.observe(el) })
    return () => io.disconnect()
  }, [ready])
  return <motion.header className={`nav ${solid ? 'is-solid' : ''}`}
    initial={{ y: -100, opacity: 0 }} animate={ready ? { y: hidden ? -100 : 0, opacity: 1 } : undefined}
    transition={{ duration: 0.7, ease: EASE }}>
    <a href="#top" className="nav-brand" onClick={(e) => { e.preventDefault(); scrollToId('top') }}>
      <Logo size={28} /><span>Agentic<em>Grid</em></span>
    </a>
    <nav className="nav-links" aria-label="Sections">
      {NAV.map(({ id, label }) => <a key={id} href={`#${id}`} className={active === id ? 'is-active' : ''}
        onClick={(e) => { e.preventDefault(); scrollToId(id) }}>
        {active === id && <motion.span layoutId="nav-pill" className="nav-pill" transition={{ type: 'spring', stiffness: 380, damping: 30 }} />}
        <span>{label}</span>
      </a>)}
    </nav>
    <Magnetic strength={0.25}>
      <a className="btn btn-lime btn-sm" href={LAUNCH_HREF} target="_blank" rel="noreferrer" onClick={onLaunch} data-cursor="open">
        Launch platform <ArrowUpRight size={16} />
      </a>
    </Magnetic>
    <motion.i className="nav-progress" style={{ scaleX: progress }} />
  </motion.header>
}

/* ------------------------------------------------------------------ toast-like status pill that cycles */
const STATES = ['PMU stream · 1 Hz', 'VAE-GAN · scoring frames', 'RCA agents · 3 stages', 'Twin · verifying', 'Amply · listening']
export function LiveTicker() {
  const [i, setI] = useState(0)
  useEffect(() => { const t = setInterval(() => setI((v) => (v + 1) % STATES.length), 2200); return () => clearInterval(t) }, [])
  return <span className="ticker"><i className="pulse-dot" />
    <span className="ticker-win">
      <AnimatePresence mode="popLayout" initial={false}>
        <motion.span key={i} initial={{ y: '100%', opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: '-100%', opacity: 0 }} transition={{ duration: 0.45, ease: EASE }}>
          {STATES[i]}
        </motion.span>
      </AnimatePresence>
    </span>
  </span>
}

/* ------------------------------------------------------------------ "in development" notice */
export function DevNotice() {
  const [open, setOpen] = useState(false)
  useEffect(() => {
    const show = () => setOpen(true)
    const key = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(false) }
    window.addEventListener('ag-launch', show)
    window.addEventListener('keydown', key)
    return () => { window.removeEventListener('ag-launch', show); window.removeEventListener('keydown', key) }
  }, [])
  return <AnimatePresence>
    {open && <motion.div className="dev-overlay" role="dialog" aria-modal="true" aria-labelledby="dev-title"
      initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setOpen(false)}>
      <motion.div className="dev-card" onClick={(e) => e.stopPropagation()}
        initial={{ opacity: 0, y: 40, scale: 0.94, filter: 'blur(10px)' }} animate={{ opacity: 1, y: 0, scale: 1, filter: 'blur(0px)' }}
        exit={{ opacity: 0, y: 20, scale: 0.96, filter: 'blur(6px)' }} transition={{ duration: 0.55, ease: EASE }}>
        <div className="dev-glow" aria-hidden="true" />
        <div className="dev-top"><Logo size={44} draw /><span className="dev-pill"><i className="pulse-dot" />In development</span></div>
        <h3 id="dev-title">The AgenticGrid platform is almost ready.</h3>
        <p>The live control room is being prepared for public deployment. Until then, this page walks through every module, agent and safeguard it runs.</p>
        <div className="dev-bar"><motion.i initial={{ scaleX: 0 }} animate={{ scaleX: 0.82 }} transition={{ duration: 1.6, ease: EASE, delay: 0.2 }} /></div>
        <div className="dev-meta"><span>Detect</span><span>Explain</span><span>Verify</span><span>Ask</span></div>
        <div className="dev-actions">
          <button type="button" className="btn btn-lime" onClick={() => { setOpen(false); scrollToId('pipeline') }}>See how it works</button>
          <button type="button" className="btn btn-ghost" onClick={() => setOpen(false)}>Close</button>
        </div>
      </motion.div>
    </motion.div>}
  </AnimatePresence>
}
