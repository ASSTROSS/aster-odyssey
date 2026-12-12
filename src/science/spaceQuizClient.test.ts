import { describe, expect, it } from 'vitest'
import type { SpaceQuizQuestion } from './astroBotService'
import { chooseDistinctQuizIndex, chooseUnusedQuizIndex, getQuizQuestionKey, shuffleQuizQuestionOptions } from './spaceQuizClient'

const questions = [
  { id: 'q-1' },
  { id: 'q-2' },
  { id: 'q-3' },
] as SpaceQuizQuestion[]

describe('chooseDistinctQuizIndex', () => {
  it('keeps the adaptive choice when it differs from the current question', () => {
    expect(chooseDistinctQuizIndex(questions, 'q-1', 2)).toBe(2)
  })

  it('advances when the adaptive choice would repeat the current question', () => {
    expect(chooseDistinctQuizIndex(questions, 'q-2', 1)).toBe(2)
  })

  it('wraps to the first question when the current question is last', () => {
    expect(chooseDistinctQuizIndex(questions, 'q-3', 2)).toBe(0)
  })
})

describe('chooseUnusedQuizIndex', () => {
  it('skips previously answered questions and wraps around the bank', () => {
    expect(chooseUnusedQuizIndex(questions, 1, ['q-2', 'q-3'])).toBe(0)
  })

  it('walks the bank without repeating an item during one six-question round', () => {
    const bank = Array.from({ length: 6 }, (_, index) => ({ id: `q-${index + 1}` })) as SpaceQuizQuestion[]
    const seen: string[] = []
    const picked: number[] = []
    let preferred = 0
    for (let count = 0; count < 6; count += 1) {
      const next = chooseUnusedQuizIndex(bank, preferred, seen)
      picked.push(next)
      seen.push(bank[next].id)
      preferred = (next + 1) % bank.length
    }
    expect(new Set(picked).size).toBe(6)
    expect(seen).toHaveLength(6)
  })
})

describe('getQuizQuestionKey', () => {
  it('normalizes punctuation and letter casing for repeat detection', () => {
    const a = { question: { en: 'What is Mars?', ar: 'ما المريخ؟' } } as SpaceQuizQuestion
    const b = { question: { en: 'WHAT IS MARS', ar: 'ما المريخ' } } as SpaceQuizQuestion
    expect(getQuizQuestionKey(a)).toBe(getQuizQuestionKey(b))
  })
})

describe('shuffleQuizQuestionOptions', () => {
  const question = {
    id: 'q-shuffle',
    badgeId: 'planetary-scout',
    question: { en: 'Which answer is correct?', ar: 'ما الإجابة الصحيحة؟' },
    options: { en: ['Correct', 'Wrong A', 'Wrong B'], ar: ['صحيحة', 'خطأ أ', 'خطأ ب'] },
    correctIndex: 0,
    explanation: { en: 'Explanation', ar: 'التفسير' },
    sourceUrl: 'https://example.com',
  } as SpaceQuizQuestion

  it('shuffles both language arrays together and updates the correct answer index', () => {
    const shuffled = shuffleQuizQuestionOptions(question, () => 0)
    expect(shuffled.options.en).toEqual(['Wrong A', 'Wrong B', 'Correct'])
    expect(shuffled.options.ar).toEqual(['خطأ أ', 'خطأ ب', 'صحيحة'])
    expect(shuffled.correctIndex).toBe(2)
    expect(shuffled.options.en[shuffled.correctIndex]).toBe('Correct')
    expect(shuffled.options.ar[shuffled.correctIndex]).toBe('صحيحة')
  })

  it('can place the correct answer in a different position while preserving the source question', () => {
    const shuffled = shuffleQuizQuestionOptions(question, () => 0.99)
    expect(shuffled.correctIndex).toBe(0)
    expect(shuffled.options.en).toEqual(['Correct', 'Wrong A', 'Wrong B'])
    expect(shuffled).not.toBe(question)
    expect(question.correctIndex).toBe(0)
  })
})
