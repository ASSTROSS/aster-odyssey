import {
  ANTENNAS,
  ATTITUDE_CONTROLS,
  AVIONICS_PACKAGES,
  BUSES,
  DESTINATIONS,
  DIFFICULTIES,
  FREQUENCY_BANDS,
  GROUND_STATIONS,
  INSTRUMENTS,
  LAUNCH_VEHICLES,
  OBJECTIVES,
  POWER_SYSTEMS,
  PROPULSION_KITS,
  SCHEDULE_OPTIONS,
  type DifficultyId,
  type RoleId,
  type SpacecraftConfig,
} from './catalog';

export interface TelemetrySummary {
  totalMassKg: number;
  busMaxPayloadKg: number;
  rocketCapacityKg: number;
  effectiveMaxMassKg: number;
  powerUsedW: number;
  powerGeneratedW: number;
  totalCostM: number;
  missionBudgetM: number;
  dataGeneratedGb: number;
  downlinkCapacityGb: number;
  requiredDataDownlinkGb: number;
  dataDownlinkedGb: number;
  coveragePct: number;
  pointingProvided: 1 | 2 | 3;
  pointingRequired: 1 | 2 | 3;
  buildMonths: number;
  massOk: boolean;
  powerOk: boolean;
  budgetOk: boolean;
  dataOk: boolean;
}

export type FaultSeverity = 'mission-ending' | 'lost-science' | 'inefficiency';

export interface FaultDiagnostic {
  id: string;
  severity: FaultSeverity;
  title: string;
  whatHappened: string;
  why: string;
  whoseCall: RoleId;
  nextTime: string;
  nasaLabel: string;
  nasaUrl: string;
}

export interface FlightFailureBanner {
  code: string;
  headline: string;
  subline: string;
  phase: 'ascent' | 'cruise' | 'ops';
}

export interface MissionOutcome {
  success: boolean;
  sciencePct: number;
  telemetry: TelemetrySummary;
  faults: FaultDiagnostic[];
  caughtByCarefulSchedule: string | null;
  failureBanner: FlightFailureBanner | null;
  roleEfficiency: Record<RoleId, number>;
  missionCostM: number;
  grantEarnedM: number;
  netFundsM: number;
  pointsEarned: number;
  awards: string[];
  directorNote: string;
  patchUnlocked: { code: string; label: string } | null;
}

function findById<T extends { id: string }>(list: readonly T[], id: string): T {
  return list.find((item) => item.id === id) ?? list[0];
}

