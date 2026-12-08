import { useEffect, useRef } from 'react'

type Node = { x: number; y: number; bx: number; by: number; r: number; phase: number; links: number[] }
type Pulse = { a: number; b: number; t: number; speed: number; hot: boolean }
type Ring = { n: number; t: number; kind: 'fault' | 'ok' }

const LIME = [197, 247, 79]

/**
 * A living transmission network: buses drift, power pulses run along the lines,
 * and every few seconds a fault flashes, agents converge on it and it is verified.
 */
export default function GridCanvas({ density = 1, interactive = true }: { density?: number; interactive?: boolean }) {
  const ref = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const canvas = ref.current!
    const ctx = canvas.getContext('2d')!
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    let w = 0, h = 0, dpr = 1
    let nodes: Node[] = []
    let pulses: Pulse[] = []
    let rings: Ring[] = []
    const mouse = { x: -9999, y: -9999 }
    let raf = 0
    let last = performance.now()
    let nextFault = 1800

    const build = () => {
      const rect = canvas.getBoundingClientRect()
      w = rect.width; h = rect.height
      dpr = Math.min(window.devicePixelRatio || 1, 2)
      canvas.width = w * dpr; canvas.height = h * dpr
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      const step = Math.max(70, Math.min(120, w / 14)) / density
      nodes = []
      for (let y = step * 0.5; y < h + step; y += step) {
        for (let x = step * 0.5; x < w + step; x += step) {
          if (Math.random() < 0.28) continue
          const bx = x + (Math.random() - 0.5) * step * 0.8
          const by = y + (Math.random() - 0.5) * step * 0.8
          nodes.push({ x: bx, y: by, bx, by, r: Math.random() < 0.12 ? 3.2 : 1.8, phase: Math.random() * Math.PI * 2, links: [] })
        }
      }
      nodes.forEach((n, i) => {
        const near = nodes.map((m, j) => ({ j, d: (m.bx - n.bx) ** 2 + (m.by - n.by) ** 2 }))
          .filter((o) => o.j !== i).sort((a, b) => a.d - b.d).slice(0, 2 + (Math.random() < 0.3 ? 1 : 0))
        near.forEach(({ j }) => { if (!n.links.includes(j) && !nodes[j].links.includes(i)) n.links.push(j) })
      })
      pulses = []
    }

    const spawn = (hot = false, from?: number) => {
      const a = from ?? Math.floor(Math.random() * nodes.length)
      const n = nodes[a]
      const pool = [...n.links, ...nodes.map((m, j) => (m.links.includes(a) ? j : -1)).filter((j) => j >= 0)]
      if (!pool.length) return
      pulses.push({ a, b: pool[Math.floor(Math.random() * pool.length)], t: 0, speed: 0.4 + Math.random() * 0.7, hot })
    }

    const draw = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000)
      last = now
      ctx.clearRect(0, 0, w, h)
      const time = now / 1000

      for (const n of nodes) {
        n.x = n.bx + Math.sin(time * 0.5 + n.phase) * 3
        n.y = n.by + Math.cos(time * 0.4 + n.phase) * 3
        if (interactive) {
          const dx = n.x - mouse.x, dy = n.y - mouse.y
          const d = Math.hypot(dx, dy)
          if (d < 160) { n.x += (dx / d) * (160 - d) * 0.12; n.y += (dy / d) * (160 - d) * 0.12 }
        }
      }

      // lines
      ctx.lineWidth = 1
      for (let i = 0; i < nodes.length; i++) {
        const n = nodes[i]
        for (const j of n.links) {
          const m = nodes[j]
          const mx = (n.x + m.x) / 2, my = (n.y + m.y) / 2
          const dm = Math.hypot(mx - mouse.x, my - mouse.y)
          const glow = interactive ? Math.max(0, 1 - dm / 220) : 0
          ctx.strokeStyle = `rgba(${LIME[0]},${LIME[1]},${LIME[2]},${0.07 + glow * 0.45})`
          ctx.beginPath(); ctx.moveTo(n.x, n.y); ctx.lineTo(m.x, m.y); ctx.stroke()
        }
      }

      // pulses
      if (!reduce && Math.random() < 0.35 * density) spawn()
      pulses = pulses.filter((p) => p.t < 1)
      for (const p of pulses) {
        p.t += dt * p.speed * (p.hot ? 2.2 : 1)
        const a = nodes[p.a], b = nodes[p.b]
        if (!a || !b) { p.t = 1; continue }
        const x = a.x + (b.x - a.x) * p.t, y = a.y + (b.y - a.y) * p.t
        const tx = a.x + (b.x - a.x) * Math.max(0, p.t - 0.18), ty = a.y + (b.y - a.y) * Math.max(0, p.t - 0.18)
        const g = ctx.createLinearGradient(tx, ty, x, y)
        g.addColorStop(0, 'rgba(197,247,79,0)')
        g.addColorStop(1, p.hot ? 'rgba(255,255,255,0.95)' : 'rgba(197,247,79,0.9)')
        ctx.strokeStyle = g; ctx.lineWidth = p.hot ? 2 : 1.5
        ctx.beginPath(); ctx.moveTo(tx, ty); ctx.lineTo(x, y); ctx.stroke()
        ctx.fillStyle = p.hot ? '#fff' : 'rgb(197,247,79)'
        ctx.beginPath(); ctx.arc(x, y, p.hot ? 2.2 : 1.6, 0, Math.PI * 2); ctx.fill()
      }

      // nodes
      for (const n of nodes) {
        const d = Math.hypot(n.x - mouse.x, n.y - mouse.y)
        const glow = interactive ? Math.max(0, 1 - d / 180) : 0
        const tw = 0.35 + Math.sin(time * 1.4 + n.phase) * 0.15
        ctx.fillStyle = `rgba(${LIME[0]},${LIME[1]},${LIME[2]},${Math.min(1, tw + glow)})`
        ctx.beginPath(); ctx.arc(n.x, n.y, n.r + glow * 2, 0, Math.PI * 2); ctx.fill()
        if (n.r > 3) {
          ctx.strokeStyle = `rgba(197,247,79,${0.18 + glow * 0.4})`
          ctx.beginPath(); ctx.arc(n.x, n.y, n.r + 5, 0, Math.PI * 2); ctx.stroke()
        }
      }

      // fault -> agents converge -> verified
      if (!reduce) {
        nextFault -= dt * 1000
        if (nextFault <= 0 && nodes.length) {
          const pick = nodes.findIndex((n) => n.x > w * 0.45 && n.x < w * 0.95 && n.y > h * 0.15 && n.y < h * 0.85 && Math.random() < 0.08)
          const idx = pick >= 0 ? pick : Math.floor(Math.random() * nodes.length)
          rings.push({ n: idx, t: 0, kind: 'fault' })
          for (let k = 0; k < 6; k++) setTimeout(() => spawn(true, idx), k * 90)
          setTimeout(() => rings.push({ n: idx, t: 0, kind: 'ok' }), 1300)
          nextFault = 4200 + Math.random() * 2500
        }
      }
      rings = rings.filter((r) => r.t < 1)
      for (const r of rings) {
        r.t += dt * (r.kind === 'fault' ? 0.7 : 0.55)
        const n = nodes[r.n]
        if (!n) continue
        const e = 1 - (1 - r.t) ** 3
        if (r.kind === 'fault') {
          ctx.strokeStyle = `rgba(255,255,255,${(1 - r.t) * 0.9})`
          ctx.lineWidth = 1.5
          ctx.beginPath(); ctx.arc(n.x, n.y, 4 + e * 46, 0, Math.PI * 2); ctx.stroke()
          ctx.fillStyle = `rgba(255,255,255,${(1 - r.t)})`
          ctx.beginPath(); ctx.arc(n.x, n.y, 4, 0, Math.PI * 2); ctx.fill()
        } else {
          ctx.strokeStyle = `rgba(197,247,79,${(1 - r.t)})`
          ctx.lineWidth = 2
          ctx.beginPath(); ctx.arc(n.x, n.y, 10 + e * 14, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * Math.min(1, r.t * 2.2)); ctx.stroke()
        }
      }

      raf = requestAnimationFrame(draw)
    }

    build()
    raf = requestAnimationFrame(draw)
    const ro = new ResizeObserver(build)
    ro.observe(canvas)
    const onMove = (e: PointerEvent) => {
      const r = canvas.getBoundingClientRect()
      mouse.x = e.clientX - r.left; mouse.y = e.clientY - r.top
    }
    const onLeave = () => { mouse.x = -9999; mouse.y = -9999 }
    window.addEventListener('pointermove', onMove)
    document.addEventListener('pointerleave', onLeave)
    const io = new IntersectionObserver(([en]) => {
      cancelAnimationFrame(raf)
      if (en.isIntersecting) { last = performance.now(); raf = requestAnimationFrame(draw) }
    })
    io.observe(canvas)
    return () => {
      cancelAnimationFrame(raf); ro.disconnect(); io.disconnect()
      window.removeEventListener('pointermove', onMove)
      document.removeEventListener('pointerleave', onLeave)
    }
  }, [density, interactive])

  return <canvas ref={ref} className="grid-canvas" aria-hidden="true" />
}
