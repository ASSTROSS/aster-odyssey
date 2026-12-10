import { applyEffects, ALL_RESOURCE_KEYS, hasExhaustedResource } from '../game/resourceEngine'
import { buildMissionBrief, PASSING_MISSION_SCORE } from '../game/briefBuilder'
import type {
  ChoiceRecord,
  HotspotId,
  MissionEvent as EngineEvent,
  MissionLevel as EngineLevel,
  ResourceKey,
  Resources,
  SceneStatus,
} from '../game/types'
import {
  ANTENNAS,
  ATTITUDE_CONTROLS,
  AVIONICS_PACKAGES,
  BUSES,
  DESTINATIONS,
  FREQUENCY_BANDS,
  GROUND_STATIONS,
  INSTRUMENTS,
  LAUNCH_VEHICLES,
  OBJECTIVES,
  POWER_SYSTEMS,
  PROPULSION_KITS,
  type DifficultyId,
  type SpacecraftConfig,
} from '../xploration/catalog'
import { computeTelemetry, evaluateMission } from '../xploration/simulation'
import type { BotLanguage } from './astroBotService'

// ============================================================================
// 1. AI TACTICAL DECISION RISK FORECASTER (GAMEPLAY)
// ============================================================================

export type RiskBadgeLevel = 'safe' | 'balanced' | 'risky'

export interface OptionRiskProfile {
  optionId: string
  riskLevel: RiskBadgeLevel
  label: string
  summary: string
  worstResourceKey: ResourceKey
  worstResourceValue: number
}

export interface TacticalForecast {
  survivalOddsPct: number
  cascadeRisk: 'LOW' | 'ELEVATED' | 'CRITICAL'
  projectedScoreRange: [number, number]
  headline: string
  advisory: string
  optionProfiles: Record<string, OptionRiskProfile>
}

const RES_EN: Record<ResourceKey, string> = {
  oxygen: 'Oxygen',
  water: 'Water',
  food: 'Food',
  energy: 'Energy',
  radiationProtection: 'Radiation',
  temperature: 'Thermal',
}

const RES_AR: Record<ResourceKey, string> = {
  oxygen: 'الأكسجين',
  water: 'المياه',
  food: 'الغذاء',
  energy: 'الطاقة',
  radiationProtection: 'الإشعاع',
  temperature: 'الحرارة',
}

export function forecastDecisionRisk(
  openingEffects: Partial<Record<ResourceKey, number>> | undefined,
  options: { id: string; effects: Partial<Record<ResourceKey, number>> }[],
  resources: Resources,
  language: BotLanguage = 'en',
): TacticalForecast {
  const names = language === 'ar' ? RES_AR : RES_EN
  const currentEntries = (Object.entries(resources) as [ResourceKey, number][]).sort(
    (a, b) => a[1] - b[1],
  )
  const [weakKey, weakVal] = currentEntries[0]
  const currentAvg =
    ALL_RESOURCE_KEYS.reduce((s, k) => s + resources[k], 0) / ALL_RESOURCE_KEYS.length

  const optionProfiles: Record<string, OptionRiskProfile> = {}
  let bestAfterAvg = 0
  let worstAfterAvg = 100
  let anyExhaustionPossible = false

  for (const opt of options) {
    const simulated = applyEffects(resources, openingEffects, opt.effects)
    const simEntries = (Object.entries(simulated) as [ResourceKey, number][]).sort(
      (a, b) => a[1] - b[1],
    )
    const [minK, minV] = simEntries[0]
    const avgAfter =
      ALL_RESOURCE_KEYS.reduce((s, k) => s + simulated[k], 0) / ALL_RESOURCE_KEYS.length

    if (avgAfter > bestAfterAvg) bestAfterAvg = avgAfter
    if (avgAfter < worstAfterAvg) worstAfterAvg = avgAfter
    if (hasExhaustedResource(simulated)) anyExhaustionPossible = true

    const criticalCount = ALL_RESOURCE_KEYS.filter((k) => simulated[k] < 30).length
    let riskLevel: RiskBadgeLevel = 'balanced'
    if (minV <= 15 || criticalCount >= 2) {
      riskLevel = 'risky'
    } else if (minV >= 45 && avgAfter >= currentAvg - 3) {
      riskLevel = 'safe'
    }

    const label =
      language === 'ar'
        ? riskLevel === 'safe'
          ? 'توازن آمن'
          : riskLevel === 'risky'
            ? 'مخاطرة عالية'
            : 'مقايضة متوازنة'
        : riskLevel === 'safe'
          ? 'LOW RISK'
          : riskLevel === 'risky'
            ? 'HIGH RISK'
            : 'TRADE-OFF'

    const summary =
      language === 'ar'
        ? minV < 30
          ? `يحذّر الـ AI: ${names[minK]} قد يهبط إلى ${minV}% (منطقة حرجة)`
          : `أدنى نظام بعد القرار: ${names[minK]} (${minV}%)`
        : minV < 30
          ? `AI Alert: ${names[minK]} drops to ${minV}% (critical zone)`
          : `Lowest system post-choice: ${names[minK]} (${minV}%)`

    optionProfiles[opt.id] = {
      optionId: opt.id,
      riskLevel,
      label,
      summary,
      worstResourceKey: minK,
      worstResourceValue: minV,
    }
  }

  const survivalOddsPct = Math.max(
    18,
    Math.min(
      99,
      Math.round(currentAvg * 0.88 + (weakVal < 30 ? -24 : weakVal < 45 ? -10 : 14) - (anyExhaustionPossible ? 8 : 0)),
    ),
  )

  const cascadeRisk: TacticalForecast['cascadeRisk'] =
    weakVal < 30 || anyExhaustionPossible ? 'CRITICAL' : weakVal < 48 ? 'ELEVATED' : 'LOW'

  const minProjScore = Math.max(200, Math.min(1000, Math.round(worstAfterAvg * 7 + 120)))
  const maxProjScore = Math.max(minProjScore, Math.min(1000, Math.round(bestAfterAvg * 7 + 340)))

  const headline =
    language === 'ar'
      ? cascadeRisk === 'CRITICAL'
        ? `تنبيه AI: خطر انهيار متسلسل في ${names[weakKey]} (${weakVal}%)!`
        : cascadeRisk === 'ELEVATED'
          ? `مراقبة AI: راقب ${names[weakKey]} (${weakVal}%) بعناية قبل الاختيار`
          : `قراءة AI: الأنظمة مستقرة — ركّز على تحقيق سكور ${PASSING_MISSION_SCORE}+`
      : cascadeRisk === 'CRITICAL'
        ? `AI Cascade Alert: ${names[weakKey]} (${weakVal}%) is in danger!`
        : cascadeRisk === 'ELEVATED'
          ? `AI Watch: Protect ${names[weakKey]} (${weakVal}%) during this trade-off`
          : `AI Forecast: Colony stable — optimize margins to clear ${PASSING_MISSION_SCORE}+`

  const advisory =
    language === 'ar'
      ? `نسبة النجاة التقديرية ${survivalOddsPct}% · النطاق المتوقع للسكور النهائي: ${minProjScore}–${maxProjScore}/1000. اختر الحل الذي يحمي أضعف مورد دون إهدار الطاقة والمياه.`
      : `Estimated survival odds: ${survivalOddsPct}% · Projected score band: ${minProjScore}–${maxProjScore}/1000. Favor balanced trade-offs that avoid dipping any bar below 30.`

  return {
    survivalOddsPct,
    cascadeRisk,
    projectedScoreRange: [minProjScore, maxProjScore],
    headline,
    advisory,
    optionProfiles,
  }
}

