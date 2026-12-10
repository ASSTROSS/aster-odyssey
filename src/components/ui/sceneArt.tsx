/**
 * Cinematic multi-layered cosmic SVG backdrops & planetary horizon for the Aster Odyssey title screen.
 */

const STAR_FIELD = (seed: number, count = 68) => {
  const stars: { x: number; y: number; r: number; o: number; twinkle: boolean; delay: number }[] = []
  let s = seed
  const rand = () => {
    s = (s * 9301 + 49297) % 233280
    return s / 233280
  }
  for (let i = 0; i < count; i += 1) {
    stars.push({
      x: rand() * 100,
      y: rand() * 62,
      r: 0.14 + rand() * 0.42,
      o: 0.28 + rand() * 0.68,
      twinkle: i % 3 === 0,
      delay: Number((rand() * 4.5).toFixed(2)),
    })
  }
  return stars
}

const STARS_A = STAR_FIELD(7, 72)
const STARS_B = STAR_FIELD(19, 76)
const STARS_C = STAR_FIELD(31, 64)

/**
 * Luminous 3D-shaded Mars Horizon Planet with glowing atmospheric limb,
 * tilted orbital ring, and orbiting Phobos moon.
 */
export function EarthGlobe() {
  return (
    <svg className="title-earth" viewBox="0 0 680 680" role="img" aria-label="Mars horizon viewed from orbit">
      <defs>
        <radialGradient id="mars-halo" cx="50%" cy="50%" r="50%">
          <stop offset="68%" stopColor="#fb923c" stopOpacity="0.28" />
          <stop offset="84%" stopColor="#38bdf8" stopOpacity="0.1" />
          <stop offset="100%" stopColor="#050814" stopOpacity="0" />
        </radialGradient>
        <radialGradient id="mars-body" cx="32%" cy="28%" r="72%">
          <stop offset="0%" stopColor="#ffbe85" />
          <stop offset="22%" stopColor="#e67342" />
          <stop offset="56%" stopColor="#a63c20" />
          <stop offset="84%" stopColor="#4f1812" />
          <stop offset="100%" stopColor="#16070a" />
        </radialGradient>
        <linearGradient id="mars-ring" x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stopColor="#38bdf8" stopOpacity="0" />
          <stop offset="30%" stopColor="#38bdf8" stopOpacity="0.55" />
          <stop offset="65%" stopColor="#fb923c" stopOpacity="0.7" />
          <stop offset="100%" stopColor="#fb923c" stopOpacity="0" />
        </linearGradient>
        <radialGradient id="mars-polar" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#fff7ed" stopOpacity="0.62" />
          <stop offset="100%" stopColor="#fed7aa" stopOpacity="0" />
        </radialGradient>
        <clipPath id="mars-clip">
          <circle cx="340" cy="340" r="245" />
        </clipPath>
      </defs>

      {/* Atmospheric Fresnel outer aura */}
      <circle cx="340" cy="340" r="332" fill="url(#mars-halo)" />

      {/* Back half of orbital trajectory ring */}
      <ellipse
        cx="340"
        cy="340"
        rx="316"
        ry="92"
        fill="none"
        stroke="url(#mars-ring)"
        strokeWidth="2.2"
        strokeDasharray="8 6"
        opacity="0.45"
        transform="rotate(-22 340 340)"
      />

      {/* Mars Sphere */}
      <circle cx="340" cy="340" r="245" fill="url(#mars-body)" />

      {/* Surface Canyons, Highlands & Dust Bands */}
      <g clipPath="url(#mars-clip)">
        {/* Dark basaltic highlands (Syrtis Major / Acidalia feel) */}
        <path
          d="M110 250c48-55 122-72 184-44 46 21 62 66 36 102-22 31-70 30-98 60-32 34-18 82-62 104-46 24-96-14-102-66-6-52 8-118 42-156Z"
          fill="#631f14"
          opacity="0.48"
        />
        <path
          d="M368 182c64-24 148 16 176 74 22 44 12 96-26 122-36 24-84 8-118 38-34 30-28 84-66 106-38 22-86-6-80-52 6-42 40-72 42-112 2-40-34-68-14-114 14-32 52-48 86-62Z"
          fill="#541911"
          opacity="0.44"
        />
        {/* Valles Marineris canyon scar */}
        <path
          d="M178 332c52-18 118-24 188-10 42 8 76 24 102 36"
          fill="none"
          stroke="#3b100b"
          strokeWidth="12"
          strokeLinecap="round"
          opacity="0.55"
        />
        <path
          d="M188 328c48-15 112-20 176-7"
          fill="none"
          stroke="#ffad72"
          strokeWidth="3"
          strokeLinecap="round"
          opacity="0.32"
        />
        {/* Craters */}
        <ellipse cx="268" cy="240" rx="26" ry="18" fill="#7c2818" opacity="0.4" transform="rotate(-14 268 240)" />
        <ellipse cx="430" cy="390" rx="34" ry="22" fill="#47130d" opacity="0.42" transform="rotate(16 430 390)" />
        <ellipse cx="215" cy="435" rx="20" ry="13" fill="#47130d" opacity="0.38" />
        {/* North polar frost cap */}
        <ellipse cx="272" cy="118" rx="92" ry="30" fill="url(#mars-polar)" transform="rotate(-18 272 118)" />
        {/* Warm sunlit atmospheric dust haze */}
        <path
          d="M108 265c84-32 182-24 276 14"
          fill="none"
          stroke="#fed7aa"
          strokeWidth="14"
          strokeLinecap="round"
          opacity="0.12"
        />
      </g>

      {/* Atmospheric sunlit Fresnel rim */}
      <circle cx="340" cy="340" r="245" fill="none" stroke="#ffcca0" strokeWidth="2.5" opacity="0.58" />
      <path
        d="M132 195c-44 86-38 196 18 278"
        fill="none"
        stroke="#ffedd5"
        strokeWidth="12"
        strokeLinecap="round"
        opacity="0.2"
      />

      {/* Orbiting Phobos Moon + Glowing Beacon */}
      <g className="title-phobos-orbit">
        <circle cx="118" cy="212" r="13" fill="#cbd5e1" opacity="0.92" />
        <circle cx="114" cy="208" r="4" fill="#94a3b8" opacity="0.7" />
        <circle cx="118" cy="212" r="22" fill="#38bdf8" opacity="0.16" />
      </g>
    </svg>
  )
}

