import { afterEach, describe, expect, it, vi } from 'vitest'
import { POST as askAstroBotPost, redactPii } from '../api/v1/ask-astro-bot'
import { POST as ttsPost, sanitizeTtsText } from '../api/v1/tts'

describe('Serverless API Privacy & PII Redaction', () => {
  const originalFetch = globalThis.fetch
  const originalGeminiKey = process.env.GEMINI_API_KEY

  afterEach(() => {
    globalThis.fetch = originalFetch
    if (originalGeminiKey === undefined) {
      delete process.env.GEMINI_API_KEY
    } else {
      process.env.GEMINI_API_KEY = originalGeminiKey
    }
    vi.restoreAllMocks()
  })

  it('redactPii strips email addresses and phone-like sequences while keeping STEM telemetry intact', () => {
    const input =
      'Contact cadet.test@example.org or +20 100-555-1234 about 98% water recovery, 700/1000 score, and SOL 12.'
    const redacted = redactPii(input)
    expect(redacted).not.toContain('cadet.test@example.org')
    expect(redacted).not.toContain('100-555-1234')
    expect(redacted).toContain('[redacted-email]')
    expect(redacted).toContain('[redacted-number]')
    expect(redacted).toContain('98% water recovery')
    expect(redacted).toContain('700/1000 score')
    expect(redacted).toContain('SOL 12')
  })

  it('ask-astro-bot POST redacts question, current_mission_context, spacecraft_summary, and history turns before Gemini call', async () => {
    process.env.GEMINI_API_KEY = 'test-dummy-key'
    let capturedBody = ''

    globalThis.fetch = vi.fn(async (_url, init) => {
      capturedBody = typeof init?.body === 'string' ? init.body : ''
      return new Response(
        JSON.stringify({
          candidates: [
            {
              content: {
                parts: [
                  {
                    text: JSON.stringify({
                      answer: 'ISS ECLSS recovers up to 98% of cabin water.',
                      sources: [
                        {
                          title: 'NASA ECLSS',
                          dataset: 'NASA ISS',
                          url: 'https://www.nasa.gov/missions/station/iss-research/nasa-achieves-water-recovery-milestone-on-international-space-station/',
                        },
                      ],
                      jargon: ['ECLSS: Environmental Control and Life Support System'],
                      followUps: ['How does MOXIE produce oxygen on Mars?'],
                    }),
                  },
                ],
              },
            },
          ],
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } },
      )
    }) as typeof fetch

    const req = new Request('https://aster-odyssey.vercel.app/api/v1/ask-astro-bot', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        question: 'My email is student@aou.edu.eg and phone is +20 112 345 6789. Explain ECLSS.',
        current_mission_context: 'Mission 02 — contact lead@colony.org at 555-019-2834',
        spacecraft_summary: 'Mars Relay — owner pilot@ship.io tel (415) 555-0199 mass 4200kg',
        live_resources: { oxygen: 80, water: 75, energy: 70, food: 72, thermal: 76, radiation: 82 },
        history: [
          { sender: 'cadet', text: 'Call me on +1 202-555-0147 or mail prev@user.net' },
          { sender: 'bot', text: 'Let us focus on NASA water recycling.' },
        ],
      }),
    })

    const res = await askAstroBotPost(req)
    expect(res.status).toBe(200)
    expect(res.headers.get('Cache-Control')).toBe('private, no-store')

    expect(capturedBody).not.toContain('student@aou.edu.eg')
    expect(capturedBody).not.toContain('112 345 6789')
    expect(capturedBody).not.toContain('lead@colony.org')
    expect(capturedBody).not.toContain('555-019-2834')
    expect(capturedBody).not.toContain('pilot@ship.io')
    expect(capturedBody).not.toContain('415) 555-0199')
    expect(capturedBody).not.toContain('202-555-0147')
    expect(capturedBody).not.toContain('prev@user.net')
    expect(capturedBody).toContain('mass 4200kg')
    expect(capturedBody).toContain('Explain ECLSS.')
  })

  it('sanitizeTtsText strips emails/phones and enforces the 1200-char cap', () => {
    const noisy = `Hello user@domain.com call +44 20 7946 0958 ${'Mars '.repeat(60)}`
    const safe = sanitizeTtsText(noisy)
    expect(safe).not.toContain('user@domain.com')
    expect(safe).not.toContain('7946 0958')
    expect(safe.length).toBeLessThanOrEqual(1200)
  })

  it('tts POST accepts JSON body, redacts PII, and returns Cache-Control: private, no-store', async () => {
    let capturedUpstreamUrl = ''
    globalThis.fetch = vi.fn(async (url) => {
      capturedUpstreamUrl = String(url)
      return new Response(new Uint8Array([0x49, 0x44, 0x33]), {
        status: 200,
        headers: { 'Content-Type': 'audio/mpeg' },
      })
    }) as typeof fetch

    const req = new Request('https://aster-odyssey.vercel.app/api/v1/tts', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        lang: 'en',
        text: 'Mission brief for cadet@example.com phone 010-9988-7766: Oxygen stable at 85%.',
      }),
    })

    const res = await ttsPost(req)
    expect(res.status).toBe(200)
    expect(res.headers.get('Content-Type')).toBe('audio/mpeg')
    expect(res.headers.get('Cache-Control')).toBe('private, no-store')
    expect(decodeURIComponent(capturedUpstreamUrl)).not.toContain('cadet@example.com')
    expect(decodeURIComponent(capturedUpstreamUrl)).not.toContain('010-9988-7766')
    expect(decodeURIComponent(capturedUpstreamUrl)).toContain('Oxygen stable at 85%.')
  })

  it('Arabic TTS falls back from Gemini and chunks long text for Google TTS', async () => {
    process.env.GEMINI_API_KEY = 'test-dummy-key'
    const requestedChunks: string[] = []
    globalThis.fetch = vi.fn(async (url) => {
      const requestUrl = String(url)
      if (requestUrl.includes('generativelanguage.googleapis.com')) {
        return new Response('{}', { status: 429 })
      }

      requestedChunks.push(new URL(requestUrl).searchParams.get('q') ?? '')
      return new Response(new Uint8Array([0x49, 0x44, 0x33]), { status: 200 })
    }) as typeof fetch

    const req = new Request('https://aster-odyssey.vercel.app/api/v1/tts', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ lang: 'ar', text: 'مرحبا '.repeat(54) }),
    })

    const res = await ttsPost(req)
    const audio = new Uint8Array(await res.arrayBuffer())
    expect(res.status).toBe(200)
    expect(res.headers.get('Content-Type')).toBe('audio/mpeg')
    expect(res.headers.get('Cache-Control')).toBe('private, no-store')
    expect(requestedChunks.length).toBeGreaterThan(1)
    expect(requestedChunks.every((chunk) => chunk.length <= 180)).toBe(true)
    expect(audio).toEqual(new Uint8Array(Array(requestedChunks.length).fill([0x49, 0x44, 0x33]).flat()))
  })

  it('uses low-latency Gemini Flash-Lite for Arabic before the full Flash model', async () => {
    process.env.GEMINI_API_KEY = 'test-dummy-key'
    const requestedModels: string[] = []
    globalThis.fetch = vi.fn(async (url, init) => {
      if (!String(url).includes('generativelanguage.googleapis.com')) {
        throw new Error('Google fallback should not be needed when Gemini succeeds')
      }
      const body = JSON.parse(String(init?.body)) as { model: string }
      requestedModels.push(body.model)
      return new Response(JSON.stringify({ output_audio: { data: btoa('RIFF') } }), { status: 200 })
    }) as typeof fetch

    const req = new Request('https://aster-odyssey.vercel.app/api/v1/tts', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ lang: 'ar', text: 'اختبار الصوت العربي الواضح.' }),
    })

    const res = await ttsPost(req)
    expect(res.status).toBe(200)
    expect(res.headers.get('Content-Type')).toBe('audio/wav')
    expect(res.headers.get('Cache-Control')).toBe('private, no-store')
    expect(requestedModels).toEqual(['gemini-3.8-flash-lite-tts'])
  })

  it('tts POST rejects payloads that become empty after PII sanitization with private, no-store', async () => {
    const req = new Request('https://aster-odyssey.vercel.app/api/v1/tts', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        lang: 'ar',
        text: 'only.email@example.com +20 100 200 3000',
      }),
    })

    const res = await ttsPost(req)
    expect(res.status).toBe(400)
    expect(res.headers.get('Cache-Control')).toBe('private, no-store')
  })
})

