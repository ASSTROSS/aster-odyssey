interface IconProps {
  size?: number
  className?: string
  title?: string
}

function base(size = 16, className?: string, title?: string) {
  return {
    width: size,
    height: size,
    viewBox: '0 0 16 16',
    fill: 'none',
    stroke: 'currentColor',
    strokeWidth: 1.5,
    strokeLinecap: 'round' as const,
    strokeLinejoin: 'round' as const,
    className,
    'aria-hidden': title ? undefined : true,
    role: title ? 'img' : undefined,
    ...(title ? { title } : {}),
  }
}

export function BotIcon({ size, className, title }: IconProps) {
  return (
    <svg {...base(size, className, title)}>
      <rect x="2.5" y="5.5" width="11" height="7" rx="1.5" />
      <path d="M5.5 2.5v3M10.5 2.5v3M1 8.5h1.5M13.5 8.5H15" />
      <circle cx="6" cy="9" r="0.5" fill="currentColor" />
      <circle cx="10" cy="9" r="0.5" fill="currentColor" />
    </svg>
  )
}

export function RocketIcon({ size, className, title }: IconProps) {
  return (
    <svg {...base(size, className, title)}>
      <path d="M8 1.5c2.2 1.6 3.2 4 3.2 6.7l-1.4 3.3H6.2L4.8 8.2C4.8 5.5 5.8 3.1 8 1.5Z" />
      <circle cx="8" cy="6.5" r="1.2" />
      <path d="M5 11.5 3.5 14M11 11.5 12.5 14M6.5 14h3" />
    </svg>
  )
}

export function SunIcon({ size, className, title }: IconProps) {
  return (
    <svg {...base(size, className, title)}>
      <circle cx="8" cy="8" r="3" />
      <path d="M8 1v2M8 13v2M1 8h2M13 8h2M3 3l1.4 1.4M11.6 11.6 13 13M13 3l-1.4 1.4M4.4 11.6 3 13" />
    </svg>
  )
}

export function ShieldIcon({ size, className, title }: IconProps) {
  return (
    <svg {...base(size, className, title)}>
      <path d="M8 1.5 13 3.5V7c0 3.5-2.1 6.3-5 7.5C5.1 13.3 3 10.5 3 7V3.5Z" />
      <path d="m5.8 7.6 1.5 1.5L10.4 6" />
    </svg>
  )
}

export function PlanetIcon({ size, className, title }: IconProps) {
  return (
    <svg {...base(size, className, title)}>
      <circle cx="8" cy="8" r="4.5" />
      <path d="M1.8 10.5c2.8.9 8 .7 11.5-1.8" />
    </svg>
  )
}

export function LeafIcon({ size, className, title }: IconProps) {
  return (
    <svg {...base(size, className, title)}>
      <path d="M13 3C7 3 3.5 6 3.5 10.5c0 1 .2 1.9.6 2.5" />
      <path d="M13 3c.4 5-2.7 8.5-7 8.5-.7 0-1.4-.1-2-.3" />
    </svg>
  )
}

export function AstronautIcon({ size, className, title }: IconProps) {
  return (
    <svg {...base(size, className, title)}>
      <circle cx="8" cy="4.5" r="2.5" />
      <path d="M4 14c0-2.5 1.8-4.5 4-4.5s4 2 4 4.5" />
    </svg>
  )
}

export function CheckIcon({ size, className, title }: IconProps) {
  return (
    <svg {...base(size, className, title)}>
      <path d="m3 8.5 3.2 3.2L13 4.5" />
    </svg>
  )
}

export function ArrowRightIcon({ size, className, title }: IconProps) {
  return (
    <svg {...base(size, className, title)}>
      <path d="M2.5 8h11M9.5 4l4 4-4 4" />
    </svg>
  )
}

export function SignalIcon({ size, className, title }: IconProps) {
  return (
    <svg {...base(size, className, title)}>
      <path d="M2 10.5a8 8 0 0 1 12 0M4.5 12.2a5 5 0 0 1 7 0" />
      <circle cx="8" cy="13.5" r="0.6" fill="currentColor" />
    </svg>
  )
}