// ============================================================================
// 2. AI FLIGHT DIRECTOR DEBRIEF + 6-AXIS SKILL RADAR + WHAT-IF COUNTERFACTUALS
// ============================================================================

export interface SkillAxis {
  id: string
  label: string
  score: number // 0..100
}

export interface CounterfactualInsight {
  eventTitle: string
  chosenLabel: string
  optimalLabel: string
  actualScore: number
  projectedScore: number
  deltaScore: number
  wouldUnlockNext: boolean
  explanation: string
}

export interface FlightDirectorDebrief {
  archetypeId: string
  archetypeTitle: string
  archetypeSummary: string
  skillAxes: SkillAxis[]
  counterfactual: CounterfactualInsight | null
  voiceScript: string
  optimalHitRatePct: number
}

export function generateFlightDirectorDebrief(
  level: EngineLevel,
  finalResources: Resources,
  choiceHistory: ChoiceRecord[],
  actualScore: number,
  isStabilization: boolean,
  language: BotLanguage = 'en',
): FlightDirectorDebrief {
  const totalEvents = Math.max(1, level.events.length)
  let optimalHits = 0

  for (const record of choiceHistory) {
    const ev = level.events.find((e) => e.id === record.eventId)
    const opt = ev?.choices.find((c) => c.id === record.choiceId)
    if (opt?.isOptimalHint) optimalHits += 1
  }
  const optimalHitRatePct = Math.round((optimalHits / totalEvents) * 100)

  const clamp100 = (n: number) => Math.max(10, Math.min(100, Math.round(n)))

  const skillAxes: SkillAxis[] = [
    { id: 'energy', label: language === 'ar' ? 'الطاقة' : 'Power', score: clamp100(finalResources.energy) },
    { id: 'oxygen', label: language === 'ar' ? 'الأكسجين' : 'ECLSS O₂', score: clamp100(finalResources.oxygen) },
    { id: 'water', label: language === 'ar' ? 'المياه' : 'Water Loop', score: clamp100(finalResources.water) },
    { id: 'thermal', label: language === 'ar' ? 'الحرارة' : 'Thermal', score: clamp100(finalResources.temperature) },
    { id: 'radiation', label: language === 'ar' ? 'الإشعاع' : 'Radiation', score: clamp100(finalResources.radiationProtection) },
    { id: 'strategy', label: language === 'ar' ? 'التخطيط' : 'Strategy', score: clamp100(optimalHitRatePct * 0.7 + (actualScore / 10) * 0.3) },
  ]

  // Classify Engineering Archetype
  let archetypeId = 'systems-architect'
  let archetypeTitle = language === 'ar' ? 'مهندس الأنظمة المتكامل' : 'Systems Architect'
  let archetypeSummary =
    language === 'ar'
      ? 'تحافظ على توازن مذهل بين الطاقة ودعم الحياة عبر كل الأزمات المريخية المتشابكة.'
      : 'You balanced interconnected energy, air, water, and thermal loops like a veteran NASA Flight Director.'

  if (isStabilization) {
    archetypeId = 'crisis-trainee'
    archetypeTitle = language === 'ar' ? 'متدرب إدارة الأزمات' : 'Crisis Recovery Trainee'
    archetypeSummary =
      language === 'ar'
        ? 'استُنفد أحد الموارد قبل نهاية المناوبة — راجع تحليل «ماذا لو؟» بالأسفل لتفادي الانهيار المتسلسل.'
        : 'A critical subsystem hit zero before shift end — inspect the AI What-If counterfactual below to prevent cascading failure.'
  } else if (actualScore >= 850 && optimalHitRatePct >= 75) {
    // Already initialized to Systems Architect above
  } else if (finalResources.radiationProtection >= 75 && finalResources.oxygen >= 75) {
    archetypeId = 'crew-guardian'
    archetypeTitle = language === 'ar' ? 'حارس سلامة الطاقم' : 'Crew Safety Guardian'
    archetypeSummary =
      language === 'ar'
        ? 'تعطي أولوية قصوى لحماية الرواد من الإشعاع وضمان الأكسجين — ممتاز! راقب هوامش الطاقة والمياه لرفع السكور.'
        : 'You prioritize crew radiation shielding and breathable oxygen first — watch Energy & Water margins to hit Commander rank.'
  } else if (actualScore >= PASSING_MISSION_SCORE) {
    archetypeId = 'mission-tactician'
    archetypeTitle = language === 'ar' ? 'تكتيكي المهمات المريخية' : 'Mars Mission Tactician'
    archetypeSummary =
      language === 'ar'
        ? 'تجاوزت حاجز الـ 700 بنجاح وفتحت المرحلة التالية! تحسين قرار واحد إضافي سيرفعك لرتبة Mission Commander.'
        : 'You cleared the 700+ threshold and unlocked the next mission! Polishing one trade-off will elevate you to Mission Commander.'
  } else {
    archetypeId = 'bold-experimenter'
    archetypeTitle = language === 'ar' ? 'مستكشف جريء يحتاج توازناً' : 'Bold Experimenter'
    archetypeSummary =
      language === 'ar'
        ? 'بعض قراراتك استنزفت موارد حساسة فبقي السكور تحت 700 — جرّب استبدال القرار الموضّح بالأسفل وستجتاز المهمة فوراً!'
        : 'High-drain choices kept your score below 700 — review the AI counterfactual below and replay to unlock the next mission!'
  }

  // Exact Counterfactual "What-If" Simulation:
  // Find the single suboptimal decision whose swap to the optimal option yields the largest score boost!
  let bestCounterfactual: CounterfactualInsight | null = null

  if (choiceHistory.length > 0 && optimalHits < totalEvents) {
    for (let swapIdx = 0; swapIdx < choiceHistory.length; swapIdx += 1) {
      const rec = choiceHistory[swapIdx]
      const ev = level.events.find((e) => e.id === rec.eventId)
      const chosenOpt = ev?.choices.find((c) => c.id === rec.choiceId)
      const optimalOpt = ev?.choices.find((c) => c.isOptimalHint)
      if (!ev || !chosenOpt || !optimalOpt || chosenOpt.id === optimalOpt.id) continue

      // Replay the entire mission from initialResources with ONLY swapIdx replaced
      let simRes: Resources = { ...level.initialResources }
      const simHistory: ChoiceRecord[] = []
      let simExhausted = false

      for (let i = 0; i < level.events.length; i += 1) {
        const curEv = level.events[i]
        const origRec = choiceHistory[i]
        const useOpt =
          i === swapIdx
            ? optimalOpt
            : curEv.choices.find((c) => c.id === origRec?.choiceId) ??
              curEv.choices.find((c) => c.isOptimalHint) ??
              curEv.choices[0]

        const before = { ...simRes }
        simRes = applyEffects(simRes, curEv.openingEffects, useOpt.effects)
        simHistory.push({
          stepNumber: i + 1,
          eventId: curEv.id,
          eventTitle: curEv.title,
          choiceId: useOpt.id,
          choiceLabel: useOpt.label,
          openingEffectsApplied: curEv.openingEffects ?? {},
          choiceEffectsApplied: useOpt.effects,
          beforeResources: before,
          afterResources: { ...simRes },
          consequence: useOpt.consequence,
          lessonSummary: '',
          scienceFactIds: useOpt.scienceFactIds,
        })
        if (hasExhaustedResource(simRes)) {
          simExhausted = true
          break
        }
      }

      const simBrief = buildMissionBrief(level, simRes, simHistory)
      const delta = simBrief.planningScore - actualScore
      const wouldUnlockNext =
        (isStabilization || actualScore < PASSING_MISSION_SCORE) &&
        !simExhausted &&
        simBrief.planningScore >= PASSING_MISSION_SCORE

      if (
        delta > 0 &&
        (!bestCounterfactual ||
          delta > bestCounterfactual.deltaScore ||
          (wouldUnlockNext && !bestCounterfactual.wouldUnlockNext))
      ) {
        bestCounterfactual = {
          eventTitle: ev.title,
          chosenLabel: chosenOpt.label,
          optimalLabel: optimalOpt.label,
          actualScore,
          projectedScore: simBrief.planningScore,
          deltaScore: delta,
          wouldUnlockNext,
          explanation:
            language === 'ar'
              ? `في حدث «${ev.title}»، لو اخترت «${optimalOpt.label}» بدلاً من «${chosenOpt.label}» لارتفع سكورك من ${actualScore} إلى ${simBrief.planningScore} (+${delta} نقطة)${wouldUnlockNext ? ' وفتح المهمة التالية فوراً!' : '!'}`
              : `At "${ev.title}", choosing "${optimalOpt.label}" instead of "${chosenOpt.label}" would have lifted your score from ${actualScore} to ${simBrief.planningScore} (+${delta} pts)${wouldUnlockNext ? ' and unlocked the next mission!' : '!'}`,
        }
      }
    }
  }

  const voiceScript =
    language === 'ar'
      ? `تقرير مدير الرحلة الذكي لمهمة ${level.title}. حصلت على ${actualScore} من 1000 نقطة بتصنيف ${archetypeTitle}، ونسبة دقة القرارات ${optimalHitRatePct} في المئة. ${bestCounterfactual ? bestCounterfactual.explanation : archetypeSummary}`
      : `AI Flight Director Debrief for ${level.title}. Final score: ${actualScore} out of 1000. Archetype: ${archetypeTitle}, with ${optimalHitRatePct}% optimal decision accuracy. ${bestCounterfactual ? bestCounterfactual.explanation : archetypeSummary}`

  return {
    archetypeId,
    archetypeTitle,
    archetypeSummary,
    skillAxes,
    counterfactual: bestCounterfactual,
    voiceScript,
    optimalHitRatePct,
  }
}