export function MarsScene() {
  return (
    <svg className="title-scene__art" viewBox="0 0 100 60" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
      <defs>
        <linearGradient id="mars-sky-grad" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#040712" />
          <stop offset="44%" stopColor="#12172a" />
          <stop offset="76%" stopColor="#3d1e24" />
          <stop offset="100%" stopColor="#7a321f" />
        </linearGradient>
        <radialGradient id="mars-sun-glow" cx="22%" cy="46%" r="48%">
          <stop offset="0%" stopColor="#fb923c" stopOpacity="0.46" />
          <stop offset="45%" stopColor="#c2410c" stopOpacity="0.18" />
          <stop offset="100%" stopColor="#040712" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="mars-ridge-far" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#5c261c" />
          <stop offset="100%" stopColor="#261014" />
        </linearGradient>
        <linearGradient id="mars-ridge-near" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#361413" />
          <stop offset="100%" stopColor="#12080d" />
        </linearGradient>
      </defs>

      <rect width="100" height="60" fill="url(#mars-sky-grad)" />
      <rect width="100" height="60" fill="url(#mars-sun-glow)" />

      {/* Twinkling starfield */}
      {STARS_A.map((star, i) => (
        <circle
          key={i}
          cx={star.x}
          cy={star.y * 0.72}
          r={star.r}
          fill={i % 7 === 0 ? '#bae6fd' : '#f8fafc'}
          opacity={star.o}
          className={star.twinkle ? 'title-star--twinkle' : undefined}
          style={star.twinkle ? { animationDelay: `${star.delay}s` } : undefined}
        />
      ))}

      {/* Distant sunlit Martian sun & atmospheric ring */}
      <circle cx="21" cy="24" r="3.4" fill="#ffedd5" opacity="0.9" />
      <circle cx="21" cy="24" r="7.5" fill="#fb923c" opacity="0.22" />

      {/* Far Martian mountain mesas */}
      <path
        d="M0 40 L12 31 24 36 39 27 54 35 71 29 86 35 100 31 V 60 H 0 Z"
        fill="url(#mars-ridge-far)"
        opacity="0.92"
      />

      {/* Aster Base silhouette + illuminated habitat dome & cyan comms tower */}
      <g>
        <path d="M18 41 v-4.5 a5.5 5.5 0 0 1 11 0 v4.5 Z" fill="#1e1b2e" stroke="#38bdf8" strokeWidth="0.24" strokeOpacity="0.65" />
        <ellipse cx="23.5" cy="39.2" rx="3.4" ry="1.1" fill="#38bdf8" opacity="0.28" />
        <line x1="31.5" y1="41" x2="31.5" y2="31.5" stroke="#94a3b8" strokeWidth="0.45" />
        <circle cx="31.5" cy="31" r="0.7" fill="#38bdf8" className="title-beacon-pulse" />
        <rect x="35" y="37.2" width="6.5" height="3.8" rx="0.8" fill="#1e1b2e" stroke="#fb923c" strokeWidth="0.2" strokeOpacity="0.6" />
      </g>

      {/* Near canyon terrain */}
      <path d="M0 46 Q 28 41 58 47 T 100 44 V 60 H 0 Z" fill="url(#mars-ridge-near)" />
      <path d="M0 52 Q 35 48 70 53 T 100 50 V 60 H 0 Z" fill="#0c070c" />
    </svg>
  )
}

