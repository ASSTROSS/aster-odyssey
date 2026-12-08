import { ALL_RESOURCE_KEYS } from '../../game/resourceEngine'
import type { Resources } from '../../game/types'

interface DebriefScoreProps {
  score: number
  finalResources: Resources
  decisionCount: number
  isStabilization: boolean
}

const GRADE_THRESHOLDS: { min: number; label: string; note: string }[] = [
  { min: 800, label: 'Mission Commander', note: 'Excellent systems thinking — resources stayed balanced through every event.' },
  { min: 600, label: 'Systems Specialist', note: 'Strong decisions. A few systems dipped, but you kept the base running.' },
  { min: 400, label: 'Base Engineer', note: 'Good effort. Review the trade-offs below to keep resources above 30.' },
  { min: 0, label: 'Cadet Trainee', note: 'Every controller starts here. Replay the mission and try a different strategy.' },
]

function gradeFor(score: number) {
  return GRADE_THRESHOLDS.find((g) => score >= g.min) ?? GRADE_THRESHOLDS[GRADE_THRESHOLDS.length - 1]
}

export function DebriefScore({ score, finalResources, decisionCount, isStabilization }: DebriefScoreProps) {
  const grade = gradeFor(score)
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
