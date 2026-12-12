import type { BotLanguage } from '../science/astroBotService'

export interface BilingualSpeechCallbacks {
  onPreparing?: () => void
  onStart?: () => void
  onEnd?: () => void
  onError?: () => void
}

let activeAudio: HTMLAudioElement | null = null
let activeObjectUrl: string | null = null
let activePlaybackToken = 0
const ttsAudioCache = new Map<string, { blob: Blob; expiresAt: number }>()
const pendingTtsAudio = new Map<string, Promise<Blob>>()
const TTS_CACHE_TTL_MS = 5 * 60 * 1000
const TTS_CACHE_LIMIT = 24

function releaseActiveObjectUrl(): void {
  if (activeObjectUrl) {
    try {
      URL.revokeObjectURL(activeObjectUrl)
    } catch {
      // Ignore revoke errors
    }
    activeObjectUrl = null
  }
}

async function fetchTtsAudio(text: string, lang: BotLanguage): Promise<Blob> {
  let key = `${lang}:uncached:${Date.now()}:${Math.random()}`
  if (typeof crypto !== 'undefined' && crypto.subtle) {
    try {
      const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(`${lang}:${text}`))
      key = `${lang}:${Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, '0')).join('')}`
    } catch {
      // Audio still plays when Web Crypto is unavailable; it simply skips the cache.
    }
  }
  const cacheable = !key.includes(':uncached:')
  const cached = cacheable ? ttsAudioCache.get(key) : undefined
  if (cached && cached.expiresAt > Date.now()) {
    ttsAudioCache.delete(key)
    ttsAudioCache.set(key, cached)
    return cached.blob
  }
  if (cached) ttsAudioCache.delete(key)
  const pending = cacheable ? pendingTtsAudio.get(key) : undefined
  if (pending) return pending

  const request = fetch('/api/v1/tts', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ lang, text }),
  }).then(async (response) => {
    if (!response.ok) throw new Error('Speech synthesis failed')
    const blob = await response.blob()
    if (!blob.size) throw new Error('Speech synthesis returned empty audio')
    if (cacheable) {
      ttsAudioCache.set(key, { blob, expiresAt: Date.now() + TTS_CACHE_TTL_MS })
      while (ttsAudioCache.size > TTS_CACHE_LIMIT) {
        const oldest = ttsAudioCache.keys().next().value
        if (!oldest) break
        ttsAudioCache.delete(oldest)
      }
    }
    return blob
  }).finally(() => pendingTtsAudio.delete(key))
  if (cacheable) pendingTtsAudio.set(key, request)
  return request
}

/**
 * Starts synthesis while the user is hovering or focusing the read-aloud control.
 * The same in-flight request/cache is shared with speakBilingual, so clicking the
 * control after this resolves can start playback without waiting for TTS generation.
 */
export function prefetchBilingualSpeech(text: string, lang: BotLanguage): void {
  const cleaned = text.trim()
  if (!cleaned || typeof window === 'undefined' || typeof fetch === 'undefined') return

  if (lang === 'en' && 'speechSynthesis' in window) {
    const voices = window.speechSynthesis.getVoices()
    if (selectBestBrowserVoice(voices, 'en')) return
  }

  const chunks = chunkTextForTts(cleaned, lang === 'ar' ? 1200 : 175)
  for (const chunk of chunks) {
    void fetchTtsAudio(chunk, lang).catch(() => {
      // Playback will report an error if the request also fails after the user clicks.
    })
  }
}

/**
 * Picks a genuine matching browser SpeechSynthesisVoice for the requested language.
 * Returns null if the browser/OS has no voice installed for that language (common for Arabic
 * on English Windows Chrome) so callers can cleanly use the serverless TTS fallback
 * instead of letting Chrome read Arabic text with an English voice.
 */
export function selectBestBrowserVoice(
  voices: SpeechSynthesisVoice[],
  lang: BotLanguage,
): SpeechSynthesisVoice | null {
  if (!voices || voices.length === 0) return null

  if (lang === 'ar') {
    const arabicVoices = voices.filter(
      (v) =>
        /^ar(?:[-_]|$)/i.test(v.lang) ||
        /arabic|العربية|hoda|salma|shakir|naayf|zariyah|hamed|maged|tarik|laila/i.test(v.name),
    )
    if (arabicVoices.length === 0) return null
    return (
      arabicVoices.find((v) => /natural|online|google/i.test(v.name) && /eg/i.test(v.lang)) ??
      arabicVoices.find((v) => /natural|online|google/i.test(v.name)) ??
      arabicVoices.find((v) => /ar[-_]eg/i.test(v.lang)) ??
      arabicVoices.find((v) => /ar[-_]sa/i.test(v.lang)) ??
      arabicVoices[0]
    )
  }

  const englishVoices = voices.filter((v) => /^en(?:[-_]|$)/i.test(v.lang))
  if (englishVoices.length === 0) return null
  return (
    englishVoices.find((v) => /natural|online|google/i.test(v.name) && /en[-_]us/i.test(v.lang)) ??
    englishVoices.find((v) => /en[-_]us/i.test(v.lang)) ??
    englishVoices[0]
  )
}

/**
 * Splits long speech text into natural sentence chunks for server TTS playback.
 */
