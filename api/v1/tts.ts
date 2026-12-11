const ALLOWED_LANGS = new Set(['ar', 'en']);

const PRIVATE_JSON_HEADERS = {
  'Content-Type': 'application/json',
  'Cache-Control': 'private, no-store',
};

// TTS generation can take longer than a typical short API request.
export const config = { maxDuration: 30 };

interface TtsPayload {
  text?: string;
  lang?: string;
}

/**
 * Best-effort sanitization of spoken text before forwarding to TTS synthesis:
 * strips common email and phone-like patterns, normalizes whitespace, and caps length to 1200 chars.
 */
export function sanitizeTtsText(rawText: string): string {
  return rawText
    .replace(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi, '')
    .replace(/(?:\+?\d[\d\s().-]{7,}\d)/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 1200);
}

const GOOGLE_TTS_CHUNK_LIMIT = 180;

function splitForGoogleTts(text: string): string[] {
  const chunks: string[] = [];
  let remaining = text.trim();

  while (remaining.length > GOOGLE_TTS_CHUNK_LIMIT) {
    let splitAt = remaining.lastIndexOf(' ', GOOGLE_TTS_CHUNK_LIMIT);
    if (splitAt < GOOGLE_TTS_CHUNK_LIMIT / 2) {
      splitAt = GOOGLE_TTS_CHUNK_LIMIT;
    }
    chunks.push(remaining.slice(0, splitAt).trim());
    remaining = remaining.slice(splitAt).trim();
  }

  if (remaining) chunks.push(remaining);
  return chunks;
}

async function synthesizeWithGoogleTts(text: string, lang: string): Promise<Response> {
  const chunks = splitForGoogleTts(text);
  const audioParts: Uint8Array[] = [];
  let totalBytes = 0;

  for (const chunk of chunks) {
    const upstreamUrl =
      `https://translate.googleapis.com/translate_tts?ie=UTF-8&client=gtx&tl=${encodeURIComponent(lang)}&q=${encodeURIComponent(chunk)}`;
    const upstream = await fetch(upstreamUrl, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
        Referer: 'https://translate.google.com/',
      },
    });

    if (!upstream.ok) {
      return new Response(JSON.stringify({ error: `TTS upstream returned ${upstream.status}` }), {
        status: 502,
        headers: PRIVATE_JSON_HEADERS,
      });
    }

    const bytes = new Uint8Array(await upstream.arrayBuffer());
    if (!bytes.length) {
      return new Response(JSON.stringify({ error: 'TTS upstream returned empty audio' }), {
        status: 502,
        headers: PRIVATE_JSON_HEADERS,
      });
    }
    audioParts.push(bytes);
    totalBytes += bytes.length;
  }

  const combinedAudio = new Uint8Array(totalBytes);
  let offset = 0;
  for (const part of audioParts) {
    combinedAudio.set(part, offset);
    offset += part.length;
  }

  return new Response(combinedAudio, {
    status: 200,
    headers: {
      'Content-Type': 'audio/mpeg',
      'Cache-Control': 'private, no-store',
    },
  });
}

async function synthesizeArabicWithGemini(text: string, apiKey: string): Promise<Response> {
  const upstream = await fetch('https://generativelanguage.googleapis.com/v1beta/interactions', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-goog-api-key': apiKey,
    },
    body: JSON.stringify({
      model: 'gemini-3.8-flash-tts',
      input: [
        {
          type: 'user_input',
          content: [
            {
              type: 'text',
              text,
              annotations: [
                {
                  type: 'speech_metadata',
                  style:
                    'Speak in a warm, confident Egyptian Arabic voice. Use clear Arabic pronunciation, a natural conversational rhythm, slightly measured pacing, and expressive but restrained delivery. Keep one consistent voice throughout.',
                },
              ],
            },
          ],
        },
      ],
      response_format: { type: 'audio' },
      generation_config: { speech_config: [{ voice: 'Kore' }] },
    }),
  });

  if (!upstream.ok) {
    return new Response(JSON.stringify({ error: 'Arabic speech generation failed' }), {
      status: 502,
      headers: PRIVATE_JSON_HEADERS,
    });
  }

  const payload = (await upstream.json()) as {
    output_audio?: { data?: string };
    steps?: { type?: string; content?: { type?: string; data?: string }[] }[];
  };
  const audioData =
    payload.output_audio?.data ??
    payload.steps
      ?.filter((step) => step.type === 'model_output')
      .flatMap((step) => step.content ?? [])
      .find((part) => part.type === 'audio' && part.data)?.data;

  if (!audioData) {
    return new Response(JSON.stringify({ error: 'Arabic speech generation returned no audio' }), {
      status: 502,
      headers: PRIVATE_JSON_HEADERS,
    });
  }

  const audioBytes = Uint8Array.from(atob(audioData), (character) => character.charCodeAt(0));
  return new Response(audioBytes, {
    status: 200,
    headers: {
      'Content-Type': 'audio/wav',
      'Cache-Control': 'private, no-store',
    },
  });
}

export async function POST(request: Request): Promise<Response> {
  let body: TtsPayload;
  try {
    body = (await request.json()) as TtsPayload;
  } catch {
    return new Response(JSON.stringify({ error: 'Invalid JSON payload' }), {
      status: 400,
      headers: PRIVATE_JSON_HEADERS,
    });
  }

  const rawLang = typeof body.lang === 'string' ? body.lang.toLowerCase() : 'en';
  const lang = ALLOWED_LANGS.has(rawLang) ? rawLang : 'en';
  const rawText = typeof body.text === 'string' ? body.text.replace(/\s+/g, ' ').trim() : '';

  if (!rawText) {
    return new Response(JSON.stringify({ error: 'Missing text parameter' }), {
      status: 400,
      headers: PRIVATE_JSON_HEADERS,
    });
  }

  const safeText = sanitizeTtsText(rawText);
  if (!safeText) {
    return new Response(JSON.stringify({ error: 'Empty text after sanitization' }), {
      status: 400,
      headers: PRIVATE_JSON_HEADERS,
    });
  }

  if (lang === 'ar') {
    const geminiApiKey = process.env.GEMINI_API_KEY;
    if (geminiApiKey) {
      try {
        const geminiResponse = await synthesizeArabicWithGemini(safeText, geminiApiKey);
        if (geminiResponse.ok) return geminiResponse;
      } catch {
        // Fall through to the chunked Google TTS backup if Gemini is unavailable.
      }
    }
  }

  try {
    return await synthesizeWithGoogleTts(safeText, lang);
  } catch {
    return new Response(JSON.stringify({ error: 'TTS service unavailable' }), {
      status: 502,
      headers: PRIVATE_JSON_HEADERS,
    });
  }
}

