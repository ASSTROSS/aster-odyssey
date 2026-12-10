const ALLOWED_LANGS = new Set(['ar', 'en']);

export async function GET(request: Request): Promise<Response> {
  const url = new URL(request.url);
  const rawLang = (url.searchParams.get('lang') ?? 'en').toLowerCase();
  const lang = ALLOWED_LANGS.has(rawLang) ? rawLang : 'en';
  const text = (url.searchParams.get('text') ?? '').replace(/\s+/g, ' ').trim();

  if (!text) {
    return new Response(JSON.stringify({ error: 'Missing text parameter' }), {
      status: 400,
      headers: { 'Content-Type': 'application/json' },
    });
  }

  // Keep chunks concise so TTS upstream responds quickly with crisp pronunciation
  const safeText = text.slice(0, 200);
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
        headers: { 'Content-Type': 'application/json' },
      });
    }

    const audioBuffer = await upstream.arrayBuffer();
    return new Response(audioBuffer, {
      status: 200,
      headers: {
        'Content-Type': 'audio/mpeg',
        'Cache-Control': 'public, max-age=86400',
      },
    });
  } catch {
    return new Response(JSON.stringify({ error: 'TTS service unavailable' }), {
      status: 502,
      headers: { 'Content-Type': 'application/json' },
    });
  }
}
