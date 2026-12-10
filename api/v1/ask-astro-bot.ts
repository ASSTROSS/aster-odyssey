interface IncomingPayload {
  question?: string;
  current_mission_context?: string;
  language?: 'en' | 'ar';
  live_resources?: Record<string, number>;
  spacecraft_summary?: string;
  history?: { sender: 'cadet' | 'bot'; text: string }[];
}

interface StructuredBotOutput {
  answer: string;
  sources: { title: string; dataset?: string; url: string }[];
  jargon: string[];
  followUps: string[];
}

const DEFAULT_NASA_SOURCES = [
  {
    title: 'NASA Mars Exploration Program',
    dataset: 'NASA Science',
    url: 'https://science.nasa.gov/mars/',
  },
];

export async function POST(request: Request): Promise<Response> {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return new Response(
      JSON.stringify({ error: 'GEMINI_API_KEY not configured — client AI fallback active' }),
      { status: 503, headers: { 'Content-Type': 'application/json' } },
    );
  }

  let body: IncomingPayload;
  try {
    body = (await request.json()) as IncomingPayload;
  } catch {
    return new Response(JSON.stringify({ error: 'Invalid JSON payload' }), {
      status: 400,
      headers: { 'Content-Type': 'application/json' },
    });
  }

  const question = typeof body.question === 'string' ? body.question.trim() : '';
  if (!question) {
    return new Response(JSON.stringify({ error: 'Question is required' }), {
      status: 400,
      headers: { 'Content-Type': 'application/json' },
    });
  }

  const lang = body.language === 'ar' ? 'Arabic' : 'English';
  const contextLines = [
    `Mission Context: ${body.current_mission_context || 'Aster Base on Mars'}`,
    body.live_resources
      ? `Live 6-System Game Resources (0-100): ${JSON.stringify(body.live_resources)}`
      : null,
    body.spacecraft_summary
      ? `Xploration Spacecraft Telemetry:\n${body.spacecraft_summary}`
      : null,
    body.history && body.history.length > 0
      ? `Recent Conversation:\n${body.history
          .slice(-4)
          .map((h) => `${h.sender === 'cadet' ? 'Cadet' : 'AstroBot'}: ${h.text}`)
          .join('\n')}`
      : null,
  ].filter(Boolean);

  const systemPrompt = `You are AstroBot AI 2.0, the NASA-grounded aerospace engineering copilot inside Aster Odyssey (Aster Base on Mars & Xploration Mission Control).
Rules:
1. Reply in ${lang} (clear, enthusiastic, scientifically accurate, concise: 3-5 sentences max).
2. Ground explanations in real NASA science (ECLSS, MOXIE, Perseverance AutoNav, Veggie, DONKI, Deep Space Network, OSIRIS-REx, LRO, CARA).
3. Never claim to have live real-time telemetry from real NASA spacecraft; game resource bars are educational simulation values.
4. Return ONLY valid JSON matching this schema:
{
  "answer": "string",
  "sources": [{ "title": "string", "dataset": "string", "url": "https://...nasa.gov/..." }],
  "jargon": ["TERM: short definition"],
  "followUps": ["short follow-up question 1", "short follow-up question 2"]
}`;

  try {
    const geminiRes = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(apiKey)}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: systemPrompt }] },
          contents: [
            {
              role: 'user',
              parts: [{ text: `${contextLines.join('\n\n')}\n\nCadet Question: ${question}` }],
            },
          ],
          generationConfig: {
            temperature: 0.35,
            responseMimeType: 'application/json',
          },
        }),
      },
    );

    if (!geminiRes.ok) {
      return new Response(JSON.stringify({ error: 'Upstream AI request failed' }), {
        status: 502,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    const geminiJson = (await geminiRes.json()) as {
      candidates?: { content?: { parts?: { text?: string }[] } }[];
    };
    const rawText = geminiJson.candidates?.[0]?.content?.parts?.[0]?.text ?? '';
    const parsed = JSON.parse(rawText) as Partial<StructuredBotOutput>;

    const validSources = Array.isArray(parsed.sources)
      ? parsed.sources.filter(
          (s) => s && typeof s.title === 'string' && typeof s.url === 'string' && /^https:\/\//.test(s.url),
        )
      : [];

    return new Response(
      JSON.stringify({
        answer: typeof parsed.answer === 'string' ? parsed.answer : '',
        sources: validSources.length > 0 ? validSources : DEFAULT_NASA_SOURCES,
        jargon: Array.isArray(parsed.jargon) ? parsed.jargon.slice(0, 3) : [],
        followUps: Array.isArray(parsed.followUps) ? parsed.followUps.slice(0, 3) : [],
      }),
      { status: 200, headers: { 'Content-Type': 'application/json' } },
    );
  } catch {
    return new Response(JSON.stringify({ error: 'AI processing error' }), {
      status: 502,
      headers: { 'Content-Type': 'application/json' },
    });
  }
}