export function computeTelemetry(
  config: SpacecraftConfig,
  extraCostM = 0,
  extraMonths = 0,
): TelemetrySummary {
  const objective = findById(OBJECTIVES, config.objectiveId);
  const schedule = findById(SCHEDULE_OPTIONS, config.scheduleId);
  const bus = findById(BUSES, config.busId);
  const power = findById(POWER_SYSTEMS, config.powerId);
  const avionics = findById(AVIONICS_PACKAGES, config.avionicsId);
  const attitude = findById(ATTITUDE_CONTROLS, config.attitudeId);
  const propulsion = findById(PROPULSION_KITS, config.propulsionId);
  const launcher = findById(LAUNCH_VEHICLES, config.launcherId);
  const destination = findById(DESTINATIONS, config.destinationId);
  const antenna = findById(ANTENNAS, config.antennaId);
  const band = findById(FREQUENCY_BANDS, config.bandId);

  const instruments = INSTRUMENTS.filter((i) => config.instrumentIds.includes(i.id));
  const stations = GROUND_STATIONS.filter((s) => config.stationIds.includes(s.id));

  const instrumentsMass = instruments.reduce((sum, i) => sum + i.massKg, 0);
  const instrumentsPower = instruments.reduce((sum, i) => sum + i.powerW, 0);
  const instrumentsCost = instruments.reduce((sum, i) => sum + i.costM, 0);
  const dataGeneratedGb = instruments.reduce((sum, i) => sum + i.dataGbPerDay, 0);

  const totalMassKg =
    bus.dryMassKg +
    instrumentsMass +
    power.massKg +
    avionics.massKg +
    attitude.massKg +
    propulsion.massKg +
    antenna.massKg;

  const rocketCapacityKg = launcher.capacityKg[destination.id];
  const busMaxPayloadKg = bus.dryMassKg + bus.maxPayloadKg;
  const effectiveMaxMassKg = Math.min(rocketCapacityKg, busMaxPayloadKg);

  const powerUsedW =
    bus.basePowerW +
    instrumentsPower +
    avionics.powerW +
    attitude.powerW +
    propulsion.powerW +
    antenna.powerW;

  const powerGeneratedW = Math.round(
    power.isNuclear ? power.peakPowerW : power.peakPowerW * destination.sunlightFactor,
  );

  const stationsCost = stations.reduce((sum, s) => sum + s.costM, 0);
  const rawCostM =
    bus.costM +
    instrumentsCost +
    power.costM +
    avionics.costM +
    attitude.costM +
    propulsion.costM +
    launcher.costM +
    antenna.costM +
    stationsCost;

  const totalCostM = Math.round(rawCostM * schedule.costMultiplier) + extraCostM;

  // Coverage % calculation
  const usableStations = destination.requiresDsn
    ? stations.filter((s) => s.isDsn)
    : stations;

  const rawCoverage = usableStations.reduce((sum, s) => {
    const bonus = destination.id === 'polar' && s.polarBoost ? 14 : 0;
    return sum + s.coveragePct + bonus;
  }, 0);
  const coveragePct = Math.min(100, rawCoverage);

  // Range compatibility
  const requiredTier: 'leo' | 'high' | 'deep-space' =
    destination.requiresDsn
      ? 'deep-space'
      : destination.id === 'geo'
        ? 'high'
        : 'leo';

  const tierRank = { leo: 1, high: 2, 'deep-space': 3 } as const;
  const linkCanReach =
    tierRank[antenna.maxRangeTier] >= tierRank[requiredTier] &&
    tierRank[band.maxRangeTier] >= tierRank[requiredTier] &&
    coveragePct > 0;

  const radioLinkGb = linkCanReach
    ? Math.round(
        18 *
          antenna.dataRateMultiplier *
          band.dataRateMultiplier *
          Math.max(0.25, coveragePct / 100),
      )
    : 0;

  const downlinkCapacityGb = Math.min(avionics.maxDataGbPerDay, radioLinkGb);
  const requiredDataDownlinkGb = Math.max(objective.minDataGbPerDay, dataGeneratedGb * 0.75);
  const dataDownlinkedGb = Math.min(dataGeneratedGb, downlinkCapacityGb);

  const pointingRequired = Math.max(
    objective.minPointingLevel,
    ...instruments.map((i) => i.pointingReq),
  ) as 1 | 2 | 3;

  const baseMonths = 14 + instruments.length * 2 + (destination.requiresDsn ? 6 : 0);
  const buildMonths = Math.round(baseMonths * schedule.timeMultiplier) + extraMonths;

  return {
    totalMassKg,
    busMaxPayloadKg,
    rocketCapacityKg,
    effectiveMaxMassKg,
    powerUsedW,
    powerGeneratedW,
    totalCostM,
    missionBudgetM: config.budgetM,
    dataGeneratedGb,
    downlinkCapacityGb,
    requiredDataDownlinkGb,
    dataDownlinkedGb,
    coveragePct,
    pointingProvided: attitude.pointingLevel,
    pointingRequired,
    buildMonths,
    massOk: rocketCapacityKg > 0 && totalMassKg <= effectiveMaxMassKg,
    powerOk: powerGeneratedW >= powerUsedW,
    budgetOk: totalCostM <= config.budgetM,
    dataOk: linkCanReach && dataDownlinkedGb >= requiredDataDownlinkGb,
  };
}

