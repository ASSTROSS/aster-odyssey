import { resourceMeta, type ResourceKey } from '../../game/uiAdapter'
import { ResourceGlyph } from './icons'

interface ResourceBarProps {
  resourceKey: ResourceKey
  value: number
  compact?: boolean
}

export function ResourceBar({ resourceKey, value, compact = false }: ResourceBarProps) {
  const meta = resourceMeta[resourceKey]
  const health = value >= 60 ? 'healthy' : value >= 30 ? 'caution' : 'critical'
  const healthLabel = health === 'healthy' ? 'Healthy' : health === 'caution' ? 'Caution' : 'Critical'

  return (
    <div className={`resource-bar resource-bar--${health} ${compact ? 'resource-bar--compact' : ''}`}>
      <div className="resource-bar__heading">
        <span className="resource-bar__icon" aria-hidden="true"><ResourceGlyph resourceKey={resourceKey} /></span>
        <span className="resource-bar__label" title={meta.label}>{meta.hudLabel}</span>
        <strong>{value}</strong>
      </div>
      <div
        className="resource-bar__track"
        role="progressbar"
        aria-label={`${meta.label}: ${value} out of 100, ${healthLabel}`}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={value}
      >
        <span className="resource-bar__fill" style={{ width: `${value}%` }} />
      </div>
      {!compact && <span className="resource-bar__state"><span className="resource-bar__dot" aria-hidden="true" /> {healthLabel}</span>}
    </div>
  )
}
