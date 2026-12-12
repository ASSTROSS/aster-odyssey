import type { BotLanguage, SpaceQuizQuestion } from './astroBotService'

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
