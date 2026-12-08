import { ALL_RESOURCE_KEYS, RESOURCE_LABELS } from '../../game/resourceEngine'
import type { DecisionRecord, ResourceKey, Resources } from '../../game/uiAdapter'

interface ResourceTrendChartProps {
  started: Resources
  decisions: DecisionRecord[]
}

/** One distinct, readable colour per resource line. */
const LINE_COLORS: Record<ResourceKey, string> = {
  oxygen: '#58a6ff',
  water: '#39c5cf',
  food: '#57ab5a',
  energy: '#e3b341',
  radiationProtection: '#d29922',
  temperature: '#f8514a',
}

const WIDTH = 720
const HEIGHT = 280
const MARGIN = { top: 16, right: 150, bottom: 34, left: 40 }

/**
 * SVG line chart of every resource across the mission: one point per event,
 * including the starting state. Purely derived from report data.
 */
export function ResourceTrendChart({ started, decisions }: ResourceTrendChartProps) {
  // x = index of the sample (start, then one per decision)
  const samples: { label: string; values: Resources }[] = [
    { label: 'Start', values: started },
    ...decisions.map((decision, index) => ({
      label: `E${index + 1}`,
      values: decision.after,
    })),
  ]
  const innerWidth = WIDTH - MARGIN.left - MARGIN.right
  const innerHeight = HEIGHT - MARGIN.top - MARGIN.bottom
  const stepX = samples.length > 1 ? innerWidth / (samples.length - 1) : 0
  const x = (i: number) => MARGIN.left + i * stepX
  const y = (value: number) => MARGIN.top + innerHeight * (1 - value / 100)

  return (
    <figure className="trend-chart" role="img" aria-label="Resource levels across the mission">
      <svg viewBox={`0 0 ${WIDTH} ${HEIGHT}`} className="trend-chart__svg">
        {/* Warning (30) and healthy (60) guide lines */}
        {[30, 60].map((guide) => (
          <g key={guide}>
            <line
              x1={MARGIN.left}
              x2={WIDTH - MARGIN.right}
              y1={y(guide)}
              y2={y(guide)}
              stroke={guide === 30 ? 'rgba(248,81,73,0.4)' : 'rgba(139,152,170,0.25)'}
              strokeDasharray="4 4"
            />
            <text x={MARGIN.left - 6} y={y(guide) + 4} textAnchor="end" className="trend-chart__axis">
              {guide}
            </text>
          </g>
        ))}
        {/* Y axis top */}
        <text x={MARGIN.left - 6} y={y(100) + 4} textAnchor="end" className="trend-chart__axis">100</text>

        {/* Lines */}
        {ALL_RESOURCE_KEYS.map((key) => {
          const points = samples
            .map((sample, i) => `${x(i)},${y(sample.values[key])}`)
            .join(' ')
          const label = RESOURCE_LABELS[key].label
          return (
            <g key={key}>
              <polyline
                points={points}
                fill="none"
                stroke={LINE_COLORS[key]}
                strokeWidth={2}
                strokeLinejoin="round"
              >
                <title>{`${label}: ${samples.map((s) => s.values[key]).join(' → ')}`}</title>
              </polyline>
              {samples.map((sample, i) => (
                <circle
                  key={i}
                  cx={x(i)}
                  cy={y(sample.values[key])}
                  r={2.5}
                  fill={LINE_COLORS[key]}
                >
                  <title>{`${label} after ${sample.label === 'Start' ? 'start' : sample.label}: ${sample.values[key]}`}</title>
                </circle>
              ))}
            </g>
          )
        })}

        {/* X axis */}
        <line
          x1={MARGIN.left}
          x2={WIDTH - MARGIN.right}
          y1={HEIGHT - MARGIN.bottom + 6}
          y2={HEIGHT - MARGIN.bottom + 6}
          stroke="rgba(139,152,170,0.25)"
        />
        {samples.map((sample, i) => (
          <text
            key={sample.label}
            x={x(i)}
            y={HEIGHT - MARGIN.bottom + 24}
            textAnchor={i === 0 ? 'start' : i === samples.length - 1 ? 'end' : 'middle'}
            className="trend-chart__axis"
          >
            {sample.label}
          </text>
        ))}
      </svg>
      <figcaption className="trend-chart__legend">
        {ALL_RESOURCE_KEYS.map((key) => (
          <span key={key}>
            <i style={{ background: LINE_COLORS[key] }} aria-hidden="true" />
            {RESOURCE_LABELS[key].label}
          </span>
        ))}
      </figcaption>
    </figure>
  )
}
