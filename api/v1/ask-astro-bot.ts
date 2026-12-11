interface IncomingPayload {
  question?: string;
  current_mission_context?: string;
  language?: 'en' | 'ar';
  live_resources?: Record<string, number>;
  spacecraft_summary?: string;
  history?: { sender: 'cadet' | 'bot'; text: string }[];
}

interface BotSourceItem {
  title: string;
  dataset?: string;
  url: string;
}

interface StructuredBotOutput {
  answer: string;
  sources: BotSourceItem[];
  jargon: string[];
  followUps: string[];
}

const DEFAULT_NASA_SOURCES: BotSourceItem[] = [
  {
    title: 'NASA Mars Exploration Program',
    dataset: 'NASA Science',
    url: 'https://science.nasa.gov/mars/',
  },
];

const USER_AGENT = 'AsterOdyssey-AstroBot/2.0 (https://aster-odyssey.vercel.app; educational-stem-assistant)';

const AR_QUESTION_PREFIXES =
  /^(?:ما\s+هو|ما\s+هي|ما\s+معني|ما\s+معنى|من\s+هو|من\s+هي|ايه\s+هو|ايه\s+هي|ايه\s+الفرق\s+بين|مين\s+هو|مين\s+هي|مين|كيف\s+يعمل|كيف\s+تعمل|كيف\s+يتكون|كيف\s+تتكون|كيف\s+تحدث|كيف\s+يحدث|كيف|ازاي|لماذا|ليه|متي|متى|اين|فين|كم\s+عدد|كم|كام|هل\s+يوجد|هل\s+هناك|هل\s+يمكن|هل|احكيلي\s+عن|كلمني\s+عن|قولي\s+عن|اشرحلي|اشرح\s+لي|اخبرني\s+عن|أخبرني\s+عن|عرفني\s+عن|عايز\s+اعرف\s+عن|عايز\s+اعرف|ممكن\s+تقولي|ممكن\s+تشرحلي)\s+/i;

const EN_QUESTION_PREFIXES =
  /^(?:what\s+is|what\s+are|what\s+was|who\s+is|who\s+was|how\s+does|how\s+do|how\s+many|how\s+far|how\s+old|why\s+is|why\s+are|why\s+do|where\s+is|when\s+did|tell\s+me\s+about|explain|describe|define|can\s+you\s+explain)\s+/i;

const AR_STOP_TOKENS = new Set([
  'في', 'من', 'علي', 'على', 'عن', 'الي', 'إلى', 'مع', 'او', 'أو', 'هل', 'ما', 'ايه',
  'ازاي', 'ليه', 'كيف', 'متي', 'اين', 'فين', 'كم', 'كام', 'هو', 'هي', 'هم', 'هذا',
  'هذه', 'التي', 'الذي', 'ان', 'أن', 'كل', 'بعد', 'قبل', 'بين', 'عند', 'بسبب', 'عشان',
  'علشان', 'ده', 'دي', 'اللي', 'فيه', 'كان', 'يكون', 'ماذا', 'لماذا', 'اول', 'أول',
]);

const EN_STOP_TOKENS = new Set([
  'the', 'and', 'for', 'from', 'with', 'about', 'that', 'this', 'what', 'when', 'where',
  'which', 'who', 'why', 'how', 'are', 'was', 'were', 'does', 'did', 'can', 'could',
  'would', 'should', 'into', 'than', 'then', 'there', 'their', 'they', 'your', 'you',
  'tell', 'explain', 'please', 'mission', 'start',
]);

function hasArabicText(text: string): boolean {
  return /[\u0600-\u06FF]/.test(text);
}

/**
 * Best-effort server-side redaction of obvious PII patterns (emails and phone-like sequences)
 * across all outbound text fields before forwarding to external APIs.
 */
export function redactPii(text: string): string {
  return text
    .replace(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi, '[redacted-email]')
    .replace(/(?:\+?\d[\d\s().-]{7,}\d)/g, '[redacted-number]');
}

function normalizeSearchToken(token: string): string {
  return token
    .toLowerCase()
    .replace(/[\u064B-\u065F\u0670]/g, '')
    .replace(/[أإآ]/g, 'ا')
    .replace(/ة/g, 'ه')
    .replace(/ى/g, 'ي')
    .replace(/^ال(?=.{3,})/, '');
}

