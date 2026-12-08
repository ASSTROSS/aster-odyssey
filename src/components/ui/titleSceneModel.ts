import { useEffect, useState } from 'react'
import { MoonScene, MarsScene, OrbitScene, DustScene } from './sceneArt'

/** Scene registry + cycling hook, kept out of the component file for fast refresh. */

export const SCENES = [
  { id: 'moon', accent: '#e07b39', Component: MoonScene },
  { id: 'mars', accent: '#55bdeb', Component: MarsScene },
  { id: 'orbit', accent: '#63e6c1', Component: OrbitScene },
  { id: 'dust', accent: '#d29922', Component: DustScene },
] as const

export type TitleScene = (typeof SCENES)[number]

const SCENE_INTERVAL_MS = 6000

export function useTitleScene(): TitleScene {
  const [index, setIndex] = useState(0)
  useEffect(() => {
    const timer = window.setInterval(
      () => setIndex((current) => (current + 1) % SCENES.length),
      SCENE_INTERVAL_MS,
    )
    return () => window.clearInterval(timer)
  }, [])
  return SCENES[index]
}
