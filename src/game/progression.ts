import { MISSION_LEVELS } from '../data/levels';
import { XPLORATION_MISSION_ID } from '../data/xplorationMission';
import type { LevelId } from './types';

const ORDERED_LEVEL_IDS: readonly LevelId[] = MISSION_LEVELS
  .filter((level) => level.id !== XPLORATION_MISSION_ID)
  .map((level) => level.id);
const OPTIONAL_LEVEL_IDS: readonly LevelId[] = [XPLORATION_MISSION_ID];

export type MissionOutcomeKind = 'custom-ai' | 'exclusive' | 'campaign-mid' | 'campaign-final';

export interface MissionDebriefOutcome {
  kind: MissionOutcomeKind;
  passedScore: boolean;
  completedCampaignCount: number;
  totalCampaignCount: number;
  nextCampaignOrder: number | null;
  scorePillText: string;
  heroSubtitle: string;
}

export function getMissionDebriefOutcome(params: {
  levelId: LevelId;
  status: 'reviewed' | 'stabilized' | 'support-needed';
  planningScore: number;
  isStabilization: boolean;
  completedLevelIds: readonly LevelId[];
  passingScore: number;
}): MissionDebriefOutcome {
  const { levelId, status, planningScore, isStabilization, completedLevelIds, passingScore } = params;
  const passedScore = !isStabilization && planningScore >= passingScore;
  const sanitized = new Set(sanitizeCompletedLevelIds(completedLevelIds));
  const totalCampaignCount = ORDERED_LEVEL_IDS.length;
  const completedCampaignCount = ORDERED_LEVEL_IDS.filter((id) => sanitized.has(id)).length;

  const campaignIndex = ORDERED_LEVEL_IDS.indexOf(levelId);
  const isExclusive = levelId === XPLORATION_MISSION_ID;
  const isCustomAi = campaignIndex < 0 && !isExclusive;
  const isFinalCampaign = campaignIndex === totalCampaignCount - 1;
  const nextCampaignOrder =
    campaignIndex >= 0 && campaignIndex + 1 < totalCampaignCount ? campaignIndex + 2 : null;

  if (isCustomAi) {
    const scorePillText = passedScore
      ? `PASSED (≥ ${passingScore}) · CUSTOM AI MISSION COMPLETE`
      : `REPLAY · NEED ${passingScore}+ TO PASS AI CRISIS`;
    const heroSubtitle = isStabilization
      ? `Custom AI Crisis Lab mission stabilized before failure (campaign progress unchanged: ${completedCampaignCount}/${totalCampaignCount}). Score ${passingScore}+ without exhausting a system to pass!`
      : !passedScore
        ? `Custom AI mission scored ${planningScore}/1000 (campaign progress unchanged: ${completedCampaignCount}/${totalCampaignCount}). Reach ${passingScore}+ to pass this scenario!`
        : `Custom AI Crisis Lab mission complete! Your campaign progress remains ${completedCampaignCount}/${totalCampaignCount} missions — return to Mission Library to continue the 12-mission campaign.`;
    return {
      kind: 'custom-ai',
      passedScore,
      completedCampaignCount,
      totalCampaignCount,
      nextCampaignOrder: null,
      scorePillText,
      heroSubtitle,
    };
  }

  if (isExclusive) {
    return {
      kind: 'exclusive',
      passedScore,
      completedCampaignCount,
      totalCampaignCount,
      nextCampaignOrder: null,
      scorePillText: passedScore
        ? `PASSED (≥ ${passingScore}) · EXCLUSIVE MISSION COMPLETE`
        : `REPLAY · NEED ${passingScore}+ TO MASTER MISSION`,
      heroSubtitle: passedScore
        ? 'The exclusive mission is complete. Replay it or return to Mission Library.'
        : `You scored ${planningScore}/1000. Score at least ${passingScore}/1000 to master this exclusive mission!`,
    };
  }

  if (isFinalCampaign) {
    const allCampaignDone = passedScore && completedCampaignCount >= totalCampaignCount;
    return {
      kind: 'campaign-final',
      passedScore,
      completedCampaignCount,
      totalCampaignCount,
      nextCampaignOrder: null,
      scorePillText: allCampaignDone
        ? `PASSED (≥ ${passingScore}) · 12-MISSION CAMPAIGN COMPLETE!`
        : passedScore
          ? `PASSED (≥ ${passingScore}) · FINAL MISSION COMPLETE`
          : `LOCKED · NEED ${passingScore}+ TO COMPLETE CAMPAIGN`,
      heroSubtitle: isStabilization
        ? `The crew stabilized the base before failure. Score at least ${passingScore}/1000 without exhausting a system to complete the campaign.`
        : !passedScore
          ? `You scored ${planningScore}/1000. Score at least ${passingScore}/1000 to complete the final mission!`
          : allCampaignDone
            ? 'The 12-mission campaign is complete! You mastered Aster Base.'
            : `Final mission passed (${completedCampaignCount}/${totalCampaignCount} campaign missions completed).`,
    };
  }

  const nextLabel = nextCampaignOrder ? String(nextCampaignOrder).padStart(2, '0') : '';
  return {
    kind: 'campaign-mid',
    passedScore,
    completedCampaignCount,
    totalCampaignCount,
    nextCampaignOrder,
    scorePillText: passedScore
      ? `PASSED (≥ ${passingScore}) · MISSION ${nextLabel} UNLOCKED`
      : `LOCKED · NEED ${passingScore}+ TO UNLOCK MISSION ${nextLabel}`,
    heroSubtitle: isStabilization
      ? `The crew stabilized the base before failure. Score at least ${passingScore}/1000 without exhausting a system to unlock Mission ${nextLabel}.`
      : !passedScore
        ? `You scored ${planningScore}/1000. Score at least ${passingScore}/1000 to unlock Mission ${nextLabel} — review the trade-offs and replay!`
        : status === 'reviewed'
          ? `Mission ${nextLabel} is now unlocked and ready to play (${completedCampaignCount}/${totalCampaignCount} campaign missions complete).`
          : `Passed the ${passingScore}+ score threshold! Mission ${nextLabel} is unlocked — review any resource warnings to polish your next run.`,
  };
}

export function sanitizeCompletedLevelIds(value: unknown): LevelId[] {
  if (!Array.isArray(value)) return [];

  const suppliedIds = new Set(value.filter((item): item is string => typeof item === 'string'));
  const completed: LevelId[] = [];

  for (const levelId of ORDERED_LEVEL_IDS) {
    if (!suppliedIds.has(levelId)) break;
    completed.push(levelId);
  }

  for (const levelId of OPTIONAL_LEVEL_IDS) {
    if (suppliedIds.has(levelId)) completed.push(levelId);
  }

  return completed;
}

export function isLevelUnlocked(
  levelId: LevelId,
  completedLevelIds: readonly LevelId[],
): boolean {
  if (OPTIONAL_LEVEL_IDS.includes(levelId)) return true;

  const levelIndex = ORDERED_LEVEL_IDS.indexOf(levelId);
  if (levelIndex < 0) return false;
  if (levelIndex === 0) return true;

  const completed = new Set(sanitizeCompletedLevelIds(completedLevelIds));
  return completed.has(levelId) || completed.has(ORDERED_LEVEL_IDS[levelIndex - 1]);
}
