import type { BotLanguage, SpaceQuizQuestion } from './astroBotService'

export function chooseDistinctQuizIndex(
  questions: SpaceQuizQuestion[],
  currentQuestionId: string,
  preferredIndex: number,
): number {
  if (questions.length <= 1) return 0

  const start = ((Math.trunc(preferredIndex) % questions.length) + questions.length) % questions.length
  if (questions[start].id !== currentQuestionId) return start

  for (let offset = 1; offset < questions.length; offset += 1) {
    const candidate = (start + offset) % questions.length
    if (questions[candidate].id !== currentQuestionId) return candidate
  }

  return start
}

export function chooseUnusedQuizIndex(
  questions: SpaceQuizQuestion[],
  preferredIndex: number,
  usedQuestionIds: string[],
): number {
  if (questions.length === 0) return 0
  const start = ((Math.trunc(preferredIndex) % questions.length) + questions.length) % questions.length
  for (let offset = 0; offset < questions.length; offset += 1) {
    const candidate = (start + offset) % questions.length
    if (!usedQuestionIds.includes(questions[candidate].id)) return candidate
  }
  return start
}

export function getQuizQuestionKey(question: SpaceQuizQuestion): string {
  const normalize = (value: string) => value.toLocaleLowerCase().replace(/[\s\p{P}\p{S}]+/gu, '')
  return `${normalize(question.question.en)}|${normalize(question.question.ar)}`
}

export function shuffleQuizQuestionOptions(
  question: SpaceQuizQuestion,
  random: () => number = Math.random,
): SpaceQuizQuestion {
  const optionOrder = question.options.en.map((_, index) => index)
  for (let index = optionOrder.length - 1; index > 0; index -= 1) {
    const randomIndex = Math.min(index, Math.max(0, Math.floor(random() * (index + 1))))
    const swap = optionOrder[index]
    optionOrder[index] = optionOrder[randomIndex]
    optionOrder[randomIndex] = swap
  }

  return {
    ...question,
    options: {
      en: optionOrder.map((optionIndex) => question.options.en[optionIndex]),
      ar: optionOrder.map((optionIndex) => question.options.ar[optionIndex]),
    },
    correctIndex: optionOrder.indexOf(question.correctIndex),
  }
}

export async function generateSpaceQuizQuestion(
  domain: SpaceQuizQuestion['badgeId'],
  language: BotLanguage,
): Promise<SpaceQuizQuestion> {
  const response = await fetch('/api/v1/space-quiz', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ domain, lang: language }),
  })
  if (!response.ok) throw new Error('AI quiz generation is unavailable')

  const payload = await response.json() as { question?: SpaceQuizQuestion }
  const question = payload.question
  if (
    !question ||
    typeof question.id !== 'string' ||
    question.badgeId !== domain ||
    !question.question?.en?.trim() || !question.question?.ar?.trim() ||
    question.options?.en?.length !== 3 || question.options?.ar?.length !== 3 ||
    !Number.isInteger(question.correctIndex) || question.correctIndex < 0 || question.correctIndex > 2 ||
    !question.explanation?.en?.trim() || !question.explanation?.ar?.trim() ||
    !question.sourceUrl?.startsWith('https://')
  ) throw new Error('AI returned an invalid quiz question')

  return question
}
