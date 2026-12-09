export type DifficultyId = 'fan' | 'nerd' | 'expert';
export type PlayModeId = 'solo' | 'pass-and-play';
export type RoleId = 'planner' | 'scientist' | 'designer' | 'radio';
export type ScheduleTierId = 'rush' | 'standard' | 'careful';
export type OrbitClass = 'leo' | 'polar' | 'geo' | 'lunar' | 'mars-orbit' | 'mars-surface';
export type FrequencyBandId = 'uhf' | 's-band' | 'x-band';

export interface DifficultyConfig {
  id: DifficultyId;
  label: string;
  tagline: string;
  startingFundsM: number;
  objectiveCount: number;
  showFeasibilityHints: boolean;
  hasBackorders: boolean;
  strictPhysics: boolean;
}

export interface RoleMeta {
  id: RoleId;
  label: string;
  color: string;
  summary: string;
}

export interface MissionObjective {
  id: string;
  title: string;
  subtitle: string;
  description: string;
  targetOrbit: OrbitClass;
  requiredTags: string[];
  minInstruments: number;
  minDataGbPerDay: number;
  minPointingLevel: 1 | 2 | 3;
  grantM: number;
  patchCode: string;
  patchLabel: string;
  recommendedBudgetM: number;
}

export interface ScheduleOption {
  id: ScheduleTierId;
  label: string;
  costMultiplier: number;
  timeMultiplier: number;
  catchesMinorFlaw: boolean;
  summary: string;
}

export interface ScienceInstrument {
  id: string;
  name: string;
  massKg: number;
  powerW: number;
  dataGbPerDay: number;
  pointingReq: 1 | 2 | 3;
  costM: number;
  surfaceOnly?: boolean;
  tags: string[];
  description: string;
}

export interface SpacecraftBus {
  id: string;
  name: string;
  dryMassKg: number;
  maxPayloadKg: number;
  basePowerW: number;
  costM: number;
  scale: number;
  description: string;
}

export interface PowerSystem {
  id: string;
  name: string;
  massKg: number;
  peakPowerW: number;
  costM: number;
  isNuclear: boolean;
  wingSpan: number;
  description: string;
}

export interface AvionicsPackage {
  id: string;
  name: string;
  massKg: number;
  powerW: number;
  maxDataGbPerDay: number;
  radiationHardened: boolean;
  costM: number;
  description: string;
}

export interface AttitudeControl {
  id: string;
  name: string;
  massKg: number;
  powerW: number;
  pointingLevel: 1 | 2 | 3;
  costM: number;
  description: string;
}

export interface PropulsionKit {
  id: string;
  name: string;
  massKg: number;
  powerW: number;
  costM: number;
  supportsDeepSpace: boolean;
  supportsMarsLanding: boolean;
  description: string;
}

export interface LaunchVehicle {
  id: string;
  name: string;
  costM: number;
  capacityKg: Record<OrbitClass, number>;
  reliabilityPct: number;
  description: string;
}

export interface DestinationOrbit {
  id: OrbitClass;
  name: string;
  distanceLabel: string;
  altitudeKm: number;
  sunlightFactor: number;
  signalDelaySec: number;
  radiationHigh: boolean;
  requiresDeepSpacePropulsion: boolean;
  requiresMarsLanding: boolean;
  requiresDsn: boolean;
  description: string;
}

export interface AntennaOption {
  id: string;
  name: string;
  massKg: number;
  powerW: number;
  costM: number;
  maxRangeTier: 'leo' | 'high' | 'deep-space';
  dataRateMultiplier: number;
  dishRadius: number;
  description: string;
}

export interface FrequencyBand {
  id: FrequencyBandId;
  name: string;
  maxRangeTier: 'leo' | 'high' | 'deep-space';
  dataRateMultiplier: number;
  description: string;
}

export interface GroundStation {
  id: string;
  name: string;
  region: string;
  isDsn: boolean;
  polarBoost: boolean;
  coveragePct: number;
  costM: number;
  /** Map coordinates in 0..1000 x 0..500 SVG space */
  x: number;
  y: number;
  notes: string;
}

