/**
 * Where every "Launch platform" button points.
 * Set VITE_PLATFORM_URL (see .env.example) once the AgenticGrid app is deployed.
 */
export const PLATFORM_URL: string = import.meta.env.VITE_PLATFORM_URL || ''
export const PLATFORM_READY = PLATFORM_URL.length > 0
export const LAUNCH_HREF = PLATFORM_READY ? PLATFORM_URL : '#launch'

/** Until the platform is deployed, launch buttons open the "in development" notice instead. */
export function onLaunch(e: { preventDefault: () => void }) {
  if (PLATFORM_READY) return
  e.preventDefault()
  window.dispatchEvent(new CustomEvent('ag-launch'))
}

export const NAV = [
  { id: 'pipeline', label: 'Pipeline' },
  { id: 'detect', label: 'Detect' },
  { id: 'agents', label: 'Agents' },
  { id: 'mcp', label: 'MCP' },
  { id: 'twin', label: 'Twin' },
  { id: 'amply', label: 'Amply' },
  { id: 'features', label: 'Features' },
]
