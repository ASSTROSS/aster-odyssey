import { describe, expect, it } from 'vitest'
import type { SpaceQuizQuestion } from './astroBotService'
import { chooseDistinctQuizIndex } from './spaceQuizClient'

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
