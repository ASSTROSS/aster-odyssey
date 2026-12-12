import { afterEach, describe, expect, it, vi } from 'vitest'
import {
  analyzeMissionTelemetry,
  askAstroBot,
  hasArabic,
  SPACE_QUIZ_QUESTIONS,
} from './astroBotService'
import { KNOWLEDGE } from '../data/knowledge'
import { KNOWLEDGE_AR } from '../data/knowledgeAr'
import { SCIENCE_FACTS } from './scienceFacts'

afterEach(() => {
  vi.unstubAllGlobals()
})

function useOfflineBackend(): void {
  vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('offline')))
}

describe('AstroBot evidence routing', () => {
  it('does not confuse start with star or invent an answer', async () => {
    useOfflineBackend()
    const response = await askAstroBot('Start the mission')

    expect(response.sources).toEqual([])
    expect(response.unlockedBadgeId).toBeUndefined()
    expect(response.answer).toMatch(/do not have enough source evidence/i)
  })

  it('routes space weather to heliophysics with an explicit source', async () => {
    useOfflineBackend()
    const response = await askAstroBot('What is space weather?')

    expect(response.unlockedBadgeId).toBe('solar-physicist')
    expect(response.sources[0]?.url).toMatch(/^https:\/\//)
    expect(response.answer).toMatch(/Sun|solar/i)
  })

  it('routes life support to ECLSS instead of astrobiology', async () => {
    useOfflineBackend()
    const response = await askAstroBot('How does life support recycle water?')

    expect(response.unlockedBadgeId).toBe('life-support')
    expect(response.answer).toMatch(/ECLSS|life-support/i)
    expect(response.sources[0]?.url).toContain('environmental-control-and-life-support')

    // Regression: natural Mars habitat water recycler question must answer ECLSS directly (never hijack to Space Station plants)
    const waterRecycler = await askAstroBot('What does the Mars habitat water recycler do?')
    expect(waterRecycler.didYouMean).toBeUndefined()
    expect(waterRecycler.unlockedBadgeId).toBe('life-support')
    expect(waterRecycler.answer).toMatch(/ECLSS|water recycler|wastewater/i)
    expect(waterRecycler.answer).not.toMatch(/growing plants/i)
    expect(waterRecycler.sources[0]?.url).toContain('environmental-control-and-life-support')
  })

  it('gives Xploration mission context grounded Mars relay guidance offline', async () => {
    useOfflineBackend()
    const response = await askAstroBot(
      'Xploration: Mars relay communications. Check rover telemetry and line of sight before acting.',
    )

    expect(response.backend).toBe('client-kb')
    expect(response.answer).toMatch(/next contact window/i)
    expect(response.sources[0]?.url).toBe('https://www.nasa.gov/deep-space-network/')
  })

  it('acknowledges uncertainty for unsupported questions', async () => {
    useOfflineBackend()
    const response = await askAstroBot('Can jazz hamsters repair purple time?')

    expect(response.sources).toEqual([])
    expect(response.answer).toMatch(/do not have enough source evidence/i)
  })

  it('rejects connected answers that provide no usable sources', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ answer: 'An unsupported confident answer.', sources: [] }),
    }))

    const response = await askAstroBot('Start the mission')
    expect(response.backend).toBe('client-kb')
    expect(response.sources).toEqual([])
  })

  it('does not present saved snapshots as live current Sun data', async () => {
    useOfflineBackend()
    const response = await askAstroBot('What is the Sun doing right now?')

    expect(response.answer).toMatch(/do not have live current telemetry/i)
    expect(response.answer).not.toMatch(/right now NASA/i)
    expect(response.unlockedBadgeId).toBe('solar-physicist')
    expect(response.sources[0]?.url).toMatch(/^https:\/\//)
  })

  it('still routes Europa habitability questions to astrobiology', async () => {
    useOfflineBackend()
    const response = await askAstroBot('Could life exist on moons like Europa?')

    expect(response.unlockedBadgeId).toBe('space-biologist')
    expect(response.answer).toMatch(/Europa|astrobiology|Goldilocks/i)
  })
})

describe('science fact links', () => {
  it('uses the verified current NASA pages for MOXIE, Mars dust and Veggie', () => {
    expect(SCIENCE_FACTS['NASA-OXYGEN'].url).toContain('nasa.gov/space-technology-mission-directorate')
    expect(SCIENCE_FACTS['NASA-DUST'].url).toContain('science.nasa.gov/helio-and-you')
    expect(SCIENCE_FACTS['NASA-PLANTS'].url).toBe('https://science.nasa.gov/mission/veggie/')
  })
})

