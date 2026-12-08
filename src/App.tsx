import { useCallback, useEffect, useState } from 'react'
import Lenis from 'lenis'
import 'lenis/dist/lenis.css'
import { Cursor } from './components/fx'
import { DevNotice, Loader, Nav } from './components/Shell'
import { Hero, ProductReveal, Statement, TechStrip } from './sections/Intro'
import { Detect, Pipeline } from './sections/Pipeline'
import { Agents, Amply, Mcp, Twin } from './sections/Agents'
import { Cta, Features, Footer, Gallery, Trust } from './sections/Outro'
import { AgentRoster, EngineRoom, McpServers, ToolCall } from './sections/DeepDive'

export default function App() {
  const [ready, setReady] = useState(false)
  const done = useCallback(() => setReady(true), [])

  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const lenis = new Lenis({ lerp: 0.09, wheelMultiplier: 1, smoothWheel: true })
    ;(window as unknown as { __lenis: Lenis }).__lenis = lenis
    let raf = 0
    const loop = (t: number) => { lenis.raf(t); raf = requestAnimationFrame(loop) }
    raf = requestAnimationFrame(loop)
    return () => { cancelAnimationFrame(raf); lenis.destroy() }
  }, [])

  useEffect(() => {
    document.documentElement.classList.toggle('is-loading', !ready)
    const lenis = (window as unknown as { __lenis?: Lenis }).__lenis
    if (!ready) lenis?.stop(); else lenis?.start()
  }, [ready])

  return <>
    {!ready && <Loader onDone={done} />}
    <Cursor />
    <div className="grain" aria-hidden="true" />
    <Nav ready={ready} />
    <main>
      <Hero ready={ready} />
      <TechStrip />
      <ProductReveal />
      <Statement />
      <Pipeline />
      <Detect />
      <Agents />
      <AgentRoster />
      <EngineRoom />
      <Mcp />
      <ToolCall />
      <McpServers />
      <Twin />
      <Amply />
      <Features />
      <Gallery />
      <Trust />
      <Cta />
    </main>
    <Footer />
    <DevNotice />
  </>
}