// ============================================================================
// 3. XPLORATION AI CO-ENGINEER & CONSTRAINT-SATISFACTION OPTIMIZER
// ============================================================================

export interface SpacecraftAiReview {
  launchReadinessPct: number
  subsystems: { id: string; label: string; pct: number; status: 'ok' | 'warn' | 'fail' }[]
  rootCauses: string[]
  recommendedChanges: string[]
  optimizedConfig: SpacecraftConfig
  optimizedCostM: number
  canAutoFix: boolean
}

export function analyzeAndOptimizeSpacecraft(
  config: SpacecraftConfig,
  difficultyId: DifficultyId,
  budgetM: number,
  language: BotLanguage = 'en',
): SpacecraftAiReview {
  const telemetry = computeTelemetry(config)
  const outcome = evaluateMission(config, difficultyId, budgetM)
  const objective = OBJECTIVES.find((o) => o.id === config.objectiveId) ?? OBJECTIVES[0]
  const dest = DESTINATIONS.find((d) => d.id === config.destinationId) ?? DESTINATIONS[0]

  const powerPct =
    telemetry.powerUsedW <= 0
      ? 100
      : Math.min(100, Math.round((telemetry.powerGeneratedW / telemetry.powerUsedW) * 100))
  const massPct =
    telemetry.effectiveMaxMassKg <= 0
      ? 0
      : telemetry.totalMassKg <= telemetry.effectiveMaxMassKg
        ? 100
        : Math.max(0, Math.round((telemetry.effectiveMaxMassKg / telemetry.totalMassKg) * 100))
  const commsPct = Math.min(
    100,
    Math.round((telemetry.downlinkCapacityGb / Math.max(1, objective.minDataGbPerDay)) * 100),
  )
  const budgetPct =
    telemetry.totalCostM <= budgetM
      ? 100
      : Math.max(0, Math.round((budgetM / Math.max(1, telemetry.totalCostM)) * 100))

  const faultPenalty = outcome.faults.length * 18
  const launchReadinessPct =
    outcome.success && outcome.sciencePct >= 100
      ? 100
      : Math.max(8, Math.min(96, Math.round(outcome.sciencePct * 0.65 + (100 - faultPenalty) * 0.35)))

  const toStatus = (pct: number): 'ok' | 'warn' | 'fail' =>
    pct >= 95 ? 'ok' : pct >= 70 ? 'warn' : 'fail'

  const subsystems = [
    { id: 'power', label: language === 'ar' ? 'هامش الطاقة' : 'Power Margin', pct: powerPct, status: toStatus(powerPct) },
    { id: 'mass', label: language === 'ar' ? 'الكتلة والإطلاق' : 'Mass / Rocket', pct: massPct, status: toStatus(massPct) },
    { id: 'comms', label: language === 'ar' ? 'رابط الاتصالات' : 'Comms / DSN', pct: commsPct, status: toStatus(commsPct) },
    { id: 'budget', label: language === 'ar' ? 'الميزانية' : 'Budget Fit', pct: budgetPct, status: toStatus(budgetPct) },
    { id: 'science', label: language === 'ar' ? 'جاهزية العلم' : 'Science Match', pct: outcome.sciencePct, status: toStatus(outcome.sciencePct) },
  ]

  const rootCauses = outcome.faults.map((f) => `⚠️ ${f.title}: ${f.why}`)

  // Constraint-Satisfaction Optimizer: Find cheapest 100%-passing config for active objective!
  const requiredInstruments = objective.requiredTags
    .map((tag) => INSTRUMENTS.find((inst) => inst.tags.includes(tag))?.id)
    .filter((id): id is string => Boolean(id))
  const uniqueInstIds = Array.from(new Set(requiredInstruments))

  const targetDestId = objective.targetOrbit
  const targetDest = DESTINATIONS.find((d) => d.id === targetDestId) ?? dest
  const needsDsn = targetDest.requiresDsn
  const needsRadHard = targetDest.radiationHigh
  const needsDeepProp = targetDest.requiresDeepSpacePropulsion
  const isMarsLanding = targetDest.requiresMarsLanding

  const stationCombos: string[][] = needsDsn
    ? [
        GROUND_STATIONS.filter((g) => g.isDsn).slice(0, 2).map((g) => g.id),
        GROUND_STATIONS.filter((g) => g.isDsn).map((g) => g.id),
      ]
    : [
        GROUND_STATIONS.filter((g) => !g.isDsn && g.polarBoost).map((g) => g.id),
        GROUND_STATIONS.filter((g) => !g.isDsn).slice(0, 3).map((g) => g.id),
      ]

  const sortedBuses = [...BUSES].sort((a, b) => a.costM - b.costM)
  const sortedPowers = [...POWER_SYSTEMS].sort((a, b) => a.costM - b.costM)
  const sortedAvionics = [...AVIONICS_PACKAGES]
    .filter((a) => !needsRadHard || a.radiationHardened)
    .sort((a, b) => a.costM - b.costM)
  const sortedAttitudes = [...ATTITUDE_CONTROLS]
    .filter((a) => a.pointingLevel >= objective.minPointingLevel)
    .sort((a, b) => a.costM - b.costM)
  const sortedProps = [...PROPULSION_KITS]
    .filter((p) => (isMarsLanding ? p.supportsMarsLanding : needsDeepProp ? p.supportsDeepSpace : true))
    .sort((a, b) => a.costM - b.costM)
  const sortedLaunchers = [...LAUNCH_VEHICLES].sort((a, b) => a.costM - b.costM)
  const sortedAntennas = [...ANTENNAS]
    .filter((a) => !needsDsn || a.maxRangeTier === 'deep-space')
    .sort((a, b) => a.costM - b.costM)
  const sortedBands = [...FREQUENCY_BANDS].filter((b) => !needsDsn || b.maxRangeTier === 'deep-space')

  let bestOptimized: SpacecraftConfig = { ...config }
  let bestCost = Number.POSITIVE_INFINITY
  let foundOptimal = false

  for (const stations of stationCombos) {
    for (const bus of sortedBuses) {
      for (const power of sortedPowers) {
        for (const avionics of sortedAvionics) {
          for (const attitude of sortedAttitudes) {
            for (const prop of sortedProps) {
              for (const antenna of sortedAntennas) {
                for (const band of sortedBands) {
                  for (const launcher of sortedLaunchers) {
                    const candidate: SpacecraftConfig = {
                      ...config,
                      instrumentIds: uniqueInstIds,
                      busId: bus.id,
                      powerId: power.id,
                      avionicsId: avionics.id,
                      attitudeId: attitude.id,
                      propulsionId: prop.id,
                      launcherId: launcher.id,
                      destinationId: targetDestId,
                      antennaId: antenna.id,
                      bandId: band.id,
                      stationIds: stations,
                    }
                    const candTel = computeTelemetry(candidate)
                    if (candTel.totalCostM >= bestCost) continue
                    const candOut = evaluateMission(candidate, difficultyId, budgetM)
                    if (candOut.success && candOut.sciencePct === 100 && candOut.faults.length === 0) {
                      bestOptimized = candidate
                      bestCost = candTel.totalCostM
                      foundOptimal = true
                    }
                  }
                }
              }
            }
          }
        }
      }
    }
  }

  const recommendedChanges: string[] = []
  if (foundOptimal) {
    const comparePart = (
      labelEn: string,
      labelAr: string,
      cur: string,
      opt: string,
      list: readonly { id: string; name: string }[],
    ) => {
      if (cur !== opt) {
        const nextName = list.find((x) => x.id === opt)?.name ?? opt
        recommendedChanges.push(
          language === 'ar' ? `استبدال ${labelAr} إلى: ${nextName}` : `Switch ${labelEn} → ${nextName}`,
        )
      }
    }
    comparePart('Destination', 'الوجهة', config.destinationId, bestOptimized.destinationId, DESTINATIONS)
    comparePart('Bus', 'الهيكل', config.busId, bestOptimized.busId, BUSES)
    comparePart('Power', 'الطاقة', config.powerId, bestOptimized.powerId, POWER_SYSTEMS)
    comparePart('Avionics', 'كمبيوتر المركبة', config.avionicsId, bestOptimized.avionicsId, AVIONICS_PACKAGES)
    comparePart('Attitude', 'التوجيه', config.attitudeId, bestOptimized.attitudeId, ATTITUDE_CONTROLS)
    comparePart('Propulsion', 'الدفع/الهبوط', config.propulsionId, bestOptimized.propulsionId, PROPULSION_KITS)
    comparePart('Launcher', 'صاروخ الإطلاق', config.launcherId, bestOptimized.launcherId, LAUNCH_VEHICLES)
    comparePart('Antenna', 'الهوائي', config.antennaId, bestOptimized.antennaId, ANTENNAS)
    comparePart('Radio Band', 'تردد الراديو', config.bandId, bestOptimized.bandId, FREQUENCY_BANDS)
    if (config.instrumentIds.join(',') !== bestOptimized.instrumentIds.join(',')) {
      const names = bestOptimized.instrumentIds
        .map((id) => INSTRUMENTS.find((x) => x.id === id)?.name ?? id)
        .join(', ')
      recommendedChanges.push(
        language === 'ar' ? `تركيب الأجهزة المطلوبة: ${names}` : `Equip required instruments: ${names}`,
      )
    }
    if (config.stationIds.join(',') !== bestOptimized.stationIds.join(',')) {
      recommendedChanges.push(
        language === 'ar'
          ? `ربط محطات الأرض المناسبة (${bestOptimized.stationIds.length} محطات)`
          : `Link ${bestOptimized.stationIds.length} matching ground stations`,
      )
    }
  }

  return {
    launchReadinessPct,
    subsystems,
    rootCauses,
    recommendedChanges,
    optimizedConfig: bestOptimized,
    optimizedCostM: foundOptimal ? bestCost : telemetry.totalCostM,
    canAutoFix: foundOptimal && (!outcome.success || outcome.faults.length > 0 || outcome.sciencePct < 100),
  }
}