export function OrbitScene() {
  return (
    <svg className="title-scene__art" viewBox="0 0 100 60" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
      <defs>
        <linearGradient id="orbit-sky" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#030712" />
          <stop offset="55%" stopColor="#081326" />
          <stop offset="100%" stopColor="#0f2544" />
        </linearGradient>
        <radialGradient id="orbit-limb-glow" cx="50%" cy="112%" r="68%">
          <stop offset="0%" stopColor="#38bdf8" stopOpacity="0.65" />
          <stop offset="38%" stopColor="#0284c7" stopOpacity="0.22" />
          <stop offset="100%" stopColor="#030712" stopOpacity="0" />
        </radialGradient>
      </defs>

      <rect width="100" height="60" fill="url(#orbit-sky)" />
      <rect width="100" height="60" fill="url(#orbit-limb-glow)" />

      {STARS_B.map((star, i) => (
        <circle
          key={i}
          cx={star.x}
          cy={star.y}
          r={star.r}
          fill={i % 5 === 0 ? '#93c5fd' : '#f8fafc'}
          opacity={star.o}
          className={star.twinkle ? 'title-star--twinkle' : undefined}
          style={star.twinkle ? { animationDelay: `${star.delay}s` } : undefined}
        />
      ))}

      {/* Subtle orbital grid arcs */}
      <ellipse cx="50" cy="64" rx="64" ry="26" fill="none" stroke="#38bdf8" strokeWidth="0.2" strokeDasharray="1.4 1.8" opacity="0.35" />
      <ellipse cx="50" cy="68" rx="54" ry="20" fill="none" stroke="#7dd3fc" strokeWidth="0.25" opacity="0.28" />

      {/* Luminous atmospheric limb */}
      <path d="M-8 58 Q 50 38 108 58 V 64 H -8 Z" fill="#071324" />
      <path d="M-8 58 Q 50 38 108 58" fill="none" stroke="#7dd3fc" strokeWidth="1.2" opacity="0.82" />
      <path d="M-8 59 Q 50 39.5 108 59" fill="none" stroke="#38bdf8" strokeWidth="3.2" opacity="0.25" />
    </svg>
  )
}