export interface SpacecraftConfig {
  objectiveId: string;
  budgetM: number;
  scheduleId: ScheduleTierId;
  instrumentIds: string[];
  busId: string;
  powerId: string;
  avionicsId: string;
  attitudeId: string;
  propulsionId: string;
  launcherId: string;
  destinationId: OrbitClass;
  antennaId: string;
  bandId: FrequencyBandId;
  stationIds: string[];
}

export const DIFFICULTIES: readonly DifficultyConfig[] = [
  {
    id: 'fan',
    label: 'Space Fan',
    tagline: '$2,000M funds · Feasibility hints on gauges · 3 starter objectives',
    startingFundsM: 2000,
    objectiveCount: 3,
    showFeasibilityHints: true,
    hasBackorders: false,
    strictPhysics: false,
  },
  {
    id: 'nerd',
    label: 'Space Nerd',
    tagline: '$1,600M funds · All 6 missions · Supplier backorders active',
    startingFundsM: 1600,
    objectiveCount: 6,
    showFeasibilityHints: true,
    hasBackorders: true,
    strictPhysics: true,
  },
  {
    id: 'expert',
    label: 'Space Expert',
    tagline: '$1,300M funds · Raw unhinted telemetry · Unforgiving physics',
    startingFundsM: 1300,
    objectiveCount: 6,
    showFeasibilityHints: false,
    hasBackorders: true,
    strictPhysics: true,
  },
];

export const ROLES: readonly RoleMeta[] = [
  {
    id: 'planner',
    label: 'Planner',
    color: '#fb923c',
    summary: 'Mission budget, schedule risk, and final launch readiness',
  },
  {
    id: 'scientist',
    label: 'Scientist',
    color: '#4ade80',
    summary: 'Mission objective selection and science payload instruments',
  },
  {
    id: 'designer',
    label: 'Designer',
    color: '#38bdf8',
    summary: 'Spacecraft bus, power, avionics, pointing, propulsion & rocket',
  },
  {
    id: 'radio',
    label: 'Radio Operator',
    color: '#f8fafc',
    summary: 'Target orbit, antenna dish, frequency band & ground stations',
  },
];

export const SCHEDULE_OPTIONS: readonly ScheduleOption[] = [
  {
    id: 'rush',
    label: 'Rush',
    costMultiplier: 1.2,
    timeMultiplier: 0.75,
    catchesMinorFlaw: false,
    summary: '25% faster build, 20% more expensive. Skips extra shakeout tests.',
  },
  {
    id: 'standard',
    label: 'Standard',
    costMultiplier: 1.0,
    timeMultiplier: 1.0,
    catchesMinorFlaw: false,
    summary: 'Baseline cost and integration schedule.',
  },
  {
    id: 'careful',
    label: 'Careful',
    costMultiplier: 0.95,
    timeMultiplier: 1.25,
    catchesMinorFlaw: true,
    summary: '25% slower, 5% cheaper — thermal-vac testing catches 1 minor flaw.',
  },
];