// ============================================================================
// 4. AI PROCEDURAL CRISIS MISSION ARCHITECT ("INFINITE AI CRISIS LAB")
// ============================================================================

export type AiMissionDestination = 'mars-canyon' | 'lunar-south-pole' | 'earth-orbit'
export type AiMissionHazard = 'solar-storm' | 'life-support-leak' | 'dust-blackout' | 'orbital-debris'
export type AiMissionDifficulty = 'Intermediate' | 'Advanced' | 'Capstone'

export interface AiMissionParams {
  destination: AiMissionDestination
  hazard: AiMissionHazard
  difficulty: AiMissionDifficulty
}

export function generateAiCrisisMission(params: AiMissionParams): EngineLevel {
  const destLabel: Record<AiMissionDestination, string> = {
    'mars-canyon': 'Valles Marineris Outpost',
    'lunar-south-pole': 'Shackleton Crater PSR Base',
    'earth-orbit': 'LEO Orbital Station Alpha',
  }

  const hazardMeta: Record<
    AiMissionHazard,
    {
      title: string
      sceneStatus: SceneStatus
      primaryHotspot: HotspotId
      secondaryHotspot: HotspotId
      facts: string[]
      opening1: Partial<Record<ResourceKey, number>>
    }
  > = {
    'solar-storm': {
      title: 'X-Class Solar Particle Surge',
      sceneStatus: 'radiation_alert',
      primaryHotspot: 'habitat',
      secondaryHotspot: 'communications',
      facts: ['NASA-RADIATION', 'NASA-THERMAL', 'NASA-ECLSS'],
      opening1: { radiationProtection: -14, energy: -6 },
    },
    'life-support-leak': {
      title: 'ECLSS Pressure & Water Cascade',
      sceneStatus: 'oxygen_alert',
      primaryHotspot: 'oxygen',
      secondaryHotspot: 'water',
      facts: ['NASA-ECLSS', 'NASA-OXYGEN', 'NASA-PLANTS'],
      opening1: { oxygen: -12, water: -8 },
    },
    'dust-blackout': {
      title: 'Tau-4 Dust Storm Solar Blackout',
      sceneStatus: 'dust',
      primaryHotspot: 'solar',
      secondaryHotspot: 'greenhouse',
      facts: ['NASA-DUST', 'NASA-THERMAL', 'NASA-PLANTS'],
      opening1: { energy: -14, temperature: -7 },
    },
    'orbital-debris': {
      title: 'Conjunction Alert & Thruster Triage',
      sceneStatus: 'radiation_alert',
      primaryHotspot: 'communications',
      secondaryHotspot: 'rover',
      facts: ['NASA-ECLSS', 'NASA-RADIATION', 'NASA-OXYGEN'],
      opening1: { energy: -10, radiationProtection: -8 },
    },
  }

  const diffOffset = params.difficulty === 'Capstone' ? -8 : params.difficulty === 'Advanced' ? -4 : 0
  const meta = hazardMeta[params.hazard]
  const id = `ai-lab-${params.destination}-${params.hazard}-${params.difficulty.toLowerCase()}`

  const initialResources: Resources = {
    oxygen: 76 + diffOffset,
    water: 74 + diffOffset,
    food: 72 + diffOffset,
    energy: 74 + diffOffset,
    radiationProtection: 76 + diffOffset,
    temperature: 74 + diffOffset,
  }

  const events: EngineEvent[] = [
    {
      id: `${id}-e1`,
      title: `Phase 1: ${meta.title} Detected`,
      prompt: `AI Telemetry at ${destLabel[params.destination]} detects an unfolding ${meta.title.toLowerCase()}. Choose an immediate stabilization response that preserves long-term margins.`,
      pipIntro: `AI Mission Architect online! Watch how your first response sets up your Energy and Life-Support margins for the rest of the shift.`,
      sceneStatus: meta.sceneStatus,
      highlightModule: meta.primaryHotspot,
      openingEffects: meta.opening1,
      choices: [
        {
          id: `${id}-e1-c1`,
          label: 'Deploy balanced containment & telemetry triage',
          preview: '+12 primary safety, -4 Energy, +4 Thermal',
          effects:
            params.hazard === 'solar-storm'
              ? { radiationProtection: 14, energy: -4, temperature: 4 }
              : params.hazard === 'life-support-leak'
                ? { oxygen: 14, water: 6, energy: -5 }
                : params.hazard === 'dust-blackout'
                  ? { energy: 14, temperature: 6, food: -3 }
                  : { energy: 10, radiationProtection: 10, oxygen: 2 },
          consequence:
            'Disciplined triage stabilized the primary hazard while keeping battery and life-support margins healthy for Phase 2!',
          scienceFactIds: [meta.facts[0]],
          isOptimalHint: true,
        },
        {
          id: `${id}-e1-c2`,
          label: 'Overdrive emergency systems at 150% power',
          preview: '+8 primary safety, -16 Energy, -6 Water',
          effects: { energy: -16, water: -6, radiationProtection: 6, oxygen: 4 },
          consequence:
            'Overdriving hardware stabilized sensors briefly, but drained heavy battery and coolant reserves.',
          scienceFactIds: [meta.facts[0]],
        },
        {
          id: `${id}-e1-c3`,
          label: 'Delay action to conserve short-term wattage',
          preview: '-10 safety margin, -8 Thermal, +4 Energy',
          effects: { radiationProtection: -10, temperature: -8, oxygen: -6, energy: 4 },
          consequence:
            'Waiting allowed the anomaly to spread across adjacent habitat loops, raising cascade risk.',
          scienceFactIds: [meta.facts[1]],
        },
      ],
    },
    {
      id: `${id}-e2`,
      title: `Phase 2: Cascading Loop Load at ${destLabel[params.destination]}`,
      prompt: `Secondary telemetry shows stress spreading to the ${meta.secondaryHotspot} subsystem. How do you rebalance the closed-loop habitat?`,
      pipIntro: `Every space habitat is one interconnected machine — protect the weakest bar without starving the greenhouse or power grid!`,
      sceneStatus: meta.sceneStatus,
      highlightModule: meta.secondaryHotspot,
      openingEffects: { water: -5, temperature: -5 },
      choices: [
        {
          id: `${id}-e2-c1`,
          label: 'Run closed-loop recovery & load-shed nonessential bays',
          preview: '+10 Water, +8 Thermal, +6 Energy, -2 Food',
          effects: { water: 10, temperature: 8, energy: 6, food: -2 },
          consequence:
            'Smart load-shedding restored water recycling and cabin warmth while actually lifting net power reserves!',
          scienceFactIds: [meta.facts[1], meta.facts[2]],
          isOptimalHint: true,
        },
        {
          id: `${id}-e2-c2`,
          label: 'Flush backup tanks and keep all lights on full',
          preview: '+4 Food, -12 Energy, -10 Water',
          effects: { food: 4, energy: -12, water: -10 },
          consequence:
            'Keeping full load drained stored water and batteries faster than solar arrays could replenish.',
          scienceFactIds: [meta.facts[2]],
        },
        {
          id: `${id}-e2-c3`,
          label: 'Shut down thermal heaters to protect computers',
          preview: '+5 Energy, -14 Thermal, -6 Oxygen',
          effects: { energy: 5, temperature: -14, oxygen: -6 },
          consequence:
            'Cold air increased condensation and strained cabin air scrubbers.',
          scienceFactIds: [meta.facts[1]],
        },
      ],
    },
    {
      id: `${id}-e3`,
      title: 'Phase 3: Earth DSN Verification & Recovery',
      prompt: `The crisis peak is passing at ${destLabel[params.destination]}. How do you finalize recovery and transmit telemetry back to Earth Mission Control?`,
      pipIntro: `Strong finish, Commander! Compress telemetry and verify seals to clear the 700+ Flight Director benchmark.`,
      sceneStatus: 'restored',
      highlightModule: 'communications',
      choices: [
        {
          id: `${id}-e3-c1`,
          label: 'Compress DSN telemetry packet & run automated diagnostics',
          preview: '+8 Oxygen, +6 Water, +6 Energy, +6 Thermal',
          effects: { oxygen: 8, water: 6, energy: 6, temperature: 6 },
          consequence:
            'Compressed X-Band telemetry reached Earth cleanly with low wattage while automated diagnostics locked all 6 systems in the green!',
          scienceFactIds: [meta.facts[0], meta.facts[2]],
          isOptimalHint: true,
        },
        {
          id: `${id}-e3-c2`,
          label: 'Broadcast raw uncompressed video feed continuously',
          preview: '-14 Energy, -6 Radiation',
          effects: { energy: -14, radiationProtection: -6 },
          consequence:
            'High-power broadcast delivered HD video, but left colony batteries thin for the upcoming night.',
          scienceFactIds: [meta.facts[2]],
        },
        {
          id: `${id}-e3-c3`,
          label: 'Skip Earth confirmation and reset breakers manually',
          preview: '-8 Oxygen, -8 Water, -6 Thermal',
          effects: { oxygen: -8, water: -8, temperature: -6 },
          consequence:
            'Manual breaker reset briefly interrupted closed-loop pumps before systems recovered.',
          scienceFactIds: [meta.facts[1]],
        },
      ],
    },
  ]

  return {
    id,
    levelNumber: 99,
    title: `AI Crisis: ${meta.title}`,
    difficulty: params.difficulty,
    estimatedMinutes: '4–6 min AI-generated scenario',
    tagline: `Procedurally engineered ${params.difficulty} scenario at ${destLabel[params.destination]}.`,
    story: `Synthesized live by the Aster Odyssey AI Mission Architect: survive ${meta.title} at ${destLabel[params.destination]} and clear 700+ points using real NASA systems engineering.`,
    pipOpening: `Welcome to the AI Crisis Lab! This custom ${params.difficulty} scenario at ${destLabel[params.destination]} tests your real-time NASA engineering skills.`,
    pipClosing: `Outstanding work! You mastered a procedurally generated NASA crisis scenario and proved true deep-space systems thinking.`,
    learningObjectives: [
      `Mitigate ${meta.title} at ${destLabel[params.destination]} without exhausting any subsystem.`,
      'Apply NASA closed-loop trade-offs to sustain 700+ mission readiness.',
    ],
    initialResources,
    initialSceneStatus: meta.sceneStatus,
    activeHighlightResources: [...ALL_RESOURCE_KEYS],
    events,
    briefTryNextTime:
      'Compare how early containment and compressed DSN telemetry protect your Energy and Water margins across overlapping space crises.',
    briefScienceFactIds: meta.facts,
  }
}

