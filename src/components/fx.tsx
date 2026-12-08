import { useEffect, useRef, useState, type ReactNode } from 'react'
import { animate, motion, useInView, useMotionValue, useMotionValueEvent, useScroll, useSpring, type MotionValue, useTransform } from 'motion/react'

const EASE = [0.22, 1, 0.36, 1] as const
export { EASE }

/* ------------------------------------------------------------------ word-by-word reveal */
export function Reveal({ text, className, delay = 0, as = 'span', stagger = 0.045 }:
  { text: string; className?: string; delay?: number; as?: 'span' | 'h1' | 'h2' | 'h3' | 'p'; stagger?: number }) {
  const ref = useRef<HTMLElement>(null)
  const inView = useInView(ref, { once: true, margin: '0px 0px -12% 0px' })
  const Tag = as as 'span'
  const words = text.split(' ')
  return <Tag ref={ref as never} className={`reveal ${className ?? ''}`} aria-label={text}>
    {words.map((w, i) => <span className="reveal-w" key={i} aria-hidden="true">
      <motion.span
        initial={{ y: '110%', rotate: 4 }}
        animate={inView ? { y: '0%', rotate: 0 } : undefined}
        transition={{ duration: 0.9, ease: EASE, delay: delay + i * stagger }}>
        {w}{i < words.length - 1 ? ' ' : ''}
      </motion.span>
    </span>)}
  </Tag>
}