export function chunkTextForTts(text: string, maxLen = 175): string[] {
  const cleaned = text
    .replace(/[#*_`«»"]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
  if (!cleaned) return []

  const rawParts = cleaned
    .split(/(?<=[.!؟?،,:;])\s+/)
    .map((p) => p.trim())
    .filter(Boolean)

  const chunks: string[] = []
  let current = ''

  const pushOversized = (segment: string) => {
    const words = segment.split(/\s+/)
    let buf = ''
    for (const word of words) {
      const next = buf ? `${buf} ${word}` : word
      if (next.length > maxLen && buf) {
        chunks.push(buf)
        buf = word
      } else {
        buf = next
      }
    }
    if (buf) chunks.push(buf)
  }

  for (const part of rawParts) {
    if (part.length > maxLen) {
      if (current) {
        chunks.push(current)
        current = ''
      }
      pushOversized(part)
      continue
    }
    const next = current ? `${current} ${part}` : part
    if (next.length > maxLen && current) {
      chunks.push(current)
      current = part
    } else {
      current = next
    }
  }
  if (current) chunks.push(current)
  return chunks
}

export function stopBilingualSpeech(): void {
  activePlaybackToken += 1
  if (activeAudio) {
    try {
      activeAudio.pause()
      activeAudio.src = ''
    } catch {
      // Ignore audio teardown errors
    }
    activeAudio = null
  }
  releaseActiveObjectUrl()
  if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
    try {
      window.speechSynthesis.cancel()
    } catch {
      // Ignore synthesis cancel errors
    }
  }
}

async function playViaServerTts(
  text: string,
  lang: BotLanguage,
  token: number,
  callbacks?: BilingualSpeechCallbacks,
): Promise<boolean> {
  if (typeof window === 'undefined' || typeof Audio === 'undefined' || typeof fetch === 'undefined') {
    return false
  }
  // Keep Arabic readouts in one synthesis request whenever practical. Generating each
  // sentence separately creates audible gaps and changes the voice prosody at every join.
  const chunks = chunkTextForTts(text, lang === 'ar' ? 1200 : 175)
  if (chunks.length === 0) return false

  callbacks?.onPreparing?.()
  for (const chunk of chunks) {
    if (token !== activePlaybackToken) return true
    let objectUrl: string | null = null
    try {
      const audioBlob = await fetchTtsAudio(chunk, lang)
      if (token !== activePlaybackToken) return true
      objectUrl = URL.createObjectURL(audioBlob)
      activeObjectUrl = objectUrl
    } catch {
      return false
    }

    const played = await new Promise<boolean>((resolve) => {
      if (token !== activePlaybackToken || !objectUrl) {
        resolve(true)
        return
      }
      const audio = new Audio(objectUrl)
      activeAudio = audio
      audio.onplaying = () => callbacks?.onStart?.()
      audio.onended = () => resolve(true)
      audio.onerror = () => resolve(false)
      audio.play().catch(() => resolve(false))
    })

    if (objectUrl) {
      try {
        URL.revokeObjectURL(objectUrl)
      } catch {
        // Ignore revoke errors
      }
      if (activeObjectUrl === objectUrl) {
        activeObjectUrl = null
      }
    }

    if (!played) {
      activeAudio = null
      return false
    }
  }

  if (token === activePlaybackToken) {
    activeAudio = null
    callbacks?.onEnd?.()
  }
  return true
}

function getVoicesWithWait(): Promise<SpeechSynthesisVoice[]> {
  return new Promise((resolve) => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
      resolve([])
      return
    }
    const existing = window.speechSynthesis.getVoices()
    if (existing.length > 0) {
      resolve(existing)
      return
    }
    let settled = false
    const finish = () => {
      if (settled) return
      settled = true
      window.speechSynthesis.onvoiceschanged = null
      resolve(window.speechSynthesis.getVoices())
    }
    window.speechSynthesis.onvoiceschanged = finish
    setTimeout(finish, 250)
  })
}

/**
 * Speaks English or Arabic text reliably across browsers and OS voice packs:
 * - Uses the server's dedicated Arabic TTS so quality does not depend on the user's OS voice.
 * - Uses a matching native browser voice for English, with server TTS as its fallback.
 */
export async function speakBilingual(
  text: string,
  lang: BotLanguage,
  callbacks?: BilingualSpeechCallbacks,
): Promise<void> {
  stopBilingualSpeech()
  const token = activePlaybackToken

  const cleaned = text.trim()
  if (!cleaned) {
    callbacks?.onEnd?.()
    return
  }
  callbacks?.onPreparing?.()

  // Arabic local voices vary widely in quality across devices. Always use the same
  // server voice for consistent pronunciation, timbre, and pacing.
  if (lang === 'ar') {
    const streamed = await playViaServerTts(cleaned, lang, token, callbacks)
    if (!streamed && token === activePlaybackToken) callbacks?.onError?.()
    return
  }

  const voices = await getVoicesWithWait()
  if (token !== activePlaybackToken) return

  const matchedVoice = selectBestBrowserVoice(voices, lang)

  if (matchedVoice && typeof window !== 'undefined' && 'speechSynthesis' in window) {
    const utter = new SpeechSynthesisUtterance(cleaned)
    utter.voice = matchedVoice
    utter.lang = matchedVoice.lang || 'en-US'
    utter.rate = 1.02
    utter.onstart = () => {
      if (token === activePlaybackToken) callbacks?.onStart?.()
    }
    utter.onend = () => {
      if (token === activePlaybackToken) callbacks?.onEnd?.()
    }
    utter.onerror = () => {
      if (token === activePlaybackToken) callbacks?.onError?.()
    }
    window.speechSynthesis.speak(utter)
    return
  }

  // No matching local/OS voice installed (very common for Arabic in Chrome on English Windows):
  // Stream authentic Arabic/English audio from our serverless /api/v1/tts endpoint!
  const streamed = await playViaServerTts(cleaned, lang, token, callbacks)
  if (!streamed && token === activePlaybackToken) {
    callbacks?.onError?.()
  }
}