export function evaluateMission(
  config: SpacecraftConfig,
  difficultyId: DifficultyId,
  availableCampaignFundsM: number,
  extraCostM = 0,
  extraMonths = 0,
): MissionOutcome {
  const difficulty = findById(DIFFICULTIES, difficultyId);
  const objective = findById(OBJECTIVES, config.objectiveId);
  const schedule = findById(SCHEDULE_OPTIONS, config.scheduleId);
  const bus = findById(BUSES, config.busId);
  const power = findById(POWER_SYSTEMS, config.powerId);
  const avionics = findById(AVIONICS_PACKAGES, config.avionicsId);
  const propulsion = findById(PROPULSION_KITS, config.propulsionId);
  const launcher = findById(LAUNCH_VEHICLES, config.launcherId);
  const destination = findById(DESTINATIONS, config.destinationId);
  const antenna = findById(ANTENNAS, config.antennaId);
  const band = findById(FREQUENCY_BANDS, config.bandId);

  const instruments = INSTRUMENTS.filter((i) => config.instrumentIds.includes(i.id));
  const telemetry = computeTelemetry(config, extraCostM, extraMonths);

  const faults: FaultDiagnostic[] = [];
  let failureBanner: FlightFailureBanner | null = null;

  const setBanner = (banner: FlightFailureBanner) => {
    if (!failureBanner) failureBanner = banner;
  };

  // 1. Rocket capacity / Mass failure
  if (telemetry.rocketCapacityKg === 0 || telemetry.totalMassKg > telemetry.rocketCapacityKg) {
    faults.push({
      id: 'fault-mass-rocket',
      severity: 'mission-ending',
      title: 'Overweight for Launch Vehicle',
      whatHappened: `${launcher.name} can deliver ${telemetry.rocketCapacityKg} kg to ${destination.name}, but your spacecraft weighed ${telemetry.totalMassKg} kg.`,
      why: 'Upper-stage fuel exhausted before achieving escape/insertion velocity — spacecraft fell short of target orbit.',
      whoseCall: 'designer',
      nextTime: 'Upgrade to Vulcan Deep-Range or Ares Heavy, or trim heavy subsystems.',
      nasaLabel: 'NASA Rocket Staging & Payload Basics',
      nasaUrl: 'https://www.nasa.gov/learning-resources/for-kids-and-students/what-is-a-rocket-grades-5-8/',
    });
    setBanner({
      code: 'OVERWEIGHT',
      headline: 'ORBIT INSERTION SHORTFALL',
      subline: 'Upper stage ran dry — payload exceeded launch vehicle capacity.',
      phase: 'ascent',
    });
  } else if (telemetry.totalMassKg > telemetry.busMaxPayloadKg) {
    faults.push({
      id: 'fault-bus-overload',
      severity: 'mission-ending',
      title: 'Structural Bus Overload',
      whatHappened: `${bus.name} supports up to ${telemetry.busMaxPayloadKg} kg total mass, exceeded at ${telemetry.totalMassKg} kg.`,
      why: 'Max-Q launch vibration fractured the structural payload adapter.',
      whoseCall: 'designer',
      nextTime: 'Switch to Explorer Class Bus or Deep-Space Heavy Bus.',
      nasaLabel: 'NASA Spacecraft Structures',
      nasaUrl: 'https://science.nasa.gov/learn/basics-of-space-flight/chapter11-1/',
    });
    setBanner({
      code: 'STRUCTURAL',
      headline: 'STRUCTURAL LOAD FAILURE',
      subline: 'Max-Q vibration exceeded spacecraft bus structural margin.',
      phase: 'ascent',
    });
  }

  // 2. Destination mismatch or propulsion/EDL missing
  if (destination.requiresDeepSpacePropulsion && !propulsion.supportsDeepSpace) {
    faults.push({
      id: 'fault-no-propulsion',
      severity: 'mission-ending',
      title: 'Missed Planetary Orbit Insertion',
      whatHappened: `Cold-Gas thrusters could not brake the spacecraft into ${destination.name}.`,
      why: 'Interplanetary arrival requires high delta-v braking from Bipropellant, Ion, or EDL propulsion.',
      whoseCall: 'designer',
      nextTime: 'Equip Bipropellant Orbit Insertion, Ion Drive, or the Mars EDL Kit.',
      nasaLabel: 'NASA Basics of Space Flight — Propulsion',
      nasaUrl: 'https://science.nasa.gov/learn/basics-of-space-flight/chapter11-4/',
    });
    setBanner({
      code: 'FLYBY',
      headline: 'ORBIT CAPTURE FAILED',
      subline: 'Insufficient braking delta-v — spacecraft drifted past target world.',
      phase: 'cruise',
    });
  }

  if (destination.requiresMarsLanding && !propulsion.supportsMarsLanding) {
    faults.push({
      id: 'fault-no-edl',
      severity: 'mission-ending',
      title: 'Lithobraking at Jezero Crater',
      whatHappened: 'Attempted Mars atmospheric entry without a heatshield, parachute, and descent stage.',
      why: 'Martian air is thick enough to burn up unshielded spacecraft yet too thin for parachutes alone.',
      whoseCall: 'designer',
      nextTime: 'Select the Mars EDL Heatshield & Skycrane Kit for surface missions.',
      nasaLabel: 'NASA Mars Entry, Descent & Landing (EDL)',
      nasaUrl: 'https://science.nasa.gov/mission/mars-2020-perseverance/entry-descent-and-landing/',
    });
    setBanner({
      code: 'EDL_LOSS',
      headline: 'RAPID UNSCHEDULED DISASSEMBLY',
      subline: 'No Mars Entry, Descent & Landing heatshield detected during atmospheric entry.',
      phase: 'cruise',
    });
  }

  // 3. Power failure
  if (telemetry.powerGeneratedW < telemetry.powerUsedW) {
    const deficit = telemetry.powerUsedW - telemetry.powerGeneratedW;
    faults.push({
      id: 'fault-power',
      severity: 'mission-ending',
      title: 'Spacecraft Power Brownout',
      whatHappened: `Systems drew ${telemetry.powerUsedW} W, but ${power.name} only produced ${telemetry.powerGeneratedW} W at ${destination.name} (-${deficit} W deficit).`,
      why: power.isNuclear
        ? 'Total subsystem wattage exceeded the MMRTG output.'
        : `Sunlight at ${destination.name} is ${Math.round(destination.sunlightFactor * 100)}% of Earth intensity, slashing solar output.`,
      whoseCall: 'designer',
      nextTime: 'Upgrade to Deployable Deep-Space Arrays or an MMRTG Nuclear Generator.',
      nasaLabel: 'NASA Spacecraft Power & MMRTG',
      nasaUrl: 'https://science.nasa.gov/planetary-science/programs/radioisotope-power-systems/',
    });
    setBanner({
      code: 'BROWNOUT',
      headline: 'SPACECRAFT POWER BROWNOUT',
      subline: `Batteries depleted (-${deficit} W deficit). Spacecraft locked in Safe Mode.`,
      phase: 'ops',
    });
  }

  // 4. Radio / Deep Space Communications failure
  const requiredTier: 'leo' | 'high' | 'deep-space' = destination.requiresDsn
    ? 'deep-space'
    : destination.id === 'geo'
      ? 'high'
      : 'leo';
  const tierRank = { leo: 1, high: 2, 'deep-space': 3 } as const;
  const antennaTooWeak = tierRank[antenna.maxRangeTier] < tierRank[requiredTier];
  const bandTooWeak = tierRank[band.maxRangeTier] < tierRank[requiredTier];

  if (antennaTooWeak || bandTooWeak || telemetry.coveragePct === 0) {
    const reasons: string[] = [];
    if (antennaTooWeak) reasons.push(`${antenna.name} cannot close a link from ${destination.name}`);
    if (bandTooWeak) reasons.push(`${band.name} is too short-range (use X-Band for deep space)`);
    if (telemetry.coveragePct === 0) {
      reasons.push(
        destination.requiresDsn
          ? 'No Deep Space Network (DSN) ground station was scheduled'
          : 'No ground stations were selected',
      );
    }
    faults.push({
      id: 'fault-comms',
      severity: 'mission-ending',
      title: 'Nobody Was Listening — Lost Signal',
      whatHappened: `Mission Control received zero carrier lock from ${destination.name}.`,
      why: `${reasons.join('; ')}.`,
      whoseCall: 'radio',
      nextTime: destination.requiresDsn
        ? 'Pair a High-Gain Dish + X-Band + Goldstone/Madrid/Canberra DSN stations.'
        : 'Select a compatible antenna, band, and at least one ground station.',
      nasaLabel: 'NASA Deep Space Network (DSN)',
      nasaUrl: 'https://www.nasa.gov/communicating-with-missions/dsn/',
    });
    setBanner({
      code: 'NO_SIGNAL',
      headline: 'NOBODY WAS LISTENING',
      subline: 'Zero carrier lock — signal lost across interplanetary void.',
      phase: 'ops',
    });
  }

  // 5. Radiation failure (mission-ending on strict physics / deep space)
  if (destination.radiationHigh && !avionics.radiationHardened) {
    faults.push({
      id: 'fault-radiation',
      severity: difficulty.strictPhysics ? 'mission-ending' : 'lost-science',
      title: 'Radiation Bit-Flip Computer Lockup',
      whatHappened: `${avionics.name} suffered unrecoverable memory upsets in ${destination.name}.`,
      why: 'Beyond Low Earth Orbit, cosmic rays and solar protons flip bits inside unshielded chips.',
      whoseCall: 'designer',
      nextTime: 'Equip Rad-Hard Deep-Space Avionics or the AstroBot Autonomous AI Core.',
      nasaLabel: 'NASA Space Radiation & Electronics',
      nasaUrl: 'https://www.nasa.gov/science-research/heliophysics/real-martians-how-to-protect-astronauts-from-space-radiation-on-mars/',
    });
    if (difficulty.strictPhysics) {
      setBanner({
        code: 'RAD_FAULT',
        headline: 'FLIGHT COMPUTER LOCKUP',
        subline: 'High-energy cosmic rays corrupted unshielded avionics.',
        phase: 'ops',
      });
    }
  }

  // 6. Wrong destination for objective
  if (destination.id !== objective.targetOrbit) {
    const expectedDest = findById(DESTINATIONS, objective.targetOrbit);
    faults.push({
      id: 'fault-wrong-orbit',
      severity: 'lost-science',
      title: 'Wrong Destination for Objective',
      whatHappened: `Flew to ${destination.name}, but "${objective.title}" requires ${expectedDest.name}.`,
      why: 'Instruments operated cleanly, but could not observe the assigned science target.',
      whoseCall: 'radio',
      nextTime: `Set Destination to ${expectedDest.name} in the Radio Operator tab.`,
      nasaLabel: 'NASA Catalog of Earth & Planetary Orbits',
      nasaUrl: 'https://earthobservatory.nasa.gov/features/OrbitsCatalog',
    });
  }

  // 7. Missing required science instrument
  const hasRequiredInstrument = objective.requiredTags.every((tag) =>
    instruments.some((inst) => inst.tags.includes(tag)),
  );
  if (instruments.length === 0 || !hasRequiredInstrument) {
    faults.push({
      id: 'fault-missing-instrument',
      severity: 'lost-science',
      title: 'Missing Core Science Instrument',
      whatHappened: `The spacecraft lacked the required instrument for "${objective.title}".`,
      why: 'Mission objectives require matching sensors (e.g., UHF Relay, Thermal IR, Subsurface Radar, Neutron Spectrometer, IR Telescope, or Lidar).',
      whoseCall: 'scientist',
      nextTime: 'Check the highlighted Required tag in the Scientist instrument rack.',
      nasaLabel: 'NASA Space Science Instruments',
      nasaUrl: 'https://science.nasa.gov/learn/basics-of-space-flight/chapter12-1/',
    });
  }

  // 8. Surface-only instrument on an orbiter
  const badSurfaceInst = instruments.find(
    (i) => i.surfaceOnly && destination.id !== 'mars-surface',
  );
  if (badSurfaceInst) {
    faults.push({
      id: 'fault-surface-only',
      severity: 'lost-science',
      title: 'Surface Instrument Deployed in Orbit',
      whatHappened: `${badSurfaceInst.name} is designed for surface operations, not orbital flight.`,
      why: 'Short-range surface sensors cannot scan through hundreds of kilometers of orbit.',
      whoseCall: 'scientist',
      nextTime: 'Only mount surface-only instruments on Mars Surface lander missions.',
      nasaLabel: 'NASA Mars 2020 Science Payload',
      nasaUrl: 'https://science.nasa.gov/mission/mars-2020-perseverance/science-instruments/',
    });
  }

  // 9. Pointing precision shortfall
  if (telemetry.pointingProvided < telemetry.pointingRequired) {
    faults.push({
      id: 'fault-pointing',
      severity: 'lost-science',
      title: 'Blurred Science — Pointing Too Loose',
      whatHappened: `Payload needed Level ${telemetry.pointingRequired} pointing, but Attitude Control only provided Level ${telemetry.pointingProvided}.`,
      why: 'Spacecraft jitter smeared optical/radar scans before exposure finished.',
      whoseCall: 'designer',
      nextTime: `Upgrade Attitude Control to Level ${telemetry.pointingRequired}.`,
      nasaLabel: 'NASA Attitude Determination & Control',
      nasaUrl: 'https://science.nasa.gov/learn/basics-of-space-flight/chapter11-2/',
    });
  }

  // 10. Data downlink bottleneck
  if (
    !antennaTooWeak &&
    !bandTooWeak &&
    telemetry.coveragePct > 0 &&
    telemetry.downlinkCapacityGb < Math.max(objective.minDataGbPerDay, telemetry.dataGeneratedGb * 0.75)
  ) {
    faults.push({
      id: 'fault-data-bottleneck',
      severity: 'inefficiency',
      title: 'Science Downlink Bottleneck',
      whatHappened: `Generated ${telemetry.dataGeneratedGb} Gb/day, but downlink capacity capped at ${telemetry.downlinkCapacityGb} Gb/day.`,
      why: 'Limited ground coverage, antenna size, or avionics throughput forced science compression.',
      whoseCall: 'radio',
      nextTime: 'Add another ground station, upgrade to X-Band / 3 m Dish, or use the AstroBot AI Core.',
      nasaLabel: 'NASA Space Communications & Navigation',
      nasaUrl: 'https://www.nasa.gov/directorates/somd/space-communications-navigation-program/',
    });
  }

  // 11. Budget overrun
  if (telemetry.totalCostM > telemetry.missionBudgetM || telemetry.totalCostM > availableCampaignFundsM) {
    faults.push({
      id: 'fault-budget',
      severity: 'inefficiency',
      title: 'Mission Budget Overrun',
      whatHappened: `Final integration cost $${telemetry.totalCostM}M against your $${telemetry.missionBudgetM}M mission budget.`,
      why: 'Schedule rush fees or flagship components pushed spending past the Planner’s cap.',
      whoseCall: 'planner',
      nextTime: 'Raise the mission budget slider, use Careful schedule (-5%), or trim over-spec parts.',
      nasaLabel: 'NASA Mission Life Cycle & Cost Management',
      nasaUrl: 'https://www.nasa.gov/reference/systems-engineering-handbook/',
    });
  }

  // Careful schedule catches 1 non-mission-ending flaw!
  let caughtByCarefulSchedule: string | null = null;
  if (schedule.catchesMinorFlaw) {
    const minorIdx = faults.findIndex((f) => f.severity !== 'mission-ending');
    if (minorIdx >= 0) {
      caughtByCarefulSchedule = faults[minorIdx].title;
      faults.splice(minorIdx, 1);
    }
  }

  const hasFatalFault = faults.some((f) => f.severity === 'mission-ending');
  const lostScienceCount = faults.filter((f) => f.severity === 'lost-science').length;
  const inefficiencyCount = faults.filter((f) => f.severity === 'inefficiency').length;

  let sciencePct = 100;
  if (hasFatalFault) {
    sciencePct = 0;
  } else {
    sciencePct -= lostScienceCount * 40;
    sciencePct -= inefficiencyCount * 15;
    // Bonus science for extra compatible instruments
    const bonusInstCount = Math.max(0, instruments.length - 1);
    sciencePct += bonusInstCount * 8;
    sciencePct = Math.max(0, Math.min(100, sciencePct));
  }

  const success = !hasFatalFault && sciencePct >= 55;
  if (!success && !failureBanner) {
    failureBanner = {
      code: 'LOW_SCIENCE',
      headline: 'PRIMARY SCIENCE OBJECTIVE MISSED',
      subline: 'Spacecraft survived launch, but failed to collect target mission science.',
      phase: 'ops',
    };
  }

  const roleEfficiency: Record<RoleId, number> = {
    planner: 100,
    scientist: 100,
    designer: 100,
    radio: 100,
  };

  for (const fault of faults) {
    const penalty =
      fault.severity === 'mission-ending' ? 60 : fault.severity === 'lost-science' ? 35 : 20;
    roleEfficiency[fault.whoseCall] = Math.max(10, roleEfficiency[fault.whoseCall] - penalty);
  }

  const grantEarnedM = success ? Math.round((objective.grantM * sciencePct) / 100) : 0;
  const netFundsM = grantEarnedM - telemetry.totalCostM;
  const pointsEarned = success ? Math.round(600 + sciencePct * 4) : 120;

  const awards: string[] = [];
  if (faults.some((f) => f.id === 'fault-no-edl' || f.id === 'fault-mass-rocket')) {
    awards.push('Rapid Unscheduled Disassembly');
  }
  if (faults.some((f) => f.id === 'fault-comms')) {
    awards.push('Shouting Into The Void');
  }
  if (success && telemetry.totalCostM <= objective.recommendedBudgetM * 0.92) {
    awards.push('Penny Pincher');
  }
  if (success && sciencePct === 100) {
    awards.push('Textbook Flight Director');
  }
  if (success && destination.requiresDsn) {
    awards.push('Deep-Space Whisperer');
  }
  if (caughtByCarefulSchedule) {
    awards.push('Thermal-Vac Lifesaver');
  }

  const directorNote = success
    ? sciencePct === 100
      ? telemetry.dataDownlinkedGb < telemetry.dataGeneratedGb
        ? `Outstanding flight, Commander! The ${telemetry.requiredDataDownlinkGb} Gb/day science target was met: ${telemetry.dataDownlinkedGb} of ${telemetry.dataGeneratedGb} Gb/day generated was archived at Aster Base.`
        : `Outstanding flight, Commander! Every subsystem lined up across ${destination.distanceLabel} — the full science data set was received at Aster Base.`
      : `Mission succeeded with a ${sciencePct}% science score! Review the engineering notes below to improve your next launch.`
    : `Tough break on the pad, Commander — that’s how real spaceflight teaches. Inspect the fault cards below and hit "Fly Again With Fixes" to iterate immediately.`;

  return {
    success,
    sciencePct,
    telemetry,
    faults,
    caughtByCarefulSchedule,
    failureBanner,
    roleEfficiency,
    missionCostM: telemetry.totalCostM,
    grantEarnedM,
    netFundsM,
    pointsEarned,
    awards,
    directorNote,
    patchUnlocked: success
      ? { code: objective.patchCode, label: objective.patchLabel }
      : null,
  };
}
