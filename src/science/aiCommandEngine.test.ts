import { describe, expect, it } from 'vitest'
import { chunkTextForTts, selectBestBrowserVoice } from '../audio/bilingualSpeech'
import { MISSION_LEVELS } from '../data/levels'
import { PASSING_MISSION_SCORE } from '../game/briefBuilder'
import { applyEffects } from '../game/resourceEngine'
import type { ChoiceRecord } from '../game/types'
import { createDefaultConfig, OBJECTIVES } from '../xploration/catalog'
import { evaluateMission } from '../xploration/simulation'
import {
  analyzeAndOptimizeSpacecraft,
  evaluateAdaptiveGameplayDirector,
  forecastDecisionRisk,
  generateAiCrisisMission,
  generateFlightDirectorDebrief,
  pickAdaptiveQuizIndex,
  previewAiCrisisMission,
  type MasteryMap,
} from './aiCommandEngine'

describe('Championship AI Command Engine', () => {
  it('forecasts decision risk profiles and survival odds accurately in English and Arabic', () => {
    const level = MISSION_LEVELS[0]
    const ev = level.events[0]

    const forecastEn = forecastDecisionRisk(ev.openingEffects, ev.choices, level.initialResources, 'en')
    expect(forecastEn.survivalOddsPct).toBeGreaterThanOrEqual(18)
    expect(forecastEn.survivalOddsPct).toBeLessThanOrEqual(99)
    expect(Object.keys(forecastEn.optionProfiles)).toHaveLength(ev.choices.length)

    const forecastAr = forecastDecisionRisk(ev.openingEffects, ev.choices, {
      oxygen: 22,
      water: 60,
      food: 60,
      energy: 25,
      radiationProtection: 60,
      temperature: 60,
    }, 'ar')
    expect(forecastAr.cascadeRisk).toBe('CRITICAL')
    expect(forecastAr.headline).toMatch(/تنبيه AI/)
  })

  it('generates 6-axis AI Flight Director Debrief and exact What-If Counterfactual score gain', () => {
    const level = MISSION_LEVELS[0]
    let res = { ...level.initialResources }
    const history: ChoiceRecord[] = []

    // Deliberately pick non-optimal choices to trigger a counterfactual gain
    level.events.forEach((ev, idx) => {
      const sub = ev.choices.find((c) => !c.isOptimalHint) ?? ev.choices[0]
      const before = { ...res }
      res = applyEffects(res, ev.openingEffects, sub.effects)
      history.push({
        stepNumber: idx + 1,
        eventId: ev.id,
        eventTitle: ev.title,
        choiceId: sub.id,
        choiceLabel: sub.label,
        openingEffectsApplied: ev.openingEffects ?? {},
        choiceEffectsApplied: sub.effects,
        beforeResources: before,
        afterResources: { ...res },
        consequence: sub.consequence,
        lessonSummary: '',
        scienceFactIds: sub.scienceFactIds,
      })
    })

    const debrief = generateFlightDirectorDebrief(level, res, history, 560, false, 'ar')
    expect(debrief.skillAxes).toHaveLength(6)
    expect(debrief.counterfactual).not.toBeNull()
    expect(debrief.counterfactual!.deltaScore).toBeGreaterThan(0)
    expect(debrief.counterfactual!.projectedScore).toBeGreaterThan(560)
    expect(debrief.voiceScript).toMatch(/تقرير مدير الرحلة الذكي/)
  })

  it('does not label the dust-investigation mission as a crew-protection run from high starting resources alone', () => {
    const level = MISSION_LEVELS.find((mission) => mission.title === 'The Silent Killer: Dust')!
    let resources = { ...level.initialResources }
    const history = level.events.map((event, index) => {
      const choice = event.choices.find((option) => option.isOptimalHint) ?? event.choices[0]
      const beforeResources = { ...resources }
      resources = applyEffects(resources, event.openingEffects, choice.effects)
      return {
        stepNumber: index + 1,
        eventId: event.id,
        eventTitle: event.title,
        choiceId: choice.id,
        choiceLabel: choice.label,
        openingEffectsApplied: event.openingEffects ?? {},
        choiceEffectsApplied: choice.effects,
        beforeResources,
        afterResources: { ...resources },
        consequence: choice.consequence,
        lessonSummary: '',
        scienceFactIds: choice.scienceFactIds,
      }
    })

    const debrief = generateFlightDirectorDebrief(level, resources, history, 849, false, 'en')
    expect(debrief.archetypeId).not.toBe('crew-guardian')
    expect(debrief.archetypeSummary).not.toMatch(/radiation shielding|breathable oxygen/i)
  })

  it('auto-optimizes failing Xploration spacecraft into 100% passing blueprints across ALL 6 objectives', () => {
    for (const obj of OBJECTIVES) {
      const brokenConfig = createDefaultConfig(obj.id)
      const review = analyzeAndOptimizeSpacecraft(brokenConfig, 'expert', 1300, 'en')
      expect(review.subsystems).toHaveLength(5)
      expect(review.optimizedCostM).toBeLessThanOrEqual(1300)

      const verifiedOutcome = evaluateMission(review.optimizedConfig, 'expert', 1300)
      expect(
        verifiedOutcome.faults,
        `AI optimizer left faults on ${obj.id}: ${verifiedOutcome.faults.map((f) => f.title).join(', ')}`,
      ).toHaveLength(0)
      expect(verifiedOutcome.success, `AI optimizer failed to pass ${obj.id}`).toBe(true)
      expect(verifiedOutcome.sciencePct, `AI optimizer did not reach 100% science on ${obj.id}`).toBe(100)
    }
  })

  it('procedurally generates balanced playable AI Crisis Lab missions that pass 700+ on optimal play and stay <700 on weak play', () => {
    const scenarios = [
      generateAiCrisisMission({ destination: 'mars-canyon', hazard: 'solar-storm', difficulty: 'Intermediate' }),
      generateAiCrisisMission({ destination: 'lunar-south-pole', hazard: 'life-support-leak', difficulty: 'Advanced' }),
      generateAiCrisisMission({ destination: 'earth-orbit', hazard: 'orbital-debris', difficulty: 'Capstone' }),
      generateAiCrisisMission({ destination: 'mars-canyon', hazard: 'dust-blackout', difficulty: 'Capstone' }),
    ]

    const seenEventTitles = new Set<string>()
    for (const mission of scenarios) {
      expect(mission.events).toHaveLength(3)
      // Verify every hazard blueprint produces unique, non-repetitive phases
      for (const ev of mission.events) {
        expect(seenEventTitles.has(ev.title), `Duplicate phase title: ${ev.title}`).toBe(false)
        seenEventTitles.add(ev.title)
      }
      // Simulate optimal path
      let optRes = { ...mission.initialResources }
      mission.events.forEach((ev) => {
        const opt = ev.choices.find((c) => c.isOptimalHint)!
        optRes = applyEffects(optRes, ev.openingEffects, opt.effects)
      })
      const optAvg = Object.values(optRes).reduce((a, b) => a + b, 0) / 6
      const optScore = Math.min(1000, Math.round(optAvg * 7 + 350))
      expect(optScore, `AI mission ${mission.id} optimal score below 700`).toBeGreaterThanOrEqual(PASSING_MISSION_SCORE)

      // Simulate weak path
      let weakRes = { ...mission.initialResources }
      mission.events.forEach((ev) => {
        const weak = ev.choices.find((c) => !c.isOptimalHint)!
        weakRes = applyEffects(weakRes, ev.openingEffects, weak.effects)
      })
      const weakAvg = Object.values(weakRes).reduce((a, b) => a + b, 0) / 6
      const weakScore = Math.max(100, Math.round(weakAvg * 7))
      expect(weakScore, `AI mission ${mission.id} weak score should be below 700`).toBeLessThan(PASSING_MISSION_SCORE)
    }

    const preview = previewAiCrisisMission({
      destination: 'lunar-south-pole',
      hazard: 'orbital-debris',
      difficulty: 'Capstone',
    })
    expect(preview.nasaDatasets.length).toBeGreaterThanOrEqual(3)
    expect(preview.phaseHeadlines).toHaveLength(3)

    // First phase of generated AI crises should NOT hard-lock optimal choice at slot 0
    const firstPhaseSlots = Array.from({ length: 6 }, () =>
      generateAiCrisisMission({
        destination: 'lunar-south-pole',
        hazard: 'solar-storm',
        difficulty: 'Intermediate',
      }).events[0].choices.findIndex((c) => c.isOptimalHint),
    )
    expect(firstPhaseSlots.every((slot) => slot > 0)).toBe(true)

    // Bilingual voice matcher returns null for Arabic when only English voices exist (preventing English voice reading Arabic!)
    const enOnlyVoices = [
      { name: 'Microsoft David - English (United States)', lang: 'en-US' } as SpeechSynthesisVoice,
    ]
    expect(selectBestBrowserVoice(enOnlyVoices, 'ar')).toBeNull()
    expect(selectBestBrowserVoice(enOnlyVoices, 'en')?.lang).toBe('en-US')
    const mixedVoices = [
      ...enOnlyVoices,
      { name: 'Microsoft Salma Online (Natural) - Arabic (Egypt)', lang: 'ar-EG' } as SpeechSynthesisVoice,
    ]
    expect(selectBestBrowserVoice(mixedVoices, 'ar')?.lang).toBe('ar-EG')
    expect(chunkTextForTts('تقرير مدير الرحلة الذكي. حصلت على 882 من 1000 نقطة.', 40).length).toBeGreaterThanOrEqual(2)
  })

  it('flags sub-700 single-swap What-If results with exact points short and computes the smallest safe multi-choice path to 700+ pass', () => {
    const m1 = MISSION_LEVELS[0]
    // Simulate a weak Mission 01 run picking all non-optimal choices (scores < 600)
    let res = { ...m1.initialResources }
    const weakHistory = m1.events.map((ev, idx) => {
      const nonOpt = ev.choices.find((c) => !c.isOptimalHint)!
      const before = { ...res }
      res = applyEffects(res, ev.openingEffects, nonOpt.effects)
      return {
        stepNumber: idx + 1,
        eventId: ev.id,
        eventTitle: ev.title,
        choiceId: nonOpt.id,
        choiceLabel: nonOpt.label,
        openingEffectsApplied: ev.openingEffects ?? {},
        choiceEffectsApplied: nonOpt.effects,
        beforeResources: before,
        afterResources: { ...res },
        consequence: nonOpt.consequence,
        lessonSummary: '',
        scienceFactIds: nonOpt.scienceFactIds,
      }
    })
    const avg = Object.values(res).reduce((a, b) => a + b, 0) / 6
    const weakScore = Math.round(avg * 7)
    expect(weakScore).toBeLessThan(PASSING_MISSION_SCORE)

    const debrief = generateFlightDirectorDebrief(m1, res, weakHistory, weakScore, false, 'en')
    expect(debrief.counterfactual).not.toBeNull()
    expect(debrief.counterfactual!.passesGate).toBe(false)
    expect(debrief.counterfactual!.pointsShort).toBe(
      PASSING_MISSION_SCORE - debrief.counterfactual!.projectedScore,
    )
    expect(debrief.counterfactual!.explanation).toMatch(/pts short/i)

    // Smallest safe passing path MUST cross 700+ with zero exhausted resources
    expect(debrief.passingPath).not.toBeNull()
    expect(debrief.passingPath!.projectedScore).toBeGreaterThanOrEqual(PASSING_MISSION_SCORE)
    expect(debrief.passingPath!.minProjectedResource).toBeGreaterThan(0)
    expect(debrief.passingPath!.changes.length).toBeGreaterThanOrEqual(2)
  })

  it('adapts live gameplay coaching mode dynamically between Support, Balanced, and Commander Flow', () => {
    const lowState = evaluateAdaptiveGameplayDirector(
      { oxygen: 70, water: 65, food: 60, energy: 35, radiationProtection: 72, temperature: 55 },
      'en',
    )
    expect(lowState.mode).toBe('support')
    expect(lowState.autoExpandRiskScan).toBe(true)
    expect(lowState.tightestResource).toBe('energy')

    const balancedState = evaluateAdaptiveGameplayDirector(
      { oxygen: 66, water: 64, food: 62, energy: 58, radiationProtection: 68, temperature: 65 },
      'ar',
    )
    expect(balancedState.mode).toBe('balanced')
    expect(balancedState.autoExpandRiskScan).toBe(false)

    const highState = evaluateAdaptiveGameplayDirector(
      { oxygen: 88, water: 84, food: 80, energy: 78, radiationProtection: 86, temperature: 82 },
      'en',
    )
    expect(highState.mode).toBe('commander')
    expect(highState.autoExpandRiskScan).toBe(false)
  })

  it('picks adaptive quiz questions targeting the student’s weakest STEM domain', () => {
    const questions = [
      { id: 'q1', badgeId: 'planetary-scout' },
      { id: 'q2', badgeId: 'life-support' },
      { id: 'q3', badgeId: 'rocket-engineer' },
    ]
    const mastery: MasteryMap = {
      'planetary-scout': { correct: 3, attempts: 3 },
      'life-support': { correct: 0, attempts: 2 },
      'solar-physicist': { correct: 2, attempts: 2 },
      'rocket-engineer': { correct: 2, attempts: 2 },
      'space-biologist': { correct: 2, attempts: 2 },
      'cosmic-observer': { correct: 2, attempts: 2 },
    }
    expect(pickAdaptiveQuizIndex(questions, 0, mastery)).toBe(1)
  })
})
