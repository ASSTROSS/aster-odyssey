import { applyEffects, ALL_RESOURCE_KEYS, hasExhaustedResource } from '../game/resourceEngine'
import { buildMissionBrief, PASSING_MISSION_SCORE } from '../game/briefBuilder'
import type {
  ChoiceRecord,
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

export interface AdaptiveDirectorState {
  mode: 'support' | 'balanced' | 'commander'
  badgeLabel: string
  coachMessage: string
  autoExpandRiskScan: boolean
  tightestResource: ResourceKey
  tightestValue: number
}

/**
 * Real-time Adaptive Gameplay Director (Track 1 Adaptive Gameplay + Track 2 Human-in-the-Loop):
 * Dynamically adapts coaching depth and risk visibility based on live colony telemetry.
 */
export function evaluateAdaptiveGameplayDirector(
  resources: Resources,
  language: BotLanguage = 'en',
): AdaptiveDirectorState {
  const entries = ALL_RESOURCE_KEYS.map((key) => ({ key, value: resources[key] })).sort(
    (a, b) => a.value - b.value,
  )
  const tightest = entries[0]
  const avg = Math.round(entries.reduce((sum, e) => sum + e.value, 0) / entries.length)
  const labels = language === 'ar' ? RES_AR : RES_EN
  const tightestName = labels[tightest.key]

  if (tightest.value < 48 || avg < 58) {
    return {
      mode: 'support',
      badgeLabel: language === 'ar' ? '🧠 توجيه تكيّفي: وضع الدعم' : '🧠 AI ADAPTIVE · SUPPORT MODE',
      coachMessage:
        language === 'ar'
          ? `رصد المخرج التكيّفي انخفاض ${tightestName} إلى ${tightest.value}% — تم تنشيط الدعم الهندسي لتجنّب الانهيار المتسلسل وحماية بوابة الـ 700+ مع إبقاء القرار بيدك!`
          : `Adaptive Director detected ${tightestName} at ${tightest.value}% — activating protective systems guidance to prevent cascade failure while keeping you in command.`,
      autoExpandRiskScan: true,
      tightestResource: tightest.key,
      tightestValue: tightest.value,
    }
  }

  if (tightest.value >= 68 && avg >= 76) {
    return {
      mode: 'commander',
      badgeLabel: language === 'ar' ? '🧠 توجيه تكيّفي: مستوى القائد' : '🧠 AI ADAPTIVE · COMMANDER FLOW',
      coachMessage:
        language === 'ar'
          ? `أداء ممتاز (متوسط الموارد ${avg}%)! المخرج التكيّفي يقلّل التلميحات المباشرة لتتخذ قراراتك باستقلالية مثل مدير رحلة ناسا.`
          : `Strong telemetry (${avg}% avg)! Adaptive Director steps back to Commander autonomy — optimize long-term margins across all 6 loops.`,
      autoExpandRiskScan: false,
      tightestResource: tightest.key,
      tightestValue: tightest.value,
    }
  }

  return {
    mode: 'balanced',
    badgeLabel: language === 'ar' ? '🧠 توجيه تكيّفي: متوازن' : '🧠 AI ADAPTIVE · BALANCED',
    coachMessage:
      language === 'ar'
        ? `مراقبة حيّة للأنظمة: أضيق هامش حالياً هو ${tightestName} (${tightest.value}%). استخدم AI Risk Scan عند الحاجة قبل تثبيت قرارك.`
        : `Live telemetry active: tightest margin is ${tightestName} (${tightest.value}%). Toggle AI Risk Scan anytime for pre-decision cascade projections.`,
    autoExpandRiskScan: false,
    tightestResource: tightest.key,
    tightestValue: tightest.value,
  }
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
  passesGate: boolean
  pointsShort: number
  wouldUnlockNext: boolean
  explanation: string
}

export interface PassingPathChange {
  stepNumber: number
  eventTitle: string
  chosenLabel: string
  recommendedLabel: string
}

export interface PassingPathPlan {
  changesCount: number
  actualScore: number
  projectedScore: number
  deltaScore: number
  minProjectedResource: number
  changes: PassingPathChange[]
  summary: string
}

export interface FlightDirectorDebrief {
  archetypeId: string
  archetypeTitle: string
  archetypeSummary: string
  skillAxes: SkillAxis[]
  counterfactual: CounterfactualInsight | null
  passingPath: PassingPathPlan | null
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

  const intentionalCrewProtection = choiceHistory.reduce(
    (intent, record) => {
      const event = level.events.find((candidate) => candidate.id === record.eventId)
      const choice = event?.choices.find((candidate) => candidate.id === record.choiceId)
      if ((choice?.effects.radiationProtection ?? 0) > 0) intent.radiation = true
      if ((choice?.effects.oxygen ?? 0) > 0) intent.oxygen = true
      return intent
    },
    { radiation: false, oxygen: false },
  )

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
  } else if (
    intentionalCrewProtection.radiation &&
    intentionalCrewProtection.oxygen &&
    finalResources.radiationProtection >= 75 &&
    finalResources.oxygen >= 75
  ) {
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

  // Helper to simulate a full mission run given an array of chosen option indices per event
  const simulateChoiceVector = (choiceIndices: number[]) => {
    let simRes: Resources = { ...level.initialResources }
    const simHistory: ChoiceRecord[] = []
    let simExhausted = false

    for (let i = 0; i < level.events.length; i += 1) {
      const curEv = level.events[i]
      const useOpt = curEv.choices[choiceIndices[i]] ?? curEv.choices[0]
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
    const minProjectedResource = Math.min(...ALL_RESOURCE_KEYS.map((k) => simRes[k]))
    return { simBrief, simExhausted, minProjectedResource }
  }

  // Baseline chosen option index per event
  const baselineIndices: number[] = level.events.map((curEv, i) => {
    const origRec = choiceHistory[i]
    const idx = origRec ? curEv.choices.findIndex((c) => c.id === origRec.choiceId) : -1
    if (idx >= 0) return idx
    const optIdx = curEv.choices.findIndex((c) => c.isOptimalHint)
    return optIdx >= 0 ? optIdx : 0
  })

  // Exact Counterfactual "What-If" Simulation:
  // Find the single suboptimal decision whose swap yields the largest score boost,
  // prioritizing single swaps that clear the 700+ pass gate safely!
  let bestCounterfactual: CounterfactualInsight | null = null
  const needsPassGate = isStabilization || actualScore < PASSING_MISSION_SCORE

  if (choiceHistory.length > 0 && optimalHits < totalEvents) {
    for (let swapIdx = 0; swapIdx < choiceHistory.length; swapIdx += 1) {
      const rec = choiceHistory[swapIdx]
      const ev = level.events.find((e) => e.id === rec.eventId)
      const chosenOpt = ev?.choices.find((c) => c.id === rec.choiceId)
      const optimalOptIdx = ev ? ev.choices.findIndex((c) => c.isOptimalHint) : -1
      const optimalOpt = optimalOptIdx >= 0 && ev ? ev.choices[optimalOptIdx] : undefined
      if (!ev || !chosenOpt || !optimalOpt || chosenOpt.id === optimalOpt.id) continue

      const swapped = [...baselineIndices]
      swapped[swapIdx] = optimalOptIdx
      const { simBrief, simExhausted } = simulateChoiceVector(swapped)
      const delta = simBrief.planningScore - actualScore
      const passesGate = !simExhausted && simBrief.planningScore >= PASSING_MISSION_SCORE
      const pointsShort = simExhausted
        ? PASSING_MISSION_SCORE
        : Math.max(0, PASSING_MISSION_SCORE - simBrief.planningScore)
      const wouldUnlockNext = needsPassGate && passesGate

      if (
        delta > 0 &&
        (!bestCounterfactual ||
          (wouldUnlockNext && !bestCounterfactual.wouldUnlockNext) ||
          (wouldUnlockNext === bestCounterfactual.wouldUnlockNext && delta > bestCounterfactual.deltaScore))
      ) {
        const gateNoteEn: string = wouldUnlockNext
          ? ' and unlocked the next mission!'
          : needsPassGate && pointsShort > 0
            ? ` (${simBrief.planningScore} / ${PASSING_MISSION_SCORE} — still ${pointsShort} pts short; see the full passing path below).`
            : '!'
        const gateNoteAr: string = wouldUnlockNext
          ? ' وفتح المهمة التالية فوراً!'
          : needsPassGate && pointsShort > 0
            ? ` (${simBrief.planningScore} / ${PASSING_MISSION_SCORE} — لا يزال ينقصك ${pointsShort} نقطة؛ راجع المسار الكامل للاجتياز بالأسفل).`
            : '!'

        bestCounterfactual = {
          eventTitle: ev.title,
          chosenLabel: chosenOpt.label,
          optimalLabel: optimalOpt.label,
          actualScore,
          projectedScore: simBrief.planningScore,
          deltaScore: delta,
          passesGate,
          pointsShort,
          wouldUnlockNext,
          explanation:
            language === 'ar'
              ? `في حدث «${ev.title}»، لو اخترت «${optimalOpt.label}» بدلاً من «${chosenOpt.label}» لارتفع سكورك من ${actualScore} إلى ${simBrief.planningScore} (+${delta} نقطة)${gateNoteAr}`
              : `At "${ev.title}", choosing "${optimalOpt.label}" instead of "${chosenOpt.label}" would have lifted your score from ${actualScore} to ${simBrief.planningScore} (+${delta} pts)${gateNoteEn}`,
        }
      }
    }
  }

  // Exact Smallest Safe Passing Path Solver (1-choice -> 2-choice -> N-choice combinations)
  // Guarantees cadets who scored < 700 or hit stabilization always see a concrete safe path >= 700!
  let passingPath: PassingPathPlan | null = null
  if (needsPassGate && choiceHistory.length > 0 && level.events.length <= 6) {
    let bestCombo: {
      changesCount: number
      projectedScore: number
      minProjectedResource: number
      indices: number[]
    } | null = null

    const searchCombos = (evIdx: number, current: number[], changesSoFar: number) => {
      if (bestCombo && changesSoFar > bestCombo.changesCount) return
      if (evIdx === level.events.length) {
        if (changesSoFar === 0) return
        const { simBrief, simExhausted, minProjectedResource } = simulateChoiceVector(current)
        if (simExhausted || simBrief.planningScore < PASSING_MISSION_SCORE) return
        if (
          !bestCombo ||
          changesSoFar < bestCombo.changesCount ||
          (changesSoFar === bestCombo.changesCount &&
            (simBrief.planningScore > bestCombo.projectedScore ||
              (simBrief.planningScore === bestCombo.projectedScore &&
                minProjectedResource > bestCombo.minProjectedResource)))
        ) {
          bestCombo = {
            changesCount: changesSoFar,
            projectedScore: simBrief.planningScore,
            minProjectedResource,
            indices: [...current],
          }
        }
        return
      }

      const choices = level.events[evIdx].choices
      const baseIdx = baselineIndices[evIdx]
      // Explore keeping baseline choice first (favors minimum changes)
      current[evIdx] = baseIdx
      searchCombos(evIdx + 1, current, changesSoFar)
      // Then explore alternative choices (optimal first)
      const altIndices = choices
        .map((_, idx) => idx)
        .filter((idx) => idx !== baseIdx)
        .sort((a, b) => Number(Boolean(choices[b].isOptimalHint)) - Number(Boolean(choices[a].isOptimalHint)))
      for (const altIdx of altIndices) {
        current[evIdx] = altIdx
        searchCombos(evIdx + 1, current, changesSoFar + 1)
      }
    }

    searchCombos(0, [...baselineIndices], 0)

    if (bestCombo) {
      const winner = bestCombo as {
        changesCount: number
        projectedScore: number
        minProjectedResource: number
        indices: number[]
      }
      const changes: PassingPathChange[] = []
      for (let i = 0; i < level.events.length; i += 1) {
        if (winner.indices[i] !== baselineIndices[i]) {
          const ev = level.events[i]
          const oldOpt = ev.choices[baselineIndices[i]]
          const newOpt = ev.choices[winner.indices[i]]
          changes.push({
            stepNumber: i + 1,
            eventTitle: ev.title,
            chosenLabel: oldOpt?.label ?? 'Previous choice',
            recommendedLabel: newOpt?.label ?? 'Optimal choice',
          })
        }
      }
      const deltaScore = winner.projectedScore - actualScore
      passingPath = {
        changesCount: changes.length,
        actualScore,
        projectedScore: winner.projectedScore,
        deltaScore,
        minProjectedResource: winner.minProjectedResource,
        changes,
        summary:
          language === 'ar'
            ? `تعديل ${changes.length === 1 ? 'قرار واحد' : `${changes.length} قرارات`} فقط يرفع سكورك من ${actualScore} إلى ${winner.projectedScore}/1000 (+${deltaScore} نقطة) بأقل مورد آمن ${winner.minProjectedResource}% ويفتح المهمة التالية!`
            : `Adjusting just ${changes.length} ${changes.length === 1 ? 'decision' : 'decisions'} raises your score from ${actualScore} to ${winner.projectedScore}/1000 (+${deltaScore} pts, lowest resource ${winner.minProjectedResource}%) and unlocks the next mission!`,
      }
    }
  }

  const voiceScript =
    language === 'ar'
      ? `تقرير مدير الرحلة الذكي. حصلت على ${actualScore} من 1000 نقطة بتصنيف ${archetypeTitle}، ونسبة دقة القرارات ${optimalHitRatePct} في المئة. ${passingPath ? passingPath.summary : bestCounterfactual ? bestCounterfactual.explanation : archetypeSummary}`
      : `AI Flight Director Debrief for ${level.title}. Final score: ${actualScore} out of 1000. Archetype: ${archetypeTitle}, with ${optimalHitRatePct}% optimal decision accuracy. ${passingPath ? passingPath.summary : bestCounterfactual ? bestCounterfactual.explanation : archetypeSummary}`

  return {
    archetypeId,
    archetypeTitle,
    archetypeSummary,
    skillAxes,
    counterfactual: bestCounterfactual,
    passingPath,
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

export interface AiMissionBlueprintPreview {
  missionTitle: string
  destinationName: string
  environmentTag: string
  nasaDatasets: string[]
  phaseHeadlines: [string, string, string]
  passingScore: number
}

interface DestinationPhysics {
  name: string
  shortEnv: string
  envBrief: string
  resourceMod: Partial<Record<ResourceKey, number>>
}

const DESTINATION_PHYSICS: Record<AiMissionDestination, DestinationPhysics> = {
  'mars-canyon': {
    name: 'Valles Marineris Outpost (Mars)',
    shortEnv: '0.38G · 95% CO₂ · 43% Solar · 12m Light Delay',
    envBrief:
      'Deep inside Valles Marineris canyon on Mars (0.38G gravity, thin CO₂ air, 43% Earth sunlight, and 4–20 min radio delay to Earth).',
    resourceMod: { energy: -2, radiationProtection: -2 },
  },
  'lunar-south-pole': {
    name: 'Shackleton Crater Rim Base (Moon)',
    shortEnv: '0.16G · Vacuum · -200°C PSR · 1.3s Delay',
    envBrief:
      'Perched on the sunlit rim of Shackleton Crater near the Lunar South Pole (-200°C Permanently Shadowed Regions, abrasive lunar regolith, zero atmosphere).',
    resourceMod: { temperature: -3, water: +2, radiationProtection: -3 },
  },
  'earth-orbit': {
    name: 'LEO Orbital Research Station (400 km)',
    shortEnv: 'Microgravity · 28,000 km/h · 16 Orbits/Day',
    envBrief:
      'Orbiting 400 km above Earth at 7.8 km/s (microgravity, 45-minute eclipse cycles, South Atlantic Anomaly radiation passes, and tracked orbital debris).',
    resourceMod: { oxygen: -2, energy: +3, food: -2 },
  },
}

interface HazardBlueprint {
  title: string
  sceneStatus: SceneStatus
  facts: string[]
  datasets: string[]
  buildEvents: (id: string, dest: DestinationPhysics) => EngineEvent[]
}

const HAZARD_BLUEPRINTS: Record<AiMissionHazard, HazardBlueprint> = {
  'solar-storm': {
    title: 'X4.2 Solar Flare & Proton Surge',
    sceneStatus: 'radiation_alert',
    facts: ['NASA-RADIATION', 'NASA-THERMAL', 'NASA-ECLSS'],
    datasets: ['NASA DONKI (FLR/SEP)', 'Curiosity RAD / RadLab', 'GOES X-Ray'],
    buildEvents: (id, dest) => [
      {
        id: `${id}-e1`,
        title: 'GOES X4.2 Flare — Incoming SEP Particle Front',
        prompt: `NASA DONKI flags an X4.2 solar flare and fast Solar Energetic Particles arriving at ${dest.name} within 22 minutes. How do you shield the crew first?`,
        pipIntro: `Radiation alert at ${dest.name}! Hydrogen-rich water walls and inner storm shelters block high-energy protons with far less power draw than active coils.`,
        sceneStatus: 'radiation_alert',
        highlightModule: 'habitat',
        openingEffects: { radiationProtection: -16, energy: -5 },
        choices: [
          {
            id: `${id}-e1-c1`,
            label: 'Seal crew inside water-lined storm shelter & lower cabin load',
            preview: '+18 Radiation, -4 Energy, -2 Food',
            effects: { radiationProtection: 18, energy: -4, food: -2 },
            consequence:
              'Water-jacketed shelter walls attenuated incoming SEP protons by 74% while preserving main battery reserves for the storm peak.',
            scienceFactIds: ['NASA-RADIATION'],
            isOptimalHint: true,
          },
          {
            id: `${id}-e1-c2`,
            label: 'Energize active electromagnetic roof deflectors at max wattage',
            preview: '+14 Radiation, -18 Energy, -6 Thermal',
            effects: { radiationProtection: 14, energy: -18, temperature: -6 },
            consequence:
              'Active shielding held radiation down, but massive current spikes drained main batteries and tripped thermal heaters.',
            scienceFactIds: ['NASA-RADIATION'],
          },
          {
            id: `${id}-e1-c3`,
            label: 'Delay shelter lockdown to finish exterior science collection',
            preview: '-12 Radiation, -6 Oxygen, +3 Energy',
            effects: { radiationProtection: -12, oxygen: -6, energy: 3 },
            consequence:
              'Fast-arriving solar protons spiked crew dosimeters into the warning band before airlocks sealed.',
            scienceFactIds: ['NASA-RADIATION'],
          },
        ],
      },
      {
        id: `${id}-e2`,
        title: 'Single-Event Avionics Upset & Radio Blackout',
        prompt: `Charged solar particles trigger bit-flips in the comms controller at ${dest.name}, causing telemetry noise and thermal sensor drift. What is your engineering response?`,
        pipIntro: `Space radiation causes Single-Event Upsets (SEUs) in non-hardened electronics. Store-and-forward mode protects power and data integrity!`,
        sceneStatus: 'radiation_alert',
        highlightModule: 'communications',
        openingEffects: { energy: -6, temperature: -6 },
        choices: [
          {
            id: `${id}-e2-c1`,
            label: 'Switch to Rad-Hard safe bus & buffer telemetry until storm passes',
            preview: '+9 Energy, +9 Thermal, +6 Radiation',
            effects: { energy: 9, temperature: 9, radiationProtection: 6 },
            consequence:
              'Triple-redundant Rad-Hard avionics cleared memory bit-flips cleanly and held thermal loops rock-steady during the RF blackout.',
            scienceFactIds: ['NASA-THERMAL', 'NASA-RADIATION'],
            isOptimalHint: true,
          },
          {
            id: `${id}-e2-c2`,
            label: 'Boost transmitter amplifier to 200% to punch through solar noise',
            preview: '-16 Energy, -8 Thermal, -4 Water',
            effects: { energy: -16, temperature: -8, water: -4 },
            consequence:
              'High-wattage RF transmission overheated the power amplifier and failed to beat the ionospheric noise floor.',
            scienceFactIds: ['NASA-THERMAL'],
          },
          {
            id: `${id}-e2-c3`,
            label: 'Hard-reboot the entire habitat power grid during peak flux',
            preview: '-10 Oxygen, -10 Thermal, -6 Water',
            effects: { oxygen: -10, temperature: -10, water: -6 },
            consequence:
              'Cold-restarting life support mid-storm paused CO₂ scrubbers and dropped cabin warmth rapidly.',
            scienceFactIds: ['NASA-ECLSS'],
          },
        ],
      },
      {
        id: `${id}-e3`,
        title: 'Post-Storm RadLab Audit & Grid Re-Synchronization',
        prompt: `Proton flux is subsiding across ${dest.name}. How do you bring science modules back online and report crew dosimetry to Earth?`,
        pipIntro: `Verify RadLab dose rates and stagger power restoration so batteries recharge cleanly above safety margins.`,
        sceneStatus: 'restored',
        highlightModule: 'solar',
        choices: [
          {
            id: `${id}-e3-c1`,
            label: 'Run RadLab dosimetry check & stagger solar array re-engagement',
            preview: '+8 Energy, +8 Radiation, +6 Oxygen, +4 Water',
            effects: { energy: 8, radiationProtection: 8, oxygen: 6, water: 4 },
            consequence:
              'Staged re-synchronization avoided bus brownouts, confirmed safe RadLab readings, and restored full colony operations!',
            scienceFactIds: ['NASA-RADIATION', 'NASA-ECLSS'],
            isOptimalHint: true,
          },
          {
            id: `${id}-e3-c2`,
            label: 'Re-engage all labs, heaters, and pumps simultaneously',
            preview: '-14 Energy, -6 Thermal',
            effects: { energy: -14, temperature: -6 },
            consequence:
              'Simultaneous inrush current tripped breaker relays and drained reserve battery packs.',
            scienceFactIds: ['NASA-ECLSS'],
          },
          {
            id: `${id}-e3-c3`,
            label: 'Keep crew sealed in storm shelter for an extra 24 hours',
            preview: '-10 Food, -10 Oxygen, -6 Water',
            effects: { food: -10, oxygen: -10, water: -6 },
            consequence:
              'Unnecessary extended lockdown consumed extra shelter air and rations after the skies were already clear.',
            scienceFactIds: ['NASA-ECLSS'],
          },
        ],
      },
    ],
  },

  'life-support-leak': {
    title: 'ECLSS Pressure Drop & Water Loop Cascade',
    sceneStatus: 'oxygen_alert',
    facts: ['NASA-ECLSS', 'NASA-OXYGEN', 'NASA-PLANTS'],
    datasets: ['NASA ISS ECLSS', 'Perseverance MOXIE', 'OSDR EDA Cabin CO₂'],
    buildEvents: (id, dest) => [
      {
        id: `${id}-e1`,
        title: 'Bulkhead Micro-Leak & Cabin CO₂ Spike (3,900 ppm)',
        prompt: `Pressure transducers at ${dest.name} detect a steady cabin air leak while OSDR sensors show CO₂ climbing toward 3,900 ppm. What comes first?`,
        pipIntro: `Remember NASA ECLSS flight rules: reserve oxygen refills air temporarily, but only isolating the leak stops pressure loss!`,
        sceneStatus: 'oxygen_alert',
        highlightModule: 'oxygen',
        openingEffects: { oxygen: -15, temperature: -5 },
        choices: [
          {
            id: `${id}-e1-c1`,
            label: 'Isolate affected bulkhead & ramp CO₂ scrubber + O₂ electrolysis',
            preview: '+16 Oxygen, +4 Thermal, -5 Energy',
            effects: { oxygen: 16, temperature: 4, energy: -5 },
            consequence:
              'Closing the sector isolation valve halted pressure loss immediately while dual scrubbers pulled cabin CO₂ back under 2,500 ppm.',
            scienceFactIds: ['NASA-ECLSS', 'NASA-OXYGEN'],
            isOptimalHint: true,
          },
          {
            id: `${id}-e1-c2`,
            label: 'Open high-pressure reserve O₂ tanks without sealing bulkhead',
            preview: '+8 Oxygen, -14 Energy, -8 Thermal',
            effects: { oxygen: 8, energy: -14, temperature: -8 },
            consequence:
              'Fresh oxygen temporarily lifted pressure, but valuable gas continued venting through the unsealed gasket.',
            scienceFactIds: ['NASA-OXYGEN'],
          },
          {
            id: `${id}-e1-c3`,
            label: 'Throttle down air circulation fans to save battery power',
            preview: '-12 Oxygen, +4 Energy, -8 Thermal',
            effects: { oxygen: -12, energy: 4, temperature: -8 },
            consequence:
              'Low airflow allowed stagnant CO₂ pockets to form around crew quarters, triggering severe fatigue alerts.',
            scienceFactIds: ['NASA-ECLSS'],
          },
        ],
      },
      {
        id: `${id}-e2`,
        title: 'Water Recovery Brine Clog & Hydroponic Stress',
        prompt: `The pressure transient fouled the primary distillation filter at ${dest.name}, dropping water recycling below 98% and stressing bio-dome crops.`,
        pipIntro: `On deep-space outposts, ECLSS water recycling and hydroponic transpiration work as one closed loop!`,
        sceneStatus: 'oxygen_alert',
        highlightModule: 'water',
        openingEffects: { water: -12, food: -6 },
        choices: [
          {
            id: `${id}-e2-c1`,
            label: 'Switch to backup rotary separator & meter hydroponic misting',
            preview: '+14 Water, +8 Food, -4 Energy',
            effects: { water: 14, food: 8, energy: -4 },
            consequence:
              'Backup distillation restored 98% water recovery while metered root misting saved the greenhouse harvest and recaptured humidity!',
            scienceFactIds: ['NASA-ECLSS', 'NASA-PLANTS'],
            isOptimalHint: true,
          },
          {
            id: `${id}-e2-c2`,
            label: 'Cut greenhouse irrigation completely to hoard drinking water',
            preview: '+8 Water, -16 Food, -6 Oxygen',
            effects: { water: 8, food: -16, oxygen: -6 },
            consequence:
              'Drinking tanks stabilized, but wilted crops stopped producing supplemental oxygen and reduced crew food reserves.',
            scienceFactIds: ['NASA-PLANTS'],
          },
          {
            id: `${id}-e2-c3`,
            label: 'Backflush clogged filter with high-pressure potable water',
            preview: '-10 Water, -12 Energy',
            effects: { water: -10, energy: -12 },
            consequence:
              'High-pressure flushing wasted precious drinking reserves and strained the auxiliary pump motor.',
            scienceFactIds: ['NASA-ECLSS'],
          },
        ],
      },
      {
        id: `${id}-e3`,
        title: 'Ultrasonic Seal Patch & Closed-Loop Certification',
        prompt: `Telemetry locates the hairline valve seal fracture at ${dest.name}. Choose the final repair protocol to certify airtight status.`,
        pipIntro: `A verified composite seal plus pressure-decay test ensures the habitat stays airtight for months.`,
        sceneStatus: 'restored',
        highlightModule: 'greenhouse',
        choices: [
          {
            id: `${id}-e3-c1`,
            label: 'Apply composite resin patch, pressure-test & sync Veggie O₂ loop',
            preview: '+10 Oxygen, +8 Water, +6 Food, +4 Energy',
            effects: { oxygen: 10, water: 8, food: 6, energy: 4 },
            consequence:
              'Zero leak rate verified on ultrasonic scan! Closed-loop air, water, and greenhouse oxygen production are back at 100% nominal.',
            scienceFactIds: ['NASA-ECLSS', 'NASA-PLANTS'],
            isOptimalHint: true,
          },
          {
            id: `${id}-e3-c2`,
            label: 'Ignite backup chemical oxygen candles & defer valve repair',
            preview: '+4 Oxygen, -14 Thermal, -10 Energy',
            effects: { oxygen: 4, temperature: -14, energy: -10 },
            consequence:
              'Exothermic chemical candles added excess cabin heat and left the underlying seal weak.',
            scienceFactIds: ['NASA-OXYGEN'],
          },
          {
            id: `${id}-e3-c3`,
            label: 'Leave sector depressurized indefinitely',
            preview: '-12 Food, -10 Water, -6 Thermal',
            effects: { food: -12, water: -10, temperature: -6 },
            consequence:
              'Abandoning the bay cut off half the storage racks and unbalanced habitat thermal control.',
            scienceFactIds: ['NASA-ECLSS'],
          },
        ],
      },
    ],
  },

  'dust-blackout': {
    title: 'Tau-4.5 Dust Storm & Solar Blackout',
    sceneStatus: 'dust',
    facts: ['NASA-DUST', 'NASA-THERMAL', 'NASA-PLANTS'],
    datasets: ['Perseverance MEDA (Tau)', 'InSight Weather Archive', 'NASA Veggie LEDs'],
    buildEvents: (id, dest) => [
      {
        id: `${id}-e1`,
        title: 'Optical Depth Tau 4.5 — Solar Output Plummets 78%',
        prompt: `MEDA optical sensors at ${dest.name} report sky opacity jumping to Tau 4.5. Solar generation collapses while wind-blown dust coats every panel!`,
        pipIntro: `This is what silenced Opportunity and InSight! Protect battery State-of-Charge immediately while reducing dust buildup.`,
        sceneStatus: 'dust',
        highlightModule: 'solar',
        openingEffects: { energy: -16, temperature: -6 },
        choices: [
          {
            id: `${id}-e1-c1`,
            label: 'Tilt arrays steeply to shed dust & activate low-power survival bus',
            preview: '+16 Energy, +6 Thermal, -3 Food',
            effects: { energy: 16, temperature: 6, food: -3 },
            consequence:
              'Steep tilt angles let winds scour fine iron-oxide dust off panel glass while survival load-shedding preserved battery charge!',
            scienceFactIds: ['NASA-DUST'],
            isOptimalHint: true,
          },
          {
            id: `${id}-e1-c2`,
            label: 'Dispatch exterior maintenance rover into zero-visibility gusts',
            preview: '-14 Energy, -10 Radiation, -6 Thermal',
            effects: { energy: -14, radiationProtection: -10, temperature: -6 },
            consequence:
              'Zero-visibility dust blinded rover cameras and forced a high-wattage emergency recovery tow.',
            scienceFactIds: ['NASA-DUST'],
          },
          {
            id: `${id}-e1-c3`,
            label: 'Keep all research labs running normally off main batteries',
            preview: '-18 Energy, -8 Water',
            effects: { energy: -18, water: -8 },
            consequence:
              'Running full science load during a blackout rapidly drained main battery banks toward critical levels.',
            scienceFactIds: ['NASA-DUST'],
          },
        ],
      },
      {
        id: `${id}-e2`,
        title: '-95°C Storm Night & Thermal Insulation Pinch',
        prompt: `Blocked sunlight drives exterior temperatures at ${dest.name} down toward -95°C. Heaters are pulling dangerous wattage from reserve batteries.`,
        pipIntro: `Consolidating heat into the core habitat module and using waste avionics heat saves huge battery power!`,
        sceneStatus: 'dust',
        highlightModule: 'habitat',
        openingEffects: { temperature: -12, energy: -5 },
        choices: [
          {
            id: `${id}-e2-c1`,
            label: 'Consolidate crew in core hub & route avionics waste heat to pipes',
            preview: '+15 Thermal, +8 Energy, +4 Water',
            effects: { temperature: 15, energy: 8, water: 4 },
            consequence:
              'Smart thermal zoning prevented water pipe freezing and reclaimed electronics heat without draining batteries!',
            scienceFactIds: ['NASA-THERMAL'],
            isOptimalHint: true,
          },
          {
            id: `${id}-e2-c2`,
            label: 'Run resistance heaters at 100% across every empty airlock',
            preview: '+8 Thermal, -18 Energy',
            effects: { temperature: 8, energy: -18 },
            consequence:
              'Heating unoccupied corridors exhausted nearly a fifth of remaining electrical reserves overnight.',
            scienceFactIds: ['NASA-THERMAL'],
          },
          {
            id: `${id}-e2-c3`,
            label: 'Turn off bio-dome thermal loop completely',
            preview: '+4 Energy, -14 Food, -10 Water',
            effects: { energy: 4, food: -14, water: -10 },
            consequence:
              'Sub-zero frost cracked hydroponic feed lines and ruined active lettuce trays.',
            scienceFactIds: ['NASA-PLANTS', 'NASA-THERMAL'],
          },
        ],
      },
      {
        id: `${id}-e3`,
        title: 'Storm Clearing — Electrostatic Sweep & Veggie Recovery',
        prompt: `Tau opacity is dropping back below 1.2 at ${dest.name}. How do you restore solar arrays and revive greenhouse photosynthesis?`,
        pipIntro: `Tuned Red+Blue Veggie LEDs maximize plant recovery per watt while electrostatic dust shields restore solar efficiency!`,
        sceneStatus: 'restored',
        highlightModule: 'greenhouse',
        choices: [
          {
            id: `${id}-e3-c1`,
            label: 'Pulse electrostatic panel cleaners & run tuned Red/Blue LED cycle',
            preview: '+10 Energy, +10 Food, +6 Oxygen, +6 Thermal',
            effects: { energy: 10, food: 10, oxygen: 6, temperature: 6 },
            consequence:
              'Electrostatic dust repulsion lifted solar efficiency to 96% and tuned Red/Blue LEDs revived crop growth at minimal power!',
            scienceFactIds: ['NASA-DUST', 'NASA-PLANTS'],
            isOptimalHint: true,
          },
          {
            id: `${id}-e3-c2`,
            label: 'Wash exterior solar panels with precious habitat water',
            preview: '+6 Energy, -18 Water, -8 Thermal',
            effects: { energy: 6, water: -18, temperature: -8 },
            consequence:
              'Water froze instantaneously on sub-zero glass, forming an icy dust crust and wasting drinking supplies!',
            scienceFactIds: ['NASA-DUST', 'NASA-THERMAL'],
          },
          {
            id: `${id}-e3-c3`,
            label: 'Leave panels dusty and wait weeks for natural wind gusts',
            preview: '-12 Energy, -10 Food',
            effects: { energy: -12, food: -10 },
            consequence:
              'Thick dust film kept power generation starved long after the storm passed.',
            scienceFactIds: ['NASA-DUST'],
          },
        ],
      },
    ],
  },

  'orbital-debris': {
    title: 'High-Speed Conjunction & Debris Avoidance',
    sceneStatus: 'radiation_alert',
    facts: ['NASA-ECLSS', 'NASA-RADIATION', 'NASA-OXYGEN'],
    datasets: ['NASA CARA (CDM / Pc)', 'NASA EVOLVE Model', 'Space-Track TLE'],
    buildEvents: (id, dest) => [
      {
        id: `${id}-e1`,
        title: 'CDM Alert: Pc = 1 in 2,400 (Threshold Exceeded)',
        prompt: `Tracking radar sends a Conjunction Data Message near ${dest.name}: an untracked booster fragment at 10 km/s relative velocity pushes Collision Probability (Pc) past NASA’s 1-in-10,000 action threshold!`,
        pipIntro: `NASA CARA flight rules: when Pc exceeds 1 in 10,000, request refined TLE tracking and execute the smallest precise burn that clears the risk box!`,
        sceneStatus: 'radiation_alert',
        highlightModule: 'communications',
        openingEffects: { energy: -10, radiationProtection: -8 },
        choices: [
          {
            id: `${id}-e1-c1`,
            label: 'Pull refined CARA tracking update & execute minimal 0.6 m/s trim burn',
            preview: '+14 Radiation, +6 Energy, +4 Oxygen',
            effects: { radiationProtection: 14, energy: 6, oxygen: 4 },
            consequence:
              'Refined radar tracking shrank uncertainty (preventing Pc dilution) and a crisp 0.6 m/s thruster pulse dropped collision odds below 1 in 10 million!',
            scienceFactIds: ['NASA-RADIATION'],
            isOptimalHint: true,
          },
          {
            id: `${id}-e1-c2`,
            label: 'Fire maximum emergency retrograde burn without updated TLEs',
            preview: '+8 Radiation, -18 Energy, -8 Thermal',
            effects: { radiationProtection: 8, energy: -18, temperature: -8 },
            consequence:
              'Oversized thruster burn wasted propellant, disturbed thermal attitude, and pushed the craft toward secondary debris lanes.',
            scienceFactIds: ['NASA-RADIATION'],
          },
          {
            id: `${id}-e1-c3`,
            label: 'Ignore the Conjunction Data Message to preserve propellant',
            preview: '-16 Radiation, -10 Oxygen',
            effects: { radiationProtection: -16, oxygen: -10 },
            consequence:
              'A close debris flyby forced emergency hatch sealing and rattled exterior hull micrometeoroid sensors!',
            scienceFactIds: ['NASA-ECLSS'],
          },
        ],
      },
      {
        id: `${id}-e2`,
        title: 'Secondary Micro-Fragment Cloud & Hull Attitude Trim',
        prompt: `EVOLVE debris models warn of fine secondary shrapnel crossing the corridor near ${dest.name}. How do you orient delicate solar arrays and radiators?`,
        pipIntro: `Feathering solar wings edge-on and facing reinforced Whipple shields into the velocity vector slashes impact cross-section!`,
        sceneStatus: 'radiation_alert',
        highlightModule: 'rover',
        openingEffects: { energy: -6, temperature: -6 },
        choices: [
          {
            id: `${id}-e2-c1`,
            label: 'Face Whipple shield forward & feather solar wings edge-on',
            preview: '+12 Radiation, +8 Thermal, +4 Energy',
            effects: { radiationProtection: 12, temperature: 8, energy: 4 },
            consequence:
              'Minimal cross-section attitude kept solar cells and radiator loops completely unscathed as micro-fragments passed safely!',
            scienceFactIds: ['NASA-RADIATION', 'NASA-THERMAL'],
            isOptimalHint: true,
          },
          {
            id: `${id}-e2-c2`,
            label: 'Keep wide solar panels broadside to maximize battery charging',
            preview: '+4 Energy, -16 Radiation, -10 Thermal',
            effects: { energy: 4, radiationProtection: -16, temperature: -10 },
            consequence:
              'Paint-fleck impacts pitted radiator coatings and triggered immediate attitude-control alerts.',
            scienceFactIds: ['NASA-RADIATION'],
          },
          {
            id: `${id}-e2-c3`,
            label: 'Vent cabin atmosphere partially to lower hull pressure stress',
            preview: '-16 Oxygen, -10 Water',
            effects: { oxygen: -16, water: -10 },
            consequence:
              'Premature depressurization wasted breathable air and halted crew science operations needlessly.',
            scienceFactIds: ['NASA-ECLSS'],
          },
        ],
      },
      {
        id: `${id}-e3`,
        title: 'Post-Conjunction Orbit Circularization & CARA Handshake',
        prompt: `The debris window has cleared at ${dest.name}. Finalize orbital trim and resume Earth science downlinks.`,
        pipIntro: `Confirm clean TLE orbital elements with CARA and restore nominal sun-tracking attitude.`,
        sceneStatus: 'restored',
        highlightModule: 'solar',
        choices: [
          {
            id: `${id}-e3-c1`,
            label: 'Execute precision RCS circularization & transmit updated TLE to CARA',
            preview: '+10 Energy, +8 Oxygen, +8 Water, +6 Thermal',
            effects: { energy: 10, oxygen: 8, water: 8, temperature: 6 },
            consequence:
              'CARA confirmed all-clear orbital elements! Sun-tracking arrays locked back on and all 6 habitat loops are green.',
            scienceFactIds: ['NASA-ECLSS', 'NASA-OXYGEN'],
            isOptimalHint: true,
          },
          {
            id: `${id}-e3-c2`,
            label: 'Skip orbital trim and drift in an eccentric ellipse',
            preview: '-12 Energy, -10 Thermal, -6 Food',
            effects: { energy: -12, temperature: -10, food: -6 },
            consequence:
              'Longer eclipse passes drained batteries and disrupted scheduled communications windows.',
            scienceFactIds: ['NASA-THERMAL'],
          },
          {
            id: `${id}-e3-c3`,
            label: 'Fire main thruster at full thrust to jump 40 km higher',
            preview: '-16 Energy, -10 Radiation',
            effects: { energy: -16, radiationProtection: -10 },
            consequence:
              'Jumping altitude burned critical reserves and moved into a busier satellite shell.',
            scienceFactIds: ['NASA-RADIATION'],
          },
        ],
      },
    ],
  },
}

export function previewAiCrisisMission(params: AiMissionParams): AiMissionBlueprintPreview {
  const dest = DESTINATION_PHYSICS[params.destination]
  const bp = HAZARD_BLUEPRINTS[params.hazard]
  const events = bp.buildEvents('preview', dest)
  return {
    missionTitle: `AI Crisis: ${bp.title}`,
    destinationName: dest.name,
    environmentTag: dest.shortEnv,
    nasaDatasets: bp.datasets,
    phaseHeadlines: [events[0].title, events[1].title, events[2].title],
    passingScore: PASSING_MISSION_SCORE,
  }
}

export function generateAiCrisisMission(params: AiMissionParams): EngineLevel {
  const dest = DESTINATION_PHYSICS[params.destination]
  const bp = HAZARD_BLUEPRINTS[params.hazard]
  const diffOffset = params.difficulty === 'Capstone' ? -7 : params.difficulty === 'Advanced' ? -3 : 1
  const id = `ai-lab-${params.destination}-${params.hazard}-${params.difficulty.toLowerCase()}`

  const clampInit = (base: number, mod = 0) => Math.max(45, Math.min(88, base + diffOffset + mod))

  const initialResources: Resources = {
    oxygen: clampInit(76, dest.resourceMod.oxygen),
    water: clampInit(74, dest.resourceMod.water),
    food: clampInit(73, dest.resourceMod.food),
    energy: clampInit(75, dest.resourceMod.energy),
    radiationProtection: clampInit(76, dest.resourceMod.radiationProtection),
    temperature: clampInit(75, dest.resourceMod.temperature),
  }

  const rawEvents = bp.buildEvents(id, dest)
  const events = rawEvents.map((ev, evIdx) => {
    const shuffled = [...ev.choices]
    for (let i = shuffled.length - 1; i > 0; i -= 1) {
      const j = Math.floor(Math.random() * (i + 1))
      const tmp = shuffled[i]
      shuffled[i] = shuffled[j]
      shuffled[j] = tmp
    }
    // Avoid always landing optimal choice on index 0 across all 3 phases
    if (evIdx === 0 && shuffled.length > 1 && shuffled[0].isOptimalHint) {
      const swapIdx = 1 + Math.floor(Math.random() * (shuffled.length - 1))
      const tmp = shuffled[0]
      shuffled[0] = shuffled[swapIdx]
      shuffled[swapIdx] = tmp
    }
    return { ...ev, choices: shuffled }
  })

  return {
    id,
    levelNumber: 99,
    title: `AI Crisis: ${bp.title}`,
    difficulty: params.difficulty,
    estimatedMinutes: '5–7 min AI-engineered scenario',
    tagline: `${params.difficulty} scenario at ${dest.name} · ${dest.shortEnv}`,
    story: `${dest.envBrief} Survive ${bp.title} using real NASA engineering rules (${bp.datasets.join(', ')}) and clear ${PASSING_MISSION_SCORE}+ points.`,
    pipOpening: `AI Mission Architect online at ${dest.name}! Apply real NASA flight rules from ${bp.datasets[0]} to protect the crew and score ${PASSING_MISSION_SCORE}+.`,
    pipClosing: `Mission accomplished at ${dest.name}! You solved a bespoke ${params.difficulty} NASA crisis scenario with true systems engineering precision.`,
    learningObjectives: [
      `Resolve ${bp.title} at ${dest.name} using real ${bp.datasets[0]} procedures.`,
      `Keep all 6 life-support subsystems healthy and clear ${PASSING_MISSION_SCORE}+ points.`,
    ],
    initialResources,
    initialSceneStatus: bp.sceneStatus,
    activeHighlightResources: [...ALL_RESOURCE_KEYS],
    events,
    briefTryNextTime: `Review how ${bp.datasets.join(' & ')} engineering trade-offs protected your Energy, Radiation, and ECLSS margins at ${dest.name}.`,
    briefScienceFactIds: bp.facts,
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
