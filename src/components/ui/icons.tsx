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

const resourceGlyphs: Record<string, React.ReactNode> = {
  oxygen: <>O₂</>,
  water: <>H₂O</>,
  food: <LeafIcon />,
  energy: <SunIcon />,
  radiationProtection: <ShieldIcon />,
  temperature: <SparkIcon />,
}

export function ResourceGlyph({ resourceKey }: { resourceKey: string }) {
  return <>{resourceGlyphs[resourceKey] ?? <PlanetIcon />}</>
}