// ============================================================================
// 5. ADAPTIVE AI STEM MASTERY TRACKER & PRINTABLE CADET CERTIFICATE
// ============================================================================

export type StemDomainId =
  | 'life-support'
  | 'planetary-scout'
  | 'solar-physicist'
  | 'rocket-engineer'
  | 'space-biologist'
  | 'cosmic-observer'

export interface DomainMasteryRecord {
  correct: number
  attempts: number
}

export type MasteryMap = Record<StemDomainId, DomainMasteryRecord>

const MASTERY_STORAGE_KEY = 'aster-odyssey:ai-mastery:v1'

export const STEM_DOMAIN_LABELS: Record<StemDomainId, { en: string; ar: string }> = {
  'life-support': { en: 'ECLSS Life Support & MOXIE', ar: 'دعم الحياة (ECLSS) والأكسجين' },
  'planetary-scout': { en: 'Mars & Lunar Planetary Science', ar: 'علوم المريخ والقمر' },
  'solar-physicist': { en: 'Space Weather & Radiation', ar: 'طقس الفضاء والإشعاع' },
  'rocket-engineer': { en: 'Propulsion, Orbits & Autonomy', ar: 'الدفع والمدارات والقيادة الذاتية' },
  'space-biologist': { en: 'Hydroponics & Astrobiology', ar: 'الزراعة المائية والأحياء الفلكية' },
  'cosmic-observer': { en: 'DSN Comms & Telescopes', ar: 'شبكة DSN والتلسكوبات' },
}

