interface TitleAstronautProps {
  /** Changes the suit accent stripe & thruster tint per scene. */
  accent?: string
}

/**
 * High-craft NASA Artemis / Mars EVA Astronaut SVG for the Aster Odyssey title screen.
 * Features reflective gold visor, glowing chest telemetry HUD, waving arm, and animated plasma jetpack.
 */
export function TitleAstronaut({ accent = '#fb923c' }: TitleAstronautProps) {
  return (
    <svg
      className="title-astronaut"
      viewBox="0 0 150 250"
      role="img"
      aria-label="Aster Odyssey astronaut hovering in zero gravity"
    >
      <defs>
        <linearGradient id="suit-white" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#ffffff" />
          <stop offset="55%" stopColor="#e2e8f0" />
          <stop offset="100%" stopColor="#94a3b8" />
        </linearGradient>
        <linearGradient id="suit-pack" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#cbd5e1" />
          <stop offset="100%" stopColor="#475569" />
        </linearGradient>
        <linearGradient id="visor-gold" x1="15%" y1="10%" x2="85%" y2="95%">
          <stop offset="0%" stopColor="#fef08a" />
          <stop offset="32%" stopColor="#f59e0b" />
          <stop offset="72%" stopColor="#9a3412" />
          <stop offset="100%" stopColor="#1e1b4b" />
        </linearGradient>
        <linearGradient id="thruster-flame" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#e0f2fe" />
          <stop offset="40%" stopColor="#38bdf8" />
          <stop offset="100%" stopColor="#0284c7" stopOpacity="0" />
        </linearGradient>
      </defs>

      {/* Animated Plasma Jetpack Thruster Plumes */}
      <g className="title-astronaut__thrusters">
        <path d="M46 160 L54 160 L50 198 Z" fill="url(#thruster-flame)" opacity="0.9" />
        <path d="M96 160 L104 160 L100 198 Z" fill="url(#thruster-flame)" opacity="0.9" />
        <ellipse cx="50" cy="164" rx="8" ry="4" fill="#38bdf8" opacity="0.55" />
        <ellipse cx="100" cy="164" rx="8" ry="4" fill="#38bdf8" opacity="0.55" />
      </g>

      {/* PLSS Life-Support Backpack */}
      <rect x="40" y="84" width="70" height="78" rx="14" fill="url(#suit-pack)" stroke="#64748b" strokeWidth="2" />
      <rect x="48" y="92" width="54" height="60" rx="8" fill="#334155" opacity="0.55" />
      {/* Jetpack Nozzles */}
      <rect x="45" y="156" width="10" height="7" rx="2" fill="#475569" />
      <rect x="95" y="156" width="10" height="7" rx="2" fill="#475569" />

      {/* Comms Antenna + Blinking Telemetry Beacon */}
      <line x1="86" y1="84" x2="96" y2="42" stroke="#cbd5e1" strokeWidth="3" strokeLinecap="round" />
      <circle cx="97" cy="38" r="5" fill={accent} className="title-beacon-pulse" />
      <circle cx="97" cy="38" r="10" fill={accent} opacity="0.24" className="title-beacon-pulse" />

      {/* Legs + Articulated Mars Boots */}
      <g>
        <rect x="54" y="158" width="18" height="48" rx="9" fill="url(#suit-white)" stroke="#cbd5e1" strokeWidth="1.8" />
        <rect x="78" y="158" width="18" height="48" rx="9" fill="url(#suit-white)" stroke="#cbd5e1" strokeWidth="1.8" />
        {/* Knee stripes */}
        <rect x="55" y="178" width="16" height="5" rx="2" fill={accent} opacity="0.88" />
        <rect x="79" y="178" width="16" height="5" rx="2" fill={accent} opacity="0.88" />
        {/* Heavy Lunar/Mars Boots */}
        <rect x="50" y="201" width="25" height="14" rx="5" fill="#334155" stroke="#94a3b8" strokeWidth="1.5" />
        <rect x="75" y="201" width="25" height="14" rx="5" fill="#334155" stroke="#94a3b8" strokeWidth="1.5" />
        <rect x="50" y="211" width="25" height="4" rx="2" fill="#1e293b" />
        <rect x="75" y="211" width="25" height="4" rx="2" fill="#1e293b" />
      </g>

      {/* EVA Torso & Chest Control Module (DCM) */}
      <rect x="49" y="84" width="52" height="80" rx="18" fill="url(#suit-white)" stroke="#cbd5e1" strokeWidth="2" />
      {/* Shoulder harness straps */}
      <path d="M56 86 L62 122 M94 86 L88 122" stroke="#94a3b8" strokeWidth="3.5" strokeLinecap="round" opacity="0.55" />
      {/* Chest HUD Control Pack */}
      <rect x="59" y="102" width="32" height="24" rx="6" fill="#0f172a" stroke="#64748b" strokeWidth="1.6" />
      <rect x="63" y="106" width="16" height="9" rx="2" fill="#38bdf8" opacity="0.9" />
      <circle cx="85" cy="110" r="2.6" fill={accent} className="title-beacon-pulse" />
      <rect x="63" y="119" width="24" height="3" rx="1.5" fill="#22c55e" opacity="0.85" />
      {/* Mission Belt */}
      <rect x="51" y="142" width="48" height="8" rx="4" fill="#334155" />
      <rect x="69" y="143" width="12" height="6" rx="2" fill={accent} />

      {/* Left Arm (Balanced in Zero-G) */}
      <g className="title-astronaut__arm-left">
        <rect x="31" y="92" width="16" height="54" rx="8" fill="url(#suit-white)" stroke="#cbd5e1" strokeWidth="1.8" />
        <rect x="32" y="116" width="14" height="5" rx="2" fill={accent} />
        <circle cx="39" cy="150" r="9" fill="#334155" stroke="#94a3b8" strokeWidth="1.6" />
      </g>

      {/* Right Arm (Waving Smoothly) */}
      <g className="title-astronaut__arm-right">
        <rect x="103" y="44" width="16" height="56" rx="8" fill="url(#suit-white)" stroke="#cbd5e1" strokeWidth="1.8" />
        <rect x="104" y="66" width="14" height="5" rx="2" fill={accent} />
        <circle cx="111" cy="40" r="9" fill="#334155" stroke="#94a3b8" strokeWidth="1.6" />
      </g>

      {/* Helmet + Reflective Gold Visor */}
      <g>
        {/* Neck ring */}
        <rect x="60" y="78" width="30" height="10" rx="4" fill="#475569" stroke="#94a3b8" strokeWidth="1.2" />
        {/* Outer shell */}
        <circle cx="75" cy="50" r="34" fill="url(#suit-white)" stroke="#e2e8f0" strokeWidth="2.5" />
        {/* Side helmet lights */}
        <rect x="39" y="44" width="5" height="12" rx="2.5" fill="#38bdf8" />
        <rect x="106" y="44" width="5" height="12" rx="2.5" fill="#38bdf8" />
        {/* Reflective gold solar visor */}
        <path
          d="M49 49a26 24 0 0 1 52 0c0 8-5 15-13 18l-13 3-13-3c-8-3-13-10-13-18Z"
          fill="url(#visor-gold)"
          stroke="#1e293b"
          strokeWidth="2.5"
        />
        {/* Curved specular reflection streak */}
        <path
          d="M57 38a19 16 0 0 1 17-8"
          stroke="#ffffff"
          strokeWidth="3.8"
          strokeLinecap="round"
          fill="none"
          opacity="0.72"
        />
        <circle cx="88" cy="39" r="3.2" fill="#ffffff" opacity="0.55" />
      </g>
    </svg>
  )
}
