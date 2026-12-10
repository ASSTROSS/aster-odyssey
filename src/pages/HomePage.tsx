import { useState } from 'react'
import { AstroChatbot } from '../components/ui/AstroChatbot'
import { AvatarPicker } from '../components/ui/AvatarPicker'
import { BRAND } from '../components/ui/brand'
import {
  ArrowRightIcon,
  BotIcon,
  PlanetIcon,
  RocketIcon,
  SignalIcon,
  SparkIcon,
} from '../components/ui/icons'
import { TitleAstronaut } from '../components/ui/TitleAstronaut'
import { TitleSceneBackdrop } from '../components/ui/TitleScenes'
import { EarthGlobe } from '../components/ui/sceneArt'
import { SCENES, useTitleScene } from '../components/ui/titleSceneModel'
import { useGameStore } from '../game/uiAdapter'
import { useAvatarSelection } from './useAvatarSelection'

export function HomePage() {
  const returnToLibrary = useGameStore((state) => state.returnToLibrary)
  const { selectedAvatarId, selectAvatar } = useAvatarSelection()
  const [isChoosingAvatar, setIsChoosingAvatar] = useState(false)
  const [isChatOpen, setIsChatOpen] = useState(false)
  const { scene, selectScene } = useTitleScene()

  const confirmAvatar = (avatarId: typeof selectedAvatarId) => {
    selectAvatar(avatarId)
    setIsChoosingAvatar(false)
    returnToLibrary()
  }

  return (
    <div className="title-screen" data-scene={scene.id}>
      <TitleSceneBackdrop scene={scene} />

      {/* Cinematic Cosmic FX Layer: Breathing Nebulae, Shooting Stars, Orbital Radar & Floating Dust */}
      <div className="title-fx" aria-hidden="true">
        <div className="title-nebula title-nebula--amber" />
        <div className="title-nebula title-nebula--cyan" />

        <span className="title-meteor title-meteor--1" />
        <span className="title-meteor title-meteor--2" />
        <span className="title-meteor title-meteor--3" />

        <div className="title-orbit-rig">
          <div className="title-orbit-ring title-orbit-ring--outer">
            <span className="title-orbit-craft" />
          </div>
          <div className="title-orbit-ring title-orbit-ring--inner">
            <span className="title-orbit-craft title-orbit-craft--alt" />
          </div>
        </div>

        <div className="title-particles">
          <span style={{ left: '10%', animationDelay: '0s', animationDuration: '11s' }} />
          <span style={{ left: '24%', animationDelay: '2.2s', animationDuration: '13s' }} />
          <span style={{ left: '41%', animationDelay: '1.1s', animationDuration: '9.5s' }} />
          <span style={{ left: '58%', animationDelay: '3.6s', animationDuration: '12s' }} />
          <span style={{ left: '74%', animationDelay: '0.6s', animationDuration: '10.5s' }} />
          <span style={{ left: '88%', animationDelay: '2.9s', animationDuration: '14s' }} />
        </div>
      </div>

      <EarthGlobe />
      <TitleAstronaut accent={scene.accent} />

      {/* Center Hero Command Block */}
      <main className="title-menu">
        <div className="title-live-pill">
          <span className="title-live-dot" aria-hidden="true" />
          <span>{BRAND.baseName} · LIVE TELEMETRY · {scene.label.toUpperCase()}</span>
        </div>

        <h1 className="title-logo" data-text={BRAND.siteName}>
          {BRAND.siteName}
        </h1>

        <p className="title-tagline">{BRAND.descriptor}</p>
        <p className="title-subcopy">{BRAND.tagline}</p>

        <div className="title-cta-row">
          <button
            type="button"
            className="title-start"
            onClick={() => setIsChoosingAvatar(true)}
          >
            <RocketIcon size={19} />
            <span>Launch Odyssey</span>
            <ArrowRightIcon size={19} />
          </button>

          <button
            type="button"
            className="title-ai-cta"
            onClick={() => setIsChatOpen(true)}
          >
            <BotIcon size={19} />
            <span>Ask {BRAND.assistantName} AI</span>
          </button>
        </div>

        <ul className="title-highlights" aria-label="Experience highlights">
          <li>
            <PlanetIcon size={14} /> 12 NASA Missions
          </li>
          <li>
            <RocketIcon size={14} /> 3D Xploration Builder
          </li>
          <li>
            <SparkIcon size={14} /> Bilingual AI Copilot
          </li>
          <li>
            <SignalIcon size={14} /> Real Mars Audio
          </li>
        </ul>
      </main>

      {/* Top-Right Floating Quick AI Launcher */}
      <button
        type="button"
        className="title-chat"
        onClick={() => setIsChatOpen(true)}
        title={`${BRAND.assistantName} AI 2.0 — Bilingual NASA Copilot`}
        aria-label={`Open ${BRAND.assistantName}`}
      >
        <BotIcon size={20} />
      </button>

      {/* Bottom Interactive Scene Switcher + Live Telemetry Bar */}
      <div className="title-bottom-bar">
        <div className="title-scene-dots" role="tablist" aria-label="Switch cosmic scene">
          {SCENES.map((item) => (
            <button
              key={item.id}
              type="button"
              role="tab"
              aria-selected={item.id === scene.id}
              className={`title-scene-pill ${item.id === scene.id ? 'title-scene-pill--active' : ''}`}
              onClick={() => selectScene(item.id)}
            >
              <span className="title-scene-pill__dot" />
              <span>{item.label}</span>
            </button>
          ))}
        </div>

        <div className="title-telemetry-strip" aria-hidden="true">
          <span>{scene.telemetry}</span>
        </div>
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