export const OBJECTIVES: readonly MissionObjective[] = [
  {
    id: 'obj-mars-relay',
    title: 'Mars Relay Recovery',
    subtitle: 'Mars Polar Orbit · Deep-Space Comms',
    description:
      'Place a dedicated communications orbiter above Mars to restore telemetry from a rover stranded behind a crater ridge.',
    targetOrbit: 'mars-orbit',
    requiredTags: ['relay'],
    minInstruments: 1,
    minDataGbPerDay: 18,
    minPointingLevel: 2,
    grantM: 1050,
    patchCode: 'MR-01',
    patchLabel: 'Mars Relay Ace',
    recommendedBudgetM: 860,
  },
  {
    id: 'obj-wildfire-watch',
    title: 'Wildfire & Disaster Watch',
    subtitle: 'Sun-Synchronous Polar Orbit · Earth Observation',
    description:
      'Track active wildfires and thermal hotspots across the globe every day with rapid orbital imaging and ground downlinks.',
    targetOrbit: 'polar',
    requiredTags: ['thermal'],
    minInstruments: 1,
    minDataGbPerDay: 12,
    minPointingLevel: 2,
    grantM: 540,
    patchCode: 'EW-02',
    patchLabel: 'Earth Sentinel',
    recommendedBudgetM: 380,
  },
  {
    id: 'obj-mars-ice',
    title: 'Mars Water-Ice Mapper',
    subtitle: 'Mars Polar Orbit · Subsurface Radar',
    description:
      'Map buried Martian glaciers using ground-penetrating radar so Aster Base colonists know where to drill for water.',
    targetOrbit: 'mars-orbit',
    requiredTags: ['radar'],
    minInstruments: 1,
    minDataGbPerDay: 24,
    minPointingLevel: 2,
    grantM: 1120,
    patchCode: 'MI-03',
    patchLabel: 'Red Ice Cartographer',
    recommendedBudgetM: 900,
  },
  {
    id: 'obj-lunar-ice',
    title: 'Lunar South Pole Prospector',
    subtitle: 'Lunar Polar Orbit · Hydrogen & Ice Hunt',
    description:
      'Orbit the Moon’s permanently shadowed polar craters with a neutron spectrometer to confirm ancient water-ice deposits.',
    targetOrbit: 'lunar',
    requiredTags: ['neutron'],
    minInstruments: 1,
    minDataGbPerDay: 16,
    minPointingLevel: 2,
    grantM: 820,
    patchCode: 'LP-04',
    patchLabel: 'Lunar Prospector',
    recommendedBudgetM: 640,
  },
  {
    id: 'obj-ir-telescope',
    title: 'Deep-Space IR Observatory',
    subtitle: 'Geostationary Orbit · Precision Astronomy',
    description:
      'Deploy an ultra-stable infrared telescope to peer through cosmic dust clouds — demands star-tracker Level 3 pointing.',
    targetOrbit: 'geo',
    requiredTags: ['telescope'],
    minInstruments: 1,
    minDataGbPerDay: 30,
    minPointingLevel: 3,
    grantM: 1020,
    patchCode: 'IR-05',
    patchLabel: 'Deep Eye',
    recommendedBudgetM: 840,
  },
  {
    id: 'obj-mars-lander',
    title: 'Jezero Surface Weather Station',
    subtitle: 'Mars Surface · Entry, Descent & Landing',
    description:
      'Land a nuclear-ready atmospheric lidar and optical station directly on Mars inside Jezero Crater.',
    targetOrbit: 'mars-surface',
    requiredTags: ['lidar'],
    minInstruments: 1,
    minDataGbPerDay: 14,
    minPointingLevel: 1,
    grantM: 1320,
    patchCode: 'JL-06',
    patchLabel: 'Jezero Touchdown',
    recommendedBudgetM: 1080,
  },
];

