import { describe, expect, it } from 'vitest';
import { createDefaultConfig } from './catalog';
import { analyzeAndOptimizeSpacecraft } from '../science/aiCommandEngine';
import { computeTelemetry, evaluateMission } from './simulation';

describe('Xploration Mission Control simulation', () => {
  it('succeeds on a properly engineered Mars Relay mission', () => {
    const config = {
      ...createDefaultConfig('obj-mars-relay'),
      powerId: 'pow-deep-solar',
      stationIds: ['gs-goldstone', 'gs-madrid', 'gs-canberra'],
    };

    const outcome = evaluateMission(config, 'fan', 2000);
    expect(outcome.success).toBe(true);
    expect(outcome.sciencePct).toBe(100);
    expect(outcome.faults).toHaveLength(0);
    expect(outcome.patchUnlocked?.code).toBe('MR-01');
  });

  it('reports achieved downlink separately from generated data and the mission threshold', () => {
    const initialConfig = createDefaultConfig('obj-wildfire-watch');
    const review = analyzeAndOptimizeSpacecraft(initialConfig, 'fan', 2000);
    const outcome = evaluateMission(review.optimizedConfig, 'fan', 2000);

    expect(outcome.success).toBe(true);
    expect(outcome.telemetry.dataGeneratedGb).toBe(16);
    expect(outcome.telemetry.downlinkCapacityGb).toBe(13);
    expect(outcome.telemetry.requiredDataDownlinkGb).toBe(12);
    expect(outcome.telemetry.dataDownlinkedGb).toBe(13);
    expect(outcome.telemetry.dataOk).toBe(true);
    expect(outcome.directorNote).toContain('13 of 16 Gb/day generated was archived');
    expect(outcome.directorNote).not.toContain('full science downlink received');
  });

  it('triggers NOBODY WAS LISTENING when Mars uses UHF/Omni/0% DSN coverage', () => {
    const config = {
      ...createDefaultConfig('obj-mars-relay'),
      powerId: 'pow-deep-solar',
      antennaId: 'ant-omni',
      bandId: 'uhf' as const,
      stationIds: [],
    };

    const outcome = evaluateMission(config, 'fan', 2000);
    expect(outcome.success).toBe(false);
    expect(outcome.failureBanner?.headline).toBe('NOBODY WAS LISTENING');
    expect(outcome.faults.some((f) => f.id === 'fault-comms' && f.whoseCall === 'radio')).toBe(
      true,
    );
  });

  it('triggers Rapid Unscheduled Disassembly when landing on Mars without EDL kit', () => {
    const config = {
      ...createDefaultConfig('obj-mars-lander'),
      instrumentIds: ['inst-lidar'],
      powerId: 'pow-mmrtg',
      propulsionId: 'prop-biprop',
      launcherId: 'lv-heavy',
      stationIds: ['gs-goldstone', 'gs-madrid', 'gs-canberra'],
    };

    const outcome = evaluateMission(config, 'nerd', 1600);
    expect(outcome.success).toBe(false);
    expect(outcome.faults.some((f) => f.id === 'fault-no-edl')).toBe(true);
    expect(outcome.awards).toContain('Rapid Unscheduled Disassembly');
  });

  it('catches one non-fatal engineering flaw when Careful schedule is chosen', () => {
    const config = {
      ...createDefaultConfig('obj-mars-relay'),
      powerId: 'pow-deep-solar',
      scheduleId: 'careful' as const,
      budgetM: 200, // Deliberately below cost to create 1 minor budget inefficiency
      stationIds: ['gs-goldstone', 'gs-madrid', 'gs-canberra'],
    };

    const outcome = evaluateMission(config, 'fan', 2000);
    expect(outcome.caughtByCarefulSchedule).toBe('Mission Budget Overrun');
    expect(outcome.success).toBe(true);
    expect(outcome.awards).toContain('Thermal-Vac Lifesaver');
  });

  it('detects Mars 43% sunlight solar power deficit', () => {
    const config = {
      ...createDefaultConfig('obj-mars-relay'),
      powerId: 'pow-compact-solar',
    };
    const telemetry = computeTelemetry(config);
    expect(telemetry.powerGeneratedW).toBeLessThan(telemetry.powerUsedW);
    expect(telemetry.powerOk).toBe(false);

    const outcome = evaluateMission(config, 'fan', 2000);
    expect(outcome.success).toBe(false);
    expect(outcome.faults.some((f) => f.id === 'fault-power')).toBe(true);
  });
});
