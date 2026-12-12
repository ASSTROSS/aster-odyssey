import { describe, expect, it } from 'vitest'
import { getQuizQuestionKey } from './spaceQuizClient'
import {
  getNextQuizRoundIndex,
  getQuizRoundQuestions,
  loadQuizDatabaseProgress,
  QUIZ_DATABASE_STORAGE_KEY,
  QUIZ_ROUND_SIZE,
  saveQuizDatabaseProgress,
  SPACE_QUIZ_QUESTIONS,
} from './spaceQuizDatabase'

function createStorage() {
  const data = new Map<string, string>()
  return {
    getItem: (key: string) => data.get(key) ?? null,
    setItem: (key: string, value: string) => data.set(key, value),
  }
}

describe('space quiz database', () => {
  it('contains unique bilingual questions with no duplicate normalized prompts', () => {
    expect(SPACE_QUIZ_QUESTIONS).toHaveLength(36)
    expect(new Set(SPACE_QUIZ_QUESTIONS.map((question) => question.id)).size).toBe(36)
    expect(new Set(SPACE_QUIZ_QUESTIONS.map(getQuizQuestionKey)).size).toBe(36)
  })

  it('serves six distinct questions per round and cycles only after using the full bank', () => {
    const rounds = Array.from({ length: SPACE_QUIZ_QUESTIONS.length / QUIZ_ROUND_SIZE }, (_, round) =>
      getQuizRoundQuestions(SPACE_QUIZ_QUESTIONS, round * QUIZ_ROUND_SIZE),
    )
    expect(rounds.every((round) => round.length === QUIZ_ROUND_SIZE)).toBe(true)
    expect(rounds.every((round) => new Set(round.map((question) => question.id)).size === QUIZ_ROUND_SIZE)).toBe(true)
    expect(new Set(rounds.flat().map((question) => question.id)).size).toBe(SPACE_QUIZ_QUESTIONS.length)
    expect(getNextQuizRoundIndex(30, SPACE_QUIZ_QUESTIONS.length)).toBe(0)
  })

  it('persists the next round and generated-question history across reloads', () => {
    const storage = createStorage()
    saveQuizDatabaseProgress({ nextRoundIndex: 12, recentGeneratedKeys: ['a', 'b'] }, storage)
    expect(loadQuizDatabaseProgress(SPACE_QUIZ_QUESTIONS.length, storage)).toEqual({
      nextRoundIndex: 12,
      recentGeneratedKeys: ['a', 'b'],
    })
    expect(JSON.parse(storage.getItem(QUIZ_DATABASE_STORAGE_KEY) ?? '{}').nextRoundIndex).toBe(12)
  })

  it('normalizes invalid or out-of-range saved progress safely', () => {
    const storage = createStorage()
    storage.setItem(QUIZ_DATABASE_STORAGE_KEY, JSON.stringify({ nextRoundIndex: 999, recentGeneratedKeys: ['ok', 1] }))
    expect(loadQuizDatabaseProgress(SPACE_QUIZ_QUESTIONS.length, storage)).toEqual({
      nextRoundIndex: 0,
      recentGeneratedKeys: ['ok'],
    })
    storage.setItem(QUIZ_DATABASE_STORAGE_KEY, '{bad json')
    expect(loadQuizDatabaseProgress(SPACE_QUIZ_QUESTIONS.length, storage)).toEqual({
      nextRoundIndex: 0,
      recentGeneratedKeys: [],
    })
  })
})
