import { GROUND_STATIONS, type OrbitClass } from './catalog';
import type { TelemetrySummary } from './simulation';

interface TelemetryGaugesProps {
  telemetry: TelemetrySummary;
  showHints: boolean;
}

interface GaugeItem {
  label: string;
  valueText: string;
  limitText: string;
  ratio: number;
  ok: boolean;
}

function SemiGauge({
  item,
  showHints,
}: {
  item: GaugeItem;
  showHints: boolean;
}) {
  const clamped = Math.max(0, Math.min(1.2, item.ratio));
  const arcLen = 126;
  const dashOffset = arcLen * (1 - Math.min(1, clamped));
  const strokeColor = !showHints
    ? '#38bdf8'
    : item.ok
      ? '#4ade80'
      : '#f85149';

  return (
    <div className="xp-gauge">
      <svg viewBox="0 0 110 66" className="xp-gauge__svg" aria-hidden="true">
        <path
          d="M 15 56 A 40 40 0 0 1 95 56"
          fill="none"
          stroke="rgba(148, 163, 184, 0.22)"
          strokeWidth="9"
          strokeLinecap="round"
        />
        <path
          d="M 15 56 A 40 40 0 0 1 95 56"
          fill="none"
          stroke={strokeColor}
          strokeWidth="9"
          strokeLinecap="round"
          strokeDasharray={arcLen}
          strokeDashoffset={dashOffset}
        />
      </svg>
      <div className="xp-gauge__meta">
        <span className="xp-gauge__label">{item.label}</span>
        <strong className="xp-gauge__value">{item.valueText}</strong>
        <small className="xp-gauge__limit">{item.limitText}</small>
      </div>
    </div>
  );
}

export function TelemetryGauges({ telemetry, showHints }: TelemetryGaugesProps) {
  const gauges: GaugeItem[] = [
    {
      label: 'MASS',
      valueText: `${telemetry.totalMassKg} kg`,
      limitText:
        telemetry.effectiveMaxMassKg > 0
          ? `/ ${telemetry.effectiveMaxMassKg} kg`
          : 'NO LIFT',
      ratio:
        telemetry.effectiveMaxMassKg > 0
          ? telemetry.totalMassKg / telemetry.effectiveMaxMassKg
          : 1.2,
      ok: telemetry.massOk,
    },
    {
      label: 'POWER USE',
      valueText: `${telemetry.powerUsedW} W`,
      limitText: `/ ${telemetry.powerGeneratedW} W`,
      ratio:
        telemetry.powerGeneratedW > 0
          ? telemetry.powerUsedW / telemetry.powerGeneratedW
          : 1.2,
      ok: telemetry.powerOk,
    },
    {
      label: 'SPENT',
      valueText: `$${telemetry.totalCostM}M`,
      limitText: `/ $${telemetry.missionBudgetM}M`,
      ratio:
        telemetry.missionBudgetM > 0
          ? telemetry.totalCostM / telemetry.missionBudgetM
          : 1.2,
      ok: telemetry.budgetOk,
    },
    {
      label: 'DOWNLINK',
      valueText: `${telemetry.dataDownlinkedGb} Gb/d`,
      limitText: `need ${telemetry.requiredDataDownlinkGb} · ${telemetry.dataGeneratedGb} generated`,
      ratio:
        telemetry.requiredDataDownlinkGb > 0
          ? telemetry.dataDownlinkedGb / telemetry.requiredDataDownlinkGb
          : 1.2,
      ok: telemetry.dataOk,
    },
  ];

  return (
    <div className="xp-gauges-grid" aria-label="Spacecraft telemetry gauges">
      {gauges.map((g) => (
        <SemiGauge key={g.label} item={g} showHints={showHints} />
      ))}
    </div>
  );
}

interface GroundStationMapProps {
  selectedIds: string[];
  destinationId: OrbitClass;
  coveragePct: number;
  onToggleStation: (id: string) => void;
}

