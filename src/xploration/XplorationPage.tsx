import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ANTENNAS,
  ATTITUDE_CONTROLS,
  AVIONICS_PACKAGES,
  BUSES,
  DESTINATIONS,
  DIFFICULTIES,
  FREQUENCY_BANDS,
  HANDBOOK_SECTIONS,
  INSTRUMENTS,
  LAUNCH_VEHICLES,
  OBJECTIVES,
  POWER_SYSTEMS,
  PROPULSION_KITS,
  ROLES,
  SCHEDULE_OPTIONS,
  createDefaultConfig,
  type DifficultyId,
  type PlayModeId,
  type RoleId,
  type SpacecraftConfig,
} from './catalog';
import {
  computeTelemetry,
  evaluateMission,
  type MissionOutcome,
} from './simulation';
import { SpacecraftViewport3D } from './SpacecraftViewport3D';
import { GroundStationMap, TelemetryGauges } from './TelemetryGauges';
import { AstroChatbot } from '../components/ui/AstroChatbot';
import { analyzeAndOptimizeSpacecraft } from '../science/aiCommandEngine';
import type { BotLanguage } from '../science/astroBotService';
import { playSound } from '../audio';
import './xploration.css';

type PhaseId =
  | 'setup'
  | 'objective'
  | 'budget'
  | 'design'
  | 'gonogo'
  | 'flight'
  | 'debrief';

interface ActivityEntry {
  id: string;
  role: RoleId | 'system';
  text: string;
  time: string;
}

interface RadioMessage {
  id: string;
  sender: 'control' | 'spacecraft' | 'alert';
  text: string;
}

interface SavedCampaign {
  commanderName: string;
  difficultyId: DifficultyId;
  playMode: PlayModeId;
  fundsM: number;
  launchesCompleted: number;
  points: number;
  patches: { code: string; label: string }[];
  awards: string[];
  config: SpacecraftConfig;
}

const STORAGE_KEY = 'aster-odyssey:xploration:v1';

const STEP_ORDER: { id: PhaseId; label: string }[] = [
  { id: 'objective', label: '1. Objective' },
  { id: 'budget', label: '2. Budget' },
  { id: 'design', label: '3. Design' },
  { id: 'gonogo', label: '4. Go / No-Go' },
  { id: 'flight', label: '5. Launch & Ops' },
  { id: 'debrief', label: '6. Debrief' },
];

const OPS_COMMANDS = [
  {
    cmd: 'Confirm arrival & lock carrier beacon',
    reply: (dest: string) =>
      `Beacon locked at ${dest}. Attitude nominal, solar arrays deployed and tracking Sun.`,
  },
  {
    cmd: 'Run power & thermal health check',
    reply: (_dest: string, powerW: number) =>
      `Power bus steady at ${powerW} W net output. Avionics and battery temps within green limits.`,
  },
  {
    cmd: 'Power up & calibrate science payload',
    reply: (_dest: string, _powerW: number, instCount: number) =>
      `${instCount} science instrument${instCount === 1 ? '' : 's'} online and acquiring primary target data.`,
  },
  {
    cmd: 'Downlink science packet to Earth',
    reply: (_dest: string, _powerW: number, _instCount: number, gb: number) =>
      `Science downlink complete! ${gb} Gb/day telemetry archived at Aster Base Mission Control.`,
  },
];

function nowStamp(): string {
  const d = new Date();
  return d.toTimeString().slice(0, 8);
}

function loadSavedCampaign(): SavedCampaign | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    return JSON.parse(raw) as SavedCampaign;
  } catch {
    return null;
  }
}

function persistCampaign(data: SavedCampaign): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch {
    // Ignore storage quota errors
  }
}

interface XplorationPageProps {
  onReturnToLibrary: () => void;
  onMissionSuccess: () => void;
}