export const INSTRUMENTS: readonly ScienceInstrument[] = [
  {
    id: 'inst-uhf-relay',
    name: 'UHF Mars Relay Transponder',
    massKg: 42,
    powerW: 110,
    dataGbPerDay: 22,
    pointingReq: 2,
    costM: 48,
    tags: ['relay'],
    description: 'Receives surface rover packets and stores them for high-gain Earth downlink.',
  },
  {
    id: 'inst-thermal-ir',
    name: 'Multispectral Thermal IR Camera',
    massKg: 58,
    powerW: 95,
    dataGbPerDay: 16,
    pointingReq: 2,
    costM: 52,
    tags: ['thermal', 'optical'],
    description: 'Detects wildfire heat plumes and volcanic anomalies from orbit.',
  },
  {
    id: 'inst-subsurface-radar',
    name: 'Subsurface Ice Radar (SHARAD)',
    massKg: 85,
    powerW: 160,
    dataGbPerDay: 28,
    pointingReq: 2,
    costM: 76,
    tags: ['radar'],
    description: 'Bounces radio pulses beneath Martian dust to map buried water-ice layers.',
  },
  {
    id: 'inst-neutron',
    name: 'Polar Neutron Spectrometer',
    massKg: 36,
    powerW: 65,
    dataGbPerDay: 14,
    pointingReq: 1,
    costM: 44,
    tags: ['neutron'],
    description: 'Measures hydrogen signatures trapped inside dark lunar polar craters.',
  },
  {
    id: 'inst-ir-telescope',
    name: 'Cryo-Cooled IR Telescope',
    massKg: 195,
    powerW: 240,
    dataGbPerDay: 38,
    pointingReq: 3,
    costM: 125,
    tags: ['telescope'],
    description: 'High-sensitivity infrared optics requiring rock-steady Level 3 pointing.',
  },
  {
    id: 'inst-lidar',
    name: 'Martian Atmospheric Lidar',
    massKg: 48,
    powerW: 85,
    dataGbPerDay: 15,
    pointingReq: 1,
    costM: 58,
    surfaceOnly: true,
    tags: ['lidar'],
    description: 'Surface laser profiler measuring Mars dust opacity, wind shear, and ice clouds.',
  },
  {
    id: 'inst-optical-hd',
    name: 'High-Res Stereo Imager',
    massKg: 50,
    powerW: 90,
    dataGbPerDay: 20,
    pointingReq: 2,
    costM: 45,
    tags: ['optical'],
    description: 'Adds stereo 3D terrain mapping bonus science to any orbital or surface mission.',
  },
  {
    id: 'inst-solar-sensor',
    name: 'Solar Energetic Particle Monitor',
    massKg: 24,
    powerW: 40,
    dataGbPerDay: 8,
    pointingReq: 1,
    costM: 30,
    tags: ['space-weather'],
    description: 'Tracks incoming CME protons and boosts mission radiation science yield.',
  },
];

export const BUSES: readonly SpacecraftBus[] = [
  {
    id: 'bus-micro',
    name: 'MicroSat Frame',
    dryMassKg: 140,
    maxPayloadKg: 420,
    basePowerW: 90,
    costM: 45,
    scale: 0.82,
    description: 'Lightweight chassis for agile LEO/Polar missions.',
  },
  {
    id: 'bus-explorer',
    name: 'Explorer Class Bus',
    dryMassKg: 320,
    maxPayloadKg: 1100,
    basePowerW: 150,
    costM: 95,
    scale: 1.0,
    description: 'Versatile interplanetary frame with thermal blankets and payload bay.',
  },
  {
    id: 'bus-heavy',
    name: 'Deep-Space Heavy Bus',
    dryMassKg: 580,
    maxPayloadKg: 2400,
    basePowerW: 210,
    costM: 165,
    scale: 1.22,
    description: 'Reinforced flagship bus for large telescopes, Mars orbiters, and landers.',
  },
];

export const POWER_SYSTEMS: readonly PowerSystem[] = [
  {
    id: 'pow-compact-solar',
    name: 'Compact Solar Wings',
    massKg: 45,
    peakPowerW: 480,
    costM: 35,
    isNuclear: false,
    wingSpan: 1.2,
    description: '480 W at Earth (only ~206 W at Mars due to 43% sunlight).',
  },
  {
    id: 'pow-high-solar',
    name: 'High-Efficiency Solar Array',
    massKg: 95,
    peakPowerW: 1050,
    costM: 75,
    isNuclear: false,
    wingSpan: 1.9,
    description: '1,050 W at Earth (~450 W at Mars). Reliable mid-tier power.',
  },
  {
    id: 'pow-deep-solar',
    name: 'Deployable Deep-Space Arrays',
    massKg: 165,
    peakPowerW: 1950,
    costM: 130,
    isNuclear: false,
    wingSpan: 2.6,
    description: 'Massive wings generating ~838 W even in dim Martian sunlight.',
  },
  {
    id: 'pow-mmrtg',
    name: 'MMRTG Nuclear Generator',
    massKg: 120,
    peakPowerW: 680,
    costM: 185,
    isNuclear: true,
    wingSpan: 0,
    description: 'Steady 680 W day and night — unaffected by Mars distance or dust storms.',
  },
];

