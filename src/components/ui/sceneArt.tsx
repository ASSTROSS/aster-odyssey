/**
 * Flat-vector title screen backdrops. One SVG per scene, no emoji, no images.
 */

const STAR_FIELD = (seed: number) => {
  const stars: { x: number; y: number; r: number; o: number }[] = []
  let s = seed
  const rand = () => {
    s = (s * 9301 + 49297) % 233280
    return s / 233280
  }
  for (let i = 0; i < 40; i += 1) {
    stars.push({
      x: rand() * 100,
      y: rand() * 55,
      r: 0.2 + rand() * 0.5,
      o: 0.3 + rand() * 0.6,
    })
  }
  return stars
}

const STARS_A = STAR_FIELD(7)
const STARS_B = STAR_FIELD(13)

export function EarthGlobe() {
  return (
    <svg className="title-earth" viewBox="0 0 600 600" role="img" aria-label="Earth viewed from space">
      <defs>
        <radialGradient id="earth-ocean" cx="38%" cy="32%" r="68%">
          <stop offset="0%" stopColor="#77b9d8" />
          <stop offset="38%" stopColor="#2d7198" />
          <stop offset="78%" stopColor="#17476a" />
          <stop offset="100%" stopColor="#09243b" />
        </radialGradient>
        <radialGradient id="earth-cloud" cx="35%" cy="28%" r="75%">
          <stop offset="0%" stopColor="#ffffff" stopOpacity="0.72" />
          <stop offset="100%" stopColor="#d8edf4" stopOpacity="0.12" />
        </radialGradient>
        <clipPath id="earth-clip">
          <circle cx="300" cy="300" r="270" />
        </clipPath>
      </defs>

      <circle cx="300" cy="300" r="286" fill="#55bdeb" opacity="0.08" />
      <circle cx="300" cy="300" r="278" fill="none" stroke="#81d4ef" strokeWidth="3" opacity="0.32" />
      <circle cx="300" cy="300" r="270" fill="url(#earth-ocean)" />

      <g clipPath="url(#earth-clip)">
        <path d="M72 145c38-58 98-91 154-76 34 9 49 40 34 68-11 20-36 21-49 42-18 28-2 52-29 77-19 18-52 17-72 4-35-23-54-67-38-115Z" fill="#74a56d" opacity="0.95" />
        <path d="M176 231c27-26 61-26 79 2 18 27 3 55-9 79-18 35-16 83-48 113-19 18-48 8-56-17-12-39 12-73 2-111-7-27-1-48 32-66Z" fill="#6d9d62" opacity="0.9" />
        <path d="M342 92c54-21 125 5 158 51 23 32 23 70-2 91-23 20-57 13-78 36-23 25-18 63-46 82-30 20-60-3-58-38 2-29 25-51 25-79 0-25-27-48-18-78 8-28 24-52 19-65Z" fill="#78a96f" opacity="0.92" />
        <path d="M359 304c37-23 91-20 116 12 20 26 10 54 29 79 16 21 42 29 48 56 8 36-31 72-75 89-43 16-91 2-107-34-12-28 11-51 3-80-8-27-38-38-31-68 4-20 9-40 17-54Z" fill="#648e59" opacity="0.92" />
        <path d="M78 190c50 13 93 2 125-21M302 164c38 12 82 7 116-15M390 252c52 8 88 30 118 62M132 346c43-5 91 9 120 38" fill="none" stroke="#d8edf4" strokeWidth="12" strokeLinecap="round" opacity="0.42" />
        <path d="M35 260c72-30 139-20 196 12M245 452c69-25 145-18 204 17" fill="none" stroke="#f1f8fa" strokeWidth="9" strokeLinecap="round" opacity="0.22" />
        <ellipse cx="240" cy="205" rx="188" ry="230" fill="url(#earth-cloud)" opacity="0.22" />
        <ellipse cx="250" cy="180" rx="92" ry="48" fill="#fff" opacity="0.12" transform="rotate(-25 250 180)" />
      </g>

      <ellipse cx="300" cy="300" rx="270" ry="270" fill="none" stroke="#c7efff" strokeWidth="2" opacity="0.52" />
      <path d="M74 142c-42 91-34 206 24 292" fill="none" stroke="#d7f4ff" strokeWidth="13" strokeLinecap="round" opacity="0.14" />
      <circle cx="300" cy="300" r="270" fill="none" stroke="#09131e" strokeWidth="28" strokeDasharray="110 900" strokeLinecap="round" opacity="0.28" transform="rotate(-24 300 300)" />
    </svg>
  )
}