export function SparkIcon({ size, className, title }: IconProps) {
  return (
    <svg {...base(size, className, title)}>
      <path d="M8 1.5 9.3 6.7 14.5 8 9.3 9.3 8 14.5 6.7 9.3 1.5 8 6.7 6.7Z" />
    </svg>
  )
}

export function LockIcon({ size, className, title }: IconProps) {
  return (
    <svg {...base(size, className, title)}>
      <rect x="3.5" y="7" width="9" height="6.5" rx="1.5" />
      <path d="M5.5 7V5a2.5 2.5 0 0 1 5 0v2" />
      <circle cx="8" cy="10.2" r="0.7" fill="currentColor" />
    </svg>
  )
}

export function BoltIcon({ size, className, title }: IconProps) {
  return (
    <svg {...base(size, className, title)}>
      <path d="M9 1.5 3.5 9h4.2L7 14.5 12.5 7H8.3L9 1.5Z" />
    </svg>
  )
}

export function MoonIcon({ size, className, title }: IconProps) {
  return (
    <svg {...base(size, className, title)}>
      <path d="M12.5 10.2A5.2 5.2 0 0 1 5.8 3.5a5.5 5.5 0 1 0 6.7 6.7Z" />
      <circle cx="11.5" cy="4" r="0.6" fill="currentColor" />
    </svg>
  )
}

export function OxygenIcon({ size, className, title }: IconProps) {
  return (
    <svg {...base(size, className, title)}>
      <circle cx="6.2" cy="7.5" r="3.8" />
      <path d="M11.2 10.2c.4-.6 1.2-.9 1.9-.5.6.3.7 1.1.2 1.7l-2.1 2.1h2.6" />
    </svg>
  )
}

export function AsteroidIcon({ size, className, title }: IconProps) {
  return (
    <svg {...base(size, className, title)}>
      <path d="M5.5 2.5 11 2l3 3.5-1 5-4 3.5-5-1.5-2-4.5 3.5-5.5Z" />
      <circle cx="6.5" cy="7" r="1.1" />
      <circle cx="10" cy="9.5" r="0.7" />
    </svg>
  )
}

export function RoverIcon({ size, className, title }: IconProps) {
  return (
    <svg {...base(size, className, title)}>
      <rect x="3" y="6.5" width="9.5" height="4" rx="1" />
      <path d="M10.5 6.5V3.5h2.5" />
      <circle cx="4.5" cy="12.5" r="1.3" />
      <circle cx="8" cy="12.5" r="1.3" />
      <circle cx="11.5" cy="12.5" r="1.3" />
    </svg>
  )
}

export function OrbitIcon({ size, className, title }: IconProps) {
  return (
    <svg {...base(size, className, title)}>
      <circle cx="8" cy="8" r="2.2" />
      <ellipse cx="8" cy="8" rx="6.5" ry="2.8" transform="rotate(-28 8 8)" />
      <circle cx="13" cy="5.5" r="0.9" fill="currentColor" />
    </svg>
  )
}

export function WaterDropIcon({ size, className, title }: IconProps) {
  return (
    <svg {...base(size, className, title)}>
      <path d="M8 1.8C6 4.8 3.5 7.4 3.5 10a4.5 4.5 0 0 0 9 0c0-2.6-2.5-5.2-4.5-8.2Z" />
      <path d="M6.2 10.6a1.8 1.8 0 0 0 1.8 1.6" />
    </svg>
  )
}

export function ThermometerIcon({ size, className, title }: IconProps) {
  return (
    <svg {...base(size, className, title)}>
      <path d="M6.5 9.2V3.5a1.5 1.5 0 0 1 3 0v5.7a2.8 2.8 0 1 1-3 0Z" />
      <circle cx="8" cy="11.5" r="0.9" fill="currentColor" />
    </svg>
  )
}

const resourceGlyphs: Record<string, React.ReactNode> = {
  oxygen: <OxygenIcon />,
  water: <WaterDropIcon />,
  food: <LeafIcon />,
  energy: <SunIcon />,
  radiationProtection: <ShieldIcon />,
  temperature: <ThermometerIcon />,
}

export function ResourceGlyph({ resourceKey }: { resourceKey: string }) {
  return <>{resourceGlyphs[resourceKey] ?? <PlanetIcon />}</>
}