export const AVIONICS_PACKAGES: readonly AvionicsPackage[] = [
  {
    id: 'av-standard',
    name: 'Standard Flight Computer',
    massKg: 25,
    powerW: 45,
    maxDataGbPerDay: 24,
    radiationHardened: false,
    costM: 30,
    description: 'Handles up to 24 Gb/day. Vulnerable to deep-space radiation.',
  },
  {
    id: 'av-radhard',
    name: 'Rad-Hard Deep-Space Avionics',
    massKg: 42,
    powerW: 70,
    maxDataGbPerDay: 45,
    radiationHardened: true,
    costM: 82,
    description: 'Triple-redundant shielded computer built for Lunar, GEO, and Mars radiation.',
  },
  {
    id: 'av-ai-core',
    name: 'AstroBot Autonomous AI Core',
    massKg: 54,
    powerW: 95,
    maxDataGbPerDay: 90,
    radiationHardened: true,
    costM: 125,
    description: 'Radiation-hardened onboard AI processor compressing up to 90 Gb/day.',
  },
];

export const ATTITUDE_CONTROLS: readonly AttitudeControl[] = [
  {
    id: 'att-spin',
    name: 'Spin-Stabilized (Level 1)',
    massKg: 18,
    powerW: 20,
    pointingLevel: 1,
    costM: 20,
    description: 'Simple gyroscopic spin. Fine for wide sensors and surface landers.',
  },
  {
    id: 'att-wheels',
    name: '3-Axis Reaction Wheels (Level 2)',
    massKg: 48,
    powerW: 65,
    pointingLevel: 2,
    costM: 58,
    description: 'Precision orbital aiming for cameras, radars, and high-gain dishes.',
  },
  {
    id: 'att-startracker',
    name: 'Star-Tracker Optical Lock (Level 3)',
    massKg: 72,
    powerW: 110,
    pointingLevel: 3,
    costM: 108,
    description: 'Arcsecond stability required for deep-space telescopes.',
  },
];

export const PROPULSION_KITS: readonly PropulsionKit[] = [
  {
    id: 'prop-coldgas',
    name: 'Cold-Gas Thrusters',
    massKg: 35,
    powerW: 25,
    costM: 28,
    supportsDeepSpace: false,
    supportsMarsLanding: false,
    description: 'Station-keeping only for Earth orbits (LEO / Polar / GEO).',
  },
  {
    id: 'prop-biprop',
    name: 'Bipropellant Orbit Insertion',
    massKg: 145,
    powerW: 55,
    costM: 88,
    supportsDeepSpace: true,
    supportsMarsLanding: false,
    description: 'Provides the delta-v brake burn needed to enter Lunar or Mars orbit.',
  },
  {
    id: 'prop-ion',
    name: 'Solar-Electric Ion Drive',
    massKg: 110,
    powerW: 170,
    costM: 115,
    supportsDeepSpace: true,
    supportsMarsLanding: false,
    description: 'Lighter interplanetary propulsion at higher electrical power draw.',
  },
  {
    id: 'prop-mars-edl',
    name: 'Mars EDL Heatshield & Skycrane Kit',
    massKg: 260,
    powerW: 85,
    costM: 175,
    supportsDeepSpace: true,
    supportsMarsLanding: true,
    description: 'Aeroshell, supersonic parachute, and powered descent for Mars surface touchdown.',
  },
];

