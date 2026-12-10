import { afterEach, describe, expect, it, vi } from 'vitest';
import { MISSION_LEVELS } from '../data/levels';
import { XPLORATION_MISSION_ID } from '../data/xplorationMission';
import { HOTSPOT_BY_ID, STATUS_VISUALS } from '../scene/sceneConfig';
import { SCIENCE_FACTS } from '../science/scienceFacts';
import { ALL_RESOURCE_KEYS } from './resourceEngine';
import { isLevelUnlocked } from './progression';
import { PASSING_MISSION_SCORE } from './briefBuilder';
import {
  INSTRUMENTS,
  OBJECTIVES,
  createDefaultConfig,
  type SpacecraftConfig,
} from '../xploration/catalog';
import { evaluateMission } from '../xploration/simulation';

class MemoryStorage implements Storage {
  private values = new Map<string, string>();
  get length(): number { return this.values.size; }
  clear(): void { this.values.clear(); }
  getItem(key: string): string | null { return this.values.get(key) ?? null; }
  key(index: number): string | null { return [...this.values.keys()][index] ?? null; }
  removeItem(key: string): void { this.values.delete(key); }
  setItem(key: string, value: string): void { this.values.set(key, value); }
}

afterEach(() => {
  vi.restoreAllMocks();
  Reflect.deleteProperty(globalThis, 'localStorage');
});

