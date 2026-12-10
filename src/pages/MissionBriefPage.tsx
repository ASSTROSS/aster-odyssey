import { ResourceBar } from "../components/ui/ResourceBar";
import { ReportTimeline } from "../components/ui/ReportTimeline";
import { DebriefScore } from "../components/ui/DebriefScore";
import { ResourceTrendChart } from "../components/ui/ResourceTrendChart";
import { AiFlightDirectorCard } from "../components/ui/AiFlightDirectorCard";
import { useGameStore as useEngineStore } from "../game/useGameStore";
import {
  ArrowRightIcon,
  CheckIcon,
  ResourceGlyph,
  SparkIcon,
} from "../components/ui/icons";
import {
  isLevelUnlocked,
  missionLevels,
  resourceMeta,
  scienceFacts,
  useGameStore,
  type ResourceKey,
} from "../game/uiAdapter";
import { XPLORATION_MISSION_ID } from "../data/xplorationMission";
import { PASSING_MISSION_SCORE } from "../game/briefBuilder";

const resourceOrder = Object.keys(resourceMeta) as ResourceKey[];

export function MissionBriefPage() {
  const report = useGameStore((state) => state.currentReport);
  const selectLevel = useGameStore((state) => state.selectLevel);
  const restartLevel = useGameStore((state) => state.restartLevel);
  const returnToLibrary = useGameStore((state) => state.returnToLibrary);
  const completedLevelIds = useGameStore((state) => state.completedLevelIds);
  const engineLevel = useEngineStore((state) => state.currentLevel);
  const engineChoiceHistory = useEngineStore((state) => state.choiceHistory);
  if (!report)
    return (
      <div className="page error-panel">
        <h1>Mission Brief is preparing…</h1>
        <button className="primary-button" onClick={returnToLibrary}>
          Mission Library
        </button>
      </div>
    );
  const campaignLevels = missionLevels.filter(
    (level) => level.id !== XPLORATION_MISSION_ID,
  );
  const currentIndex = campaignLevels.findIndex(
    (level) => level.id === report.levelId,
  );
  const nextLevel =
    currentIndex >= 0 ? campaignLevels[currentIndex + 1] : undefined;
  const nextLevelUnlocked = nextLevel
    ? isLevelUnlocked(nextLevel.id, completedLevelIds)
    : false;
  const passedScore =
    !report.isStabilization && report.planningScore >= PASSING_MISSION_SCORE;
  const facts = report.scienceFactIds
    .map((id) => scienceFacts[id])
    .filter(Boolean)
    .slice(0, 3);

  return (
    <div className="brief-page page">
      <header className="brief-hero">
        <span className="brief-stars" aria-hidden="true">
          <SparkIcon /><SparkIcon /><SparkIcon />
        </span>
        <span className="eyebrow">TRANSMISSION RECEIVED · ASTER BASE</span>
        <h1>MISSION BRIEF</h1>
        <p>{report.title}</p>
        <div className="completion-badge">
          <span aria-hidden="true"><CheckIcon /></span>
          <div>
            <strong>
              {report.status === "reviewed"
                ? "Mission Reviewed"
                : report.status === "stabilized"
                  ? "Crew Stabilized"
                  : "Support Needed"}
            </strong>
            <small>
              {report.isStabilization
                ? `The crew stabilized the base before failure. Score at least ${PASSING_MISSION_SCORE}/1000 without exhausting a system to unlock the next mission.`
                : !passedScore
                  ? `You scored ${report.planningScore}/1000. Score at least ${PASSING_MISSION_SCORE}/1000 to unlock the next mission — review the trade-offs and replay!`
                  : report.status === "reviewed"
                    ? nextLevel
                      ? `Mission ${String(nextLevel.order).padStart(2, "0")} is now unlocked and ready to play.`
                      : report.levelId === XPLORATION_MISSION_ID
                        ? "The exclusive mission is complete. Replay it or return to Mission Library."
                        : "The 12-mission campaign is complete!"
                    : `Passed the ${PASSING_MISSION_SCORE}+ score threshold! Review any resource warnings to polish your next run.`}
            </small>
          </div>
        </div>
      </header>

      <div className="brief-content">
        <section className="brief-section" aria-labelledby="debrief-score-title">
          <h2 id="debrief-score-title" className="visually-hidden">Mission score</h2>
          <DebriefScore
            score={report.planningScore}
            finalResources={report.ended}
            decisionCount={report.decisions.length}
            isStabilization={report.isStabilization}
          />
        </section>

        {engineLevel && (
          <section className="brief-section" aria-label="AI Flight Director Debrief">
            <AiFlightDirectorCard
              level={engineLevel}
              finalResources={report.ended}
              choiceHistory={engineChoiceHistory}
              planningScore={report.planningScore}
              isStabilization={report.isStabilization}
            />
          </section>
        )}

        <section
          className="brief-section"
          aria-labelledby="timeline-chart-title"
        >
          <div className="section-heading">
            <span className="section-kicker">RESOURCE TIMELINE</span>
            <h2 id="timeline-chart-title">How every system moved</h2>
            <p>
              Each point is the state after one mission event. The dashed red
              line is the critical 30 threshold.
            </p>
          </div>
          <ResourceTrendChart
            started={report.started}
            decisions={report.decisions}
          />
        </section>

        <section
          className="brief-section resource-comparison"
          aria-labelledby="resources-review-title"
        >
          <div className="section-heading">
            <span className="section-kicker">SYSTEMS REVIEW</span>
            <h2 id="resources-review-title">How your resources changed</h2>
            <p>
              These are fictional 0–100 scores designed to show cause and
              effect.
            </p>
          </div>
          <div className="comparison-table">
            <div className="comparison-head">
              <span>RESOURCE</span>
              <span>START</span>
              <span>FINAL</span>
              <span>CHANGE</span>
            </div>
            {resourceOrder.map((key) => {
              const delta = report.ended[key] - report.started[key];
              return (
                <div className="comparison-row" key={key}>
                  <div>
                    <span aria-hidden="true"><ResourceGlyph resourceKey={key} /></span>
                    <strong>{resourceMeta[key].label}</strong>
                  </div>
                  <ResourceBar
                    compact
                    resourceKey={key}
                    value={report.started[key]}
                  />
                  <ResourceBar
                    compact
                    resourceKey={key}
                    value={report.ended[key]}
                  />
                  <span
                    className={`delta-number ${delta >= 0 ? "delta-number--positive" : "delta-number--negative"}`}
                  >
                    {delta > 0 ? "+" : ""}
                    {delta}
                  </span>
                </div>
              );
            })}
          </div>
        </section>

        <section className="brief-section" aria-labelledby="timeline-title">
          <div className="section-heading">
            <span className="section-kicker">YOUR MISSION LOG</span>
            <h2 id="timeline-title">Decisions and consequences</h2>
            <p>
              Every engineering choice changes more than one part of the base.
            </p>
          </div>
          <ReportTimeline decisions={report.decisions} />
        </section>

        <section className="brief-section" aria-labelledby="science-title">
          <div className="section-heading">
            <span className="section-kicker">WHAT SCIENCE SAYS</span>
            <h2 id="science-title">Discover the real science</h2>
            <p>
              Resource effects are fictional; these learning notes are based on
              the linked NASA sources.
            </p>
          </div>
          <div className="science-grid">
            {facts.map((fact) => (
              <article className="science-card" key={fact.id}>
                <span className="science-card__icon" aria-hidden="true">
                  <SparkIcon />
                </span>
                <h3>{fact.title}</h3>
                <p>{fact.childFriendlyText}</p>
                <details>
                  <summary>Explore the deeper science</summary>
                  <p>{fact.advancedText}</p>
                </details>
                <a href={fact.sourceUrl} target="_blank" rel="noreferrer">
                  Learn more at NASA <ArrowRightIcon />
                </a>
              </article>
            ))}
          </div>
        </section>

        <section className="strategy-card">
          <span aria-hidden="true"><SparkIcon /></span>
          <div>
            <span className="section-kicker">TRY THIS NEXT TIME</span>
            <h2>Think like a systems engineer</h2>
            <p>{report.suggestion}</p>
          </div>
        </section>

        <nav className="brief-actions" aria-label="Mission Brief actions">
          <button
            type="button"
            className="secondary-button"
            onClick={returnToLibrary}
          >
            Mission Library
          </button>
          <button
            type="button"
            className={passedScore ? "secondary-button" : "primary-button"}
            onClick={restartLevel}
          >
            {passedScore ? "Replay Mission" : `Replay to Reach ${PASSING_MISSION_SCORE}+`}
          </button>
          {nextLevel && nextLevelUnlocked && (
            <button
              type="button"
              className="primary-button"
              onClick={() => selectLevel(nextLevel.id)}
            >
              Next Mission: {nextLevel.title} <ArrowRightIcon />
            </button>
          )}
        </nav>
      </div>
      <footer className="site-footer">
        Science sources: NASA · This educational simulation is not endorsed by
        NASA.
      </footer>
    </div>
  );
}