export const LAUNCH_VEHICLES: readonly LaunchVehicle[] = [
  {
    id: 'lv-electron',
    name: 'Vega-Lite SmallSat',
    costM: 55,
    capacityKg: { leo: 550, polar: 460, geo: 140, lunar: 0, 'mars-orbit': 0, 'mars-surface': 0 },
    reliabilityPct: 95,
    description: 'Budget launcher ideal for compact LEO and Polar satellites.',
  },
  {
    id: 'lv-falcon',
    name: 'Meridian-9 Reusable',
    costM: 110,
    capacityKg: { leo: 1800, polar: 1450, geo: 780, lunar: 680, 'mars-orbit': 620, 'mars-surface': 480 },
    reliabilityPct: 98,
    description: 'Workhorse medium-heavy rocket with strong reliability.',
  },
  {
    id: 'lv-atlas',
    name: 'Vulcan Deep-Range',
    costM: 175,
    capacityKg: { leo: 2800, polar: 2300, geo: 1350, lunar: 1250, 'mars-orbit': 1150, 'mars-surface': 960 },
    reliabilityPct: 97,
    description: 'High-energy upper stage built for Lunar, GEO, and Mars orbiters.',
  },
  {
    id: 'lv-heavy',
    name: 'Ares Heavy Interplanetary',
    costM: 255,
    capacityKg: { leo: 4500, polar: 3800, geo: 2400, lunar: 2200, 'mars-orbit': 1950, 'mars-surface': 1750 },
    reliabilityPct: 96,
    description: 'Triple-core heavy lift for Mars landers and flagship observatories.',
  },
];

export const DESTINATIONS: readonly DestinationOrbit[] = [
  {
    id: 'leo',
    name: 'Low Earth Orbit (400 km)',
    distanceLabel: '400 km',
    altitudeKm: 400,
    sunlightFactor: 1.0,
    signalDelaySec: 0.4,
    radiationHigh: false,
    requiresDeepSpacePropulsion: false,
    requiresMarsLanding: false,
    requiresDsn: false,
    description: 'Full sunlight, instant radio link, low launch energy.',
  },
  {
    id: 'polar',
    name: 'Sun-Synchronous Polar (700 km)',
    distanceLabel: '700 km',
    altitudeKm: 700,
    sunlightFactor: 0.96,
    signalDelaySec: 0.6,
    radiationHigh: false,
    requiresDeepSpacePropulsion: false,
    requiresMarsLanding: false,
    requiresDsn: false,
    description: 'Sweeps over every spot on Earth daily — boosted by polar stations.',
  },
  {
    id: 'geo',
    name: 'Geostationary Orbit (35,786 km)',
    distanceLabel: '35,786 km',
    altitudeKm: 35786,
    sunlightFactor: 1.0,
    signalDelaySec: 1.2,
    radiationHigh: true,
    requiresDeepSpacePropulsion: false,
    requiresMarsLanding: false,
    requiresDsn: false,
    description: 'Hovers above one hemisphere in higher Van Allen radiation.',
  },
  {
    id: 'lunar',
    name: 'Lunar Polar Orbit',
    distanceLabel: '384,400 km',
    altitudeKm: 384400,
    sunlightFactor: 0.92,
    signalDelaySec: 2.6,
    radiationHigh: true,
    requiresDeepSpacePropulsion: true,
    requiresMarsLanding: false,
    requiresDsn: true,
    description: 'Cislunar deep-space orbit requiring orbit insertion & DSN tracking.',
  },
  {
    id: 'mars-orbit',
    name: 'Mars Polar Orbit',
    distanceLabel: '225,000,000 km',
    altitudeKm: 225000000,
    sunlightFactor: 0.43,
    signalDelaySec: 4.5,
    radiationHigh: true,
    requiresDeepSpacePropulsion: true,
    requiresMarsLanding: false,
    requiresDsn: true,
    description: 'Only 43% of Earth sunlight! Requires deep-space propulsion, High-Gain Dish, X-Band, and DSN.',
  },
  {
    id: 'mars-surface',
    name: 'Mars Surface (Jezero Crater)',
    distanceLabel: '225,000,000 km',
    altitudeKm: 225000000,
    sunlightFactor: 0.4,
    signalDelaySec: 5.0,
    radiationHigh: true,
    requiresDeepSpacePropulsion: true,
    requiresMarsLanding: true,
    requiresDsn: true,
    description: 'Requires Mars EDL Heatshield kit, dusty low sunlight (40% — MMRTG shines here), and DSN.',
  },
];