export function XplorationPage({
  onReturnToLibrary,
  onMissionSuccess,
}: XplorationPageProps) {
  const [savedCampaign, setSavedCampaign] = useState<SavedCampaign | null>(() =>
    loadSavedCampaign(),
  );

  // Campaign state
  const [phase, setPhase] = useState<PhaseId>('setup');
  const [commanderName, setCommanderName] = useState('Cadet Commander');
  const [difficultyId, setDifficultyId] = useState<DifficultyId>('fan');
  const [playMode, setPlayMode] = useState<PlayModeId>('solo');
  const [fundsM, setFundsM] = useState(2000);
  const [launchesCompleted, setLaunchesCompleted] = useState(0);
  const [points, setPoints] = useState(0);
  const [patches, setPatches] = useState<{ code: string; label: string }[]>([]);
  const [allAwards, setAllAwards] = useState<string[]>([]);

  // Active mission state
  const [activeRole, setActiveRole] = useState<RoleId>('scientist');
  const [config, setConfig] = useState<SpacecraftConfig>(() =>
    createDefaultConfig(),
  );
  const [backorderResolved, setBackorderResolved] = useState<
    'none' | 'wait' | 'express' | 'backup'
  >('none');
  const [extraCostM, setExtraCostM] = useState(0);
  const [extraMonths, setExtraMonths] = useState(0);
  const [votes, setVotes] = useState<Record<RoleId, 'pending' | 'go' | 'nogo'>>({
    planner: 'pending',
    scientist: 'pending',
    designer: 'pending',
    radio: 'pending',
  });
  const [activity, setActivity] = useState<ActivityEntry[]>([
    {
      id: 'init',
      role: 'system',
      text: 'Mission Control consoles online. Ready for campaign briefing.',
      time: nowStamp(),
    },
  ]);

  // UI helpers
  const [handbookOpen, setHandbookOpen] = useState(false);
  const [handbookTab, setHandbookTab] = useState<string>(HANDBOOK_SECTIONS[0].id);
  const [viewportExpanded, setViewportExpanded] = useState(false);
  const [astroOpen, setAstroOpen] = useState(false);
  const [aiEngineerLang, setAiEngineerLang] = useState<BotLanguage>('en');

  // Hold-to-launch tactile meter (0..100)
  const [holdPct, setHoldPct] = useState(0);
  const holdIntervalRef = useRef<number | null>(null);

  // Flight & Radio Console state
  const [outcome, setOutcome] = useState<MissionOutcome | null>(null);
  const [flightStage, setFlightStage] = useState<'ascent' | 'cruise' | 'ops'>('ascent');
  const [countdown, setCountdown] = useState(5);
  const [flightProgress, setFlightProgress] = useState(0);
  const [ascentLog, setAscentLog] = useState<string[]>([]);
  const [opsStep, setOpsStep] = useState(0);
  const [awaitingReply, setAwaitingReply] = useState(false);
  const [radioMessages, setRadioMessages] = useState<RadioMessage[]>([]);
  const [flightFailedBanner, setFlightFailedBanner] = useState<
    MissionOutcome['failureBanner']
  >(null);

  const difficulty = useMemo(
    () => DIFFICULTIES.find((d) => d.id === difficultyId) ?? DIFFICULTIES[0],
    [difficultyId],
  );
  const availableObjectives = useMemo(
    () => OBJECTIVES.slice(0, difficulty.objectiveCount),
    [difficulty.objectiveCount],
  );
  const activeObjective = useMemo(
    () => OBJECTIVES.find((o) => o.id === config.objectiveId) ?? OBJECTIVES[0],
    [config.objectiveId],
  );
  const activeDestination = useMemo(
    () => DESTINATIONS.find((d) => d.id === config.destinationId) ?? DESTINATIONS[4],
    [config.destinationId],
  );

  const telemetry = useMemo(
    () => computeTelemetry(config, extraCostM, extraMonths),
    [config, extraCostM, extraMonths],
  );

  const spacecraftSummary = useMemo(() => {
    const checks: string[] = [
      `Objective: ${activeObjective.title} (Target: ${activeDestination.name})`,
      `Mass: ${telemetry.totalMassKg} kg / ${telemetry.effectiveMaxMassKg} kg max (${telemetry.massOk ? 'OK' : 'OVERWEIGHT!'})`,
      `Power: ${telemetry.powerUsedW} W used / ${telemetry.powerGeneratedW} W generated at ${Math.round(activeDestination.sunlightFactor * 100)}% sun (${telemetry.powerOk ? 'OK' : 'POWER DEFICIT!'})`,
      `Budget: $${telemetry.totalCostM}M / $${telemetry.missionBudgetM}M (${telemetry.budgetOk ? 'OK' : 'OVER BUDGET!'})`,
      `Data & Radio: ${telemetry.dataDownlinkedGb} Gb/d archived · ${telemetry.dataGeneratedGb} Gb/d generated · ${telemetry.requiredDataDownlinkGb} Gb/d required · Coverage ${telemetry.coveragePct}% (${telemetry.dataOk ? 'OK' : 'CHECK ANTENNA/BAND/DSN!'})`,
      `Pointing: Level ${telemetry.pointingProvided} provided / Level ${telemetry.pointingRequired} required (${telemetry.pointingProvided >= telemetry.pointingRequired ? 'OK' : 'UPGRADE ATTITUDE CONTROL!'})`,
    ];
    return checks.join('\n');
  }, [activeObjective.title, activeDestination.name, activeDestination.sunlightFactor, telemetry]);

  const logEvent = (role: RoleId | 'system', text: string) => {
    setActivity((prev) => [
      { id: `${Date.now()}-${Math.random()}`, role, text, time: nowStamp() },
      ...prev.slice(0, 29),
    ]);
  };

  // Start fresh campaign
  const handleStartCampaign = () => {
    playSound('decision-select');
    const diff = DIFFICULTIES.find((d) => d.id === difficultyId) ?? DIFFICULTIES[0];
    const freshConfig = createDefaultConfig(OBJECTIVES[0].id);
    setFundsM(diff.startingFundsM);
    setLaunchesCompleted(0);
    setPoints(0);
    setPatches([]);
    setAllAwards([]);
    setConfig(freshConfig);
    setBackorderResolved('none');
    setExtraCostM(0);
    setExtraMonths(0);
    setPhase('objective');
    setActiveRole('scientist');
    logEvent(
      'system',
      `Campaign started by ${commanderName || 'Commander'} (${diff.label}, $${diff.startingFundsM}M).`,
    );
  };

  // Resume saved campaign
  const handleResumeCampaign = () => {
    if (!savedCampaign) return;
    playSound('decision-select');
    setCommanderName(savedCampaign.commanderName);
    setDifficultyId(savedCampaign.difficultyId);
    setPlayMode(savedCampaign.playMode);
    setFundsM(savedCampaign.fundsM);
    setLaunchesCompleted(savedCampaign.launchesCompleted);
    setPoints(savedCampaign.points);
    setPatches(savedCampaign.patches);
    setAllAwards(savedCampaign.awards);
    setConfig(savedCampaign.config);
    setPhase('objective');
    logEvent('system', 'Resumed saved Xploration campaign.');
  };

  const handleDiscardSave = () => {
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch {
      // Ignore
    }
    setSavedCampaign(null);
  };

  const handleSelectObjective = (objectiveId: string) => {
    const obj = OBJECTIVES.find((o) => o.id === objectiveId);
    if (!obj) return;
    playSound('menu-navigate');
    setConfig((prev) => ({
      ...prev,
      objectiveId: obj.id,
      budgetM: Math.min(fundsM, obj.recommendedBudgetM),
      destinationId: obj.targetOrbit,
    }));
    logEvent('scientist', `Selected mission objective: ${obj.title}.`);
  };

  const toggleInstrument = (id: string) => {
    playSound('menu-navigate');
    setConfig((prev) => {
      const exists = prev.instrumentIds.includes(id);
      const next = exists
        ? prev.instrumentIds.filter((item) => item !== id)
        : [...prev.instrumentIds, id];
      return { ...prev, instrumentIds: next };
    });
  };

  const toggleStation = (id: string) => {
    playSound('menu-navigate');
    setConfig((prev) => {
      const exists = prev.stationIds.includes(id);
      const next = exists
        ? prev.stationIds.filter((item) => item !== id)
        : [...prev.stationIds, id];
      return { ...prev, stationIds: next };
    });
  };

  const resolveBackorder = (choice: 'wait' | 'express' | 'backup') => {
    playSound('decision-select');
    setBackorderResolved(choice);
    if (choice === 'wait') {
      setExtraMonths(6);
      setExtraCostM(0);
      logEvent('planner', 'Resolved supplier backorder: Wait (+6 months schedule).');
    } else if (choice === 'express') {
      setExtraMonths(0);
      setExtraCostM(15);
      logEvent('planner', 'Resolved supplier backorder: Paid express ($15M).');
    } else {
      setExtraMonths(2);
      setExtraCostM(5);
      logEvent('planner', 'Resolved supplier backorder: Approved backup vendor (+2m, $5M).');
    }
  };

  const openGoNoGo = () => {
    playSound('decision-select');
    setVotes({
      planner: 'pending',
      scientist: 'pending',
      designer: 'pending',
      radio: 'pending',
    });
    setHoldPct(0);
    setPhase('gonogo');
    logEvent('system', 'Entered Go / No-Go flight readiness poll.');
  };

  const handleVote = (role: RoleId, vote: 'go' | 'nogo') => {
    if (vote === 'nogo') {
      playSound('resource-warning');
      logEvent(role, 'Called NO-GO! Returning spacecraft to Design for fixes.');
      setPhase('design');
      setActiveRole(role);
      return;
    }
    playSound('decision-select');
    setVotes((prev) => ({ ...prev, [role]: 'go' }));
    logEvent(role, 'Polled GO for launch.');
  };

  const allGo = Object.values(votes).every((v) => v === 'go');

  const triggerLiftoff = () => {
    if (holdIntervalRef.current) {
      window.clearInterval(holdIntervalRef.current);
      holdIntervalRef.current = null;
    }
    playSound('inspect-system');
    const result = evaluateMission(
      config,
      difficultyId,
      fundsM,
      extraCostM,
      extraMonths,
    );
    setOutcome(result);
    setFlightStage('ascent');
    setCountdown(5);
    setFlightProgress(0);
    setAscentLog(['T-00:05 · Final pad checks complete. Internal power active.']);
    setOpsStep(0);
    setAwaitingReply(false);
    setRadioMessages([]);
    setFlightFailedBanner(null);
    setPhase('flight');
    logEvent('system', `LIFTOFF! Launch #${launchesCompleted + 1} underway.`);
  };

  const startHoldLaunch = () => {
    if (!allGo || holdIntervalRef.current) return;
    holdIntervalRef.current = window.setInterval(() => {
      setHoldPct((prev) => {
        const next = prev + 8;
        if (next >= 100) {
          triggerLiftoff();
          return 100;
        }
        return next;
      });
    }, 55);
  };

  const cancelHoldLaunch = () => {
    if (holdIntervalRef.current) {
      window.clearInterval(holdIntervalRef.current);
      holdIntervalRef.current = null;
    }
    setHoldPct(0);
  };

  // Ascent countdown & stage progression timer
  useEffect(() => {
    if (phase !== 'flight' || flightStage !== 'ascent' || !outcome) return;

    const timer = window.setInterval(() => {
      setCountdown((prev) => {
        if (prev > 0) return prev - 1;
        return 0;
      });
    }, 650);

    return () => window.clearInterval(timer);
  }, [phase, flightStage, outcome]);

  useEffect(() => {
    if (phase !== 'flight' || flightStage !== 'ascent' || !outcome) return;
    if (countdown > 0) return;

    const progressTimer = window.setInterval(() => {
      setFlightProgress((prev) => {
        const next = Math.min(1, prev + 0.08);
        if (next >= 0.2 && prev < 0.2) {
          setAscentLog((l) => [...l, 'T+00:12 · LIFTOFF! Clearing launch tower.']);
        }
        if (next >= 0.48 && prev < 0.48) {
          setAscentLog((l) => [...l, 'T+01:18 · Max-Q passed. Main engine throttling nominal.']);
        }
        if (next >= 0.72 && prev < 0.72) {
          setAscentLog((l) => [...l, 'T+02:44 · Stage separation & fairing jettison confirmed.']);
        }
        if (next >= 1) {
          window.clearInterval(progressTimer);
          if (outcome.failureBanner?.phase === 'ascent') {
            playSound('stabilization');
            setFlightFailedBanner(outcome.failureBanner);
          } else {
            setAscentLog((l) => [
              ...l,
              'T+04:10 · Out of atmosphere (100 km). Ready for deep-space cruise.',
            ]);
          }
        }
        return next;
      });
    }, 240);

    return () => window.clearInterval(progressTimer);
  }, [phase, flightStage, countdown, outcome]);

  // Cruise timer
  useEffect(() => {
    if (phase !== 'flight' || flightStage !== 'cruise' || !outcome) return;

    const cruiseTimer = window.setInterval(() => {
      setFlightProgress((prev) => {
        const next = Math.min(1, prev + 0.12);
        if (next >= 1) {
          window.clearInterval(cruiseTimer);
          if (outcome.failureBanner?.phase === 'cruise') {
            playSound('stabilization');
            setFlightFailedBanner(outcome.failureBanner);
          } else {
            setFlightStage('ops');
            if (outcome.failureBanner?.phase === 'ops') {
              playSound('resource-warning');
              setFlightFailedBanner(outcome.failureBanner);
              setRadioMessages([
                {
                  id: 'fail-msg',
                  sender: 'alert',
                  text: `${outcome.failureBanner.headline}: ${outcome.failureBanner.subline}`,
                },
              ]);
            } else {
              setRadioMessages([
                {
                  id: 'ops-ready',
                  sender: 'control',
                  text: `Spacecraft reached ${activeDestination.name}. Signal delay: ${activeDestination.signalDelaySec}s. Ready for command sequence.`,
                },
              ]);
            }
          }
        }
        return next;
      });
    }, 260);

    return () => window.clearInterval(cruiseTimer);
  }, [phase, flightStage, outcome, activeDestination.name, activeDestination.signalDelaySec]);

  const enterCruise = () => {
    playSound('decision-select');
    setFlightStage('cruise');
    setFlightProgress(0);
  };

  const handleSendRadioCommand = () => {
    if (!outcome || awaitingReply || flightFailedBanner) return;
    const step = OPS_COMMANDS[opsStep];
    if (!step) return;

    playSound('menu-navigate');
    setAwaitingReply(true);
    setRadioMessages((prev) => [
      ...prev,
      { id: `cmd-${opsStep}`, sender: 'control', text: `CMD ${opsStep + 1}/4: ${step.cmd}` },
    ]);

    const delayMs = Math.min(2200, Math.max(700, activeDestination.signalDelaySec * 360));
    window.setTimeout(() => {
      playSound('astrobot-message');
      const replyText = step.reply(
        activeDestination.name,
        outcome.telemetry.powerGeneratedW,
        config.instrumentIds.length,
        outcome.telemetry.downlinkCapacityGb,
      );
      setRadioMessages((prev) => [
        ...prev,
        { id: `rep-${opsStep}`, sender: 'spacecraft', text: replyText },
      ]);
      setAwaitingReply(false);
      setOpsStep((s) => s + 1);
    }, delayMs);
  };

  const openDebrief = () => {
    if (!outcome) return;
    if (outcome.success) {
      playSound('mission-complete');
      onMissionSuccess();
    } else {
      playSound('brief-open');
    }

    const nextFunds = Math.max(200, fundsM + outcome.netFundsM);
    const nextLaunches = launchesCompleted + 1;
    const nextPoints = points + outcome.pointsEarned;
    const nextPatches =
      outcome.patchUnlocked && !patches.some((p) => p.code === outcome.patchUnlocked?.code)
        ? [...patches, outcome.patchUnlocked]
        : patches;
    const nextAwards = Array.from(new Set([...allAwards, ...outcome.awards]));

    setFundsM(nextFunds);
    setLaunchesCompleted(nextLaunches);
    setPoints(nextPoints);
    setPatches(nextPatches);
    setAllAwards(nextAwards);

    const snapshot: SavedCampaign = {
      commanderName,
      difficultyId,
      playMode,
      fundsM: nextFunds,
      launchesCompleted: nextLaunches,
      points: nextPoints,
      patches: nextPatches,
      awards: nextAwards,
      config,
    };
    persistCampaign(snapshot);
    setSavedCampaign(snapshot);
    setPhase('debrief');
    logEvent(
      'system',
      outcome.success
        ? `Mission SUCCESS (${outcome.sciencePct}% science, +${outcome.pointsEarned} pts).`
        : `Mission FAILED (${outcome.faults.length} fault card${outcome.faults.length === 1 ? '' : 's'}).`,
    );
  };

  const handleFlyAgainWithFixes = () => {
    playSound('decision-select');
    setOutcome(null);
    setFlightFailedBanner(null);
    setPhase('design');
    const firstFaultRole = outcome?.faults[0]?.whoseCall ?? 'designer';
    setActiveRole(firstFaultRole);
    logEvent('system', 'Returned to Design with previous spacecraft preserved for fixes.');
  };

  const handleNextMission = () => {
    playSound('decision-select');
    const currentIdx = availableObjectives.findIndex((o) => o.id === config.objectiveId);
    const nextObj = availableObjectives[(currentIdx + 1) % availableObjectives.length];
    setConfig(createDefaultConfig(nextObj.id));
    setBackorderResolved('none');
    setExtraCostM(0);
    setExtraMonths(0);
    setOutcome(null);
    setPhase('objective');
    setActiveRole('scientist');
  };

  const currentStepIndex = STEP_ORDER.findIndex((s) => s.id === phase);
  const backorderPending = difficulty.hasBackorders && backorderResolved === 'none';

  return (
    <div className="xp-shell">
      {/* Top Command Bar */}
      <header className="xp-topbar">
        <div className="xp-topbar__left">
          <button
            type="button"
            className="xp-btn-ghost"
            onClick={onReturnToLibrary}
          >
            ← Aster Base Library
          </button>
          <div className="xp-brand">
            <span className="xp-brand__badge">EXCLUSIVE MISSION</span>
            <strong>XPLORATION</strong>
            <small>MISSION CONTROL SIMULATOR</small>
          </div>
        </div>

        {phase !== 'setup' && (
          <nav className="xp-stepper" aria-label="Mission phases">
            {STEP_ORDER.map((step, idx) => {
              const status =
                idx < currentStepIndex
                  ? 'done'
                  : idx === currentStepIndex
                    ? 'active'
                    : 'upcoming';
              return (
                <span key={step.id} className={`xp-step xp-step--${status}`}>
                  {step.label}
                </span>
              );
            })}
          </nav>
        )}

        <div className="xp-topbar__right">
          {phase !== 'setup' && (
            <div className="xp-campaign-pills">
              <span className="xp-pill xp-pill--funds">${fundsM}M FUNDS</span>
              <span className="xp-pill">LAUNCH {Math.min(5, launchesCompleted + (phase === 'debrief' ? 0 : 1))}/5</span>
              <span className="xp-pill xp-pill--pts">{points} PTS</span>
            </div>
          )}
          <button
            type="button"
            className="xp-btn-primary"
            onClick={() => setAstroOpen(true)}
          >
            🤖 AstroBot AI
          </button>
          <button
            type="button"
            className="xp-btn-outline"
            onClick={() => setHandbookOpen(true)}
          >
            📖 Handbook
          </button>
        </div>
      </header>

      {/* PHASE 0: SETUP / LANDING */}
      {phase === 'setup' && (
        <main className="xp-setup">
          <div className="xp-setup__hero">
            <span className="xp-eyebrow">ASSTROSS EXCLUSIVE · SPACE-MISSION SIMULATOR</span>
            <h1>Xploration</h1>
            <p className="xp-tagline">Plan it. Build it. Launch it. Find out why it broke.</p>
          </div>

          {savedCampaign && (
            <div className="xp-resume-banner">
              <div>
                <strong>Resume saved campaign</strong>
                <span>
                  {savedCampaign.commanderName} · ${savedCampaign.fundsM}M funds ·{' '}
                  {savedCampaign.launchesCompleted}/5 launches · {savedCampaign.points} pts
                </span>
              </div>
              <div className="xp-resume-banner__actions">
                <button
                  type="button"
                  className="xp-btn-primary"
                  onClick={handleResumeCampaign}
                >
                  Continue Campaign
                </button>
                <button
                  type="button"
                  className="xp-btn-ghost"
                  onClick={handleDiscardSave}
                >
                  Discard
                </button>
              </div>
            </div>
          )}

          <div className="xp-setup-grid">
            <section className="xp-card">
              <h2>Commander &amp; Difficulty</h2>
              <label className="xp-field">
                <span>Commander / Team Name</span>
                <input
                  type="text"
                  value={commanderName}
                  onChange={(e) => setCommanderName(e.target.value)}
                  placeholder="Cadet Commander"
                />
              </label>

              <div className="xp-stack">
                {DIFFICULTIES.map((diff) => (
                  <button
                    key={diff.id}
                    type="button"
                    className={`xp-choice-card ${difficultyId === diff.id ? 'xp-choice-card--selected' : ''}`}
                    onClick={() => setDifficultyId(diff.id)}
                  >
                    <strong>{diff.label}</strong>
                    <span>{diff.tagline}</span>
                  </button>
                ))}
              </div>
            </section>

            <section className="xp-card">
              <h2>Control Mode &amp; 4 Flight Roles</h2>
              <div className="xp-mode-tabs">
                <button
                  type="button"
                  className={`xp-tab ${playMode === 'solo' ? 'xp-tab--active' : ''}`}
                  onClick={() => setPlayMode('solo')}
                >
                  Fly Solo (All 4 Consoles)
                </button>
                <button
                  type="button"
                  className={`xp-tab ${playMode === 'pass-and-play' ? 'xp-tab--active' : ''}`}
                  onClick={() => setPlayMode('pass-and-play')}
                >
                  Pass &amp; Play (2–4 Crew)
                </button>
              </div>

              <div className="xp-roles-preview">
                {ROLES.map((role) => (
                  <div key={role.id} className="xp-role-row">
                    <span
                      className="xp-role-dot"
                      style={{ backgroundColor: role.color }}
                    />
                    <div>
                      <strong style={{ color: role.color }}>{role.label}</strong>
                      <small>{role.summary}</small>
                    </div>
                  </div>
                ))}
              </div>

              <button
                type="button"
                className="xp-btn-primary xp-btn-lg"
                onClick={handleStartCampaign}
              >
                Start Xploration Campaign →
              </button>
            </section>
          </div>
        </main>
      )}

      {/* MAIN WORKSPACE FOR PHASES 1–6 */}
      {phase !== 'setup' && (
        <div className="xp-layout">
          {/* Persistent Left Sidebar: Role Switcher & Activity Log */}
          <aside className="xp-sidebar">
            <div className="xp-sidebar__section">
              <span className="xp-sidebar__heading">FLIGHT ROLES</span>
              {ROLES.map((role) => {
                const isSelected = activeRole === role.id;
                const roleReady =
                  (role.id === 'planner' && !backorderPending && telemetry.budgetOk) ||
                  (role.id === 'scientist' && config.instrumentIds.length > 0) ||
                  (role.id === 'designer' && telemetry.massOk && telemetry.powerOk) ||
                  (role.id === 'radio' && telemetry.coveragePct > 0);
                return (
                  <button
                    key={role.id}
                    type="button"
                    className={`xp-role-btn ${isSelected ? 'xp-role-btn--active' : ''}`}
                    style={{
                      borderLeftColor: isSelected ? role.color : 'transparent',
                    }}
                    onClick={() => {
                      setActiveRole(role.id);
                      if (phase === 'objective' || phase === 'budget') {
                        setPhase(role.id === 'planner' ? 'budget' : 'design');
                      }
                    }}
                  >
                    <span
                      className="xp-role-dot"
                      style={{ backgroundColor: role.color }}
                    />
                    <span className="xp-role-btn__label">{role.label}</span>
                    <span
                      className={`xp-role-status ${roleReady ? 'xp-role-status--ok' : 'xp-role-status--todo'}`}
                    >
                      {roleReady ? '✓' : '•'}
                    </span>
                  </button>
                );
              })}
            </div>

            <div className="xp-sidebar__section xp-sidebar__log">
              <span className="xp-sidebar__heading">MISSION LOG</span>
              <div className="xp-log-list">
                {activity.map((entry) => (
                  <div key={entry.id} className="xp-log-item">
                    <span className="xp-log-time">{entry.time}</span>
                    <p>{entry.text}</p>
                  </div>
                ))}
              </div>
            </div>
          </aside>

          {/* Center Panel */}
          <main className="xp-main">
            {/* PHASE 1: OBJECTIVE */}
            {phase === 'objective' && (
              <section className="xp-panel">
                <div className="xp-panel__header">
                  <div>
                    <span className="xp-eyebrow">PHASE 1 · SCIENTIST BRIEFING</span>
                    <h2>Select Mission Objective</h2>
                  </div>
                  <button
                    type="button"
                    className="xp-btn-primary"
                    onClick={() => {
                      playSound('decision-select');
                      setActiveRole('planner');
                      setPhase('budget');
                    }}
                  >
                    Approve Objective → Budget
                  </button>
                </div>

                <div className="xp-objective-grid">
                  {availableObjectives.map((obj) => {
                    const selected = config.objectiveId === obj.id;
                    return (
                      <button
                        key={obj.id}
                        type="button"
                        className={`xp-obj-card ${selected ? 'xp-obj-card--selected' : ''}`}
                        onClick={() => handleSelectObjective(obj.id)}
                      >
                        <div className="xp-obj-card__top">
                          <span className="xp-patch-tag">{obj.patchCode}</span>
                          <span className="xp-grant-tag">Grant ${obj.grantM}M</span>
                        </div>
                        <h3>{obj.title}</h3>
                        <small className="xp-obj-sub">{obj.subtitle}</small>
                        <p>{obj.description}</p>
                        <div className="xp-obj-reqs">
                          <span>Req: {obj.requiredTags.join(', ').toUpperCase()}</span>
                          <span>Pointing L{obj.minPointingLevel}</span>
                          <span>≥{obj.minDataGbPerDay} Gb/d</span>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </section>
            )}

            {/* PHASE 2: BUDGET & SCHEDULE */}
            {phase === 'budget' && (
              <section className="xp-panel">
                <div className="xp-panel__header">
                  <div>
                    <span className="xp-eyebrow">PHASE 2 · PLANNER CONSOLE</span>
                    <h2>Mission Budget &amp; Schedule</h2>
                  </div>
                  <div className="xp-header-actions">
                    <button
                      type="button"
                      className="xp-btn-ghost"
                      onClick={() => setPhase('objective')}
                    >
                      ← Back
                    </button>
                    <button
                      type="button"
                      className="xp-btn-primary"
                      onClick={() => {
                        playSound('decision-select');
                        setActiveRole('scientist');
                        setPhase('design');
                      }}
                    >
                      Enter Spacecraft Design →
                    </button>
                  </div>
                </div>

                <div className="xp-budget-box">
                  <div className="xp-budget-box__row">
                    <span>Mission Budget Allocation</span>
                    <strong>
                      ${config.budgetM}M <small>/ ${fundsM}M campaign funds</small>
                    </strong>
                  </div>
                  <input
                    type="range"
                    min={200}
                    max={Math.max(400, fundsM)}
                    step={20}
                    value={config.budgetM}
                    onChange={(e) =>
                      setConfig((prev) => ({ ...prev, budgetM: Number(e.target.value) }))
                    }
                  />
                  <small className="xp-hint">
                    Recommended for "{activeObjective.title}": ${activeObjective.recommendedBudgetM}M · Potential Science Grant: ${activeObjective.grantM}M
                  </small>
                </div>

                <h3 className="xp-subheading">Integration Schedule</h3>
                <div className="xp-schedule-grid">
                  {SCHEDULE_OPTIONS.map((sched) => (
                    <button
                      key={sched.id}
                      type="button"
                      className={`xp-choice-card ${config.scheduleId === sched.id ? 'xp-choice-card--selected' : ''}`}
                      onClick={() => {
                        playSound('menu-navigate');
                        setConfig((prev) => ({ ...prev, scheduleId: sched.id }));
                        logEvent('planner', `Set schedule tier to ${sched.label}.`);
                      }}
                    >
                      <strong>{sched.label}</strong>
                      <span>{sched.summary}</span>
                    </button>
                  ))}
                </div>

                {difficulty.hasBackorders && (
                  <div className="xp-backorder-card">
                    <div>
                      <span className="xp-alert-badge">SUPPLIER BACKORDER</span>
                      <h4>Star-Tracker &amp; Solar Array Wiring Harness Delayed</h4>
                      <p>
                        {backorderResolved === 'none'
                          ? 'A key aerospace supplier flagged a 6-month delay. Planner action required:'
                          : `Resolved via "${backorderResolved.toUpperCase()}" (+${extraMonths} mo, +$${extraCostM}M).`}
                      </p>
                    </div>
                    <div className="xp-backorder-actions">
                      <button
                        type="button"
                        className={`xp-chip ${backorderResolved === 'wait' ? 'xp-chip--selected' : ''}`}
                        onClick={() => resolveBackorder('wait')}
                      >
                        Wait (+6 months · $0M)
                      </button>
                      <button
                        type="button"
                        className={`xp-chip ${backorderResolved === 'express' ? 'xp-chip--selected' : ''}`}
                        onClick={() => resolveBackorder('express')}
                      >
                        Pay Express ($15M · +0m)
                      </button>
                      <button
                        type="button"
                        className={`xp-chip ${backorderResolved === 'backup' ? 'xp-chip--selected' : ''}`}
                        onClick={() => resolveBackorder('backup')}
                      >
                        Backup Vendor ($5M · +2m)
                      </button>
                    </div>
                  </div>
                )}
              </section>
            )}

            {/* PHASE 3: DESIGN */}
            {phase === 'design' && (
              <section className="xp-panel">
                <div className="xp-panel__header">
                  <div>
                    <span className="xp-eyebrow">
                      PHASE 3 · {ROLES.find((r) => r.id === activeRole)?.label.toUpperCase()} CONSOLE
                    </span>
                    <h2>
                      {activeRole === 'scientist' && 'Science Payload Rack'}
                      {activeRole === 'designer' && 'Spacecraft Subsystems & Rocket'}
                      {activeRole === 'radio' && 'Orbit, Radio Link & Ground Network'}
                      {activeRole === 'planner' && 'Budget & Readiness Check'}
                    </h2>
                  </div>
                  <button
                    type="button"
                    className="xp-btn-launch-ready"
                    onClick={openGoNoGo}
                  >
                    Proceed to Go / No-Go Poll →
                  </button>
                </div>

                {/* Role Tabs Inline */}
                <div className="xp-design-tabs">
                  {ROLES.map((r) => (
                    <button
                      key={r.id}
                      type="button"
                      className={`xp-tab ${activeRole === r.id ? 'xp-tab--active' : ''}`}
                      style={activeRole === r.id ? { borderColor: r.color, color: r.color } : undefined}
                      onClick={() => setActiveRole(r.id)}
                    >
                      {r.label}
                    </button>
                  ))}
                </div>

                {/* SCIENTIST TAB */}
                {activeRole === 'scientist' && (
                  <div className="xp-part-grid">
                    {INSTRUMENTS.map((inst) => {
                      const selected = config.instrumentIds.includes(inst.id);
                      const isRequired = activeObjective.requiredTags.some((t) =>
                        inst.tags.includes(t),
                      );
                      return (
                        <button
                          key={inst.id}
                          type="button"
                          className={`xp-part-card ${selected ? 'xp-part-card--selected' : ''}`}
                          onClick={() => toggleInstrument(inst.id)}
                        >
                          <div className="xp-part-card__top">
                            <strong>{inst.name}</strong>
                            {isRequired && <span className="xp-req-badge">REQUIRED</span>}
                            {inst.surfaceOnly && (
                              <span className="xp-warn-badge">SURFACE ONLY</span>
                            )}
                          </div>
                          <p>{inst.description}</p>
                          <div className="xp-part-specs">
                            <span>{inst.massKg} kg</span>
                            <span>{inst.powerW} W</span>
                            <span>{inst.dataGbPerDay} Gb/d</span>
                            <span>Point L{inst.pointingReq}</span>
                            <span>${inst.costM}M</span>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                )}

                {/* DESIGNER TAB */}
                {activeRole === 'designer' && (
                  <div className="xp-designer-sections">
                    <div className="xp-subblock">
                      <h3>1. Spacecraft Bus</h3>
                      <div className="xp-part-grid xp-part-grid--compact">
                        {BUSES.map((b) => (
                          <button
                            key={b.id}
                            type="button"
                            className={`xp-part-card ${config.busId === b.id ? 'xp-part-card--selected' : ''}`}
                            onClick={() => {
                              playSound('menu-navigate');
                              setConfig((p) => ({ ...p, busId: b.id }));
                            }}
                          >
                            <strong>{b.name}</strong>
                            <p>{b.description}</p>
                            <div className="xp-part-specs">
                              <span>Dry {b.dryMassKg} kg</span>
                              <span>Max +{b.maxPayloadKg} kg</span>
                              <span>${b.costM}M</span>
                            </div>
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="xp-subblock">
                      <h3>
                        2. Power Source (Sunlight at {activeDestination.name}:{' '}
                        {Math.round(activeDestination.sunlightFactor * 100)}%)
                      </h3>
                      <div className="xp-part-grid xp-part-grid--compact">
                        {POWER_SYSTEMS.map((pw) => {
                          const effW = Math.round(
                            pw.isNuclear
                              ? pw.peakPowerW
                              : pw.peakPowerW * activeDestination.sunlightFactor,
                          );
                          return (
                            <button
                              key={pw.id}
                              type="button"
                              className={`xp-part-card ${config.powerId === pw.id ? 'xp-part-card--selected' : ''}`}
                              onClick={() => {
                                playSound('menu-navigate');
                                setConfig((p) => ({ ...p, powerId: pw.id }));
                              }}
                            >
                              <strong>{pw.name}</strong>
                              <p>{pw.description}</p>
                              <div className="xp-part-specs">
                                <span>{effW} W effective</span>
                                <span>{pw.massKg} kg</span>
                                <span>${pw.costM}M</span>
                              </div>
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    <div className="xp-subblock">
                      <h3>3. Flight Computer &amp; Radiation Protection</h3>
                      <div className="xp-part-grid xp-part-grid--compact">
                        {AVIONICS_PACKAGES.map((av) => (
                          <button
                            key={av.id}
                            type="button"
                            className={`xp-part-card ${config.avionicsId === av.id ? 'xp-part-card--selected' : ''}`}
                            onClick={() => {
                              playSound('menu-navigate');
                              setConfig((p) => ({ ...p, avionicsId: av.id }));
                            }}
                          >
                            <div className="xp-part-card__top">
                              <strong>{av.name}</strong>
                              {av.radiationHardened && (
                                <span className="xp-req-badge">RAD-HARD</span>
                              )}
                            </div>
                            <p>{av.description}</p>
                            <div className="xp-part-specs">
                              <span>{av.maxDataGbPerDay} Gb/d</span>
                              <span>{av.powerW} W</span>
                              <span>${av.costM}M</span>
                            </div>
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="xp-subblock">
                      <h3>4. Attitude Control (Need Level {telemetry.pointingRequired})</h3>
                      <div className="xp-part-grid xp-part-grid--compact">
                        {ATTITUDE_CONTROLS.map((att) => (
                          <button
                            key={att.id}
                            type="button"
                            className={`xp-part-card ${config.attitudeId === att.id ? 'xp-part-card--selected' : ''}`}
                            onClick={() => {
                              playSound('menu-navigate');
                              setConfig((p) => ({ ...p, attitudeId: att.id }));
                            }}
                          >
                            <strong>{att.name}</strong>
                            <p>{att.description}</p>
                            <div className="xp-part-specs">
                              <span>{att.massKg} kg</span>
                              <span>{att.powerW} W</span>
                              <span>${att.costM}M</span>
                            </div>
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="xp-subblock">
                      <h3>5. Propulsion &amp; Planetary Entry</h3>
                      <div className="xp-part-grid xp-part-grid--compact">
                        {PROPULSION_KITS.map((pr) => (
                          <button
                            key={pr.id}
                            type="button"
                            className={`xp-part-card ${config.propulsionId === pr.id ? 'xp-part-card--selected' : ''}`}
                            onClick={() => {
                              playSound('menu-navigate');
                              setConfig((p) => ({ ...p, propulsionId: pr.id }));
                            }}
                          >
                            <strong>{pr.name}</strong>
                            <p>{pr.description}</p>
                            <div className="xp-part-specs">
                              <span>{pr.massKg} kg</span>
                              <span>{pr.powerW} W</span>
                              <span>${pr.costM}M</span>
                            </div>
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="xp-subblock">
                      <h3>6. Launch Vehicle</h3>
                      <div className="xp-part-grid xp-part-grid--compact">
                        {LAUNCH_VEHICLES.map((lv) => {
                          const cap = lv.capacityKg[config.destinationId];
                          return (
                            <button
                              key={lv.id}
                              type="button"
                              className={`xp-part-card ${config.launcherId === lv.id ? 'xp-part-card--selected' : ''}`}
                              onClick={() => {
                                playSound('menu-navigate');
                                setConfig((p) => ({ ...p, launcherId: lv.id }));
                              }}
                            >
                              <strong>{lv.name}</strong>
                              <p>{lv.description}</p>
                              <div className="xp-part-specs">
                                <span>
                                  {cap > 0 ? `${cap} kg to target` : 'Cannot reach target'}
                                </span>
                                <span>${lv.costM}M</span>
                              </div>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  </div>
                )}

                {/* RADIO OPERATOR TAB */}
                {activeRole === 'radio' && (
                  <div className="xp-designer-sections">
                    <div className="xp-subblock">
                      <h3>1. Target Destination / Orbit</h3>
                      <div className="xp-part-grid xp-part-grid--compact">
                        {DESTINATIONS.map((dest) => (
                          <button
                            key={dest.id}
                            type="button"
                            className={`xp-part-card ${config.destinationId === dest.id ? 'xp-part-card--selected' : ''}`}
                            onClick={() => {
                              playSound('menu-navigate');
                              setConfig((p) => ({ ...p, destinationId: dest.id }));
                            }}
                          >
                            <div className="xp-part-card__top">
                              <strong>{dest.name}</strong>
                              {dest.id === activeObjective.targetOrbit && (
                                <span className="xp-req-badge">TARGET</span>
                              )}
                            </div>
                            <p>{dest.description}</p>
                            <div className="xp-part-specs">
                              <span>{dest.distanceLabel}</span>
                              <span>Sun {Math.round(dest.sunlightFactor * 100)}%</span>
                              <span>Delay {dest.signalDelaySec}s</span>
                            </div>
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="xp-subblock">
                      <h3>2. Antenna &amp; Frequency Band</h3>
                      <div className="xp-part-grid xp-part-grid--compact">
                        {ANTENNAS.map((ant) => (
                          <button
                            key={ant.id}
                            type="button"
                            className={`xp-part-card ${config.antennaId === ant.id ? 'xp-part-card--selected' : ''}`}
                            onClick={() => {
                              playSound('menu-navigate');
                              setConfig((p) => ({ ...p, antennaId: ant.id }));
                            }}
                          >
                            <strong>{ant.name}</strong>
                            <p>{ant.description}</p>
                            <div className="xp-part-specs">
                              <span>Range: {ant.maxRangeTier}</span>
                              <span>{ant.massKg} kg</span>
                              <span>${ant.costM}M</span>
                            </div>
                          </button>
                        ))}
                      </div>
                      <div className="xp-band-row">
                        {FREQUENCY_BANDS.map((band) => (
                          <button
                            key={band.id}
                            type="button"
                            className={`xp-chip ${config.bandId === band.id ? 'xp-chip--selected' : ''}`}
                            onClick={() => {
                              playSound('menu-navigate');
                              setConfig((p) => ({ ...p, bandId: band.id }));
                            }}
                          >
                            <strong>{band.name}</strong>
                            <small>{band.description}</small>
                          </button>
                        ))}
                      </div>
                    </div>

                    <GroundStationMap
                      selectedIds={config.stationIds}
                      destinationId={config.destinationId}
                      coveragePct={telemetry.coveragePct}
                      onToggleStation={toggleStation}
                    />
                  </div>
                )}

                {/* PLANNER SUMMARY TAB */}
                {activeRole === 'planner' && (
                  <div className="xp-planner-summary">
                    <p>
                      Current spend is <strong>${telemetry.totalCostM}M</strong> against a mission
                      budget of <strong>${config.budgetM}M</strong> (Build duration:{' '}
                      <strong>{telemetry.buildMonths} months</strong>).
                    </p>
                    <button
                      type="button"
                      className="xp-btn-outline"
                      onClick={() => setPhase('budget')}
                    >
                      Adjust Budget or Schedule
                    </button>
                  </div>
                )}
              </section>
            )}

            {/* PHASE 4: GO / NO-GO POLL */}
            {phase === 'gonogo' && (
              <section className="xp-panel xp-gonogo">
                <div className="xp-panel__header">
                  <div>
                    <span className="xp-eyebrow">PHASE 4 · FLIGHT DIRECTOR POLL</span>
                    <h2>Go / No-Go For Launch</h2>
                  </div>
                  <button
                    type="button"
                    className="xp-btn-ghost"
                    onClick={() => setPhase('design')}
                  >
                    ← Return to Design
                  </button>
                </div>

                <p className="xp-gonogo__prompt">
                  “Flight controllers, give me a Go or No-Go for launch. A single No-Go sends us back
                  to design. Mission Control will not tell you whether the design works.”
                </p>

                <div className="xp-poll-grid">
                  {ROLES.map((role) => {
                    const status = votes[role.id];
                    return (
                      <div key={role.id} className={`xp-poll-card xp-poll-card--${status}`}>
                        <div className="xp-poll-card__head">
                          <span className="xp-role-dot" style={{ backgroundColor: role.color }} />
                          <strong>{role.label}</strong>
                          <span className="xp-poll-status">{status.toUpperCase()}</span>
                        </div>
                        <div className="xp-poll-card__btns">
                          <button
                            type="button"
                            className={`xp-btn-go ${status === 'go' ? 'xp-btn-go--active' : ''}`}
                            onClick={() => handleVote(role.id, 'go')}
                          >
                            GO
                          </button>
                          <button
                            type="button"
                            className="xp-btn-nogo"
                            onClick={() => handleVote(role.id, 'nogo')}
                          >
                            NO-GO
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>

                <div className="xp-launch-pad-cta">
                  <button
                    type="button"
                    className={`xp-hold-launch ${allGo ? 'xp-hold-launch--armed' : ''}`}
                    disabled={!allGo}
                    onMouseDown={startHoldLaunch}
                    onMouseUp={cancelHoldLaunch}
                    onMouseLeave={cancelHoldLaunch}
                    onTouchStart={startHoldLaunch}
                    onTouchEnd={cancelHoldLaunch}
                    onKeyDown={(e) => {
                      if ((e.key === 'Enter' || e.key === ' ') && allGo) {
                        triggerLiftoff();
                      }
                    }}
                  >
                    <span
                      className="xp-hold-launch__fill"
                      style={{ width: `${holdPct}%` }}
                    />
                    <span className="xp-hold-launch__text">
                      {allGo
                        ? holdPct > 0
                          ? `IGNITION SEQUENCE... ${holdPct}%`
                          : 'HOLD TO LAUNCH'
                        : 'AWAITING ALL 4 GO VOTES'}
                    </span>
                  </button>
                  {allGo && (
                    <small className="xp-hint">
                      Press and hold the red launch bar (or press Enter) to ignite engines.
                    </small>
                  )}
                </div>
              </section>
            )}

            {/* PHASE 5: LAUNCH, CRUISE & DELAYED RADIO CONSOLE */}
            {phase === 'flight' && outcome && (
              <section className="xp-panel xp-flight">
                <div className="xp-panel__header">
                  <div>
                    <span className="xp-eyebrow">
                      PHASE 5 · {flightStage === 'ascent' ? 'ROCKET ASCENT' : flightStage === 'cruise' ? 'INTERPLANETARY CRUISE' : 'ORBITAL RADIO CONSOLE'}
                    </span>
                    <h2>{activeObjective.title}</h2>
                  </div>
                  {flightStage === 'ascent' && !flightFailedBanner && (
                    <button
                      type="button"
                      className="xp-btn-ghost"
                      onClick={() => {
                        setCountdown(0);
                        setFlightProgress(1);
                      }}
                    >
                      Skip Ascent
                    </button>
                  )}
                </div>

                {/* Live Flight Telemetry Strip */}
                <div className="xp-flight-stats">
                  <div>
                    <small>STATUS</small>
                    <strong>
                      {flightFailedBanner
                        ? flightFailedBanner.code
                        : flightStage === 'ascent'
                          ? countdown > 0
                            ? `T-00:0${countdown}`
                            : 'ASCENDING'
                          : flightStage === 'cruise'
                            ? 'IN TRANSIT'
                            : 'ON STATION'}
                    </strong>
                  </div>
                  <div>
                    <small>FROM EARTH</small>
                    <strong>
                      {flightStage === 'ascent'
                        ? `${Math.round(flightProgress * 120)} km`
                        : activeDestination.distanceLabel}
                    </strong>
                  </div>
                  <div>
                    <small>SIGNAL DELAY</small>
                    <strong>{activeDestination.signalDelaySec}s</strong>
                  </div>
                  <div>
                    <small>SUNLIGHT</small>
                    <strong>{Math.round(activeDestination.sunlightFactor * 100)}%</strong>
                  </div>
                  <div>
                    <small>SIGNAL</small>
                    <strong className={flightFailedBanner ? 'xp-text-red' : 'xp-text-green'}>
                      {flightFailedBanner ? '▁ 1/5 LOST' : '▁▃▅▆█ 5/5'}
                    </strong>
                  </div>
                </div>

                {/* Dramatic Failure Overlay Banner */}
                {flightFailedBanner && (
                  <div className="xp-failure-banner" role="alert">
                    <span className="xp-alert-badge">END OF FLIGHT · {flightFailedBanner.code}</span>
                    <h3>{flightFailedBanner.headline}</h3>
                    <p>{flightFailedBanner.subline}</p>
                    <button
                      type="button"
                      className="xp-btn-danger"
                      onClick={openDebrief}
                    >
                      OPEN THE DEBRIEF →
                    </button>
                  </div>
                )}

                {/* Ascent Event Log */}
                {flightStage === 'ascent' && !flightFailedBanner && (
                  <div className="xp-ascent-box">
                    <div className="xp-progress-track">
                      <div
                        className="xp-progress-fill"
                        style={{ width: `${Math.round(flightProgress * 100)}%` }}
                      />
                    </div>
                    <ul className="xp-ascent-log">
                      {ascentLog.map((line, i) => (
                        <li key={i}>{line}</li>
                      ))}
                    </ul>
                    {flightProgress >= 1 && (
                      <button
                        type="button"
                        className="xp-btn-primary"
                        onClick={enterCruise}
                      >
                        Contact the Spacecraft &amp; Begin Cruise →
                      </button>
                    )}
                  </div>
                )}

                {/* Cruise Indicator */}
                {flightStage === 'cruise' && !flightFailedBanner && (
                  <div className="xp-ascent-box">
                    <p>
                      Coasting on transfer trajectory toward <strong>{activeDestination.name}</strong>...
                    </p>
                    <div className="xp-progress-track">
                      <div
                        className="xp-progress-fill"
                        style={{ width: `${Math.round(flightProgress * 100)}%` }}
                      />
                    </div>
                  </div>
                )}

                {/* Delayed Two-Way Radio Console */}
                {flightStage === 'ops' && !flightFailedBanner && (
                  <div className="xp-radio-console">
                    <div className="xp-radio-feed">
                      {radioMessages.map((msg) => (
                        <div
                          key={msg.id}
                          className={`xp-radio-bubble xp-radio-bubble--${msg.sender}`}
                        >
                          <small>
                            {msg.sender === 'control'
                              ? 'MISSION CONTROL'
                              : msg.sender === 'spacecraft'
                                ? 'SPACECRAFT TELEMETRY'
                                : 'ALERT'}
                          </small>
                          <p>{msg.text}</p>
                        </div>
                      ))}
                    </div>

                    <div className="xp-radio-actions">
                      {opsStep < OPS_COMMANDS.length ? (
                        <button
                          type="button"
                          className="xp-btn-primary"
                          disabled={awaitingReply}
                          onClick={handleSendRadioCommand}
                        >
                          {awaitingReply
                            ? 'WAITING FOR A REPLY...'
                            : `Send Command (${opsStep + 1}/4): ${OPS_COMMANDS[opsStep].cmd}`}
                        </button>
                      ) : (
                        <button
                          type="button"
                          className="xp-btn-success"
                          onClick={openDebrief}
                        >
                          Complete Mission &amp; Open Engineering Debrief →
                        </button>
                      )}
                    </div>
                  </div>
                )}
              </section>
            )}

            {/* PHASE 6: DEBRIEF & CAMPAIGN SUMMARY */}
            {phase === 'debrief' && outcome && (
              <section className="xp-panel xp-debrief">
                <div
                  className={`xp-debrief-hero ${outcome.success ? 'xp-debrief-hero--win' : 'xp-debrief-hero--fail'}`}
                >
                  <div>
                    <span className="xp-eyebrow">
                      {outcome.success ? 'MISSION SUCCESS' : 'MISSION ANOMALY / FAILURE'}
                    </span>
                    <h2>
                      {activeObjective.title} — {outcome.sciencePct}% Science Objective Score
                    </h2>
                    <p>{outcome.directorNote}</p>
                  </div>
                  <div className="xp-debrief-money">
                    <div>
                      <small>MISSION COST</small>
                      <strong>-${outcome.missionCostM}M</strong>
                    </div>
                    <div>
                      <small>SCIENCE GRANT</small>
                      <strong className="xp-text-green">+${outcome.grantEarnedM}M</strong>
                    </div>
                    <div>
                      <small>NET FUNDS</small>
                      <strong className={outcome.netFundsM >= 0 ? 'xp-text-green' : 'xp-text-red'}>
                        {outcome.netFundsM >= 0 ? '+' : ''}${outcome.netFundsM}M
                      </strong>
                    </div>
                  </div>
                </div>

                {outcome.caughtByCarefulSchedule && (
                  <div className="xp-careful-note">
                    🛡️ <strong>Careful Schedule Lifesaver:</strong> Pre-launch thermal-vac testing
                    caught and fixed <em>{outcome.caughtByCarefulSchedule}</em> before liftoff!
                  </div>
                )}

                {/* Fault Diagnostic Cards */}
                {outcome.faults.length > 0 && (
                  <div className="xp-faults">
                    <h3>Engineering Fault Diagnostics</h3>
                    {outcome.faults.map((fault) => (
                      <article
                        key={fault.id}
                        className={`xp-fault-card xp-fault-card--${fault.severity}`}
                      >
                        <div className="xp-fault-card__top">
                          <span className="xp-fault-sev">{fault.severity.toUpperCase()}</span>
                          <strong>{fault.title}</strong>
                          <span className="xp-fault-role">
                            Whose call: {ROLES.find((r) => r.id === fault.whoseCall)?.label}
                          </span>
                        </div>
                        <p>
                          <strong>What happened:</strong> {fault.whatHappened}
                        </p>
                        <p>
                          <strong>Why:</strong> {fault.why}
                        </p>
                        <p>
                          <strong>Next time:</strong> {fault.nextTime}
                        </p>
                        <a href={fault.nasaUrl} target="_blank" rel="noreferrer">
                          🔗 {fault.nasaLabel} ↗
                        </a>
                      </article>
                    ))}
                  </div>
                )}

                {/* Role Efficiency Bars */}
                <div className="xp-efficiency-grid">
                  {ROLES.map((role) => (
                    <div key={role.id} className="xp-eff-card">
                      <div className="xp-eff-card__top">
                        <span style={{ color: role.color }}>{role.label}</span>
                        <strong>{outcome.roleEfficiency[role.id]}%</strong>
                      </div>
                      <div className="xp-progress-track">
                        <div
                          className="xp-progress-fill"
                          style={{
                            width: `${outcome.roleEfficiency[role.id]}%`,
                            backgroundColor: role.color,
                          }}
                        />
                      </div>
                    </div>
                  ))}
                </div>

                {/* Patches & Awards */}
                {(outcome.awards.length > 0 || patches.length > 0) && (
                  <div className="xp-trophies">
                    {outcome.awards.map((award) => (
                      <span key={award} className="xp-award-pill">
                        🏆 {award}
                      </span>
                    ))}
                    {patches.map((p) => (
                      <span key={p.code} className="xp-patch-pill">
                        🛰️ {p.code} · {p.label}
                      </span>
                    ))}
                  </div>
                )}

                <div className="xp-debrief-actions">
                  <button
                    type="button"
                    className="xp-btn-primary"
                    onClick={handleFlyAgainWithFixes}
                  >
                    🔧 Fly Again With Fixes
                  </button>
                  <button
                    type="button"
                    className="xp-btn-outline"
                    onClick={handleNextMission}
                  >
                    🚀 Next Mission Objective
                  </button>
                  <button
                    type="button"
                    className="xp-btn-ghost"
                    onClick={onReturnToLibrary}
                  >
                    Return to Aster Base Library
                  </button>
                </div>
              </section>
            )}
          </main>

          {/* Right Live 3D Viewport & Telemetry Gauges */}
          <aside className="xp-right">
            <SpacecraftViewport3D
              config={config}
              mode={phase === 'flight' ? flightStage : 'design'}
              flightProgress={flightProgress}
              signalLost={Boolean(flightFailedBanner)}
              expanded={viewportExpanded}
              onToggleExpand={() => setViewportExpanded((v) => !v)}
            />
            <TelemetryGauges
              telemetry={telemetry}
              showHints={difficulty.showFeasibilityHints}
            />
            <div className="xp-quick-specs">
              <div>
                <small>TARGET</small>
                <strong>{activeDestination.name}</strong>
              </div>
              <div>
                <small>POINTING</small>
                <strong>
                  L{telemetry.pointingProvided} / req L{telemetry.pointingRequired}
                </strong>
              </div>
              <div>
                <small>COVERAGE</small>
                <strong>{telemetry.coveragePct}%</strong>
              </div>
              <div>
                <small>BUILD TIME</small>
                <strong>{telemetry.buildMonths} mo</strong>
              </div>
            </div>

            {/* AI Spacecraft Co-Engineer & Constraint-Satisfaction Optimizer */}
            {(() => {
              const aiReview = analyzeAndOptimizeSpacecraft(
                config,
                difficultyId,
                fundsM,
                aiEngineerLang,
              );
              return (
                <section
                  className="xp-ai-engineer"
                  dir={aiEngineerLang === 'ar' ? 'rtl' : 'ltr'}
                  aria-label="Xploration AI Co-Engineer"
                >
                  <div className="xp-ai-engineer__top">
                    <div>
                      <small>
                        {aiEngineerLang === 'ar'
                          ? 'مهندس المركبات الذكي · AI CO-ENGINEER'
                          : 'AI CO-ENGINEER · LAUNCH PREDICTOR'}
                      </small>
                      <strong>
                        {aiEngineerLang === 'ar'
                          ? `جاهزية الإطلاق: ${aiReview.launchReadinessPct}%`
                          : `Launch Readiness: ${aiReview.launchReadinessPct}%`}
                      </strong>
                    </div>
                    <button
                      type="button"
                      className="ai-mini-pill-btn"
                      onClick={() =>
                        setAiEngineerLang((l) => (l === 'en' ? 'ar' : 'en'))
                      }
                    >
                      {aiEngineerLang === 'en' ? 'عربي' : 'EN'}
                    </button>
                  </div>

                  <div className="xp-ai-subsystems">
                    {aiReview.subsystems.map((sub) => (
                      <div key={sub.id} className="xp-ai-subrow">
                        <span>{sub.label}</span>
                        <div className="xp-ai-bar">
                          <div
                            className={`xp-ai-bar__fill xp-ai-bar__fill--${sub.status}`}
                            style={{ width: `${sub.pct}%` }}
                          />
                        </div>
                        <strong>{sub.pct}%</strong>
                      </div>
                    ))}
                  </div>

                  {aiReview.recommendedChanges.length > 0 && (
                    <ul className="xp-ai-fixes">
                      {aiReview.recommendedChanges.slice(0, 3).map((rec, i) => (
                        <li key={i}>⚡ {rec}</li>
                      ))}
                    </ul>
                  )}

                  {aiReview.canAutoFix &&
                    (phase === 'design' || phase === 'budget' || phase === 'gonogo') && (
                      <button
                        type="button"
                        className="xp-ai-optimize-btn"
                        onClick={() => {
                          playSound('inspect-system');
                          setConfig(aiReview.optimizedConfig);
                          setActivity((prev) => [
                            {
                              id: `ai-opt-${Date.now()}`,
                              role: 'system',
                              text: `AstroBot AI Co-Engineer auto-optimized spacecraft blueprint ($${aiReview.optimizedCostM}M · 100% Launch Readiness).`,
                              time: nowStamp(),
                            },
                            ...prev,
                          ]);
                        }}
                      >
                        ⚡{' '}
                        {aiEngineerLang === 'ar'
                          ? `تحسين المركبة تلقائياً ($${aiReview.optimizedCostM}M)`
                          : `Auto-Optimize Blueprint ($${aiReview.optimizedCostM}M)`}
                      </button>
                    )}

                  {!aiReview.canAutoFix && aiReview.launchReadinessPct === 100 && (
                    <div className="xp-ai-ready-badge">
                      ✅{' '}
                      {aiEngineerLang === 'ar'
                        ? 'المركبة مطابقة 100% لفيزياء ناسا وجاهزة للإطلاق!'
                        : '100% NASA Physics Verified — Cleared for Launch!'}
                    </div>
                  )}
                </section>
              );
            })()}
          </aside>
        </div>
      )}

      {/* In-Game Engineering Handbook Modal */}
      {handbookOpen && (
        <div className="xp-modal-backdrop" role="dialog" aria-modal="true" aria-label="Mission Control Handbook">
          <div className="xp-modal">
            <div className="xp-modal__header">
              <h3>📖 Mission Control Engineering Handbook</h3>
              <button
                type="button"
                className="xp-btn-ghost"
                onClick={() => setHandbookOpen(false)}
              >
                ✕ Close
              </button>
            </div>
            <div className="xp-design-tabs">
              {HANDBOOK_SECTIONS.map((sec) => (
                <button
                  key={sec.id}
                  type="button"
                  className={`xp-tab ${handbookTab === sec.id ? 'xp-tab--active' : ''}`}
                  onClick={() => setHandbookTab(sec.id)}
                >
                  {sec.title}
                </button>
              ))}
            </div>
            <div className="xp-modal__body">
              {HANDBOOK_SECTIONS.find((s) => s.id === handbookTab)?.items.map((item) => (
                <div key={item.heading} className="xp-handbook-item">
                  <h4>{item.heading}</h4>
                  <p>{item.body}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
      {/* AstroBot AI 2.0 Spacecraft Copilot */}
      <AstroChatbot
        isOpen={astroOpen}
        onClose={() => setAstroOpen(false)}
        mode="xploration"
        currentMissionContext={`Xploration: ${activeObjective.title} (${activeDestination.name})`}
        spacecraftSummary={spacecraftSummary}
      />
    </div>
  );
}
