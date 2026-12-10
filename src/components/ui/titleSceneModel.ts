import { useEffect, useState } from 'react'
import { MoonScene, MarsScene, OrbitScene, DustScene } from './sceneArt'

/** Scene registry + interactive cycling hook, kept out of the component file for fast refresh. */

export const SCENES = [
  {
    id: 'mars',
    label: 'Jezero Horizon',
    telemetry: 'MARS · 225M KM · 0.38G · SOL 001',
    accent: '#fb923c',
    Component: MarsScene,
  },
  {
    id: 'orbit',
    label: 'Deep Orbit',
    telemetry: 'LEO / TRANS-MARS · 28,000 KM/H · DSN LINK',
    accent: '#38bdf8',
    Component: OrbitScene,
  },
  {
    id: 'moon',
    label: 'Lunar South Pole',
    telemetry: 'SHACKLETON PSR · 384,400 KM · -163°C',
    accent: '#63e6c1',
    Component: MoonScene,
  },
  {
    id: 'dust',
    label: 'Solar Dust Storm',
    telemetry: 'TAU 4.2 · 43% SOLAR · SHELTER READY',
    accent: '#f59e0b',
    Component: DustScene,
  },
] as const

export type TitleScene = (typeof SCENES)[number]
export type TitleSceneId = TitleScene['id']

const SCENE_INTERVAL_MS = 7500

export function useTitleScene() {
  const [index, setIndex] = useState(0)

  useEffect(() => {
    const timer = window.setInterval(
      () => setIndex((current) => (current + 1) % SCENES.length),
      SCENE_INTERVAL_MS,
    )
    return () => window.clearInterval(timer)
  }, [])

  const selectScene = (id: TitleSceneId) => {
    const idx = SCENES.findIndex((s) => s.id === id)
    if (idx >= 0) setIndex(idx)
  }

  return { scene: SCENES[index], selectScene }
}