export function MoonScene() {
  return (
    <svg className="title-scene__art" viewBox="0 0 100 60" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
      <rect width="100" height="60" fill="#0a0d14" />
      {STARS_A.map((star, i) => (
        <circle key={i} cx={star.x} cy={star.y} r={star.r} fill="#e6edf3" opacity={star.o} />
      ))}
      {/* Earth */}
      <circle cx="72" cy="14" r="7" fill="#2f6fa8" />
      <path d="M66 11c2 2 5 1 6 3s4 1 6 3" stroke="#7fb8d8" strokeWidth="1.2" fill="none" opacity="0.7" />
      <circle cx="70" cy="11" r="1.4" fill="#4f9c6b" />
      <circle cx="75" cy="16" r="1.2" fill="#4f9c6b" />
      <circle cx="72" cy="14" r="7" fill="none" stroke="#c9d1d9" strokeWidth="0.3" opacity="0.5" />
      {/* Moon surface */}
      <path d="M0 42 Q 25 38 50 42 T 100 40 V 60 H 0 Z" fill="#b8b4ad" />
      <path d="M0 46 Q 30 42 60 47 T 100 45 V 60 H 0 Z" fill="#a8a49d" />
      <ellipse cx="22" cy="50" rx="6" ry="1.6" fill="#8f8b85" />
      <ellipse cx="66" cy="53" rx="8" ry="2" fill="#8f8b85" />
      <ellipse cx="46" cy="55" rx="4" ry="1.2" fill="#7e7a74" />
    </svg>
  )
}

export function MarsScene() {
  return (
    <svg className="title-scene__art" viewBox="0 0 100 60" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
      <rect width="100" height="60" fill="#c98a5a" />
      <circle cx="24" cy="12" r="5" fill="#f4e3c8" opacity="0.9" />
      {/* Distant hills */}
      <path d="M0 34 L18 22 34 32 52 20 68 30 84 24 100 32 V 60 H 0 Z" fill="#9c5a38" opacity="0.85" />
      {/* Base silhouette */}
      <g fill="#6e3a24">
        <path d="M28 30 v-8 a8 8 0 0 1 16 0 v8 Z" />
        <line x1="40" y1="30" x2="40" y2="16" stroke="#6e3a24" strokeWidth="1.2" />
        <circle cx="40" cy="15" r="1.4" fill="#f4e3c8" />
        <rect x="50" y="24" width="10" height="7" rx="1.5" />
      </g>
      {/* Foreground ground */}
      <path d="M0 44 Q 30 40 60 45 T 100 43 V 60 H 0 Z" fill="#b06038" />
      <path d="M0 50 Q 40 46 70 51 T 100 49 V 60 H 0 Z" fill="#9c5230" />
      <ellipse cx="78" cy="54" rx="7" ry="1.8" fill="#8a4826" />
      <ellipse cx="14" cy="56" rx="5" ry="1.4" fill="#8a4826" />
    </svg>
  )
}

export function OrbitScene() {
  return (
    <svg className="title-scene__art" viewBox="0 0 100 60" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
      <rect width="100" height="60" fill="#070a10" />
      {STARS_B.map((star, i) => (
        <circle key={i} cx={star.x} cy={star.y} r={star.r} fill="#e6edf3" opacity={star.o} />
      ))}
      {/* Planet limb */}
      <circle cx="50" cy="86" r="42" fill="#2a3547" />
      <circle cx="50" cy="86" r="42" fill="none" stroke="#5c8ca8" strokeWidth="0.6" opacity="0.8" />
      <path d="M12 78 q 14 -6 28 -2 t 30 -1" stroke="#4a6a80" strokeWidth="1" fill="none" opacity="0.6" />
      {/* Small station */}
      <g transform="translate(30 22)">
        <rect x="-1.5" y="-1" width="3" height="2" rx="0.3" fill="#9aa3ad" />
        <rect x="-3" y="-0.6" width="1" height="1.2" rx="0.2" fill="#7a848f" />
        <rect x="2" y="-0.6" width="1" height="1.2" rx="0.2" fill="#7a848f" />
        <circle cx="0" cy="-1.6" r="0.35" fill="#e07b39" />
      </g>
      {/* Satellite streak */}
      <line x1="70" y1="10" x2="80" y2="16" stroke="#8b98a9" strokeWidth="0.4" opacity="0.6" />
    </svg>
  )
}

export function DustScene() {
  return (
    <svg className="title-scene__art" viewBox="0 0 100 60" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
      <rect width="100" height="60" fill="#b57a4e" opacity="0.95" />
      {/* Two moons */}
      <circle cx="80" cy="12" r="3.4" fill="#e8dcc8" />
      <circle cx="87" cy="18" r="1.8" fill="#e8dcc8" opacity="0.8" />
      {/* Dunes */}
      <path d="M0 38 Q 25 30 50 38 T 100 36 V 60 H 0 Z" fill="#9c5a38" />
      <path d="M0 46 Q 35 40 65 48 T 100 46 V 60 H 0 Z" fill="#8a4826" />
      <path d="M0 53 Q 40 48 80 54 T 100 52 V 60 H 0 Z" fill="#7c3f22" />
      {/* Rover silhouette */}
      <g fill="#57351f" transform="translate(64 42) scale(0.9)">
        <rect x="-6" y="-3" width="12" height="4" rx="1" />
        <circle cx="-4" cy="2" r="2" />
        <circle cx="4" cy="2" r="2" />
        <line x1="-4" y1="-3" x2="-6" y2="-8" stroke="#57351f" strokeWidth="1" />
        <rect x="-6.8" y="-9.5" width="1.8" height="1.8" />
      </g>
      {/* Dust haze bands */}
      <rect y="30" width="100" height="4" fill="#d9a878" opacity="0.35" />
      <rect y="42" width="100" height="5" fill="#d9a878" opacity="0.3" />
    </svg>
  )
}
