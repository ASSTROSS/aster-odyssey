import { useState } from "react";
import type { ReactNode } from "react";
import { AstroChatbot } from "../components/ui/AstroChatbot";
import { AvatarIdentity } from "../components/ui/AvatarIdentity";
import { AvatarPicker } from "../components/ui/AvatarPicker";
import { NasaLiveAndAiLab } from "../components/ui/NasaLiveAndAiLab";
import { ResponsibleAiModal } from "../components/ui/ResponsibleAiModal";
import { BRAND } from "../components/ui/brand";
import {
  ArrowRightIcon,
  AsteroidIcon,
  BoltIcon,
  BotIcon,
  LeafIcon,
  LockIcon,
  MoonIcon,
  OrbitIcon,
  OxygenIcon,
  RocketIcon,
  RoverIcon,
  ShieldIcon,
  SignalIcon,
  SparkIcon,
  SunIcon,
} from "../components/ui/icons";
import {
  isLevelUnlocked,
  missionLevels,
  useGameStore,
} from "../game/uiAdapter";
import { XPLORATION_MISSION_ID } from "../data/xplorationMission";
import { PASSING_MISSION_SCORE } from "../game/briefBuilder";
import { useAvatarSelection } from "./useAvatarSelection";

const missionIcons: ReactNode[] = [
  <RocketIcon key="first-day" />,
  <LeafIcon key="bio-dome" />,
  <BoltIcon key="power-crisis" />,
  <SunIcon key="silent-dust" />,
  <SparkIcon key="invisible-storm" />,
  <MoonIcon key="hidden-ice" />,
  <OxygenIcon key="oxygen-emergency" />,
  <AsteroidIcon key="asteroid" />,
  <RoverIcon key="canyon-rescue" />,
  <SignalIcon key="comms" />,
  <OrbitIcon key="debris" />,
  <ShieldIcon key="capstone-survival" />,
];

const difficultyClass = (difficulty: string) =>
  `difficulty difficulty--${difficulty.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`;

const workflowActLabel = (order: number) => {
  if (order <= 2) return "ACT I · FOUNDATIONS";
  if (order <= 6) return "ACT II · FIELD OPS";
  if (order <= 10) return "ACT III · ADVANCED OPS";
  return "ACT IV · CAPSTONE";
};

const orderLabel = (order: number) => String(order).padStart(2, "0");