describe('Full Mission Audit — Sequence, Data Integrity & Playthrough', () => {
  const campaignLevels = MISSION_LEVELS.filter((l) => l.id !== XPLORATION_MISSION_ID);

  it('matches the canonical 12-mission campaign IDs, order, titles, and difficulty tiers (synced with Feature Plan & README)', () => {
    const CANONICAL_CAMPAIGN = [
      { levelNumber: 1, id: 'level-1-first-day', title: 'First Day on Mars', difficulty: 'Beginner' },
      { levelNumber: 2, id: 'level-bio-dome-harvest', title: 'Greenhouse & Water Loop', difficulty: 'Beginner' },
      { levelNumber: 3, id: 'level-2-power-crisis', title: 'Power Crisis', difficulty: 'Intermediate' },
      { levelNumber: 4, id: 'level-5-silent-dust', title: 'The Silent Killer: Dust', difficulty: 'Intermediate' },
      { levelNumber: 5, id: 'level-6-invisible-storm', title: 'The Invisible Storm', difficulty: 'Intermediate' },
      { levelNumber: 6, id: 'level-7-hidden-ice', title: 'The Hidden Ice', difficulty: 'Intermediate' },
      { levelNumber: 7, id: 'level-3-oxygen-emergency', title: 'Oxygen Emergency', difficulty: 'Intermediate–Advanced' },
      { levelNumber: 8, id: 'level-8-unstable-visitor', title: 'The Unstable Visitor', difficulty: 'Advanced' },
      { levelNumber: 9, id: 'level-canyon-rover-rescue', title: 'Canyon Rover Rescue', difficulty: 'Advanced' },
      { levelNumber: 10, id: 'level-9-lost-communication', title: 'Lost in Communication', difficulty: 'Advanced' },
      { levelNumber: 11, id: 'level-10-invisible-traffic', title: 'The Invisible Traffic', difficulty: 'Capstone' },
      { levelNumber: 12, id: 'level-4-survival-challenge', title: 'Mars Survival Challenge', difficulty: 'Capstone' },
    ];

    expect(
      campaignLevels.map((l) => ({
        levelNumber: l.levelNumber,
        id: l.id,
        title: l.title,
        difficulty: l.difficulty,
      })),
    ).toEqual(CANONICAL_CAMPAIGN);
  });

  it('has strictly consecutive campaign levels 1..12 ordered by difficulty progression with unique IDs and valid metadata', () => {
    expect(campaignLevels).toHaveLength(12);
    expect(campaignLevels.map((l) => l.levelNumber)).toEqual([
      1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12,
    ]);

    const difficultyRank: Record<string, number> = {
      Beginner: 1,
      Intermediate: 2,
      'Intermediate–Advanced': 3,
      Advanced: 4,
      Capstone: 5,
    };

    for (let i = 1; i < campaignLevels.length; i += 1) {
      const prevRank = difficultyRank[campaignLevels[i - 1].difficulty];
      const currRank = difficultyRank[campaignLevels[i].difficulty];
      expect(prevRank, `Unknown difficulty: ${campaignLevels[i - 1].difficulty}`).toBeDefined();
      expect(currRank, `Unknown difficulty: ${campaignLevels[i].difficulty}`).toBeDefined();
      expect(
        currRank,
        `Mission ${campaignLevels[i].levelNumber} (${campaignLevels[i].title}, ${campaignLevels[i].difficulty}) is easier than previous mission ${campaignLevels[i - 1].title} (${campaignLevels[i - 1].difficulty})`,
      ).toBeGreaterThanOrEqual(prevRank);
    }

    const levelIds = new Set<string>();
    const eventIds = new Set<string>();
    const choiceIds = new Set<string>();

    for (const level of MISSION_LEVELS) {
      expect(levelIds.has(level.id), `Duplicate level id: ${level.id}`).toBe(false);
      levelIds.add(level.id);

      expect(level.title.trim().length).toBeGreaterThan(0);
      expect(level.events.length).toBeGreaterThanOrEqual(3);
      expect(STATUS_VISUALS[level.initialSceneStatus]).toBeDefined();

      for (const key of ALL_RESOURCE_KEYS) {
        const val = level.initialResources[key];
        expect(Number.isFinite(val), `Invalid initial ${key} in ${level.id}`).toBe(true);
        expect(val).toBeGreaterThan(0);
        expect(val).toBeLessThanOrEqual(100);
      }

      for (const factId of level.briefScienceFactIds) {
        expect(SCIENCE_FACTS[factId], `Missing brief fact ${factId} in ${level.id}`).toBeDefined();
        expect(SCIENCE_FACTS[factId].url.startsWith('https://')).toBe(true);
      }

      for (const event of level.events) {
        expect(eventIds.has(event.id), `Duplicate event id: ${event.id}`).toBe(false);
        eventIds.add(event.id);

        expect(event.highlightModule, `Missing highlightModule in ${event.id}`).toBeDefined();
        if (event.highlightModule) {
          expect(HOTSPOT_BY_ID[event.highlightModule], `Invalid hotspot ${event.highlightModule} in ${event.id}`).toBeDefined();
        }
        expect(STATUS_VISUALS[event.sceneStatus], `Invalid sceneStatus ${event.sceneStatus} in ${event.id}`).toBeDefined();
        expect(event.choices.length).toBeGreaterThanOrEqual(2);

        for (const choice of event.choices) {
          expect(choiceIds.has(choice.id), `Duplicate choice id: ${choice.id}`).toBe(false);
          choiceIds.add(choice.id);

          expect(choice.label.trim().length).toBeGreaterThan(0);
          expect(choice.consequence.trim().length).toBeGreaterThan(0);
          expect(choice.scienceFactIds.length).toBeGreaterThan(0);

          for (const factId of choice.scienceFactIds) {
            expect(SCIENCE_FACTS[factId], `Missing choice fact ${factId} in ${choice.id}`).toBeDefined();
          }

          for (const delta of Object.values(choice.effects)) {
            if (delta !== undefined) {
              expect(Number.isFinite(delta)).toBe(true);
            }
          }
        }
      }
    }
  });

  it('plays through all 12 campaign missions sequentially 1 -> 12 with clean unlocks and zero crashes', async () => {
    Object.defineProperty(globalThis, 'localStorage', {
      configurable: true,
      value: new MemoryStorage(),
    });
    vi.resetModules();
    const { useGameStore } = await import('./useGameStore');
    await useGameStore.persist.rehydrate();

    for (let i = 0; i < campaignLevels.length; i += 1) {
      const level = campaignLevels[i];
      const nextLevel = campaignLevels[i + 1];

      // Current mission must be unlocked; next mission must still be locked
      expect(isLevelUnlocked(level.id, useGameStore.getState().completedLevelIds)).toBe(true);
      if (nextLevel) {
        expect(isLevelUnlocked(nextLevel.id, useGameStore.getState().completedLevelIds)).toBe(false);
      }

      useGameStore.getState().selectLevel(level.id);
      expect(useGameStore.getState().selectedLevelId).toBe(level.id);

      for (const event of level.events) {
        const optimal = event.choices.find((c) => c.isOptimalHint) ?? event.choices[0];
        useGameStore.getState().chooseOption(optimal.id);
        expect(
          useGameStore.getState().isStabilizationTriggered,
          `Unexpected stabilization on optimal path at ${level.id} -> ${event.id}`,
        ).toBe(false);
        useGameStore.getState().continueMission();
      }

      const finalState = useGameStore.getState();
      expect(finalState.isMissionComplete, `${level.id} did not complete`).toBe(true);
      expect(finalState.missionBrief, `${level.id} missing brief`).not.toBeNull();
      expect(
        finalState.missionBrief!.planningScore,
        `${level.id} optimal path scored ${finalState.missionBrief!.planningScore}, below ${PASSING_MISSION_SCORE}`,
      ).toBeGreaterThanOrEqual(PASSING_MISSION_SCORE);
      expect(finalState.completedLevelIds).toContain(level.id);

      // Next mission must now be unlocked!
      if (nextLevel) {
        expect(isLevelUnlocked(nextLevel.id, finalState.completedLevelIds)).toBe(true);
      }
    }

    expect(useGameStore.getState().completedLevelIds).toHaveLength(12);
  });

  it('requires planningScore >= 700 to complete a mission and unlock the next one', async () => {
    Object.defineProperty(globalThis, 'localStorage', {
      configurable: true,
      value: new MemoryStorage(),
    });
    vi.resetModules();
    const { useGameStore } = await import('./useGameStore');
    await useGameStore.persist.rehydrate();

    const level1 = campaignLevels[0];
    const level2 = campaignLevels[1];
    useGameStore.getState().selectLevel(level1.id);

    // Pick suboptimal (non-optimal) choices and lower resources slightly without exhausting any system
    level1.events.forEach((event, idx) => {
      if (idx === level1.events.length - 1) {
        // Ensure final resource average stays moderate (~45 avg -> ~360 score, well below 700, zero exhausted)
        useGameStore.setState({
          resources: {
            oxygen: 45,
            water: 45,
            food: 45,
            energy: 45,
            radiationProtection: 45,
            temperature: 45,
          },
        });
      }
      const suboptimal = event.choices.find((c) => !c.isOptimalHint) ?? event.choices[0];
      useGameStore.getState().chooseOption(suboptimal.id);
      useGameStore.getState().continueMission();
    });

    const failedRun = useGameStore.getState();
    expect(failedRun.isMissionComplete).toBe(true);
    expect(failedRun.isStabilizationTriggered).toBe(false);
    expect(failedRun.missionBrief).not.toBeNull();
    expect(failedRun.missionBrief!.planningScore).toBeLessThan(PASSING_MISSION_SCORE);
    expect(failedRun.missionBrief!.status).toBe('Support Needed');
    expect(failedRun.completedLevelIds).not.toContain(level1.id);
    expect(isLevelUnlocked(level2.id, failedRun.completedLevelIds)).toBe(false);

    // Replaying and scoring >= 700 unlocks Mission 02
    useGameStore.getState().restartLevel();
    for (const event of level1.events) {
      const optimal = event.choices.find((c) => c.isOptimalHint) ?? event.choices[0];
      useGameStore.getState().chooseOption(optimal.id);
      useGameStore.getState().continueMission();
    }

    const passedRun = useGameStore.getState();
    expect(passedRun.isMissionComplete).toBe(true);
    expect(passedRun.missionBrief!.planningScore).toBeGreaterThanOrEqual(PASSING_MISSION_SCORE);
    expect(passedRun.completedLevelIds).toContain(level1.id);
    expect(isLevelUnlocked(level2.id, passedRun.completedLevelIds)).toBe(true);
  });

  it('verifies all 6 Xploration Mission Control objectives are winnable at 100% science within recommended budget', () => {
    const winningConfigs: Record<string, SpacecraftConfig> = {
      'obj-mars-relay': {
        ...createDefaultConfig('obj-mars-relay'),
        instrumentIds: ['inst-uhf-relay'],
        busId: 'bus-explorer',
        powerId: 'pow-deep-solar',
        avionicsId: 'av-radhard',
        attitudeId: 'att-wheels',
        propulsionId: 'prop-biprop',
        launcherId: 'lv-atlas',
        destinationId: 'mars-orbit',
        antennaId: 'ant-hga-1m',
        bandId: 'x-band',
        stationIds: ['gs-goldstone', 'gs-madrid', 'gs-canberra'],
      },
      'obj-wildfire-watch': {
        ...createDefaultConfig('obj-wildfire-watch'),
        instrumentIds: ['inst-thermal-ir'],
        busId: 'bus-micro',
        powerId: 'pow-compact-solar',
        avionicsId: 'av-standard',
        attitudeId: 'att-wheels',
        propulsionId: 'prop-coldgas',
        launcherId: 'lv-electron',
        destinationId: 'polar',
        antennaId: 'ant-patch',
        bandId: 's-band',
        stationIds: ['gs-svalbard', 'gs-fairbanks'],
      },
      'obj-mars-ice': {
        ...createDefaultConfig('obj-mars-ice'),
        instrumentIds: ['inst-subsurface-radar'],
        busId: 'bus-explorer',
        powerId: 'pow-deep-solar',
        avionicsId: 'av-radhard',
        attitudeId: 'att-wheels',
        propulsionId: 'prop-biprop',
        launcherId: 'lv-atlas',
        destinationId: 'mars-orbit',
        antennaId: 'ant-hga-1m',
        bandId: 'x-band',
        stationIds: ['gs-goldstone', 'gs-madrid', 'gs-canberra'],
      },
      'obj-lunar-ice': {
        ...createDefaultConfig('obj-lunar-ice'),
        instrumentIds: ['inst-neutron'],
        busId: 'bus-micro',
        powerId: 'pow-compact-solar',
        avionicsId: 'av-radhard',
        attitudeId: 'att-wheels',
        propulsionId: 'prop-biprop',
        launcherId: 'lv-falcon',
        destinationId: 'lunar',
        antennaId: 'ant-hga-1m',
        bandId: 'x-band',
        stationIds: ['gs-goldstone', 'gs-madrid'],
      },
      'obj-ir-telescope': {
        ...createDefaultConfig('obj-ir-telescope'),
        instrumentIds: ['inst-ir-telescope'],
        busId: 'bus-explorer',
        powerId: 'pow-high-solar',
        avionicsId: 'av-radhard',
        attitudeId: 'att-startracker',
        propulsionId: 'prop-coldgas',
        launcherId: 'lv-atlas',
        destinationId: 'geo',
        antennaId: 'ant-hga-1m',
        bandId: 'x-band',
        stationIds: ['gs-wallops', 'gs-santiago', 'gs-svalbard'],
      },
      'obj-mars-lander': {
        ...createDefaultConfig('obj-mars-lander'),
        instrumentIds: ['inst-lidar'],
        busId: 'bus-explorer',
        powerId: 'pow-mmrtg',
        avionicsId: 'av-radhard',
        attitudeId: 'att-spin',
        propulsionId: 'prop-mars-edl',
        launcherId: 'lv-atlas',
        destinationId: 'mars-surface',
        antennaId: 'ant-hga-1m',
        bandId: 'x-band',
        stationIds: ['gs-goldstone', 'gs-madrid', 'gs-canberra'],
      },
    };

    for (const obj of OBJECTIVES) {
      // Every required tag matches a real instrument
      for (const tag of obj.requiredTags) {
        expect(
          INSTRUMENTS.some((inst) => inst.tags.includes(tag)),
          `No instrument matches required tag ${tag} for ${obj.id}`,
        ).toBe(true);
      }

      const cfg = winningConfigs[obj.id];
      expect(cfg, `Missing winning config test case for ${obj.id}`).toBeDefined();

      // Must be winnable even on Space Expert ($1,300M strict physics)!
      const outcome = evaluateMission(cfg, 'expert', 1300);
      expect(
        outcome.faults,
        `Unexpected faults for ${obj.id}: ${outcome.faults.map((f) => f.title).join(', ')}`,
      ).toHaveLength(0);
      expect(outcome.success, `${obj.id} failed on Space Expert`).toBe(true);
      expect(outcome.sciencePct, `${obj.id} did not reach 100%`).toBe(100);
    }
  });
});