describe('AstroBot AI 2.0 Copilot upgrades', () => {
  it('understands and answers Arabic & Egyptian Arabic queries with prefixes and greetings', async () => {
    useOfflineBackend()

    const greet = await askAstroBot('أهلا ازيك يا أستروبوت')
    expect(greet.language).toBe('ar')
    expect(greet.answer).toMatch(/AstroBot AI 2\.0/)
    expect(greet.sources.length).toBeGreaterThan(0)

    const prefixedMars = await askAstroBot('كلمني عن المريخ وحرارته وجاذبيته')
    expect(prefixedMars.language).toBe('ar')
    expect(prefixedMars.answer).toMatch(/225|38%|المريخ/)
    expect(prefixedMars.sources.length).toBeGreaterThan(0)

    const blackHoleAr = await askAstroBot('ايه هو الثقب الأسود؟')
    expect(blackHoleAr.language).toBe('ar')
    expect(blackHoleAr.answer).toMatch(/الثقب الأسود|أفق الحدث/)
    expect(blackHoleAr.unlockedBadgeId).toBe('deep-space')

    const oxygenAr = await askAstroBot('كيف نصنع الأكسجين على المريخ؟')
    expect(oxygenAr.language).toBe('ar')
    expect(oxygenAr.answer).toMatch(/MOXIE|أكسجين|ECLSS/)
    expect(oxygenAr.followUps?.length).toBeGreaterThan(0)
    expect(oxygenAr.unlockedBadgeId).toBe('life-support')

    const helpAr = await askAstroBot('ازاي العب اللعبة دي؟')
    expect(helpAr.language).toBe('ar')
    expect(helpAr.answer).toMatch(/WASD|Aster Odyssey|12/)
  })

  it('runs real-time colony telemetry diagnostics and detects cascading risks', () => {
    const diag = analyzeMissionTelemetry(
      {
        oxygen: 62,
        water: 38,
        food: 55,
        energy: 24,
        radiationProtection: 70,
        temperature: 40,
      },
      'Power Crisis',
      'en',
    )

    expect(diag.threatLevel).toBe('CRITICAL')
    expect(diag.weakestKey).toBe('energy')
    expect(diag.weakestValue).toBe(24)
    expect(diag.cascadingRisks.length).toBeGreaterThanOrEqual(2)
  })

  it('answers live base diagnosis queries using active gameplay resources', async () => {
    useOfflineBackend()
    const response = await askAstroBot('Diagnose base status', 'Power Crisis', {
      liveResources: {
        oxygen: 70,
        water: 68,
        food: 65,
        energy: 25,
        radiationProtection: 72,
        temperature: 60,
      },
    })

    expect(response.answer).toMatch(/CRITICAL/)
    expect(response.answer).toMatch(/Energy \(25%\)/)
    expect(response.sources[0]?.url).toMatch(/^https:\/\//)
  })

  it('provides Xploration spacecraft AI review when spacecraftSummary is attached', async () => {
    useOfflineBackend()
    const response = await askAstroBot('Diagnose my spacecraft', 'Xploration', {
      spacecraftSummary: 'Power: 600 W used / 300 W generated (POWER DEFICIT!)',
    })

    expect(response.answer).toMatch(/POWER DEFICIT/)
    expect(response.unlockedBadgeId).toBe('rocket-engineer')
  })

  it('provides valid bilingual Space AI Quiz questions', () => {
    expect(SPACE_QUIZ_QUESTIONS).toHaveLength(36)
    expect(new Set(SPACE_QUIZ_QUESTIONS.map((question) => question.id)).size).toBe(36)
    for (const q of SPACE_QUIZ_QUESTIONS) {
      expect(q.question.en.length).toBeGreaterThan(5)
      expect(q.question.ar.length).toBeGreaterThan(5)
      expect(q.options.en).toHaveLength(3)
      expect(q.options.ar).toHaveLength(3)
      expect(q.correctIndex).toBeGreaterThanOrEqual(0)
      expect(q.correctIndex).toBeLessThan(3)
      expect(q.sourceUrl.startsWith('https://')).toBe(true)
    }
  })

  it('maintains a 100% 1-to-1 Arabic mirror of all 92 NASA/CSA knowledge base documents', () => {
    expect(KNOWLEDGE_AR).toHaveLength(KNOWLEDGE.length)
    KNOWLEDGE.forEach((enDoc, idx) => {
      const arDoc = KNOWLEDGE_AR[idx]
      expect(arDoc.enTitle, `Mismatch at index ${idx}`).toBe(enDoc.title)
      expect(arDoc.url, `URL mismatch at index ${idx}`).toBe(enDoc.url)
      expect(hasArabic(arDoc.title), `Missing Arabic title at index ${idx}`).toBe(true)
      expect(hasArabic(arDoc.text), `Missing Arabic body at index ${idx}`).toBe(true)
      expect(arDoc.keywords.length, `Missing keywords at index ${idx}`).toBeGreaterThanOrEqual(2)
    })
  })

  it('answers deep specific Arabic queries from the 92-document Arabic mirror with Arabic sources and jargon', async () => {
    useOfflineBackend()

    const cases: { q: string; expected: RegExp }[] = [
      { q: 'احكيلي عن مهمة أرتميس 2', expected: /أرتميس 2|أوريون|400,000/ },
      { q: 'ايه هي فوهة جيزيرو على المريخ؟', expected: /جيزيرو|بحيرة|Perseverance/ },
      { q: 'ما هي درجات التوهجات الشمسية A B C M X؟', expected: /A و B و C و M و X|عشرة أضعاف/ },
      { q: 'يعني ايه مؤشر Kp في العواصف الجيومغناطيسية؟', expected: /Kp|NOAA|الشفق/ },
      { q: 'هل النباتات بتكبر في تربة القمر الحقيقية؟', expected: /OSD-476|تربة قمرية|ريغوليث/ },
      { q: 'ليه الأكل طعمه مختلف في الفضاء؟', expected: /الجيوب الأنفية|احتقان|الكاري/ },
      { q: 'كم يوم ينمو الخس والطماطم في الفضاء؟', expected: /21 إلى 28|الخس|الطماطم/ },
      { q: 'ايه هو مسبار BioSentinel؟', expected: /BioSentinel|153|600/ },
      { q: 'كم دراسة في مستودع OSDR؟', expected: /577|OSDR/ },
      { q: 'ايه هي كاميرا HiRISE على المريخ؟', expected: /HiRISE|30 سنتيمتر|MRO/ },
      { q: 'يعني ايه احتمالية التصادم Pc في تفادي الحطام؟', expected: /Pc|10,000|CARA/ },
    ]

    for (const tc of cases) {
      const res = await askAstroBot(tc.q)
      expect(res.language, `Wrong lang for "${tc.q}"`).toBe('ar')
      expect(res.answer, `Unexpected answer for "${tc.q}": ${res.answer}`).toMatch(tc.expected)
      expect(res.sources.length, `No sources for "${tc.q}"`).toBeGreaterThan(0)
      expect(hasArabic(res.sources[0].title), `Source title not Arabic for "${tc.q}": ${res.sources[0].title}`).toBe(true)
      for (const j of res.jargon) {
        expect(hasArabic(j), `Jargon not Arabic for "${tc.q}": ${j}`).toBe(true)
      }
    }
  })

  it('predicts corrected sentences ("Did you mean...?") for Arabic and English typos instead of returning no sources', async () => {
    useOfflineBackend()

    const typoCases: { q: string; expectedLang: 'ar' | 'en'; expectedPrediction: RegExp }[] = [
      { q: 'ايه هو السقب الاسود', expectedLang: 'ar', expectedPrediction: /الثقب الأسود/ },
      { q: 'احكيلي عن ارتمس 2', expectedLang: 'ar', expectedPrediction: /أرتميس 2/ },
      { q: 'كيف اصنع اكسجني على المربخ', expectedLang: 'ar', expectedPrediction: /الأكسجين/ },
      { q: 'فوهه جيزبرو', expectedLang: 'ar', expectedPrediction: /جيزيرو/ },
      { q: 'ازي العاب اللعبا', expectedLang: 'ar', expectedPrediction: /ألعب|Aster Odyssey/ },
      { q: 'صاورخ للفضاء', expectedLang: 'ar', expectedPrediction: /الصواريخ/ },
      { q: 'تلسكبو جيمس وبي', expectedLang: 'ar', expectedPrediction: /جيمس ويب/ },
      { q: 'what is a blak hol', expectedLang: 'en', expectedPrediction: /black hole/i },
      { q: 'how do rokets lanuch', expectedLang: 'en', expectedPrediction: /rockets/i },
      { q: 'mars tempratur', expectedLang: 'en', expectedPrediction: /Mars temperature/i },
      { q: 'oxygn on mars', expectedLang: 'en', expectedPrediction: /oxygen/i },
      { q: 'artems 2', expectedLang: 'en', expectedPrediction: /Artemis II/i },
    ]

    for (const tc of typoCases) {
      const res = await askAstroBot(tc.q)
      expect(res.language, `Wrong lang for typo "${tc.q}"`).toBe(tc.expectedLang)
      expect(res.didYouMean, `Missing didYouMean for "${tc.q}" (got: ${res.answer})`).toBeDefined()
      expect(res.didYouMean!, `Wrong prediction for "${tc.q}": ${res.didYouMean}`).toMatch(tc.expectedPrediction)
      expect(res.answer).not.toMatch(/لا توجد مصادر كافية|do not have enough source evidence/i)
      expect(
        res.answer,
        `Answer should include Did You Mean phrase for "${tc.q}"`,
      ).toMatch(tc.expectedLang === 'ar' ? /هل تقصد أن تقول/ : /Did you mean/i)
    }
  })

  it('covers everyday Arabic space topics, polite chat, and never hits the dead-end "لا توجد مصادر كافية" message', async () => {
    useOfflineBackend()

    const everydayCases: { q: string; expected: RegExp }[] = [
      { q: 'احكيلي عن القمر وأبولو 11 والكسوف', expected: /384,400|أبولو 11|كسوف/ },
      { q: 'ازاي الأقمار الصناعية مابتقعش على الأرض؟', expected: /28,000|المدار|الأقمار الصناعية/ },
      { q: 'ازاي بدلة الفضاء بتحمي رواد الفضاء؟', expected: /14 طبقة|بدلة الفضاء|EVA/ },
      { q: 'ايه الفرق بين المذنب والنيزك والشهاب؟', expected: /المذنبات|شهاب|نيزك/ },
      { q: 'كيف نشأ الكون بالانفجار العظيم وما هي سرعة الضوء؟', expected: /13\.8|المادة المظلمة|300,000/ },
      { q: 'احكيلي عن وكالة ناسا وسبيس إكس وفوياجر', expected: /1958|SpaceX|Voyager/ },
      { q: 'احكيلي عن كوكب نبتون والزهرة وزحل', expected: /8 كواكب|الزهرة|زحل/ },
      { q: 'ليه المهمة مقفولة؟', expected: /700/ },
      { q: 'قولي معلومة فضائية مذهلة', expected: /معلومة فضائية/ },
      { q: 'شكراً يا أستروبوت', expected: /العفو/ },
    ]

    for (const tc of everydayCases) {
      const res = await askAstroBot(tc.q)
      expect(res.language).toBe('ar')
      expect(res.answer).not.toMatch(/لا توجد مصادر كافية/)
      expect(res.answer, `Mismatch for "${tc.q}": ${res.answer}`).toMatch(tc.expected)
    }

    // Even completely garbled Arabic should guide with clickable "هل تقصد" suggestions instead of "لا توجد مصادر كافية"
    const garbledAr = await askAstroBot('كشخسبت قظضصث')
    expect(garbledAr.language).toBe('ar')
    expect(garbledAr.answer).not.toMatch(/لا توجد مصادر كافية/)
    expect(garbledAr.answer).toMatch(/هل تقصد/)
    expect(garbledAr.followUps?.length).toBeGreaterThanOrEqual(3)
  })

  it('escalates unfamiliar open-knowledge questions to /api/v1/ask-astro-bot instead of repeating canned fallbacks', async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        answer:
          'الأمير سلطان بن سلمان آل سعود هو أول رائد فضاء عربي ومسلم، شارك في مهمة مكوك الفضاء ديسكفري STS-51-G عام 1985.',
        sources: [
          {
            title: 'سلطان بن سلمان آل سعود',
            dataset: 'الموسوعة العلمية المفتوحة (ويكيبيديا)',
            url: 'https://ar.wikipedia.org/wiki/%D8%B3%D9%84%D8%B7%D8%A7%D9%86_%D8%A8%D9%86_%D8%B3%D9%84%D9%85%D8%A7%D9%86_%D8%A2%D9%84_%D8%B3%D8%B9%D9%88%D8%AF',
          },
        ],
        jargon: ['STS-51-G: مهمة مكوك الفضاء ديسكفري عام 1985'],
        followUps: ['احكيلي عن: هزاع المنصوري', 'احكيلي عن: سلطان النيادي'],
      }),
    })
    vi.stubGlobal('fetch', fetchMock)

    const res = await askAstroBot('من هو أول رائد فضاء عربي؟')
    expect(fetchMock).toHaveBeenCalled()
    expect(res.backend).toBe('connected-service')
    expect(res.language).toBe('ar')
    expect(res.answer).toMatch(/سلطان بن سلمان/)
    expect(res.sources[0]?.url).toContain('wikipedia.org')
    expect(res.followUps?.length).toBeGreaterThanOrEqual(2)

    // Must NOT falsely match Jezero Crater's "الملاحة النسبية للتضاريس" when user asks about Einstein's Theory of Relativity!
    fetchMock.mockResolvedValueOnce({
      ok: true,
      json: async () => ({
        answer: 'النظرية النسبية هي إحدى أشهر نظريات الفيزياء الحديثة التي طوّرها ألبرت أينشتاين، وتشمل النسبية الخاصة والعامة.',
        sources: [
          {
            title: 'النظرية النسبية',
            dataset: 'الموسوعة العلمية المفتوحة (ويكيبيديا)',
            url: 'https://ar.wikipedia.org/wiki/%D8%A7%D9%84%D9%86%D8%B8%D8%B1%D9%8A%D8%A9_%D8%A7%D9%84%D9%86%D8%B3%D8%A8%D9%8A%D8%A9',
          },
        ],
        jargon: ['النظرية النسبية: نظرية ألبرت أينشتاين في الزمكان والجاذبية'],
        followUps: ['احكيلي عن: ألبرت أينشتاين'],
      }),
    })
    const relRes = await askAstroBot('ما هي نظرية النسبية؟')
    expect(relRes.backend).toBe('connected-service')
    expect(relRes.answer).toMatch(/أينشتاين|النسبية/)

    // Must NOT hijack a well-spelled "habitat" query onto an unrelated plant-habitat doc via fuzzy matching
    fetchMock.mockResolvedValueOnce({
      ok: true,
      json: async () => ({
        answer: 'Quantum thrusters are a speculative propulsion concept; NASA currently relies on chemical and solar-electric Hall thrusters.',
        sources: [
          {
            title: 'NASA Solar Electric Propulsion',
            dataset: 'NASA Science',
            url: 'https://www.nasa.gov/tdm/solar-electric-propulsion/',
          },
        ],
        jargon: ['HALL THRUSTER: Ion propulsion engine using electric and magnetic fields.'],
        followUps: ['How do ion thrusters work?'],
      }),
    })
    const habitatCustom = await askAstroBot('How do Mars habitat quantum thrusters work?')
    expect(habitatCustom.didYouMean).toBeUndefined()
    expect(habitatCustom.backend).toBe('connected-service')
    expect(habitatCustom.answer).toMatch(/thrusters/i)
  })

  it('uses conversation history for follow-ups ("اشرحلي اكتر") and avoids repeating the same fallback or answer', async () => {
    useOfflineBackend()

    const firstMars = await askAstroBot('احكيلي عن المريخ وحرارته وجاذبيته')
    expect(firstMars.answer).toMatch(/225|38%/)

    const followUp = await askAstroBot('اشرحلي اكتر', 'Mars Base Aster Alpha', {
      language: 'ar',
      history: [
        { sender: 'cadet', text: 'احكيلي عن المريخ وحرارته وجاذبيته' },
        { sender: 'bot', text: firstMars.answer },
      ],
    })
    expect(followUp.language).toBe('ar')
    expect(followUp.answer).not.toBe(firstMars.answer)
    expect(followUp.sources.length).toBeGreaterThan(0)

    // Two different unrecognized offline Arabic prompts must dynamically rotate topics from KNOWLEDGE_AR
    const miss1 = await askAstroBot('كشخسبت قظضصث')
    const miss2 = await askAstroBot('ضصثقف غعهخحج', 'Mars Base Aster Alpha', {
      language: 'ar',
      history: [
        { sender: 'cadet', text: 'كشخسبت قظضصث' },
        { sender: 'bot', text: `${miss1.answer} ${(miss1.followUps ?? []).join(' ')}` },
      ],
    })
    expect(miss1.followUps).not.toEqual(miss2.followUps)
  })
})