export function MissionLibraryPage() {
  const selectLevel = useGameStore((state) => state.selectLevel);
  const startCustomMission = useGameStore((state) => state.startCustomMission);
  const completedLevelIds = useGameStore((state) => state.completedLevelIds);
  const { selectedAvatarId, selectAvatar } = useAvatarSelection();
  const [isChangingAvatar, setIsChangingAvatar] = useState(false);
  const [isChatOpen, setIsChatOpen] = useState(false);
  const [isResponsibleAiOpen, setIsResponsibleAiOpen] = useState(false);
  const exclusiveCompleted = completedLevelIds.includes(XPLORATION_MISSION_ID);
  const campaignLevels = missionLevels.filter(
    (level) => level.id !== XPLORATION_MISSION_ID,
  );

  return (
    <div className="library-page page">
      <header className="topbar">
        <div className="brand">
          <span className="brand-mark" aria-hidden="true">
            <SignalIcon />
          </span>
          <span>
            {BRAND.siteName}<small>{BRAND.networkLabel}</small>
          </span>
        </div>
        <div className="library-topbar-actions">
          <button
            type="button"
            className="home-ai-pill-btn"
            onClick={() => setIsChatOpen(true)}
            title="Ask AstroBot anything about space before your mission"
          >
            <span><BotIcon /> {BRAND.assistantName}</span>
            <small>Source-linked space guide</small>
          </button>
          <AvatarIdentity avatarId={selectedAvatarId} label="Mission cadet" />
        </div>
      </header>
      <section className="page-intro">
        <span className="eyebrow">TRAINING PROGRAM</span>
        <h1>Mission Library</h1>
        <p>
          Begin with Mission 01. Score {PASSING_MISSION_SCORE}+ in each training
          mission to unlock the next challenge while keeping completed missions
          ready to replay.
        </p>
        <div className="score-criteria-strip" aria-label="Mission scoring and pass criteria">
          <span>
            <strong>Pass Gate:</strong> ≥ {PASSING_MISSION_SCORE} / 1000
          </span>
          <span>
            <strong>Score Formula:</strong> Avg Resource Health × 7 + Optimal Decisions × 350
          </span>
          <span>
            <strong>Safety Rule:</strong> Keep all 6 life-support systems &gt; 0 (Caution alerts &lt; 30)
          </span>
        </div>
        <div className="library-avatar-control">
          <AvatarIdentity avatarId={selectedAvatarId} />
          <button
            type="button"
            className="secondary-button"
            onClick={() => setIsChangingAvatar(true)}
          >
            Change Astronaut
          </button>
          <button
            type="button"
            className="primary-button library-ask-ai-btn"
            onClick={() => setIsChatOpen(true)}
          >
            <span><BotIcon /> AI Space Quiz</span>
            <small>Generate questions · earn space badges</small>
          </button>
          <button
            type="button"
            className="secondary-button responsible-ai-trigger"
            onClick={() => setIsResponsibleAiOpen(true)}
            title="View Responsible AI, Privacy & Full Model/API Disclosure"
          >
            <ShieldIcon size={15} /> Responsible AI
          </button>
        </div>
      </section>
      {/* Live NASA Space Weather AI Briefing + Infinite AI Crisis Lab + STEM Certificate */}
      <NasaLiveAndAiLab
        completedCount={
          completedLevelIds.filter((id) => id !== XPLORATION_MISSION_ID).length
        }
        totalCampaign={campaignLevels.length}
        onLaunchAiMission={startCustomMission}
      />

      <section className="exclusive-mission" aria-labelledby="exclusive-mission-title">
        <div className="exclusive-mission__visual" aria-hidden="true">
          <span className="exclusive-mission__badge">EXCLUSIVE MISSION</span>
          <div className="exclusive-mission__orbit">
            <span className="exclusive-mission__planet" />
            <span className="exclusive-mission__ship"><RocketIcon /></span>
          </div>
        </div>
        <div className="exclusive-mission__body">
          <span className="eyebrow">3D SPACECRAFT BUILDER &amp; MISSION CONTROL</span>
          <h2 id="exclusive-mission-title">Xploration</h2>
          <p>
            Plan it. Build it. Launch it. Find out why it broke. Assemble a live
            3D spacecraft across 4 Mission Control roles, poll Go/No-Go, run
            delayed deep-space radio ops, and debug real NASA fault cards.
          </p>
          <div className="exclusive-mission__meta" aria-label="Mission details">
            <span>SOLO · PASS &amp; PLAY</span>
            <span>PLAN · BUILD · LAUNCH · DEBRIEF</span>
          </div>
          <button
            className="card-button exclusive-mission__launch"
            onClick={() => selectLevel(XPLORATION_MISSION_ID)}
            type="button"
            aria-label={`${exclusiveCompleted ? "Replay" : "Launch"} exclusive Xploration mission`}
          >
            {exclusiveCompleted ? "Replay Mission" : "Launch Mission"}{" "}
            <ArrowRightIcon />
          </button>
        </div>
      </section>
      <section
        className="mission-grid"
        aria-label="Mission progression"
        aria-live="polite"
      >
        {campaignLevels.map((level, index) => {
          const completed = completedLevelIds.includes(level.id);
          const unlocked = isLevelUnlocked(level.id, completedLevelIds);
          const previousLevel = campaignLevels[index - 1];
          const stateLabel = completed
            ? "Completed · Replay available"
            : unlocked
              ? "Ready to play"
              : "Locked";
          return (
            <article
              className={`mission-card mission-card--${index + 1} ${completed ? "mission-card--completed" : ""} ${!unlocked ? "mission-card--locked" : ""}`}
              key={level.id}
            >
              <div className="mission-card__visual">
                <span className="mission-card__number">{orderLabel(level.order)}</span>
                <span className="mission-card__icon" aria-hidden="true">
                  {missionIcons[index]}
                </span>
                <span className="mission-card__minutes">
                  {level.estimatedMinutes[0]}–{level.estimatedMinutes[1]} MIN
                  TARGET
                </span>
                {!unlocked && (
                  <span className="mission-card__lock" aria-hidden="true">
                    <LockIcon size={15} />
                  </span>
                )}
              </div>
              <div className="mission-card__body">
                <div className="mission-card__meta">
                  <span>
                    LEVEL {orderLabel(level.order)} · {workflowActLabel(level.order)}
                  </span>
                  <span className={difficultyClass(level.difficulty)}>
                    {level.difficulty}
                  </span>
                </div>
                <span
                  className={`mission-state mission-state--${completed ? "completed" : unlocked ? "ready" : "locked"}`}
                >
                  {stateLabel}
                </span>
                <h2>{level.title}</h2>
                <p className="mission-card__story">{level.storyIntro}</p>
                <div className="learning-objective">
                  <strong>YOU’LL LEARN</strong>
                  <span>{level.objective}</span>
                </div>
                {!unlocked && (
                  <p className="mission-unlock-copy">
                    Score {PASSING_MISSION_SCORE}+ in Mission{" "}
                    {orderLabel(previousLevel?.order ?? level.order - 1)} ·{" "}
                    {previousLevel?.title ?? "the previous mission"} to unlock.
                  </p>
                )}
                <button
                  type="button"
                  className="card-button"
                  disabled={!unlocked}
                  aria-label={`${completed ? "Replay" : "Start"} ${level.title}${!unlocked ? ", locked" : ""}`}
                  onClick={() => selectLevel(level.id)}
                >
                  {!unlocked
                    ? "Mission Locked"
                    : completed
                      ? "Replay Mission"
                      : "Start Mission"}{" "}
                  <span aria-hidden="true">{!unlocked ? null : <ArrowRightIcon />}</span>
                </button>
              </div>
            </article>
          );
        })}
      </section>
      <footer className="site-footer">
        All missions use friendly, nonviolent engineering challenges. You can
        replay any mission at any time.
      </footer>
      {isChangingAvatar && (
        <AvatarPicker
          initialAvatarId={selectedAvatarId}
          onConfirm={(avatarId) => {
            selectAvatar(avatarId);
            setIsChangingAvatar(false);
          }}
          onCancel={() => setIsChangingAvatar(false)}
        />
      )}
      <ResponsibleAiModal
        isOpen={isResponsibleAiOpen}
        onClose={() => setIsResponsibleAiOpen(false)}
      />
      <AstroChatbot
        isOpen={isChatOpen}
        onClose={() => setIsChatOpen(false)}
        mode="pre-mission"
        initialTab="quiz"
        currentMissionContext={`${BRAND.siteName} Mission Library`}
      />
    </div>
  );
}