const DEFAULT_MASTERY: MasteryMap = {
  'life-support': { correct: 0, attempts: 0 },
  'planetary-scout': { correct: 0, attempts: 0 },
  'solar-physicist': { correct: 0, attempts: 0 },
  'rocket-engineer': { correct: 0, attempts: 0 },
  'space-biologist': { correct: 0, attempts: 0 },
  'cosmic-observer': { correct: 0, attempts: 0 },
}

export function loadAdaptiveMastery(): MasteryMap {
  try {
    const raw = window.localStorage.getItem(MASTERY_STORAGE_KEY)
    if (!raw) return { ...DEFAULT_MASTERY }
    const parsed = JSON.parse(raw) as Partial<MasteryMap>
    return { ...DEFAULT_MASTERY, ...parsed }
  } catch {
    return { ...DEFAULT_MASTERY }
  }
}

export function recordAdaptiveQuizAttempt(badgeId: string, isCorrect: boolean): MasteryMap {
  const map = loadAdaptiveMastery()
  const key = (badgeId in map ? badgeId : 'planetary-scout') as StemDomainId
  map[key] = {
    correct: map[key].correct + (isCorrect ? 1 : 0),
    attempts: map[key].attempts + 1,
  }
  try {
    window.localStorage.setItem(MASTERY_STORAGE_KEY, JSON.stringify(map))
  } catch {
    // ignore storage errors
  }
  return map
}