export const ANTENNAS: readonly AntennaOption[] = [
  {
    id: 'ant-omni',
    name: 'Omnidirectional Whip',
    massKg: 6,
    powerW: 15,
    costM: 12,
    maxRangeTier: 'leo',
    dataRateMultiplier: 0.65,
    dishRadius: 0.15,
    description: 'Short-range LEO/Polar telemetry only. Cannot reach Moon or Mars.',
  },
  {
    id: 'ant-patch',
    name: 'Medium-Gain Patch Array',
    massKg: 18,
    powerW: 45,
    costM: 32,
    maxRangeTier: 'high',
    dataRateMultiplier: 1.15,
    dishRadius: 0.35,
    description: 'Good through Geostationary orbit. Too weak for interplanetary Mars links.',
  },
  {
    id: 'ant-hga-1m',
    name: 'High-Gain Dish (1.2 m)',
    massKg: 42,
    powerW: 90,
    costM: 68,
    maxRangeTier: 'deep-space',
    dataRateMultiplier: 1.75,
    dishRadius: 0.62,
    description: 'Focused parabolic dish capable of Lunar and Mars science downlink.',
  },
  {
    id: 'ant-hga-3m',
    name: 'Deep-Space Ka/X Dish (3.0 m)',
    massKg: 84,
    powerW: 145,
    costM: 118,
    maxRangeTier: 'deep-space',
    dataRateMultiplier: 2.9,
    dishRadius: 0.92,
    description: 'Flagship interplanetary dish pushing high-bandwidth science from Mars.',
  },
];

export const FREQUENCY_BANDS: readonly FrequencyBand[] = [
  {
    id: 'uhf',
    name: 'UHF Band',
    maxRangeTier: 'leo',
    dataRateMultiplier: 0.7,
    description: 'Low-frequency short-range radio (LEO/Polar or local rover relay).',
  },
  {
    id: 's-band',
    name: 'S-Band',
    maxRangeTier: 'high',
    dataRateMultiplier: 1.2,
    description: 'Reliable all-weather Earth & Geostationary command band.',
  },
  {
    id: 'x-band',
    name: 'X-Band Deep Space',
    maxRangeTier: 'deep-space',
    dataRateMultiplier: 2.1,
    description: 'High-rate deep-space carrier used by NASA’s Deep Space Network for Moon & Mars.',
  },
];

export const GROUND_STATIONS: readonly GroundStation[] = [
  {
    id: 'gs-goldstone',
    name: 'Goldstone (DSN)',
    region: 'California, USA',
    isDsn: true,
    polarBoost: false,
    coveragePct: 34,
    costM: 32,
    x: 178,
    y: 192,
    notes: '70 m Deep Space Network antenna — essential for Mars & Lunar links.',
  },
  {
    id: 'gs-madrid',
    name: 'Madrid (DSN)',
    region: 'Spain',
    isDsn: true,
    polarBoost: false,
    coveragePct: 33,
    costM: 32,
    x: 478,
    y: 178,
    notes: 'Deep Space Network complex covering Europe/Atlantic longitudes.',
  },
  {
    id: 'gs-canberra',
    name: 'Canberra (DSN)',
    region: 'Australia',
    isDsn: true,
    polarBoost: false,
    coveragePct: 33,
    costM: 32,
    x: 848,
    y: 356,
    notes: 'Southern-hemisphere DSN hub completing 24/7 planetary coverage.',
  },
  {
    id: 'gs-svalbard',
    name: 'Svalbard (KSAT)',
    region: 'Arctic Norway',
    isDsn: false,
    polarBoost: true,
    coveragePct: 38,
    costM: 22,
    x: 525,
    y: 68,
    notes: 'High-latitude Arctic station catching nearly every polar orbit pass.',
  },
  {
    id: 'gs-fairbanks',
    name: 'Fairbanks',
    region: 'Alaska, USA',
    isDsn: false,
    polarBoost: true,
    coveragePct: 30,
    costM: 18,
    x: 112,
    y: 96,
    notes: 'Sub-Arctic ground dish ideal for LEO and Polar Earth observation.',
  },
  {
    id: 'gs-wallops',
    name: 'Wallops Island',
    region: 'Virginia, USA',
    isDsn: false,
    polarBoost: false,
    coveragePct: 24,
    costM: 14,
    x: 274,
    y: 184,
    notes: 'Low-cost NASA coastal tracking station for LEO/GEO missions.',
  },
  {
    id: 'gs-santiago',
    name: 'Santiago',
    region: 'Chile',
    isDsn: false,
    polarBoost: false,
    coveragePct: 24,
    costM: 16,
    x: 286,
    y: 352,
    notes: 'Southern-hemisphere orbital pass receiver.',
  },
];

