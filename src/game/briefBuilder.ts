import type {
  ChoiceRecord,
  MissionBriefReport,
  MissionCompletionStatus,
  MissionLevel,
  ResourceComparisonRow,
  Resources,
} from './types';
import {
  ALL_RESOURCE_KEYS,
  RESOURCE_LABELS,
  getResourceHealth,
  getWarningResources,
  hasExhaustedResource,
} from './resourceEngine';
import { resolveScienceFacts } from '../science/scienceFacts';

export const PASSING_MISSION_SCORE = 700;

export function buildMissionBrief(
  level: MissionLevel,
  finalResources: Resources,
  choiceHistory: ChoiceRecord[]
): MissionBriefReport {
  const isStabilizationProtocol = hasExhaustedResource(finalResources);
  const warnings = getWarningResources(finalResources);

  const resourceComparisons: ResourceComparisonRow[] = ALL_RESOURCE_KEYS.map((key) => {
    const before = level.initialResources[key];
    const after = finalResources[key];
    return {
      key,
      label: RESOURCE_LABELS[key].label,
      before,
      after,
      delta: after - before,
      health: getResourceHealth(after),
    };
  });

  const collectedFactIds: string[] = [...level.briefScienceFactIds];
  for (const record of choiceHistory) {
    collectedFactIds.push(...record.scienceFactIds);
  }
  const scienceFacts = resolveScienceFacts(collectedFactIds).slice(0, 3);

  const avgResourceHealth =
    ALL_RESOURCE_KEYS.reduce((acc, k) => acc + finalResources[k], 0) / ALL_RESOURCE_KEYS.length;
  const optimalChoicesCount = choiceHistory.filter((c) =>
    level.events
      .find((e) => e.id === c.eventId)
      ?.choices.find((opt) => opt.id === c.choiceId)?.isOptimalHint
  ).length;

  const totalEvents = Math.max(1, level.events.length);
  const optimalRatio = optimalChoicesCount / totalEvents;

  const planningScore = Math.max(
    100,
    Math.min(1000, Math.round(avgResourceHealth * 7 + optimalRatio * 350))
  );

  let status: MissionCompletionStatus = 'Mission Reviewed';
  if (isStabilizationProtocol) {
    status = 'Crew Stabilized';
  } else if (warnings.length > 0 || planningScore < PASSING_MISSION_SCORE) {
    status = 'Support Needed';
  }

  const headlineMessage = isStabilizationProtocol
    ? 'Our support team helped secure the base. Let’s review how we could respond earlier.'
    : planningScore < PASSING_MISSION_SCORE
    ? `Score ${planningScore}/1000 — you need at least ${PASSING_MISSION_SCORE}/1000 to pass and unlock the next mission. Review your choices below and try again!`
    : warnings.length > 0
    ? `Mission complete! ${warnings.map((w) => RESOURCE_LABELS[w].label).join(', ')} dipped below 30 — review the trade-offs below to strengthen your next run.`
    : level.pipClosing;

  const tryNextTime = isStabilizationProtocol
    ? `Watch ${warnings.map((w) => RESOURCE_LABELS[w].label).join(' and ')} when it drops below 30, and pick a conserving option before it reaches 0.`
    : level.briefTryNextTime;

  return {
    levelId: level.id,
    levelNumber: level.levelNumber,
    missionTitle: level.title,
    status,
    isStabilizationProtocol,
    headlineMessage,
    pipClosingMessage: level.pipClosing,
    initialResources: { ...level.initialResources },
    finalResources: { ...finalResources },
    resourceComparisons,
    choiceHistory: [...choiceHistory],
    scienceFacts,
    tryNextTime,
    planningScore,
  };
}