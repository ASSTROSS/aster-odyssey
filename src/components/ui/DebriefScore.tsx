import { ALL_RESOURCE_KEYS } from '../../game/resourceEngine'
import { PASSING_MISSION_SCORE } from '../../game/briefBuilder'
import type { Resources } from '../../game/types'

interface DebriefScoreProps {
  score: number
  finalResources: Resources
  decisionCount: number
  isStabilization: boolean
  passPillText?: string
}

const GRADE_THRESHOLDS: { min: number; label: string; note: string }[] = [
  { min: 850, label: 'Mission Commander', note: 'Excellent systems thinking — resources stayed balanced through every event.' },
  { min: PASSING_MISSION_SCORE, label: 'Systems Specialist', note: 'Solid mission planning — you cleared the 700+ threshold and kept the base running.' },
  { min: 500, label: 'Base Engineer', note: 'Close! Review the trade-offs below and reach 700+ to unlock the next mission.' },
  { min: 0, label: 'Cadet Trainee', note: 'Every controller starts here. Replay the mission and aim for 700+.' },
]

function gradeFor(score: number) {
  return GRADE_THRESHOLDS.find((g) => score >= g.min) ?? GRADE_THRESHOLDS[GRADE_THRESHOLDS.length - 1]
}

export function DebriefScore({
  score,
  finalResources,
  decisionCount,
  isStabilization,
  passPillText,
}: DebriefScoreProps) {
  const grade = gradeFor(score)
  const passed = !isStabilization && score >= PASSING_MISSION_SCORE
  const pillLabel =
    passPillText ??
    (passed
      ? `PASSED (≥ ${PASSING_MISSION_SCORE}) · NEXT MISSION UNLOCKED`
      : `LOCKED · NEED ${PASSING_MISSION_SCORE}+ TO UNLOCK NEXT MISSION`)
  const average = Math.round(
    ALL_RESOURCE_KEYS.reduce((acc, key) => acc + finalResources[key], 0) /
      ALL_RESOURCE_KEYS.length,
  )
  const criticalCount = ALL_RESOURCE_KEYS.filter(
    (key) => finalResources[key] < 30,
  ).length

  return (
    <section className="debrief-score" aria-label="Mission score">
      <div className="debrief-score__grade">
        <span className="debrief-score__value">{score}</span>
        <span className="debrief-score__denominator">/ 1000</span>
        <span className={`debrief-pass-pill ${passed ? 'debrief-pass-pill--pass' : 'debrief-pass-pill--fail'}`}>
          {pillLabel}
        </span>
        <strong>{grade.label}</strong>
        <p>
          {isStabilization
            ? 'The support team stepped in before a system failed. '
            : ''}
          {grade.note}
        </p>
      </div>
      <ul className="debrief-score__stats">
        <li>
          <span>Systems balance</span>
          <strong>{average}<small>avg / 100</small></strong>
        </li>
        <li>
          <span>Decisions made</span>
          <strong>{decisionCount}</strong>
        </li>
        <li>
          <span>Critical systems</span>
          <strong className={criticalCount > 0 ? 'debrief-score--warn' : undefined}>
            {criticalCount}
            <small>{criticalCount > 0 ? 'below 30' : 'all stable'}</small>
          </strong>
        </li>
      </ul>
    </section>
  )
}