export const HANDBOOK_SECTIONS = [
  {
    id: 'basics',
    title: 'Big Ideas',
    items: [
      {
        heading: 'Every Subsystem Connects',
        body: 'Bigger science instruments need more electrical power, sharper attitude control, heavier structures, and higher-bandwidth radio dishes — which pushes total mass toward your rocket’s payload limit.',
      },
      {
        heading: 'Mars Sunlight Is Only 43%',
        body: 'Because Mars orbits ~1.52 AU from the Sun, solar panels produce less than half their Earth wattage. Use Deployable Deep-Space Arrays or an MMRTG nuclear generator for Mars missions.',
      },
      {
        heading: 'Nobody Was Listening',
        body: 'Deep-space missions (Moon & Mars) cannot talk through an Omni Whip or UHF band. Pair a High-Gain Dish + X-Band + at least one Deep Space Network (DSN) ground station (Goldstone, Madrid, Canberra).',
      },
    ],
  },
  {
    id: 'orbits',
    title: 'Orbits & Launch',
    items: [
      {
        heading: 'LEO & Polar (400–700 km)',
        body: 'Full sunlight, fast links, works with Cold-Gas thrusters and standard avionics. Svalbard and Fairbanks boost Polar coverage.',
      },
      {
        heading: 'Geostationary (35,786 km)',
        body: 'Higher radiation — bring Rad-Hard Avionics and at least a Medium-Gain Patch + S-Band or X-Band.',
      },
      {
        heading: 'Lunar & Mars Orbit / Surface',
        body: 'Requires Bipropellant or Ion deep-space propulsion to brake into orbit. Landing on Mars Surface specifically requires the Mars EDL Heatshield & Skycrane Kit.',
      },
    ],
  },
  {
    id: 'science',
    title: 'Science & Pointing',
    items: [
      {
        heading: 'Pointing Levels 1–3',
        body: 'Match your Attitude Control level to the highest Pointing Requirement among your chosen instruments. Telescopes require Level 3 Star-Tracker precision.',
      },
      {
        heading: 'Careful Schedule Insurance',
        body: 'Choosing the Careful schedule takes 25% longer but saves 5% cost and catches one non-fatal engineering flaw during pre-launch thermal-vacuum testing.',
      },
    ],
  },
] as const;

export function createDefaultConfig(objectiveId = OBJECTIVES[0].id): SpacecraftConfig {
  const obj = OBJECTIVES.find((o) => o.id === objectiveId) ?? OBJECTIVES[0];
  return {
    objectiveId: obj.id,
    budgetM: obj.recommendedBudgetM,
    scheduleId: 'standard',
    instrumentIds: obj.id === 'obj-mars-relay' ? ['inst-uhf-relay'] : [],
    busId: 'bus-explorer',
    powerId: 'pow-high-solar',
    avionicsId: 'av-radhard',
    attitudeId: 'att-wheels',
    propulsionId: 'prop-biprop',
    launcherId: 'lv-atlas',
    destinationId: obj.targetOrbit,
    antennaId: 'ant-hga-1m',
    bandId: 'x-band',
    stationIds: ['gs-goldstone', 'gs-madrid'],
  };
}
