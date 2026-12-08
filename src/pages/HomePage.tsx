import { useState } from 'react'
import { AstroChatbot } from '../components/ui/AstroChatbot'
import { AvatarPicker } from '../components/ui/AvatarPicker'
import { BRAND } from '../components/ui/brand'
import { ArrowRightIcon, BotIcon } from '../components/ui/icons'
import { TitleAstronaut } from '../components/ui/TitleAstronaut'
import { TitleSceneBackdrop } from '../components/ui/TitleScenes'
import { EarthGlobe } from '../components/ui/sceneArt'
import { useTitleScene } from '../components/ui/titleSceneModel'
import { useGameStore } from '../game/uiAdapter'
import { useAvatarSelection } from './useAvatarSelection'

export function HomePage() {
  const returnToLibrary = useGameStore((state) => state.returnToLibrary)
  const { selectedAvatarId, selectAvatar } = useAvatarSelection()
  const [isChoosingAvatar, setIsChoosingAvatar] = useState(false)
  const [isChatOpen, setIsChatOpen] = useState(false)
  const scene = useTitleScene()

  const confirmAvatar = (avatarId: typeof selectedAvatarId) => {
    selectAvatar(avatarId)
    setIsChoosingAvatar(false)
    returnToLibrary()
  }

  return (
    <div className="title-screen" data-scene={scene.id}>
      <TitleSceneBackdrop scene={scene} />

      <EarthGlobe />
      <TitleAstronaut accent={scene.accent} />

      <div className="title-menu">
        <h1 className="title-logo">{BRAND.siteName}</h1>
        <p className="title-tagline">{BRAND.descriptor}</p>
        <button
          type="button"
          className="title-start"
          onClick={() => setIsChoosingAvatar(true)}
        >
          Start <ArrowRightIcon size={20} />
        </button>
      </div>

      <button
        type="button"
        className="title-chat"
        onClick={() => setIsChatOpen(true)}
        title={`${BRAND.assistantName} — space Q&A`}
        aria-label={`Open ${BRAND.assistantName}`}
      >
        <BotIcon size={20} />
      </button>

      <div className="title-scene-dots" aria-hidden="true">
        {['moon', 'mars', 'orbit', 'dust'].map((id) => (
          <span key={id} className={id === scene.id ? 'title-scene-dot--active' : ''} />
        ))}
      </div>

      {isChoosingAvatar && (
        <AvatarPicker
          initialAvatarId={selectedAvatarId}
          onConfirm={confirmAvatar}
          onCancel={() => setIsChoosingAvatar(false)}
        />
      )}

      <AstroChatbot
        isOpen={isChatOpen}
        onClose={() => setIsChatOpen(false)}
        mode="pre-mission"
        currentMissionContext={`${BRAND.siteName} pre-flight briefing`}
      />
    </div>
  )
}
