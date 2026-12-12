import type { SpaceQuizQuestion } from '../../src/science/astroBotService'

export const config = { maxDuration: 20 }

const PRIVATE_JSON_HEADERS = {
  'Content-Type': 'application/json',
  'Cache-Control': 'private, no-store',
}

const DOMAINS = [
  'life-support',
  'planetary-scout',
  'solar-physicist',
  'rocket-engineer',
  'space-biologist',
  'cosmic-observer',
] as const

type QuizDomain = (typeof DOMAINS)[number]
type QuizLanguage = 'en' | 'ar'

const NASA_SOURCES: Record<QuizDomain, string> = {
  'life-support': 'https://www.nasa.gov/humans-in-space/environmental-control-and-life-support-system-eclss/',
  'planetary-scout': 'https://science.nasa.gov/mars/facts/',
  'solar-physicist': 'https://science.nasa.gov/heliophysics/space-weather/',
  'rocket-engineer': 'https://www.nasa.gov/learning-resources/for-kids-and-students/what-is-a-rover-grades-5-8/',
  'space-biologist': 'https://www.nasa.gov/exploration-research-and-technology/growing-plants-in-space/',
  'cosmic-observer': 'https://www.nasa.gov/missions/dsn/deep-space-network/',
}

function jsonError(error: string, status: number): Response {
  return new Response(JSON.stringify({ error }), { status, headers: PRIVATE_JSON_HEADERS })
}

function parseQuestion(raw: string): {
  questionEn: string
  questionAr: string
  optionsEn: string[]
  optionsAr: string[]
  correctIndex: number
  explanationEn: string
  explanationAr: string
} | null {
  try {
    const cleaned = raw.replace(/^```(?:json)?\s*|\s*```$/g, '').trim()
    const value = JSON.parse(cleaned) as Partial<{
      questionEn: unknown
      questionAr: unknown
      optionsEn: unknown
      optionsAr: unknown
      correctIndex: unknown
      explanationEn: unknown
      explanationAr: unknown
    }>
    if (
      typeof value.questionEn !== 'string' || value.questionEn.trim().length < 12 || value.questionEn.length > 260 ||
      typeof value.questionAr !== 'string' || value.questionAr.trim().length < 12 || value.questionAr.length > 300 ||
      !Array.isArray(value.optionsEn) || value.optionsEn.length !== 3 ||
      value.optionsEn.some((option) => typeof option !== 'string' || option.trim().length < 2 || option.length > 140) ||
      !Array.isArray(value.optionsAr) || value.optionsAr.length !== 3 ||
      value.optionsAr.some((option) => typeof option !== 'string' || option.trim().length < 2 || option.length > 160) ||
      !Number.isInteger(value.correctIndex) || Number(value.correctIndex) < 0 || Number(value.correctIndex) > 2 ||
      typeof value.explanationEn !== 'string' || value.explanationEn.trim().length < 12 || value.explanationEn.length > 420 ||
      typeof value.explanationAr !== 'string' || value.explanationAr.trim().length < 12 || value.explanationAr.length > 500
    ) return null
    return {
      questionEn: value.questionEn.trim(),
      questionAr: value.questionAr.trim(),
      optionsEn: (value.optionsEn as string[]).map((option) => option.trim()),
      optionsAr: (value.optionsAr as string[]).map((option) => option.trim()),
      correctIndex: Number(value.correctIndex),
      explanationEn: value.explanationEn.trim(),
      explanationAr: value.explanationAr.trim(),
    }
  } catch {
    return null
  }
}

export async function POST(request: Request): Promise<Response> {
  let body: { domain?: unknown; lang?: unknown }
  try {
    body = await request.json()
  } catch {
    return jsonError('Invalid JSON payload', 400)
  }

  const domain = typeof body.domain === 'string' && DOMAINS.includes(body.domain as QuizDomain)
    ? body.domain as QuizDomain
    : null
  const lang: QuizLanguage = body.lang === 'ar' ? 'ar' : 'en'
  if (!domain) return jsonError('A supported quiz domain is required', 400)

  const apiKey = process.env.GEMINI_API_KEY
  if (!apiKey) return jsonError('AI quiz generation is not configured', 503)

  const prompt = `Create exactly one fresh, age-appropriate NASA-grounded multiple-choice question for a student space mission game. Focus domain: ${domain}. Write a natural English version and a faithful Arabic version. Return only JSON with this schema: {"questionEn":"...","questionAr":"...","optionsEn":["...","...","..."],"optionsAr":["...","...","..."],"correctIndex":0,"explanationEn":"...","explanationAr":"..."}. There must be exactly three concise, distinct options in each language, the translations must preserve the same meanings and option order, exactly one option must be scientifically correct in both languages, and both explanations must teach the same fact. Avoid trick wording and do not include markdown.`
  const payload = JSON.stringify({
    contents: [{ role: 'user', parts: [{ text: prompt }] }],
    generationConfig: { temperature: 0.75, responseMimeType: 'application/json' },
  })

  for (const model of ['gemini-3.5-flash-lite', 'gemini-3-flash-preview', 'gemini-2.5-flash']) {
    try {
      const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-goog-api-key': apiKey },
        body: payload,
      })
      if (!response.ok) continue
      const result = await response.json() as {
        candidates?: { content?: { parts?: { text?: string }[] } }[]
      }
      const raw = result.candidates?.[0]?.content?.parts?.[0]?.text ?? ''
      const parsed = parseQuestion(raw)
      if (!parsed) continue

      const question: SpaceQuizQuestion = {
        id: `generated-${domain}-${Date.now()}`,
        badgeId: domain,
        question: { en: parsed.questionEn, ar: parsed.questionAr },
        options: { en: parsed.optionsEn, ar: parsed.optionsAr },
        correctIndex: parsed.correctIndex,
        explanation: { en: parsed.explanationEn, ar: parsed.explanationAr },
        sourceUrl: NASA_SOURCES[domain],
      }
      return new Response(JSON.stringify({ question, language: lang, provider: model }), {
        status: 200,
        headers: PRIVATE_JSON_HEADERS,
      })
    } catch {
      // Try the next configured Gemini model before the UI falls back to its curated bank.
    }
  }

  return jsonError('AI quiz generation is temporarily unavailable', 502)
}
