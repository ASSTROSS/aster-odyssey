import { useEffect, useMemo, useRef, useState } from 'react'
import type { MissionEvent, DecisionRecord, Resources } from '../../game/uiAdapter'
import {
  evaluateAdaptiveGameplayDirector,
  forecastDecisionRisk,
} from '../../science/aiCommandEngine'
import type { BotLanguage } from '../../science/astroBotService'
import { ArrowRightIcon, SparkIcon } from './icons'

function shuffleEventOptions<T extends { id: string }>(
  options: T[],
  lowRiskId: string | undefined,
  prevLowRiskSlot: number,
): T[] {
  if (options.length <= 1) return options
  const copy = [...options]
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1))
    const tmp = copy[i]
    copy[i] = copy[j]
    copy[j] = tmp
  }
  // Ensure the low-risk / safest option rotates slots instead of staying fixed at position 1
  if (lowRiskId) {
    const curSlot = copy.findIndex((o) => o.id === lowRiskId)
    if (curSlot >= 0 && curSlot === prevLowRiskSlot) {
      const targetSlot = (curSlot + 1 + Math.floor(Math.random() * (copy.length - 1))) % copy.length
      const tmp = copy[curSlot]
      copy[curSlot] = copy[targetSlot]
      copy[targetSlot] = tmp
    }
  }
  return copy
}

interface DecisionPanelProps {
  event: MissionEvent
  resources: Resources
  lastDecision: DecisionRecord | null
  isAwaitingContinue: boolean
  onChoose: (optionId: string) => void
  onContinue: () => void
}

export function DecisionPanel({
  event,
  resources,
  lastDecision,
  isAwaitingContinue,
  onChoose,
  onContinue,
}: DecisionPanelProps) {
  const [scanOpen, setScanOpen] = useState(false)
  const [scanLang, setScanLang] = useState<BotLanguage>('en')

  const adaptiveDirector = useMemo(
    () => evaluateAdaptiveGameplayDirector(resources, scanLang),
    [resources, scanLang],
  )
  const effectiveScanOpen = scanOpen || adaptiveDirector.autoExpandRiskScan

  const forecast = useMemo(
    () => forecastDecisionRisk(event.openingEffects, event.options, resources, scanLang),
    [event.openingEffects, event.options, resources, scanLang],
  )

  const prevLowRiskSlotRef = useRef<number>(0)
  const [orderedOptionIds, setOrderedOptionIds] = useState<string[]>(() =>
    event.options.map((o) => o.id),
  )

  useEffect(() => {
    const lowRiskOpt = event.options.find(
      (o) => forecast.optionProfiles[o.id]?.riskLevel === 'safe',
    )
    const shuffled = shuffleEventOptions(
      event.options,
      lowRiskOpt?.id,
      prevLowRiskSlotRef.current,
    )
    if (lowRiskOpt) {
      prevLowRiskSlotRef.current = shuffled.findIndex((o) => o.id === lowRiskOpt.id)
    }
    setOrderedOptionIds(shuffled.map((o) => o.id))
    // Re-shuffle only when a new mission event starts (not when toggling language or scanning)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [event.id])

  const eventOptions = event.options
  const displayedOptions = useMemo(() => {
    const byId = new Map(eventOptions.map((o) => [o.id, o]))
    const ordered = orderedOptionIds
      .map((id) => byId.get(id))
      .filter((o): o is (typeof eventOptions)[number] => Boolean(o))
    return ordered.length === eventOptions.length ? ordered : eventOptions
  }, [eventOptions, orderedOptionIds])

  return (
    <section className="decision-panel panel" aria-labelledby="decision-title">
      <div className="decision-header-row">
        <div>
          <span className="section-kicker">YOUR DECISION</span>
          <h2 id="decision-title">What should Mission Control do?</h2>
        </div>
        {!isAwaitingContinue && (
          <button
            type="button"
            className={`ai-scan-toggle ${effectiveScanOpen ? 'ai-scan-toggle--active' : ''}`}
            onClick={() => setScanOpen((v) => !v)}
          >
            <SparkIcon size={14} />
            <span>{effectiveScanOpen ? 'Hide AI Scan' : 'AI Risk Scan'}</span>
          </button>
        )}
      </div>

      {!isAwaitingContinue && (
        <div
          className={`ai-adaptive-strip ai-adaptive-strip--${adaptiveDirector.mode}`}
          dir={scanLang === 'ar' ? 'rtl' : 'ltr'}
          role="status"
        >
          <span className="ai-adaptive-strip__badge">{adaptiveDirector.badgeLabel}</span>
          <span className="ai-adaptive-strip__msg">{adaptiveDirector.coachMessage}</span>
        </div>
      )}

      {effectiveScanOpen && !isAwaitingContinue && (
        <div
          className={`ai-tactical-banner ai-tactical-banner--${forecast.cascadeRisk.toLowerCase()}`}
          dir={scanLang === 'ar' ? 'rtl' : 'ltr'}
        >
          <div className="ai-tactical-banner__top">
            <strong>{forecast.headline}</strong>
            <div className="ai-tactical-banner__pills">
              <span className="ai-odds-pill">
                {scanLang === 'ar'
                  ? `النجاة: ${forecast.survivalOddsPct}%`
                  : `Survival: ${forecast.survivalOddsPct}%`}
              </span>
              <span className="ai-odds-pill">
                {forecast.projectedScoreRange[0]}–{forecast.projectedScoreRange[1]} PTS
              </span>
              <button
                type="button"
                className="ai-mini-pill-btn"
                onClick={() => setScanLang((l) => (l === 'en' ? 'ar' : 'en'))}
              >
                {scanLang === 'en' ? 'عربي' : 'EN'}
              </button>
            </div>
          </div>
          <p>{forecast.advisory}</p>
        </div>
      )}

      <div className="decision-options">
        {displayedOptions.map((item, index) => {
          const profile = forecast.optionProfiles[item.id]
          return (
            <button
              key={item.id}
              type="button"
              className={`decision-option ${lastDecision?.optionId === item.id ? 'decision-option--selected' : ''}`}
              data-choice-id={item.id}
              disabled={isAwaitingContinue}
              onClick={() => onChoose(item.id)}
            >
              <span className="decision-option__number">{index + 1}</span>
              <span className="decision-option__body">
                <span className="decision-option__top">
                  <strong>{item.label}</strong>
                  {effectiveScanOpen && !isAwaitingContinue && profile && (
                    <span className={`ai-risk-tag ai-risk-tag--${profile.riskLevel}`}>
                      {profile.label}
                    </span>
                  )}
                </span>
                <small>{item.preview}</small>
                {effectiveScanOpen && !isAwaitingContinue && profile && (
                  <small className="ai-risk-note" dir={scanLang === 'ar' ? 'rtl' : 'ltr'}>
                    ⚡ {profile.summary}
                  </small>
                )}
              </span>
            </button>
          )
        })}
      </div>

      {lastDecision && (
        <div className="consequence-card" role="status" aria-live="polite">
          <span aria-hidden="true"><SparkIcon /></span>
          <div><strong>PIP’s mission note</strong><p>{lastDecision.consequence}</p></div>
        </div>
      )}

      <button type="button" className="primary-button decision-continue" disabled={!isAwaitingContinue} onClick={onContinue}>
        Continue Mission <ArrowRightIcon />
      </button>
    </section>
  )
}