export function GroundStationMap({
  selectedIds,
  destinationId,
  coveragePct,
  onToggleStation,
}: GroundStationMapProps) {
  const needsDsn =
    destinationId === 'lunar' ||
    destinationId === 'mars-orbit' ||
    destinationId === 'mars-surface';

  return (
    <div className="xp-map-card">
      <div className="xp-map-card__header">
        <div>
          <strong>GLOBAL GROUND STATION NETWORK</strong>
          <small>
            {needsDsn
              ? 'Deep-space target: select Goldstone, Madrid, or Canberra (DSN) dishes.'
              : 'Click ground stations on the map to build orbital tracking coverage.'}
          </small>
        </div>
        <span
          className={`xp-coverage-pill ${coveragePct >= 60 ? 'xp-coverage-pill--good' : coveragePct > 0 ? 'xp-coverage-pill--warn' : 'xp-coverage-pill--bad'}`}
        >
          COVERAGE {coveragePct}%
        </span>
      </div>

      <svg viewBox="0 0 1000 440" className="xp-world-map" role="img" aria-label="Ground station world map">
        <rect x="0" y="0" width="1000" height="440" rx="10" fill="#070d19" />
        {/* Lat/Lon Grid */}
        {[88, 176, 264, 352].map((y) => (
          <line key={y} x1="0" y1={y} x2="1000" y2={y} stroke="#1e293b" strokeWidth="1" />
        ))}
        {[166, 333, 500, 666, 833].map((x) => (
          <line key={x} x1={x} y1="0" x2={x} y2="440" stroke="#1e293b" strokeWidth="1" />
        ))}

        {/* Stylized Continent Silhouettes */}
        <g fill="#132238" stroke="#1e3a5f" strokeWidth="1.2">
          {/* North America */}
          <path d="M 85 75 L 270 70 L 310 135 L 265 205 L 210 230 L 160 190 L 125 130 Z" />
          {/* South America */}
          <path d="M 245 245 L 325 255 L 350 320 L 295 405 L 260 365 L 238 290 Z" />
          {/* Europe */}
          <path d="M 455 75 L 575 70 L 585 155 L 470 175 L 445 125 Z" />
          {/* Africa */}
          <path d="M 462 190 L 575 190 L 605 265 L 555 375 L 495 350 L 455 255 Z" />
          {/* Asia */}
          <path d="M 590 72 L 855 82 L 895 165 L 820 235 L 690 240 L 605 185 Z" />
          {/* Australia */}
          <path d="M 780 300 L 892 305 L 902 375 L 825 388 L 775 350 Z" />
        </g>

        {/* Ground Station Markers */}
        {GROUND_STATIONS.map((station) => {
          const active = selectedIds.includes(station.id);
          const compatible = !needsDsn || station.isDsn;
          const color = active
            ? compatible
              ? '#4ade80'
              : '#fbbf24'
            : station.isDsn
              ? '#38bdf8'
              : '#94a3b8';

          return (
            <g
              key={station.id}
              transform={`translate(${station.x}, ${station.y})`}
              onClick={() => onToggleStation(station.id)}
              className="xp-station-pin"
            >
              {active && (
                <circle
                  r={station.isDsn ? 44 : 32}
                  fill={color}
                  fillOpacity="0.14"
                  stroke={color}
                  strokeWidth="1.2"
                  strokeDasharray="4 4"
                />
              )}
              <circle r={active ? 8 : 6} fill={color} stroke="#060a14" strokeWidth="2" />
              <text
                y={-12}
                textAnchor="middle"
                fill={active ? '#f8fafc' : '#94a3b8'}
                fontSize="11"
                fontWeight="700"
                fontFamily="monospace"
              >
                {station.name}
              </text>
            </g>
          );
        })}
      </svg>

      <div className="xp-station-list">
        {GROUND_STATIONS.map((station) => {
          const active = selectedIds.includes(station.id);
          return (
            <button
              key={station.id}
              type="button"
              className={`xp-chip ${active ? 'xp-chip--selected' : ''}`}
              onClick={() => onToggleStation(station.id)}
            >
              <span>
                {station.name} {station.isDsn ? '★ DSN' : ''}
              </span>
              <small>
                +{station.coveragePct}% · ${station.costM}M
              </small>
            </button>
          );
        })}
      </div>
    </div>
  );
}
