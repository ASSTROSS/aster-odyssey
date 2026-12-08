interface TitleAstronautProps {
  /** Changes the suit accent stripe per scene. */
  accent?: string
}

/**
 * Flat-vector astronaut for the title screen. Right arm waves on a loop;
 * the whole figure has a gentle idle bob. No emoji, pure SVG.
 */
export function TitleAstronaut({ accent = '#e07b39' }: TitleAstronautProps) {
  return (
    <svg
      className="title-astronaut"
      viewBox="0 0 120 220"
      role="img"
      aria-label="Astronaut waving"
    >
      {/* Backpack */}
      <rect x="34" y="78" width="52" height="70" rx="10" fill="#8b98a9" />
      <rect x="40" y="84" width="40" height="58" rx="6" fill="#9aa3ad" />
      {/* Antenna */}
      <line x1="66" y1="80" x2="74" y2="46" stroke="#c9d1d9" strokeWidth="3" strokeLinecap="round" />
      <circle cx="75" cy="43" r="5" fill={accent} />

      {/* Legs */}
      <g>
        <rect x="44" y="146" width="14" height="42" rx="7" fill="#e6edf3" stroke="#c9d1d9" strokeWidth="2" />
        <rect x="62" y="146" width="14" height="42" rx="7" fill="#dbe2ea" stroke="#c9d1d9" strokeWidth="2" />
        <rect x="41" y="184" width="20" height="10" rx="4" fill="#c9d1d9" />
        <rect x="59" y="184" width="20" height="10" rx="4" fill="#c9d1d9" />
      </g>

      {/* Torso */}
      <rect x="38" y="76" width="44" height="74" rx="16" fill="#e6edf3" stroke="#c9d1d9" strokeWidth="2" />
      <rect x="50" y="98" width="20" height="14" rx="4" fill={accent} />
      <rect x="46" y="122" width="28" height="6" rx="3" fill="#8b98a9" />

      {/* Left arm (resting) */}
      <g className="title-astronaut__arm-left">
        <rect x="24" y="82" width="14" height="52" rx="7" fill="#dbe2ea" stroke="#c9d1d9" strokeWidth="2" />
        <circle cx="31" cy="138" r="8" fill="#e6edf3" stroke="#c9d1d9" strokeWidth="2" />
      </g>

      {/* Right arm (waving) */}
      <g className="title-astronaut__arm-right">
        <rect x="82" y="40" width="14" height="52" rx="7" fill="#e6edf3" stroke="#c9d1d9" strokeWidth="2" />
        <circle cx="89" cy="36" r="8" fill="#e6edf3" stroke="#c9d1d9" strokeWidth="2" />
      </g>

      {/* Helmet */}
      <g>
        <circle cx="60" cy="48" r="30" fill="#e6edf3" stroke="#c9d1d9" strokeWidth="3" />
        <path
          d="M38 48a22 22 0 0 1 44 0c0 4-3 8-8 10l-14 4-14-4c-5-2-8-6-8-10Z"
          fill="#141b26"
        />
        <path d="M44 38a18 18 0 0 1 12-6" stroke="#5c6b7c" strokeWidth="3" strokeLinecap="round" fill="none" opacity="0.8" />
        <rect x="52" y="76" width="16" height="8" rx="3" fill="#8b98a9" />
      </g>
    </svg>
  )
}
