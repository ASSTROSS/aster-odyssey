import { SCENES, type TitleScene } from './titleSceneModel'

/**
 * Full-bleed backdrop that cross-fades between the title screen scenes.
 * All four scenes stay mounted so the opacity transition is smooth.
 */
export function TitleSceneBackdrop({ scene }: { scene: TitleScene }) {
  return (
    <div className="title-backdrop" aria-hidden="true">
      {SCENES.map(({ id, Component }) => (
        <div key={id} className={`title-scene ${id === scene.id ? 'title-scene--active' : ''}`}>
          <Component />
        </div>
      ))}
    </div>
  )
}