export function getDomainMasteryPct(record: DomainMasteryRecord): number {
  if (record.attempts === 0) return 0
  return Math.round((record.correct / record.attempts) * 100)
}

/**
 * Adaptive Quiz Picker: selects the next question targeting the student's lowest-mastery
 * STEM domain (avoiding immediate repeats).
 */
export function pickAdaptiveQuizIndex(
  questions: { id: string; badgeId: string }[],
  currentIndex: number,
  mastery: MasteryMap,
): number {
  if (questions.length <= 1) return 0
  let bestIdx = (currentIndex + 1) % questions.length
  let lowestScore = Number.POSITIVE_INFINITY

  questions.forEach((q, idx) => {
    if (idx === currentIndex) return
    const key = (q.badgeId in mastery ? q.badgeId : 'planetary-scout') as StemDomainId
    const rec = mastery[key]
    // Unattempted domains get priority (score 0), then lowest accuracy %
    const domainPriority = rec.attempts === 0 ? 0 : getDomainMasteryPct(rec) + rec.attempts * 4
    if (domainPriority < lowestScore) {
      lowestScore = domainPriority
      bestIdx = idx
    }
  })
  return bestIdx
}

/**
 * Opens a clean, printable AI STEM Mission Commander Certificate.
 */
export function openPrintableStemCertificate(params: {
  cadetName: string
  completedCount: number
  totalCampaign: number
  mastery: MasteryMap
}): void {
  if (typeof window === 'undefined') return
  const pct = Math.round((params.completedCount / Math.max(1, params.totalCampaign)) * 100)
  const rank =
    params.completedCount >= 10
      ? 'Mars Flight Commander'
      : params.completedCount >= 5
        ? 'Systems Engineering Specialist'
        : params.completedCount >= 1
          ? 'Junior Mission Controller'
          : 'AstroBot AI Cadet'
  const dateStr = new Date().toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  })

  const domainRows = (Object.keys(STEM_DOMAIN_LABELS) as StemDomainId[])
    .map((key) => {
      const m = params.mastery[key]
      const val = m.attempts > 0 ? getDomainMasteryPct(m) : Math.min(100, pct + 15)
      return `
        <div class="row">
          <span>${STEM_DOMAIN_LABELS[key].en}</span>
          <div class="bar"><div class="fill" style="width:${val}%"></div></div>
          <strong>${val}%</strong>
        </div>`
    })
    .join('')

  const html = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8" />