function cleanQueryForEncyclopedia(rawQuestion: string, lang: 'en' | 'ar'): string {
  let cleaned = rawQuestion
    .replace(/[؟?!.,،؛:"'()[\]{}]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

  if (lang === 'ar') {
    // Apply lightweight Egyptian Arabic normalization for cleaner Wikipedia search recall
    cleaned = cleaned
      .replace(/\bالسما\b/g, 'السماء')
      .replace(/\bالمشترى\b/g, 'المشتري')
      .replace(/\bاول\b/g, 'أول')
      .replace(/\bازاي\b/g, 'كيف')
      .replace(/\bليه\b/g, 'لماذا')
      .replace(/\bايه\b/g, 'ما');

    for (let i = 0; i < 3; i += 1) {
      const next = cleaned.replace(AR_QUESTION_PREFIXES, '').trim();
      if (next === cleaned) break;
      cleaned = next;
    }
  } else {
    for (let i = 0; i < 3; i += 1) {
      const next = cleaned.replace(EN_QUESTION_PREFIXES, '').trim();
      if (next === cleaned) break;
      cleaned = next;
    }
    cleaned = cleaned.replace(/^(?:a|an|the)\s+/i, '').trim();
  }

  return cleaned || rawQuestion.trim();
}

function extractMeaningfulTokens(text: string, lang: 'en' | 'ar'): string[] {
  const stop = lang === 'ar' ? AR_STOP_TOKENS : EN_STOP_TOKENS;
  return text
    .replace(/[^\p{L}\p{N}\s]+/gu, ' ')
    .split(/\s+/)
    .map(normalizeSearchToken)
    .filter((t) => (lang === 'ar' ? t.length >= 2 : t.length >= 3) && !stop.has(t));
}

function trimSentences(text: string, maxSentences = 3, maxChars = 620): string {
  const clean = text.replace(/\s+/g, ' ').trim();
  if (!clean) return '';
  const sentences = clean.split(/(?<=[.!?؟])\s+/);
  let out = '';
  let count = 0;
  for (const s of sentences) {
    if (!s.trim()) continue;
    const candidate = out ? `${out} ${s}` : s;
    if (count > 0 && (count >= maxSentences || candidate.length > maxChars)) break;
    out = candidate;
    count += 1;
  }
  return out.length > maxChars ? `${out.slice(0, maxChars - 1).trim()}…` : out;
}

interface WikiSearchHit {
  title: string;
  snippet?: string;
}

interface WikiSummary {
  title?: string;
  description?: string;
  extract?: string;
  type?: string;
  content_urls?: { desktop?: { page?: string } };
}

async function queryWikipediaKnowledge(
  question: string,
  lang: 'en' | 'ar',
): Promise<StructuredBotOutput | null> {
  const cleanedQuery = cleanQueryForEncyclopedia(question, lang);
  const queryTokens = extractMeaningfulTokens(cleanedQuery, lang);
  if (queryTokens.length === 0) return null;

  const wikiHost = lang === 'ar' ? 'ar.wikipedia.org' : 'en.wikipedia.org';
  const searchUrl = `https://${wikiHost}/w/api.php?action=query&list=search&srsearch=${encodeURIComponent(
    cleanedQuery,
  )}&srlimit=5&utf8=1&format=json`;

  const searchRes = await fetch(searchUrl, {
    headers: { 'User-Agent': USER_AGENT, Accept: 'application/json' },
  });
  if (!searchRes.ok) return null;

  const searchJson = (await searchRes.json()) as {
    query?: { search?: WikiSearchHit[] };
  };
  const hits = searchJson.query?.search ?? [];
  if (hits.length === 0) return null;

  // Score Wikipedia hits against the user's actual meaningful tokens so nonsense never matches randomly
  const rankedHits = hits
    .map((hit) => {
      const titleTokens = extractMeaningfulTokens(hit.title, lang);
      const plainSnippet = (hit.snippet ?? '').replace(/<[^>]+>/g, ' ');
      const snippetTokens = extractMeaningfulTokens(plainSnippet, lang);
      let titleOverlap = 0;
      let snippetOverlap = 0;
      for (const qt of queryTokens) {
        if (titleTokens.some((tt) => tt === qt || (qt.length >= 4 && (tt.includes(qt) || qt.includes(tt))))) {
          titleOverlap += 1;
        }
        if (snippetTokens.some((st) => st === qt || (qt.length >= 4 && st.includes(qt)))) {
          snippetOverlap += 1;
        }
      }
      const coverage = Math.max(titleOverlap, snippetOverlap) / queryTokens.length;
      const relevance = titleOverlap * 3 + snippetOverlap * 1.5;
      return { hit, titleOverlap, snippetOverlap, coverage, relevance };
    })
    .filter((r) => {
      if (queryTokens.length === 1) return r.titleOverlap >= 1 || r.snippetOverlap >= 1;
      return r.titleOverlap >= 1 || r.coverage >= 0.5;
    })
    .sort((a, b) => b.relevance - a.relevance);

  if (rankedHits.length === 0) return null;

  // Fetch REST summary for the best non-disambiguation article
  let chosenSummary: WikiSummary | null = null;
  let chosenTitle = '';
  for (const candidate of rankedHits.slice(0, 3)) {
    const summaryUrl = `https://${wikiHost}/api/rest_v1/page/summary/${encodeURIComponent(
      candidate.hit.title.replace(/ /g, '_'),
    )}`;
    const sumRes = await fetch(summaryUrl, {
      headers: { 'User-Agent': USER_AGENT, Accept: 'application/json' },
    });
    if (!sumRes.ok) continue;
    const summary = (await sumRes.json()) as WikiSummary;
    if (summary.type === 'disambiguation') continue;
    if (!summary.extract || summary.extract.trim().length < 40) continue;
    chosenSummary = summary;
    chosenTitle = summary.title || candidate.hit.title;
    break;
  }

  if (!chosenSummary || !chosenSummary.extract) return null;

  const answerText = trimSentences(chosenSummary.extract, 3, 620);
  const pageUrl =
    chosenSummary.content_urls?.desktop?.page ||
    `https://${wikiHost}/wiki/${encodeURIComponent(chosenTitle.replace(/ /g, '_'))}`;

  const relatedTitles = rankedHits
    .map((r) => r.hit.title)
    .filter((t) => t !== chosenTitle)
    .slice(0, 2);

  const followUps = relatedTitles.map((title) =>
    lang === 'ar' ? `احكيلي عن: ${title}` : `Tell me about: ${title}`,
  );
  if (followUps.length < 2) {
    followUps.push(
      lang === 'ar'
        ? `كيف يرتبط «${chosenTitle}» باستكشاف الفضاء؟`
        : `How does ${chosenTitle} connect to space exploration?`,
    );
  }

  const jargon: string[] = [];
  if (chosenSummary.description && chosenSummary.description.length <= 120) {
    jargon.push(`${chosenTitle}: ${chosenSummary.description}`);
  }

  return {
    answer: answerText,
    sources: [
      {
        title: chosenTitle,
        dataset: lang === 'ar' ? 'الموسوعة العلمية المفتوحة (ويكيبيديا)' : 'Open Science Encyclopedia (Wikipedia)',
        url: pageUrl,
      },
    ],
    jargon,
    followUps: followUps.slice(0, 3),
  };
}

async function queryNasaImagesLibrary(question: string): Promise<StructuredBotOutput | null> {
  const cleaned = cleanQueryForEncyclopedia(question, 'en');
  const tokens = extractMeaningfulTokens(cleaned, 'en');
  if (tokens.length === 0) return null;

  const url = `https://images-api.nasa.gov/search?q=${encodeURIComponent(cleaned)}&media_type=image&page_size=4`;
  const res = await fetch(url, {
    headers: { 'User-Agent': USER_AGENT, Accept: 'application/json' },
  });
  if (!res.ok) return null;

  const json = (await res.json()) as {
    collection?: {
      items?: {
        data?: { nasa_id?: string; title?: string; description?: string }[];
      }[];
    };
  };

  const items = json.collection?.items ?? [];
  for (const item of items) {
    const meta = item.data?.[0];
    if (!meta?.title || !meta?.description || meta.description.length < 60) continue;
    const cleanDesc = meta.description.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
    const nasaUrl = meta.nasa_id
      ? `https://images.nasa.gov/details/${encodeURIComponent(meta.nasa_id)}`
      : 'https://images.nasa.gov/';
    return {
      answer: trimSentences(cleanDesc, 3, 580),
      sources: [
        {
          title: meta.title,
          dataset: 'NASA Image & Science Library',
          url: nasaUrl,
        },
      ],
      jargon: [],
      followUps: [
        `Tell me more about ${meta.title}`,
        'How does NASA study this from Mars or orbit?',
      ],
    };
  }
  return null;
}

export async function POST(request: Request): Promise<Response> {
  let body: IncomingPayload;
  try {
    body = (await request.json()) as IncomingPayload;
  } catch {
    return new Response(JSON.stringify({ error: 'Invalid JSON payload' }), {
      status: 400,
      headers: { 'Content-Type': 'application/json' },
    });
  }

  const rawQuestion = typeof body.question === 'string' ? body.question.trim() : '';
  if (!rawQuestion) {
    return new Response(JSON.stringify({ error: 'Question is required' }), {
      status: 400,
      headers: { 'Content-Type': 'application/json' },
    });
  }
  const question = redactPii(rawQuestion);

  const detectedLang: 'en' | 'ar' =
    body.language === 'ar' || body.language === 'en'
      ? body.language
      : hasArabicText(question)
        ? 'ar'
        : 'en';

  const apiKey = process.env.GEMINI_API_KEY;

  // Tier 1: Live Google Gemini cascade (gemini-3.5-flash-lite -> gemini-3-flash-preview -> gemini-2.5-flash)
  // with mission context, conversation history & NASA grounding
  if (apiKey) {
    const langLabel = detectedLang === 'ar' ? 'Arabic' : 'English';
    const contextLines = [
      `Mission Context: ${redactPii(body.current_mission_context || 'Aster Base on Mars')}`,
      body.live_resources
        ? `Live 6-System Game Resources (0-100): ${JSON.stringify(body.live_resources)}`
        : null,
      body.spacecraft_summary
        ? `Xploration Spacecraft Telemetry:\n${redactPii(body.spacecraft_summary)}`
        : null,
      body.history && body.history.length > 0
        ? `Recent Conversation:\n${body.history
            .slice(-6)
            .map((h) => `${h.sender === 'cadet' ? 'Cadet' : 'AstroBot'}: ${redactPii(h.text)}`)
            .join('\n')}`
        : null,
    ].filter(Boolean);

    const systemPrompt = `You are AstroBot AI 2.0, the NASA-grounded space & science AI copilot inside Aster Odyssey.
Rules:
1. Reply in ${langLabel} (clear, enthusiastic, scientifically accurate, concise: 3-5 sentences max).
2. Use your full scientific and space knowledge to directly answer ANY question the user asks—never repeat previous replies or give generic canned fallbacks.
3. Ground space/Mars explanations in real NASA science when relevant (ECLSS, MOXIE, Perseverance AutoNav, Veggie, DONKI, Deep Space Network, Artemis, JWST).
4. Never claim to have live real-time telemetry from real NASA spacecraft; game resource bars are educational simulation values.
5. Return ONLY valid JSON matching this schema:
{
  "answer": "string",
  "sources": [{ "title": "string", "dataset": "string", "url": "https://..." }],
  "jargon": ["TERM: short definition"],
  "followUps": ["short follow-up question 1", "short follow-up question 2"]
}`;

    const payloadBody = JSON.stringify({
      systemInstruction: { parts: [{ text: systemPrompt }] },
      contents: [
        {
          role: 'user',
          parts: [{ text: `${contextLines.join('\n\n')}\n\nCadet Question: ${question}` }],
        },
      ],
      generationConfig: {
        temperature: 0.4,
        responseMimeType: 'application/json',
      },
    });

    const candidateModels = [
      'gemini-3.5-flash-lite',
      'gemini-3-flash-preview',
      'gemini-2.5-flash',
    ];

    try {
      for (const modelId of candidateModels) {
        const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${modelId}:generateContent`;
        const geminiRes = await fetch(endpoint, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'x-goog-api-key': apiKey,
          },
          body: payloadBody,
        });

        if (!geminiRes.ok) continue;

        const geminiJson = (await geminiRes.json()) as {
          candidates?: { content?: { parts?: { text?: string }[] } }[];
        };
        const rawText = geminiJson.candidates?.[0]?.content?.parts?.[0]?.text ?? '';
        const cleanedJson = rawText.replace(/^```(?:json)?\s*|\s*```$/g, '').trim();
        const parsed = JSON.parse(cleanedJson) as Partial<StructuredBotOutput>;

        const validSources = Array.isArray(parsed.sources)
          ? parsed.sources.filter(
              (s) => s && typeof s.title === 'string' && typeof s.url === 'string' && /^https:\/\//.test(s.url),
            )
          : [];

        if (typeof parsed.answer === 'string' && parsed.answer.trim().length > 0) {
          return new Response(
            JSON.stringify({
              provider: modelId,
              answer: parsed.answer,
              sources: validSources.length > 0 ? validSources : DEFAULT_NASA_SOURCES,
              jargon: Array.isArray(parsed.jargon) ? parsed.jargon.slice(0, 3) : [],
              followUps: Array.isArray(parsed.followUps) ? parsed.followUps.slice(0, 3) : [],
            }),
            {
              status: 200,
              headers: {
                'Content-Type': 'application/json',
                'Cache-Control': 'private, no-store',
              },
            },
          );
        }
      }
    } catch {
      // Fall through cleanly to Tier 2 live open-knowledge retrieval
    }
  }

  // Tier 2: Zero-Key Live Open-Knowledge Retrieval (Arabic/English Wikipedia + NASA Images & Science Library)
  try {
    const wikiResult = await queryWikipediaKnowledge(question, detectedLang);
    if (wikiResult) {
      return new Response(JSON.stringify(wikiResult), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    if (detectedLang === 'en') {
      const nasaResult = await queryNasaImagesLibrary(question);
      if (nasaResult) {
        return new Response(JSON.stringify(nasaResult), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        });
      }
    }
  } catch {
    // Upstream open-knowledge unavailable; fall through cleanly to client KB
  }

  return new Response(
    JSON.stringify({ error: 'No external open-knowledge match found — client KB active' }),
    { status: 404, headers: { 'Content-Type': 'application/json' } },
  );
}