export function MoonScene() {
  return (
    <svg className="title-scene__art" viewBox="0 0 100 60" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
      <defs>
        <linearGradient id="moon-sky" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#03050c" />
          <stop offset="100%" stopColor="#0b1324" />
        </linearGradient>
        <radialGradient id="pale-earth" cx="35%" cy="30%" r="70%">
          <stop offset="0%" stopColor="#93c5fd" />
          <stop offset="45%" stopColor="#2563eb" />
          <stop offset="100%" stopColor="#0f172a" />
        </radialGradient>
        <linearGradient id="lunar-ridge" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#475569" />
          <stop offset="100%" stopColor="#0f172a" />
        </linearGradient>
      </defs>

      <rect width="100" height="60" fill="url(#moon-sky)" />
      {STARS_C.map((star, i) => (
        <circle
          key={i}
          cx={star.x}
          cy={star.y * 0.78}
          r={star.r}
          fill="#f1f5f9"
          opacity={star.o}
          className={star.twinkle ? 'title-star--twinkle' : undefined}
          style={star.twinkle ? { animationDelay: `${star.delay}s` } : undefined}
        />
      ))}

      {/* Distant luminous Earthrise */}
      <circle cx="22" cy="17" r="9.5" fill="#38bdf8" opacity="0.14" />
      <circle cx="22" cy="17" r="5.6" fill="url(#pale-earth)" />
      <path d="M18 15c2 1.2 4 0.4 5.5 1.8s2.5 0.5 3.6 1.2" stroke="#e0f2fe" strokeWidth="0.7" fill="none" opacity="0.65" />
      <circle cx="22" cy="17" r="5.6" fill="none" stroke="#bae6fd" strokeWidth="0.3" opacity="0.7" />

      {/* Lunar South Pole sunlit crater rim & deep PSR shadow */}
      <path d="M0 44 Q 24 38 52 44 T 100 41 V 60 H 0 Z" fill="url(#lunar-ridge)" />
      <path d="M0 44 Q 24 38 52 44 T 100 41" fill="none" stroke="#94a3b8" strokeWidth="0.35" opacity="0.6" />
      <path d="M0 50 Q 32 45 64 51 T 100 48 V 60 H 0 Z" fill="#0d1321" />
      <ellipse cx="26" cy="53" rx="7" ry="1.8" fill="#060a14" stroke="#38bdf8" strokeWidth="0.18" strokeOpacity="0.35" />
      <ellipse cx="64" cy="55" rx="9" ry="2.1" fill="#060a14" />
    </svg>
  )
}

export function DustScene() {
  return (
    <svg className="title-scene__art" viewBox="0 0 100 60" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
      <defs>
        <linearGradient id="dust-sky-grad" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#140909" />
          <stop offset="48%" stopColor="#4a1e13" />
          <stop offset="100%" stopColor="#853b16" />
        </linearGradient>
        <radialGradient id="dust-sun-flare" cx="76%" cy="24%" r="42%">
          <stop offset="0%" stopColor="#fde68a" stopOpacity="0.52" />
          <stop offset="40%" stopColor="#f59e0b" stopOpacity="0.22" />
          <stop offset="100%" stopColor="#140909" stopOpacity="0" />
        </radialGradient>
      </defs>

      <rect width="100" height="60" fill="url(#dust-sky-grad)" />
      <rect width="100" height="60" fill="url(#dust-sun-flare)" />

      {/* Animated drifting Martian dust sheets */}
      <g className="title-dust-band" opacity="0.28">
        <path d="M-20 22 Q 25 16 65 23 T 130 20 L 130 30 Q 75 26 30 32 T -20 28 Z" fill="#fdba74" />
        <path d="M-20 35 Q 35 29 80 37 T 130 33 L 130 43 Q 85 38 40 44 T -20 41 Z" fill="#fb923c" />
      </g>

      {/* Dark storm canyon silhouettes */}
      <path d="M0 43 L20 35 42 40 66 33 88 39 100 35 V 60 H 0 Z" fill="#2c120d" />
      <path d="M0 50 Q 34 46 68 51 T 100 48 V 60 H 0 Z" fill="#140808" />
    </svg>
  )
}