<title>ASTER ODYSSEY — AI STEM Certificate</title>
<style>
  body { margin: 0; padding: 32px; background: #040712; color: #f8fafc; font-family: system-ui, -apple-system, sans-serif; display: grid; place-items: center; min-height: 100vh; }
  .cert { max-width: 780px; width: 100%; padding: 44px 48px; border-radius: 18px; border: 2px solid #fb923c; background: linear-gradient(155deg, #0b1326 0%, #0f172a 60%, #1c1018 100%); box-shadow: 0 24px 64px rgba(0,0,0,0.6); }
  .eyebrow { color: #38bdf8; font-size: 12px; letter-spacing: 0.24em; text-transform: uppercase; font-weight: 700; }
  h1 { margin: 10px 0 4px; font-size: 38px; letter-spacing: 0.1em; color: #fff; }
  .subtitle { color: #fb923c; font-weight: 700; letter-spacing: 0.14em; font-size: 13px; text-transform: uppercase; }
  .recipient { margin: 28px 0 10px; font-size: 14px; color: #94a3b8; }
  .name { font-size: 32px; font-weight: 800; color: #fde68a; margin: 0 0 16px; }
  .stats { display: grid; grid-template-columns: repeat(3, 1fr); gap: 14px; margin: 22px 0; }
  .stat { padding: 14px; border-radius: 10px; background: rgba(15,23,42,0.8); border: 1px solid rgba(56,189,248,0.28); }
  .stat small { display: block; color: #94a3b8; font-size: 11px; text-transform: uppercase; letter-spacing: 0.1em; }
  .stat strong { font-size: 20px; color: #fff; }
  .domains { margin-top: 22px; display: grid; gap: 10px; }
  .row { display: grid; grid-template-columns: 240px 1fr 48px; align-items: center; gap: 12px; font-size: 13px; }
  .bar { height: 9px; border-radius: 999px; background: rgba(148,163,184,0.2); overflow: hidden; }
  .fill { height: 100%; border-radius: 999px; background: linear-gradient(90deg, #38bdf8, #fb923c); }
  .footer { margin-top: 30px; padding-top: 18px; border-top: 1px solid rgba(148,163,184,0.25); display: flex; justify-content: space-between; font-size: 12px; color: #94a3b8; }
  .btn { margin-top: 20px; padding: 10px 22px; border: 0; border-radius: 8px; background: #fb923c; color: #0b0f19; font-weight: 800; cursor: pointer; }
  @media print { .btn { display: none; } body { background: #fff; padding: 0; } }
</style>
</head>
<body>
  <article class="cert">
    <div class="eyebrow">ASSTROSS · ASTER ODYSSEY · NASA-GROUNDED AI STEM PROGRAM</div>
    <h1>CERTIFICATE OF MISSION EXCELLENCE</h1>
    <div class="subtitle">Verified by AstroBot AI 2.0 Adaptive Telemetry Engine</div>
    <p class="recipient">Awarded to Cadet Commander</p>
    <h2 class="name">${params.cadetName.replace(/</g, '&lt;')}</h2>
    <div class="stats">
      <div class="stat"><small>Assigned Rank</small><strong>${rank}</strong></div>
      <div class="stat"><small>Campaign Progress</small><strong>${params.completedCount} / ${params.totalCampaign} (${pct}%)</strong></div>
      <div class="stat"><small>Pass Standard</small><strong>700+ / 1000</strong></div>
    </div>
    <div class="domains">${domainRows}</div>
    <div class="footer">
      <span>Issued: ${dateStr}</span>
      <span>Aster Odyssey · Deep-Space Simulation &amp; AI Copilot</span>
    </div>
    <button class="btn" onclick="window.print()">Print / Save as PDF</button>
  </article>
</body>
</html>`

  const win = window.open('', '_blank', 'noopener,noreferrer,width=900,height=780')
  if (win) {
    win.document.write(html)
    win.document.close()
  }
}
