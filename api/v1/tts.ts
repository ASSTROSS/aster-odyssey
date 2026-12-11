const ALLOWED_LANGS = new Set(['ar', 'en']);

const PRIVATE_JSON_HEADERS = {
  'Content-Type': 'application/json',
  'Cache-Control': 'private, no-store',
};

interface TtsPayload {
  text?: string;
  lang?: string;
}

/**
 * Best-effort sanitization of spoken text before forwarding to TTS synthesis:
 * strips common email and phone-like patterns, normalizes whitespace, and caps length to 200 chars.
 */
export function sanitizeTtsText(rawText: string): string {
  return rawText
    .replace(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi, '')
    .replace(/(?:\+?\d[\d\s().-]{7,}\d)/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 200);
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

  const upstreamUrl =
    `https://translate.googleapis.com/translate_tts?ie=UTF-8&client=gtx&tl=${encodeURIComponent(lang)}&q=${encodeURIComponent(safeText)}`;

  try {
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

    const audioBuffer = await upstream.arrayBuffer();
    return new Response(audioBuffer, {
      status: 200,
      headers: {
        'Content-Type': 'audio/mpeg',
        'Cache-Control': 'private, no-store',
      },
    });
  } catch {
    return new Response(JSON.stringify({ error: 'TTS service unavailable' }), {
      status: 502,
      headers: PRIVATE_JSON_HEADERS,
    });
  }
}