/* ------------------------------------------------------------------ fade + rise */
export function Rise({ children, delay = 0, y = 40, className }: { children: ReactNode; delay?: number; y?: number; className?: string }) {
  return <motion.div className={className}
    initial={{ opacity: 0, y, filter: 'blur(8px)' }}
    whileInView={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
    viewport={{ once: true, margin: '0px 0px -10% 0px' }}
    transition={{ duration: 1, ease: EASE, delay }}>
    {children}
  </motion.div>
}

/* ------------------------------------------------------------------ scramble label */
const GLYPHS = '01<>/\\[]{}#*+=~ABCDEFGHJKLMNPQRSTUVWXYZ'
export function Scramble({ text, className }: { text: string; className?: string }) {
  const ref = useRef<HTMLSpanElement>(null)
  const inView = useInView(ref, { once: true })
  const [out, setOut] = useState(text.replace(/./g, ' '))
  useEffect(() => {
    if (!inView) return
    let frame = 0
    const total = text.length * 2 + 10
    const id = setInterval(() => {
      frame++
      setOut(text.split('').map((c, i) => {
        if (c === ' ') return ' '
        if (frame > i * 2 + 6) return c
        return GLYPHS[Math.floor(Math.random() * GLYPHS.length)]
      }).join(''))
      if (frame > total) clearInterval(id)
    }, 28)
    return () => clearInterval(id)
  }, [inView, text])
  return <span ref={ref} className={className} aria-label={text}>{out}</span>
}

/* ------------------------------------------------------------------ section eyebrow */
export function Eyebrow({ index, text }: { index: string; text: string }) {
  return <div className="eyebrow">
    <span className="eyebrow-i">{index}</span>
    <span className="eyebrow-line" />
    <Scramble text={text} />
  </div>
}

/* ------------------------------------------------------------------ counter */
export function Counter({ to, decimals = 0, suffix = '', duration = 1.8 }: { to: number; decimals?: number; suffix?: string; duration?: number }) {
  const ref = useRef<HTMLSpanElement>(null)
  const inView = useInView(ref, { once: true })
  const [v, setV] = useState(0)
  useEffect(() => {
    if (!inView) return
    const c = animate(0, to, { duration, ease: EASE, onUpdate: setV })
    return () => c.stop()
  }, [inView, to, duration])
  return <span ref={ref}>{v.toFixed(decimals)}{suffix}</span>
}

/* ------------------------------------------------------------------ magnetic wrapper */
export function Magnetic({ children, strength = 0.35 }: { children: ReactNode; strength?: number }) {
  const ref = useRef<HTMLDivElement>(null)
  const x = useSpring(0, { stiffness: 220, damping: 18, mass: 0.4 })
  const y = useSpring(0, { stiffness: 220, damping: 18, mass: 0.4 })
  return <motion.div ref={ref} className="magnetic" style={{ x, y }}
    onPointerMove={(e) => {
      const r = ref.current!.getBoundingClientRect()
      x.set((e.clientX - r.left - r.width / 2) * strength)
      y.set((e.clientY - r.top - r.height / 2) * strength)
    }}
    onPointerLeave={() => { x.set(0); y.set(0) }}>
    {children}
  </motion.div>
}

/* ------------------------------------------------------------------ spotlight card */
export function Spot({ children, className, as = 'div' }: { children: ReactNode; className?: string; as?: 'div' | 'li' | 'article' }) {
  const ref = useRef<HTMLElement>(null)
  const Tag = as as 'div'
  return <Tag ref={ref as never} className={`spot ${className ?? ''}`}
    onPointerMove={(e) => {
      const r = ref.current!.getBoundingClientRect()
      ref.current!.style.setProperty('--mx', `${e.clientX - r.left}px`)
      ref.current!.style.setProperty('--my', `${e.clientY - r.top}px`)
    }}>
    {children}
  </Tag>
}

/* ------------------------------------------------------------------ 3D tilt */
export function Tilt({ children, className, max = 8 }: { children: ReactNode; className?: string; max?: number }) {
  const ref = useRef<HTMLDivElement>(null)
  const rx = useSpring(0, { stiffness: 150, damping: 18 })
  const ry = useSpring(0, { stiffness: 150, damping: 18 })
  return <motion.div ref={ref} className={className} style={{ rotateX: rx, rotateY: ry, transformPerspective: 1200 }}
    onPointerMove={(e) => {
      const r = ref.current!.getBoundingClientRect()
      ry.set(((e.clientX - r.left) / r.width - 0.5) * max * 2)
      rx.set(-((e.clientY - r.top) / r.height - 0.5) * max * 2)
    }}
    onPointerLeave={() => { rx.set(0); ry.set(0) }}>
    {children}
  </motion.div>
}

/* ------------------------------------------------------------------ cursor */
export function Cursor() {
  const x = useMotionValue(-100)
  const y = useMotionValue(-100)
  const rx = useSpring(x, { stiffness: 380, damping: 32, mass: 0.5 })
  const ry = useSpring(y, { stiffness: 380, damping: 32, mass: 0.5 })
  const [hover, setHover] = useState<string | null>(null)
  const [down, setDown] = useState(false)
  const [enabled, setEnabled] = useState(false)
  useEffect(() => {
    if (!window.matchMedia('(pointer: fine)').matches) return
    setEnabled(true)
    document.documentElement.classList.add('has-cursor')
    const move = (e: PointerEvent) => {
      x.set(e.clientX); y.set(e.clientY)
      const t = (e.target as HTMLElement).closest('a, button, [data-cursor]') as HTMLElement | null
      setHover(t ? (t.dataset.cursor ?? 'link') : null)
    }
    const d = () => setDown(true)
    const u = () => setDown(false)
    window.addEventListener('pointermove', move)
    window.addEventListener('pointerdown', d)
    window.addEventListener('pointerup', u)
    return () => {
      window.removeEventListener('pointermove', move)
      window.removeEventListener('pointerdown', d)
      window.removeEventListener('pointerup', u)
      document.documentElement.classList.remove('has-cursor')
    }
  }, [x, y])
  if (!enabled) return null
  const big = hover !== null
  return <>
    <motion.div className="cursor-dot" style={{ x, y }} />
    <motion.div className={`cursor-ring ${big ? 'is-big' : ''}`} style={{ x: rx, y: ry }}
      animate={{ scale: down ? 0.8 : big ? 1 : 0.42 }} transition={{ type: 'spring', stiffness: 300, damping: 22 }}>
      {hover && hover !== 'link' && <span>{hover}</span>}
    </motion.div>
  </>
}

/* ------------------------------------------------------------------ marquee */
export function Marquee({ items, reverse = false, speed = 40 }: { items: string[]; reverse?: boolean; speed?: number }) {
  const row = [...items, ...items]
  return <div className="marquee">
    <div className={`marquee-track ${reverse ? 'is-rev' : ''}`} style={{ animationDuration: `${speed}s` }}>
      {row.map((t, i) => <span key={i} className="marquee-item"><i />{t}</span>)}
    </div>
  </div>
}

/* ------------------------------------------------------------------ browser frame */
export function Frame({ src, alt, label, className }: { src: string; alt: string; label?: string; className?: string }) {
  return <div className={`frame ${className ?? ''}`}>
    <div className="frame-bar">
      <span className="frame-dots"><i /><i /><i /></span>
      <span className="frame-url">{label ?? 'agenticgrid / console'}</span>
      <span className="frame-live"><i />live</span>
    </div>
    <img src={src} alt={alt} loading="lazy" draggable={false} />
  </div>
}

/* ------------------------------------------------------------------ scroll progress bar */
export function useRange(v: MotionValue<number>, a: number, b: number) {
  return useTransform(v, [a, b], [0, 1], { clamp: true })
}

/* ------------------------------------------------------------------ scroll pinning */
export function useMedia(query: string) {
  const [match, setMatch] = useState(() => typeof window !== 'undefined' && window.matchMedia(query).matches)
  useEffect(() => {
    const mq = window.matchMedia(query)
    const f = () => setMatch(mq.matches)
    f(); mq.addEventListener('change', f)
    return () => mq.removeEventListener('change', f)
  }, [query])
  return match
}

/**
 * Pins a section while the reader scrolls through `steps` stages.
 * Returns the section ref, its height, the live progress and the current step.
 * Pinning is skipped on small screens and for reduced motion; callers then fall back to timers.
 */
export function usePin(steps: number, vhPerStep = 45) {
  const ref = useRef<HTMLElement>(null)
  const enabled = useMedia('(min-width: 900px) and (min-height: 600px) and (prefers-reduced-motion: no-preference)')
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start start', 'end end'] })
  const [step, setStep] = useState(0)
  useMotionValueEvent(scrollYProgress, 'change', (v) => {
    const s = Math.max(0, Math.min(steps - 1, Math.floor(v * steps)))
    setStep((old) => (old === s ? old : s))
  })
  return { ref, enabled, step, progress: scrollYProgress, height: enabled ? `${100 + steps * vhPerStep}vh` : undefined }
}

export function PinRail({ progress, step, steps, label }: { progress: MotionValue<number>; step: number; steps: number; label: string }) {
  return <div className="pin-rail" aria-hidden="true">
    <span className="pin-label">{label}</span>
    <div className="pin-track"><motion.i style={{ scaleY: progress }} /></div>
    <b>{String(step + 1).padStart(2, '0')}<small>/{String(steps).padStart(2, '0')}</small></b>
    <span className="pin-hint">scroll</span>
  </div>
}

/** Scrolls so a pinned section shows step `i` (used by tabs and prev/next buttons). */
export function scrollToPinStep(el: HTMLElement | null, i: number, steps: number) {
  if (!el) return
  const top = el.getBoundingClientRect().top + window.scrollY
  const y = top + ((i + 0.5) / steps) * (el.offsetHeight - window.innerHeight)
  const lenis = (window as unknown as { __lenis?: { scrollTo: (t: number, o: object) => void } }).__lenis
  if (lenis) lenis.scrollTo(y, { duration: 1.1 })
  else window.scrollTo({ top: y, behavior: 'smooth' })
}
