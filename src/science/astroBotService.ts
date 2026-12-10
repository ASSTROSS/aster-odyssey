import { KNOWLEDGE, type KnowledgeDoc } from '../data/knowledge'
import { KNOWLEDGE_AR, type KnowledgeDocAr } from '../data/knowledgeAr'
import type { ResourceKey, Resources } from '../game/types'

export type BotLanguage = 'en' | 'ar'

export interface BotSource {
  title: string
  dataset?: string
  url: string
}

export interface BotHistoryTurn {
  sender: 'cadet' | 'bot'
  text: string
}

export interface AskAstroBotOptions {
  language?: BotLanguage
  liveResources?: Resources | null
  history?: BotHistoryTurn[]
  spacecraftSummary?: string | null
}

export interface BotResponse {
  answer: string
  sources: BotSource[]
  jargon: string[]
  backend: 'connected-service' | 'client-kb'
  unlockedBadgeId?: string
  followUps?: string[]
  confidence?: 'high' | 'medium' | 'low'
  language?: BotLanguage
  didYouMean?: string
}

export interface TelemetryDiagnosis {
  healthScore: number
  threatLevel: 'NOMINAL' | 'CAUTION' | 'CRITICAL'
  weakestKey: ResourceKey
  weakestValue: number
  strongestKey: ResourceKey
  strongestValue: number
  cascadingRisks: string[]
  recommendation: string
  summary: string
}

export interface SpaceQuizQuestion {
  id: string
  badgeId: string
  question: { en: string; ar: string }
  options: { en: string[]; ar: string[] }
  correctIndex: number
  explanation: { en: string; ar: string }
  sourceUrl: string
}

export function hasArabic(text: string): boolean {
  return /[\u0600-\u06FF]/.test(text)
}

function normalizeForMatching(text: string): string {
  return text
    .toLowerCase()
    .replace(/[\u064B-\u065F\u0670]/g, '')
    .replace(/[أإآ]/g, 'ا')
    .replace(/ة/g, 'ه')
    .replace(/ى/g, 'ي')
    .replace(/[^a-z0-9\u0621-\u063A\u0641-\u064A]+/g, ' ')
    .trim()
}

function stemArabicToken(token: string): string {
  if (!hasArabic(token) || token.length <= 3) return token
  let out = token
  if (/^(وال|بال|كال|فال|لل|ال)/.test(out)) {
    const stripped = out.replace(/^(وال|بال|كال|فال|لل|ال)/, '')
    if (stripped.length >= 3) out = stripped
  } else if (/^(وب|ول|وك|وف)/.test(out)) {
    const stripped = out.replace(/^(وب|ول|وك|وف)/, '')
    if (stripped.length >= 3) out = stripped
  } else {
    out = out.replace(/^(و|ب|ل|ف|ك)(?=.{3,})/, '')
  }

  // Light Arabic suffix stripping so plurals/possessives/adjectives match root stems
  // without breaking chemical/planet names ending in ين/ون (أكسجين، هيدروجين، كربون، نبتون، أوريون).
  if (out.length >= 6) {
    const suffixed = out.replace(/(يات|ات|يه|ها|هم|كم|نا)$/, '')
    if (suffixed.length >= 4) out = suffixed
  }
  return out
}

function diceBigramSimilarity(a: string, b: string): number {
  if (a.length < 2 || b.length < 2) return 0
  const bigramsA = new Map<string, number>()
  for (let i = 0; i < a.length - 1; i += 1) {
    const bg = a.slice(i, i + 2)
    bigramsA.set(bg, (bigramsA.get(bg) ?? 0) + 1)
  }
  let intersection = 0
  for (let i = 0; i < b.length - 1; i += 1) {
    const bg = b.slice(i, i + 2)
    const count = bigramsA.get(bg) ?? 0
    if (count > 0) {
      intersection += 1
      bigramsA.set(bg, count - 1)
    }
  }
  return (2 * intersection) / (a.length - 1 + (b.length - 1))
}

function normalizeArabicStems(text: string): string[] {
  return normalizeForMatching(text)
    .split(/\s+/)
    .filter(Boolean)
    .map(stemArabicToken)
}

function phoneticNormalize(token: string): string {
  const collapsed = token.replace(/(.)\1+/g, '$1')
  if (!hasArabic(collapsed)) return collapsed
  return collapsed
    .replace(/[ثص]/g, 'س')
    .replace(/[ذظ]/g, 'ز')
    .replace(/ط/g, 'ت')
    .replace(/ض/g, 'د')
}

/**
 * Optimal String Alignment (Damerau-Levenshtein) distance handling insertions,
 * deletions, substitutions, and adjacent letter transpositions (e.g. اكسجني <-> اكسجين, roket <-> rocket).
 */
function damerauLevenshtein(a: string, b: string): number {
  const m = a.length
  const n = b.length
  if (m === 0) return n
  if (n === 0) return m

  const dp: number[][] = Array.from({ length: m + 1 }, () => new Array<number>(n + 1).fill(0))
  for (let i = 0; i <= m; i += 1) dp[i][0] = i
  for (let j = 0; j <= n; j += 1) dp[0][j] = j

  for (let i = 1; i <= m; i += 1) {
    for (let j = 1; j <= n; j += 1) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1
      let best = Math.min(
        dp[i - 1][j] + 1,
        dp[i][j - 1] + 1,
        dp[i - 1][j - 1] + cost,
      )
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) {
        best = Math.min(best, dp[i - 2][j - 2] + 1)
      }
      dp[i][j] = best
    }
  }
  return dp[m][n]
}

function fuzzyTokenSimilarity(rawA: string, rawB: string): number {
  if (!rawA || !rawB) return 0
  if (rawA === rawB) return 1
  const a = phoneticNormalize(rawA)
  const b = phoneticNormalize(rawB)
  if (a === b) return 0.96
  const maxLen = Math.max(a.length, b.length)
  if (maxLen < 3) return 0
  // Avoid spurious 1-char swaps on tiny 3-letter words unless phonetically identical
  if (maxLen === 3) return 0
  // Avoid English 4-char false matches on unrelated short words (e.g. "time" vs "mars")
  if (!hasArabic(a) && !hasArabic(b) && Math.min(a.length, b.length) <= 3 && maxLen <= 4) {
    return damerauLevenshtein(a, b) === 1 && a[0] === b[0] ? 0.78 : 0
  }
  const dist = damerauLevenshtein(a, b)
  const allowedMaxDist = maxLen <= 4 ? 1 : maxLen <= 7 ? 2 : 3
  const editSim = dist <= allowedMaxDist ? Math.max(0, 1 - dist / maxLen) : 0
  // For longer Arabic/English words (5+ chars), also check character bigram overlap
  // to catch heavy typos, extra letters, or colloquial spellings cleanly.
  const bigramSim = maxLen >= 5 && Math.abs(a.length - b.length) <= 3 ? diceBigramSimilarity(a, b) : 0
  return Math.max(editSim, bigramSim >= 0.72 ? bigramSim * 0.94 : 0)
}

function containsKeyword(text: string, keyword: string): boolean {
  const normalizedKeyword = normalizeForMatching(keyword)
  if (!normalizedKeyword) return false

  // Arabic morphological matching: strip common prefixes (ال/وال/بال/لل/و/ب/ل) so
  // "المريخ", "بالمريخ", "مريخ" and "الثقب الاسود" / "ثقب اسود" all match reliably.
  if (hasArabic(normalizedKeyword)) {
    const textStems = normalizeArabicStems(text)
    const kwStems = normalizeArabicStems(keyword)
    if (kwStems.length === 0) return false
    const joinedText = textStems.join(' ')
    const joinedKw = kwStems.join(' ')
    if (joinedText.includes(joinedKw)) return true
    return kwStems.every((kw) =>
      textStems.some((t) => t === kw || (kw.length >= 3 && t.includes(kw))),
    )
  }

  // English keeps strict word boundaries so "start" never matches "star".
  const normalizedText = ` ${normalizeForMatching(text)} `
  return normalizedText.includes(` ${normalizedKeyword} `)
}

function asksForLiveCurrent(text: string): boolean {
  return [
    'right now',
    'currently',
    'current conditions',
    'live data',
    'live numbers',
    'live telemetry',
    'دلوقتي',
    'حاليا',
    'الان',
    'مباشر',
  ].some((keyword) => containsKeyword(text, keyword))
}

function asksForGreetingOrIdentity(text: string): boolean {
  return [
    'hello',
    'hi',
    'hey',
    'good morning',
    'good evening',
    'who are you',
    'what can you do',
    'اهلا',
    'اهلين',
    'ازيك',
    'عامل ايه',
    'السلام عليكم',
    'مرحبا',
    'هاي',
    'هلو',
    'صباح الخير',
    'مساء الخير',
    'مين انت',
    'انت مين',
    'بتعمل ايه',
    'عرفني بنفسك',
  ].some((kw) => containsKeyword(text, kw))
}

function asksForGratitudeOrFarewell(text: string): boolean {
  return [
    'thank you',
    'thanks',
    'awesome',
    'great job',
    'bye',
    'goodbye',
    'شكرا',
    'متشكر',
    'تسلم',
    'الله ينور',
    'جامد',
    'عاش',
    'ممتاز',
    'حلو اوي',
    'رائع',
    'تمام',
    'اوكي',
    'ماشي',
    'باي',
    'مع السلامه',
    'سلام',
  ].some((kw) => containsKeyword(text, kw))
}

function asksForRandomSpaceFact(text: string): boolean {
  return [
    'fun fact',
    'space fact',
    'tell me about space',
    'surprise me',
    'معلومه عن الفضاء',
    'معلومه فضائيه',
    'حقيقه عن الفضاء',
    'فاجئني',
    'احكيلي عن الفضاء',
    'كلمني عن الفضاء',
    'عايز اعرف عن الفضاء',
    'ايه هو الفضاء',
    'ما هو الفضاء',
    'الفضاء الخارجي',
  ].some((kw) => containsKeyword(text, kw))
}

function asksForGameHelp(text: string): boolean {
  return [
    'how to play',
    'game controls',
    'how does this game work',
    'what is aster base',
    'what is aster odyssey',
    'unlock next mission',
    '700 score',
    'ازاي العب',
    'كيف العب',
    'العب ازاي',
    'اللعبه',
    'التحكم',
    'مهمات اللعبه',
    'اعمل ايه',
    'ساعدني',
    'مساعده',
    'شرح اللعبه',
    'فكره اللعبه',
    'ليه المهمه مقفوله',
    'المهمه مقفوله',
    'سكور 700',
    'افتح المهمه',
    'كام مهمه',
  ].some((kw) => containsKeyword(text, kw))
}

function asksForBaseDiagnosis(text: string): boolean {
  return [
    'diagnose',
    'diagnostic',
    'base status',
    'analyze resources',
    'resource status',
    'tactical engineering hint',
    'mission hint',
    'what should i do',
    'تشخيص',
    'شخص القاعده',
    'حلل الموارد',
    'حاله القاعده',
    'تلميح',
    'نصيحه للمهمه',
    'اعمل ايه في المهمه',
    'الموارد',
  ].some((kw) => containsKeyword(text, kw))
}

const LIVE_DATA_UNAVAILABLE =
  'I do not have live current telemetry. The available library uses saved snapshots and general NASA explanations, not real-time numbers.'

const LIVE_DATA_UNAVAILABLE_AR =
  'لا أملك قياسات فضائية مباشرة لحظياً من الفضاء الحقيقي؛ المكتبة العلمية تستخدم لقطات تاريخية محفوظة وشروحات رسمية من ناسا وليست قراءات حية.'

function detectBadgeForQuery(text: string): string | undefined {
  const matchesAny = (keywords: string[]) => keywords.some((keyword) => containsKeyword(text, keyword))
  if (
    matchesAny([
      'life support',
      'eclss',
      'oxygen',
      'water recycling',
      'air recycling',
      'radiation shield',
      'moxie',
      'regolith',
      'اكسجين',
      'مياه',
      'اعاده تدوير',
      'دعم الحياه',
      'اشعاع',
    ])
  ) {
    return 'life-support'
  }
  if (matchesAny(['black hole', 'star', 'stars', 'galaxy', 'supernova', 'ثقب اسود', 'نجم', 'مجره', 'مستعر'])) {
    return 'deep-space'
  }
  if (
    matchesAny([
      'rocket',
      'launch',
      'engine',
      'thrust',
      'orbit',
      'debris',
      'edl',
      'mmrtg',
      'صاروخ',
      'اطلاق',
      'مدار',
      'دفع',
      'حطام',
      'هبوط',
    ])
  ) {
    return 'rocket-engineer'
  }
  if (matchesAny(['sun', 'solar', 'space weather', 'cme', 'flare', 'aurora', 'شمس', 'عاصفه شمسيه', 'توهج', 'طقس الفضاء'])) {
    return 'solar-physicist'
  }
  if (matchesAny(['food', 'sleep', 'float', 'astronaut', 'suit', 'spacewalk', 'رائد فضاء', 'بدله', 'طعام', 'انعدام الجاذبيه'])) {
    return 'astronaut-cadet'
  }
  if (matchesAny(['telescope', 'webb', 'jwst', 'hubble', 'تلسكوب', 'جيمس ويب', 'هابل'])) {
    return 'cosmic-observer'
  }
  if (
    matchesAny([
      'planet',
      'mars',
      'jupiter',
      'saturn',
      'venus',
      'moon',
      'lunar',
      'asteroid',
      'autonav',
      'rover',
      'مريخ',
      'قمر',
      'كوكب',
      'كويكب',
      'روفر',
    ])
  ) {
    return 'planetary-scout'
  }
  if (
    matchesAny([
      'plant',
      'seed',
      'hydroponic',
      'veggie',
      'greenhouse',
      'alien life',
      'astrobiology',
      'exoplanet',
      'زراعه',
      'نبات',
      'صوبه',
      'حياه فضائيه',
    ])
  ) {
    return 'space-biologist'
  }
  return undefined
}

export interface GeneralKnowledgeEntry {
  keywords: string[]
  arabicKeywords?: string[]
  badgeId: string
  title: string
  arabicTitle?: string
  suggestedQuestion?: { en: string; ar: string }
  answer: string
  arabicAnswer?: string
  source: string
  arabicSource?: string
  url: string
  jargon: string[]
  arabicJargon?: string[]
  followUps?: { en: string[]; ar: string[] }
}

export const GENERAL_SPACE_KNOWLEDGE: GeneralKnowledgeEntry[] = [
  {
    keywords: [
      'temperature',
      'cold',
      'heat',
      'thermal',
      'gravity',
      'atmosphere',
      'how far',
      'distance to mars',
      'travel to mars',
      'mars weather',
      'red planet',
      'mars facts',
      'iss',
      'space station',
    ],
    arabicKeywords: [
      'حراره',
      'برد',
      'ساقعه',
      'جو المريخ',
      'غلاف جوي',
      'جاذبيه',
      'مسافه',
      'بعيد',
      'رحله المريخ',
      'المريخ',
      'مريخ',
      'محطه الفضاء',
      'الكوكب الاحمر',
      'لماذا المريخ احمر',
    ],
    badgeId: 'planetary-scout',
    title: 'Mars Environment, Gravity, Temperature & Travel',
    arabicTitle: 'بيئة المريخ: الجاذبية والحرارة والغلاف الجوي ومدة الرحلة',
    suggestedQuestion: {
      en: 'What are Mars temperature, gravity, and atmosphere like?',
      ar: 'ما هي درجة حرارة المريخ وجاذبيته وغلافه الجوي؟',
    },
    answer:
      'Mars averages ~225 million km from Earth (a 6–9 month spacecraft journey). Its surface gravity is only 38% of Earth’s, its thin atmosphere is 95% CO₂, and iron-oxide dust gives the Red Planet its rusty color! Daytime equator highs can touch +20°C, while Martian nights plunge below -70°C (and -140°C at the poles)—making habitat insulation and thermal control vital for crew survival.',
    arabicAnswer:
      'يبعد المريخ عن الأرض بمتوسط 225 مليون كم (تستغرق الرحلة 6 إلى 9 أشهر!). جاذبيته 38% فقط من جاذبية الأرض، وغلافه الجوي رقيق جداً ويتكوّن من 95% ثاني أكسيد الكربون، ولونه الأحمر سببه غبار أكسيد الحديد (الصدأ). وتصل حرارته نهاراً عند خط الاستواء إلى +20°C لكنها تهبط ليلاً تحت -70°C (وحتى -140°C عند القطبين)، ولذلك يعد العزل والتحكم الحراري أساسياً لبقاء الطاقم في Aster Base!',
    source: 'NASA Mars Facts — Atmosphere, Gravity & Climate',
    arabicSource: 'حقائق ناسا عن المريخ — الغلاف الجوي والجاذبية والمناخ',
    url: 'https://science.nasa.gov/mars/facts/',
    jargon: [
      'SOL: One Martian day — 24 hours and 39 minutes.',
      'IRON OXIDE: Rusty mineral dust covering the Martian surface and tinting its sky.',
    ],
    arabicJargon: [
      'SOL (اليوم المريخي): يوم واحد على المريخ ومدته 24 ساعة و39 دقيقة.',
      'أكسيد الحديد (Iron Oxide): غبار معدني صدئ يغطي سطح المريخ ويعطي سماءه اللون الأحمر.',
    ],
    followUps: {
      en: ['How does NASA MOXIE make oxygen from Mars air?', 'How do dust storms affect Mars solar power?'],
      ar: ['كيف تصنع ناسا الأكسجين من هواء المريخ؟', 'كيف تؤثر العواصف الرملية على الطاقة في المريخ؟'],
    },
  },
  {
    keywords: [
      'communications',
      'communication',
      'relay spacecraft',
      'communication relay',
      'deep space network',
      'dsn',
      'line of sight',
      'contact window',
      'rover telemetry',
      'antenna',
      'occultation',
      'x-band',
      'x band',
      'light delay',
    ],
    arabicKeywords: ['اتصالات', 'اشاره', 'هوائي', 'شبكه الفضاء', 'تأخير الاشاره', 'تاخير الاشاره', 'راديو', 'تواصل'],
    badgeId: 'planetary-scout',
    title: 'Planning Mars Relay Communications',
    arabicTitle: 'تخطيط اتصالات الفضاء العميق والربط اللاسلكي على المريخ',
    suggestedQuestion: {
      en: 'How does NASA Deep Space Network communicate with Mars?',
      ar: 'كيف تتواصل شبكة الفضاء العميق (DSN) مع المريخ؟',
    },
    answer:
      'NASA’s Deep Space Network uses large radio antennas at several Earth stations to communicate with distant spacecraft. A rover and relay also need a clear line of sight; terrain and orbital geometry can block a signal even when the hardware is healthy. Mission controllers compare timestamps with route and orbit data to predict the next contact window. In this training mission, check that evidence before increasing transmitter power or replacing equipment.',
    arabicAnswer:
      'تعتمد شبكة الفضاء العميق التابعة لناسا (DSN) على أطباق راديو عملاقة في كاليفورنيا وإسبانيا وأستراليا للتواصل مع المركبات البعيدة. ولأن الإشارة بين الأرض والمريخ تستغرق من 4 إلى 20 دقيقة في الاتجاه الواحد، يحتاج الروفر إلى خط رؤية واضح مع القمر الصناعي الناقل (Relay) — لذلك افحص التضاريس ونافذة الاتصال أولاً قبل رفع طاقة الإرسال أو تغيير الأجهزة.',
    source: 'NASA — Deep Space Network',
    arabicSource: 'ناسا — شبكة الفضاء العميق (DSN)',
    url: 'https://www.nasa.gov/deep-space-network/',
    jargon: [
      'LINE OF SIGHT: An unobstructed path between a transmitter and receiver.',
      'CONTACT WINDOW: A predicted period when spacecraft can communicate.',
      'TELEMETRY: Measurements sent by a spacecraft about its condition.',
    ],
    arabicJargon: [
      'خط الرؤية (Line of Sight): مسار مباشر خالٍ من العوائق بين المُرسِل والمستقبِل.',
      'نافذة الاتصال (Contact Window): الفترة الزمنية المتوقعة لتمكّن المركبة من التواصل.',
      'القياسات عن بُعد (Telemetry): بيانات الحالة التي ترسلها المركبة لمركز التحكم.',
    ],
    followUps: {
      en: ['How does Perseverance AutoNav handle light delay?', 'Why does Mars need X-Band and DSN?'],
      ar: ['كيف يتعامل الروفر مع تأخير الإشارة بالذكاء الاصطناعي؟', 'لماذا تحتاج مهام المريخ إلى X-Band و DSN؟'],
    },
  },
  {
    keywords: ['autonav', 'visual odometry', 'canyon rover', 'self driving rover', 'rover autonomy', 'perseverance driving'],
    arabicKeywords: ['القياده الذاتيه', 'روفر', 'ذاتيه', 'الوادي', 'انقاذ الروفر', 'بيرسيفيرانس'],
    badgeId: 'planetary-scout',
    title: 'Perseverance Enhanced AutoNav & Autonomous Driving',
    arabicTitle: 'القيادة الذاتية لروفر Perseverance بنظام Enhanced AutoNav',
    suggestedQuestion: {
      en: 'How does Perseverance AutoNav drive autonomously on Mars?',
      ar: 'كيف يقود روفر Perseverance نفسه بالذكاء الاصطناعي AutoNav؟',
    },
    answer:
      'Because radio signals take 4–20 minutes one way between Earth and Mars, humans cannot joystick rovers in real time. NASA’s Perseverance uses Enhanced AutoNav—an onboard AI vision processor that builds 3D terrain hazard maps while driving—paired with Visual Odometry to detect wheel slip in soft regolith and steer safely around boulders autonomously.',
    arabicAnswer:
      'بسبب تأخير الإشارة من 4 إلى 20 دقيقة بين الأرض والمريخ، يستحيل قيادة الروفر مباشرة بالريموت! لذلك يستخدم روفر Perseverance نظام Enhanced AutoNav بالذكاء الاصطناعي لبناء خرائط ثلاثية الأبعاد للعوائق أثناء السير، مع تقنية Visual Odometry لقياس انزلاق العجلات في الرمال المريخية وتفادي الصخور تلقائياً.',
    source: 'NASA Mars 2020 — Perseverance Surface Operations',
    arabicSource: 'ناسا مارس 2020 — عمليات سطح روفر Perseverance',
    url: 'https://science.nasa.gov/mission/mars-2020-perseverance/',
    jargon: [
      'AUTONAV: Onboard computer-vision navigation that steers a Mars rover around hazards automatically.',
      'VISUAL ODOMETRY: Comparing sequential camera frames to detect exact wheel slip on loose sand.',
    ],
    arabicJargon: [
      'AutoNav (الملاحة الذاتية): نظام رؤية حاسوبية بالذكاء الاصطناعي يقود الروفر حول الصخور تلقائياً.',
      'القياس البصري للحركة (Visual Odometry): مقارنة صور الكاميرا المتتالية لكشف انزلاق العجلات في الرمل.',
    ],
    followUps: {
      en: ['How do Mars dust storms affect rover power?', 'How does NASA Deep Space Network talk to Mars?'],
      ar: ['كيف تؤثر عواصف المريخ الرملية على طاقة الروفر؟', 'كيف تتواصل شبكة DSN مع المريخ؟'],
    },
  },
  {
    keywords: ['hydroponic', 'hydroponics', 'veggie', 'greenhouse', 'space farm', 'grow food', 'space plants', 'crops'],
    arabicKeywords: ['زراعه', 'الزراعه', 'صوبه', 'نباتات', 'غذاء', 'طعام المريخ', 'هيدروبونيك'],
    badgeId: 'space-biologist',
    title: 'Martian Bio-Domes & NASA Veggie Hydroponics',
    arabicTitle: 'الصوبات المريخية والزراعة المائية (NASA Veggie)',
    suggestedQuestion: {
      en: 'How does NASA grow food with hydroponics in space?',
      ar: 'كيف تعمل الزراعة المائية والصوبة الزراعية على المريخ؟',
    },
    answer:
      'NASA’s Veggie and VEG-04 experiments on the ISS grow fresh crops like lettuce and mizuna using tuned red, blue, and soft green LEDs—maximizing photosynthesis per watt because Mars gets only 43% of Earth’s sunlight. Closed-loop hydroponics delivers metered water directly to roots while dehumidifiers recapture plant transpiration back into clean drinking water.',
    arabicAnswer:
      'تجارب NASA Veggie على محطة الفضاء الدولية تزرع خضروات طازجة باستخدام مصابيح LED حمراء وزرقاء مضبوطة لزيادة البناء الضوئي بأقل كهرباء ممكنة (لأن ضوء الشمس على المريخ 43% فقط من الأرض). والزراعة المائية المغلقة (Hydroponics) تقلل استهلاك المياه بنسبة 90% وتعيد تجميع بخار النباتات كمياه شرب نقية.',
    source: 'NASA — Growing Plants in Space (Veggie)',
    arabicSource: 'ناسا — زراعة النباتات في الفضاء (Veggie)',
    url: 'https://www.nasa.gov/exploration-research-and-technology/growing-plants-in-space/',
    jargon: [
      'HYDROPONICS: Growing crops in nutrient-rich water without Martian soil.',
      'TRANSPIRATION: Clean water vapor released by plant leaves that habitats can condense and reuse.',
    ],
    arabicJargon: [
      'الزراعة المائية (Hydroponics): زراعة المحاصيل في ماء غني بالمغذيات بدون تربة المريخ.',
      'النتح (Transpiration): بخار ماء نقي تطلقه أوراق النباتات وتكثفه القاعدة لإعادة استخدامه.',
    ],
    followUps: {
      en: ['How does ECLSS recycle wastewater in space?', 'Why is sunlight weaker on Mars?'],
      ar: ['كيف يعيد نظام ECLSS تدوير المياه في الفضاء؟', 'لماذا ضوء الشمس أضعف على المريخ؟'],
    },
  },
  {
    keywords: ['dust storm', 'dust opacity', 'tau', 'opportunity', 'insight', 'solar panel dust', 'mars dust'],
    arabicKeywords: ['عاصفه رمليه', 'غبار', 'تراب المريخ', 'الواح شمسيه', 'طاقه شمسيه'],
    badgeId: 'planetary-scout',
    title: 'Martian Dust Storms & Solar Degradation',
    arabicTitle: 'عواصف المريخ الرملية وتراجع الطاقة الشمسية',
    suggestedQuestion: {
      en: 'How do Martian dust storms affect solar power?',
      ar: 'كيف تؤثر العواصف الرملية على الطاقة الشمسية في المريخ؟',
    },
    answer:
      'Fine iron-oxide Martian dust lifts high into the thin atmosphere during regional and global storms, raising optical depth (tau) and blocking sunlight from solar arrays. Mars already receives only ~43% of Earth’s solar intensity, so dust storms can starve rovers like Opportunity and InSight—which is why flagship missions like Curiosity and Perseverance carry MMRTG nuclear generators.',
    arabicAnswer:
      'العواصف الرملية على المريخ ترفع غباراً دقيقاً غنياً بأكسيد الحديد يحجب ضوء الشمس عن الألواح الشمسية (زيادة معامل العتامة tau). وبما أن المريخ يستقبل أصلاً 43% فقط من شمس الأرض، فقدت مهمات مثل Opportunity و InSight طاقتها بسبب الغبار—ولذلك تستخدم مهمات Perseverance و Curiosity مولدات MMRTG النووية.',
    source: 'NASA Mars Exploration — Dust Storms & Solar Power',
    arabicSource: 'استكشاف المريخ في ناسا — العواصف الغبارية والطاقة الشمسية',
    url: 'https://science.nasa.gov/helio-and-you-seasons-on-earth-mars-and-beyond/',
    jargon: [
      'TAU (OPTICAL DEPTH): Measures how much atmospheric dust blocks sunlight from reaching the surface.',
      'MMRTG: Radioisotope generator converting plutonium heat into steady 24/7 electricity.',
    ],
    arabicJargon: [
      'معامل العتامة (Tau): مقياس لمدى حجب الغبار الجوي لضوء الشمس عن السطح.',
      'مولّد MMRTG: مولّد نظائر مشعة يحوّل الحرارة إلى كهرباء مستمرة طوال اليوم دون الحاجة للشمس.',
    ],
    followUps: {
      en: ['How does an MMRTG nuclear generator work?', 'How do we protect astronauts from solar storms?'],
      ar: ['كيف يعمل المولد النووي MMRTG؟', 'كيف نحمي رواد الفضاء من العواصف الشمسية؟'],
    },
  },
  {
    keywords: ['mmrtg', 'nuclear generator', 'edl', 'heatshield', 'skycrane', 'xploration', 'spacecraft design', 'pointing level'],
    arabicKeywords: ['تصميم مركبه', 'درع حراري', 'مولد نووي', 'هبوط المريخ', 'توجيه'],
    badgeId: 'rocket-engineer',
    title: 'Spacecraft Systems Engineering (Xploration Guide)',
    arabicTitle: 'هندسة أنظمة المركبات الفضائية (دليل Xploration)',
    suggestedQuestion: {
      en: 'How do I design a successful spacecraft in Xploration?',
      ar: 'كيف أصمم مركبة فضائية ناجحة في مهمة Xploration؟',
    },
    answer:
      'Every spacecraft is a tight mass-and-power balancing act! For Mars missions in Xploration: remember sunlight is 43% (use Deep-Space Solar Arrays or MMRTG nuclear power), protect computers from deep-space cosmic rays with Rad-Hard Avionics, match Attitude Control pointing level (L1–L3) to your instruments, pair a High-Gain Dish + X-Band + DSN stations, and always bring the Mars EDL Heatshield & Skycrane Kit for surface landings!',
    arabicAnswer:
      'تصميم أي مركبة فضائية في مهمة Xploration يعتمد على موازنة الكتلة والطاقة والاتصالات: للمريخ تذكر أن ضوء الشمس 43% فقط (استخدم Deep-Space Solar أو مولد MMRTG النووي)، واحمِ الكمبيوتر بـ Rad-Hard Avionics ضد الإشعاع، وطابق مستوى التوجيه (L1–L3) مع الأجهزة، واستخدم طبق High-Gain مع X-Band ومحطات DSN، ولا تنسَ درع الهبوط Mars EDL لمهمات السطح!',
    source: 'NASA Systems Engineering & Mars EDL',
    arabicSource: 'ناسا — هندسة الأنظمة وهبوط المريخ (EDL)',
    url: 'https://science.nasa.gov/mission/mars-2020-perseverance/entry-descent-and-landing/',
    jargon: [
      'EDL: Entry, Descent, and Landing — heatshield, parachute & powered descent to survive Mars atmosphere.',
      'POINTING ACCURACY: How steadily a spacecraft aims telescopes, cameras, and dishes.',
    ],
    arabicJargon: [
      'نظام EDL: مراحل الدخول والهبوط والتلامس (درع حراري ومظلة وهبوط صاروخي) للوصول الآمن لسطح المريخ.',
      'دقة التوجيه (Pointing Accuracy): مدى ثبات توجيه التلسكوبات والكاميرات وأطباق الاتصال في المركبة.',
    ],
    followUps: {
      en: ['How do rockets reach escape velocity?', 'Why does Mars need Deep Space Network stations?'],
      ar: ['كيف تصل الصواريخ لسرعة الإفلات؟', 'لماذا تحتاج مهام المريخ لمحطات DSN؟'],
    },
  },
  {
    keywords: ['lunar ice', 'moon ice', 'south pole', 'permanently shadowed', 'lro', 'lcross', 'crater ice'],
    arabicKeywords: ['جليد القمر', 'القطب الجنوبي', 'فوهات القمر', 'ماء القمر'],
    badgeId: 'planetary-scout',
    title: 'Lunar South Pole Permanently Shadowed Water Ice',
    arabicTitle: 'الجليد المائي في فوهات الظل الدائم بالقطب الجنوبي للقمر',
    suggestedQuestion: {
      en: 'Where is water ice hidden at the Moon’s South Pole?',
      ar: 'أين يختبئ الجليد المائي عند القطب الجنوبي للقمر؟',
    },
    answer:
      'Because the Moon’s axis tilts only 1.5°, deep craters near the Lunar South Pole never see sunlight—creating Permanently Shadowed Regions (PSRs) colder than -200°C that trap ancient water ice! NASA’s LRO, LCROSS, and SOFIA confirmed water signatures there, which future Artemis crews can convert into drinking water, breathable oxygen, and rocket fuel.',
    arabicAnswer:
      'بسبب ميل محور القمر البسيط (1.5 درجة فقط)، توجد فوهات عميقة عند القطب الجنوبي للقمر لا تصلها الشمس أبداً (مناطق الظل الدائم PSRs) وتصل حرارتها لأقل من -200°C مما يحفظ جليد الماء القديم! وقد أكدت مهمات LRO و LCROSS و SOFIA وجوده ليستخدمه رواد Artemis للشرب والأكسجين ووقود الصواريخ.',
    source: 'NASA Moon Exploration — Water Ice at the Lunar Poles',
    arabicSource: 'استكشاف القمر في ناسا — الجليد المائي عند قطبي القمر',
    url: 'https://science.nasa.gov/moon/lunar-water/',
    jargon: [
      'PSR: Permanently Shadowed Region inside a polar crater that never receives direct sunlight.',
      'NEUTRON SPECTROMETER: Instrument that detects hydrogen signatures beneath planetary soil.',
    ],
    arabicJargon: [
      'منطقة الظل الدائم (PSR): فوهة قطبية عميقة لا تصلها أشعة الشمس المباشرة أبداً.',
      'مطياف النيوترونات: جهاز يرصد إشارات الهيدروجين والماء المدفون تحت سطح الكوكب أو القمر.',
    ],
    followUps: {
      en: ['How does OSIRIS-REx sample an asteroid?', 'How do astronauts make oxygen on Mars?'],
      ar: ['كيف جمعت مهمة OSIRIS-REx عينات من كويكب؟', 'كيف نصنع الأكسجين على المريخ؟'],
    },
  },
  {
    keywords: ['asteroid', 'osiris', 'bennu', 'ryugu', 'hayabusa', 'touch and go', 'orbital debris', 'conjunction', 'cara', 'space junk'],
    arabicKeywords: ['كويكب', 'حطام فضائي', 'تصادم', 'بقايا الاقمار'],
    badgeId: 'rocket-engineer',
    title: 'Asteroid Sampling & Orbital Debris Safety',
    arabicTitle: 'جمع عينات الكويكبات وسلامة المدار من الحطام الفضائي',
    suggestedQuestion: {
      en: 'How does NASA sample asteroids and avoid orbital debris?',
      ar: 'كيف تجمع ناسا عينات الكويكبات وتتفادى الحطام الفضائي؟',
    },
    answer:
      'Near-Earth asteroids like Bennu (visited by NASA’s OSIRIS-REx) are spinning, low-gravity rubble piles covered in hazards—so spacecraft build 3D stereo shape models before executing a brief Touch-and-Go sample grab. Meanwhile in Earth orbit, NASA’s Conjunction Assessment Risk Analysis (CARA) tracks tens of thousands of debris fragments moving at 28,000 km/h and calculates tiny fuel-efficient trim burns whenever collision odds pass safety thresholds.',
    arabicAnswer:
      'الكويكبات القريبة من الأرض مثل Bennu (التي زارتها مهمة OSIRIS-REx) تدور بسرعة ومليئة بالصخور بجاذبية شبه منعدمة—لذا تبني المركبة خريطة 3D أولاً قبل لمس السطح لثوانٍ لجمع العينة. وفي مدار الأرض، يراقب برنامج NASA CARA عشرات الآلاف من شظايا الحطام بسرعة 28,000 كم/ساعة لحساب مناورات تفادي دقيقة بأقل وقود.',
    source: 'NASA OSIRIS-REx & Orbital Debris Program',
    arabicSource: 'ناسا OSIRIS-REx وبرنامج الحطام المداري',
    url: 'https://science.nasa.gov/mission/osiris-rex/',
    jargon: [
      'CONJUNCTION: A predicted close approach between an active spacecraft and tracked orbital debris.',
      'TAGSAM: Touch-And-Go Sample Acquisition Mechanism used on Asteroid Bennu.',
    ],
    arabicJargon: [
      'الاقتران المداري (Conjunction): اقتراب متوقع بين مركبة عاملة وحطام فضائي قيد التتبع.',
      'آلية TAGSAM: ذراع اللمس السريع التي التقطت عينات من كويكب بينو خلال ثوانٍ.',
    ],
    followUps: {
      en: ['How do rockets launch into orbit?', 'Tell me about Black Holes!'],
      ar: ['كيف تنطلق الصواريخ إلى المدار؟', 'أخبرني عن الثقوب السوداء!'],
    },
  },
  {
    keywords: ['black hole', 'singularity', 'event horizon', 'spaghettification', 'wormhole'],
    arabicKeywords: ['ثقب اسود', 'الثقوب السوداء', 'افق الحدث', 'جاذبيه'],
    badgeId: 'deep-space',
    title: 'Black Holes & The Fabric of Spacetime',
    arabicTitle: 'الثقوب السوداء ونسيج الزمكان',
    suggestedQuestion: {
      en: 'What is a black hole and what happens if you get close?',
      ar: 'ما هو الثقب الأسود وماذا يحدث لو اقتربت منه؟',
    },
    answer:
      'A black hole is a region in space where gravity is so intense that nothing—not even light—can escape! At the boundary called the "event horizon," escape velocity exceeds light speed. In the center sits a supermassive point called a singularity. If an astronaut got too close, gravity would stretch them into a long noodle, a fun scientific term called "spaghettification"!',
    arabicAnswer:
      'الثقب الأسود منطقة في الفضاء جاذبيتها هائلة لدرجة أن حتى الضوء لا يستطيع الهروب منها! الحد الخارجي يسمى «أفق الحدث» (Event Horizon) وفي المركز نقطة كثيفة للغاية. ولو اقترب رائد فضاء كثيراً ستمدّده قوى المد الجاذبي بشكل طولي في ظاهرة علمية طريفة تُسمى Spaghettification!',
    source: 'NASA Astrophysics & Chandra X-ray Observatory',
    arabicSource: 'الفيزياء الفلكية في ناسا ومرصد تشاندرا للأشعة السينية',
    url: 'https://science.nasa.gov/astrophysics/focus-areas/black-holes/',
    jargon: ['EVENT HORIZON: The boundary of a black hole where light cannot escape.', 'SPAGHETTIFICATION: The vertical stretching of an object caused by extreme tidal gravitational forces.'],
    arabicJargon: [
      'أفق الحدث (Event Horizon): الحدود الخارجية للثقب الأسود التي لا يستطيع حتى الضوء الإفلات من ورائها.',
      'التمدد الجاذبي (Spaghettification): استطالة الأجسام طولياً بسبب الفارق الهائل في قوة الجاذبية قرب الثقب الأسود.',
    ],
    followUps: {
      en: ['What has the James Webb Telescope discovered?', 'How do stars become supernovas?'],
      ar: ['ماذا اكتشف تلسكوب جيمس ويب؟', 'كيف تنفجر النجوم كمستعرات عظمى؟'],
    },
  },
  {
    keywords: ['rocket', 'launch', 'propulsion', 'sls', 'engine', 'thrust', 'escape velocity', 'orbit'],
    arabicKeywords: ['صاروخ', 'صواريخ', 'اطلاق', 'محرك', 'دفع', 'سرعه الافلات'],
    badgeId: 'rocket-engineer',
    title: 'How Space Rockets Reach Orbit',
    arabicTitle: 'كيف تنطلق صواريخ الفضاء وتصل إلى المدار؟',
    suggestedQuestion: {
      en: 'How do space rockets launch and reach escape velocity?',
      ar: 'كيف تنطلق الصواريخ وتصل إلى المدار وسرعة الإفلات؟',
    },
    answer:
      'Rockets work by Newton’s Third Law: for every action, there is an equal and opposite reaction! Rocket engines burn liquid fuel and oxidizer to blast hot gas downward at hypersonic speeds, pushing the rocket upward into space. To leave Earth’s gravitational pull, a rocket must accelerate to escape velocity—about 40,000 km/h (25,000 mph)!',
    arabicAnswer:
      'تعمل الصواريخ بقانون نيوتن الثالث: لكل فعل رد فعل مساوٍ له في المقدار ومضاد في الاتجاه! تحرق المحركات الوقود والمؤكسد وتقذف غازات ساخنة بسرعة فائقة للأسفل فتدفع الصاروخ للأعلى. وللإفلات من جاذبية الأرض يحتاج الصاروخ لسرعة إفلات تقارب 40,000 كم/ساعة (11.2 كم/ثانية)!',
    source: 'NASA Space Launch System (SLS) & Rocket Propulsion Basics',
    arabicSource: 'ناسا — نظام الإطلاق الفضائي (SLS) وأساسيات الدفع الصاروخي',
    url: 'https://www.nasa.gov/humans-in-space/space-launch-system/',
    jargon: ['ESCAPE VELOCITY: The speed needed to break free from a planet’s gravitational field (11.2 km/s on Earth).', 'THRUST: The forward pushing force produced by a rocket engine.'],
    arabicJargon: [
      'سرعة الإفلات (Escape Velocity): السرعة اللازمة للتحرر من جاذبية الكوكب (11.2 كم/ثانية على الأرض).',
      'قوة الدفع (Thrust): القوة الدافعة للأمام التي يولّدها محرك الصاروخ.',
    ],
    followUps: {
      en: ['How do I design a Mars mission in Xploration?', 'How do astronauts live in microgravity?'],
      ar: ['كيف أصمم مهمة للمريخ في Xploration؟', 'كيف يعيش رواد الفضاء في انعدام الجاذبية؟'],
    },
  },
  {
    keywords: ['food', 'eat', 'sleep', 'toilet', 'shower', 'float', 'microgravity', 'astronaut life', 'exercise', 'weightless'],
    arabicKeywords: ['رواد الفضاء', 'رائد فضاء', 'نوم', 'اكل', 'انعدام الجاذبيه', 'تمرين'],
    badgeId: 'astronaut-cadet',
    title: 'How Astronauts Live and Work in Space',
    arabicTitle: 'كيف يعيش ويعمل رواد الفضاء في انعدام الجاذبية؟',
    suggestedQuestion: {
      en: 'How do astronauts eat, sleep, and live in microgravity?',
      ar: 'كيف يعيش وينام ويأكل رواد الفضاء في انعدام الجاذبية؟',
    },
    answer:
      'In microgravity, astronauts float everywhere! They sleep strapped inside sleeping bags fastened to cabin walls so they don’t drift away. Space food is freeze-dried or vacuum-sealed—astronauts inject hot water into pouches to eat macaroni or stew. Because muscles and bones weaken when floating, every astronaut must exercise on a specialized treadmill and bike for 2 hours every single day!',
    arabicAnswer:
      'في بيئة الجاذبية الصغرى يطفو رواد الفضاء في كل مكان! ينامون داخل أكياس نوم مثبّتة بجدران الكابينة حتى لا ينجرفوا، ويأكلون وجبات مجففة بالتجميد بعد حقنها بالماء الساخن. ولحماية العضلات والعظام من الضعف يتدرب كل رائد فضاء ساعتين يومياً على أجهزة رياضية مخصصة!',
    source: 'NASA Human Research Program — Living in Space',
    arabicSource: 'برنامج أبحاث الإنسان في ناسا — الحياة في الفضاء',
    url: 'https://www.nasa.gov/hrp/',
    jargon: ['MICROGRAVITY: The near-weightless environment experienced while in free-fall orbit around Earth.', 'BONE DENSITY LOSS: The reduction of bone mass in space that astronauts prevent with daily exercise.'],
    arabicJargon: [
      'الجاذبية الصغرى (Microgravity): حالة شبه انعدام الوزن أثناء الدوران الحر في المدار حول الأرض.',
      'فقدان كثافة العظام: ضعف الكتلة العظمية في الفضاء الذي يقاومه الرواد بساعتين من التمرين يومياً.',
    ],
    followUps: {
      en: ['How does NASA grow fresh plants in space?', 'How does ECLSS recycle air and water?'],
      ar: ['كيف تزرع ناسا نباتات طازجة في الفضاء؟', 'كيف يعيد نظام ECLSS تدوير الهواء والماء؟'],
    },
  },
  {
    keywords: ['sun', 'space weather', 'solar storm', 'solar flare', 'cme', 'aurora', 'northern lights', 'magnetic field', 'corona', 'radiation'],
    arabicKeywords: ['شمس', 'عاصفه شمسيه', 'توهج شمسي', 'اشعاع', 'شفق قطبي', 'طقس الفضاء'],
    badgeId: 'solar-physicist',
    title: 'The Sun & Space Weather',
    arabicTitle: 'الشمس وطقس الفضاء والعواصف الشمسية',
    suggestedQuestion: {
      en: 'What are solar flares, CMEs, and space weather?',
      ar: 'ما هي العواصف الشمسية والتوهجات الشمسية وكيف نحمي رواد الفضاء؟',
    },
    answer:
      'The Sun is a giant ball of glowing plasma powered by nuclear fusion, fusing 600 million tons of hydrogen into helium every second! It frequently erupts with Solar Flares and Coronal Mass Ejections (CMEs)—giant magnetic plasma bubbles traveling millions of miles per hour. When solar particles hit Earth’s magnetic field, they create the colorful glowing Aurora (Northern Lights)!',
    arabicAnswer:
      'الشمس كرة عملاقة من البلازما تدمج 600 مليون طن من الهيدروجين كل ثانية! وتطلق توهجات شمسية وانبعاثات إكليلية (CMEs) من الجسيمات المشحونة. وبما أن المريخ لا يملك مجالاً مغناطيسياً قوياً مثل الأرض، يحتاج رواد Aster Base لملاجئ مبطّنة بالتربة أو جدران المياه للحماية أثناء العواصف الشمسية.',
    source: 'NASA Heliophysics & Space Weather Database (DONKI)',
    arabicSource: 'الفيزياء الشمسية في ناسا وقاعدة بيانات طقس الفضاء (DONKI)',
    url: 'https://science.nasa.gov/heliophysics/',
    jargon: ['CORONAL MASS EJECTION (CME): A colossal burst of solar wind and magnetic fields shot from the Sun.', 'AURORA: Beautiful dancing light displays in polar skies created when solar particles collide with Earth’s atmosphere.'],
    arabicJargon: [
      'الانبعاث الإكليلي (CME): سحابة هائلة من الرياح الشمسية والمجالات المغناطيسية تُقذف من الشمس.',
      'الشفق القطبي (Aurora): أضواء ملوّنة مذهلة في سماء القطبين نتيجة اصطدام جسيمات الشمس بالغلاف الجوي.',
    ],
    followUps: {
      en: ['What do saved NASA solar storm snapshots show?', 'How do Mars shelters block radiation?'],
      ar: ['ماذا تظهر بيانات ناسا التاريخية للعواصف الشمسية؟', 'كيف تحمي ملاجئ المريخ من الإشعاع؟'],
    },
  },
  {
    keywords: [
      'life support',
      'eclss',
      'oxygen generation',
      'water recycling',
      'water recycler',
      'water recovery',
      'recycle water',
      'habitat water',
      'wastewater',
      'greywater',
      'recycler',
      'air recycling',
      'moxie',
      'oxygen',
      'water',
    ],
    arabicKeywords: ['دعم الحياه', 'اكسجين', 'الاكسجين', 'مياه', 'المياه', 'تدوير المياه', 'اعاده تدوير المياه', 'مكرر المياه', 'موكسي'],
    badgeId: 'life-support',
    title: 'Environmental Control and Life Support Systems',
    arabicTitle: 'أنظمة التحكم البيئي ودعم الحياة (ECLSS) وتجربة MOXIE',
    suggestedQuestion: {
      en: 'How does NASA make breathable oxygen and recycle water on Mars?',
      ar: 'كيف تصنع ناسا الأكسجين وتعيد تدوير المياه على المريخ؟',
    },
    answer:
      'Spacecraft and Mars habitat life-support systems manage breathable air and clean water. NASA’s ECLSS includes air revitalization, oxygen generation, and a closed-loop water recycler (Water Recovery System). On the International Space Station, the water recycler treats wastewater, humidity condensate, and greywater to strict drinking-water purity standards (recovering ~98% of water), drastically reducing resupply mass launched from Earth.',
    arabicAnswer:
      'أنظمة دعم الحياة (ECLSS) مسؤولة عن توفير هواء نقي ومياه شرب متجددة داخل القواعد الفضائية. تعيد محطة الفضاء الدولية تدوير نحو 98% من المياه، بينما أثبتت تجربة MOXIE على روفر Perseverance إمكانية تحويل ثاني أكسيد الكربون (95% من غلاف المريخ) إلى أكسجين نقي للتنفس!',
    source: 'NASA Environmental Control and Life Support Systems',
    arabicSource: 'ناسا — أنظمة التحكم البيئي ودعم الحياة (ECLSS)',
    url: 'https://www.nasa.gov/reference/environmental-control-and-life-support-systems-eclss/',
    jargon: ['ECLSS: Environmental Control and Life Support System.', 'MOXIE: Experiment that converts Martian CO₂ into breathable oxygen.'],
    arabicJargon: [
      'نظام ECLSS: نظام التحكم البيئي ودعم الحياة المسؤول عن تنقية الهواء وتدوير المياه.',
      'تجربة MOXIE: جهاز على روفر Perseverance حوّل ثاني أكسيد الكربون المريخي إلى أكسجين نقي.',
    ],
    followUps: {
      en: ['How do hydroponic greenhouses recycle humidity?', 'How do dust storms affect habitat energy?'],
      ar: ['كيف تساعد الصوبة الزراعية في تدوير الرطوبة؟', 'كيف تؤثر العواصف الرملية على طاقة القاعدة؟'],
    },
  },
  {
    keywords: ['telescope', 'james webb', 'jwst', 'hubble', 'deep field', 'infrared', 'lens'],
    arabicKeywords: ['تلسكوب', 'جيمس ويب', 'هابل', 'اشعه تحت الحمراء'],
    badgeId: 'cosmic-observer',
    title: 'Deep Space Eyes: James Webb & Hubble Telescopes',
    arabicTitle: 'عيون الفضاء العميق: تلسكوبا جيمس ويب (JWST) وهابل',
    suggestedQuestion: {
      en: 'What has the James Webb Space Telescope discovered?',
      ar: 'ماذا اكتشف تلسكوب جيمس ويب الفضائي (JWST) وهابل؟',
    },
    answer:
      'The James Webb Space Telescope (JWST) is the largest and most powerful space telescope ever built! It orbits 1.5 million kilometers from Earth at Lagrange Point 2. Equipped with a giant tennis-court-sized sunshield and gold-coated beryllium mirrors, Webb detects invisible infrared light to see the very first stars and galaxies born over 13.5 billion years ago!',
    arabicAnswer:
      'تلسكوب جيمس ويب (JWST) هو أقوى تلسكوب فضائي بُني على الإطلاق، ويدور على بعد 1.5 مليون كم عند نقطة لاغرانج L2. بفضل مراياه المطلية بالذهب ودرعه الشمسي العملاق، يلتقط الأشعة تحت الحمراء لرؤية أولى النجوم والمجرات التي تشكلت منذ أكثر من 13.5 مليار سنة!',
    source: 'NASA James Webb Space Telescope Mission',
    arabicSource: 'مهمة تلسكوب جيمس ويب الفضائي (NASA JWST)',
    url: 'https://webb.nasa.gov/',
    jargon: ['INFRARED ASTRONOMY: Observing light with wavelengths longer than visible red light to peer through cosmic dust.', 'LAGRANGE POINT (L2): A gravitationally balanced parking spot in space 1.5 million km behind Earth.'],
    arabicJargon: [
      'الفلك بالأشعة تحت الحمراء: رصد أطوال موجية أطول من الضوء المرئي لاختراق سحب الغبار الكوني.',
      'نقطة لاغرانج L2: نقطة توازن جاذبي في الفضاء على بُعد 1.5 مليون كم خلف الأرض.',
    ],
    followUps: {
      en: ['Why do space telescopes need Level 3 pointing?', 'Tell me about habitable exoplanets!'],
      ar: ['لماذا تحتاج التلسكوبات الفضائية لتوجيه دقيق L3؟', 'أخبرني عن الكواكب الصالحة للحياة!'],
    },
  },
  {
    keywords: ['planet', 'jupiter', 'saturn', 'venus', 'mercury', 'neptune', 'uranus', 'solar system', 'pluto', 'rings', 'mars', 'titan', 'great red spot'],
    arabicKeywords: ['كواكب', 'كوكب', 'المجموعه الشمسيه', 'المريخ', 'المشتري', 'زحل', 'عطارد', 'الزهره', 'اورانوس', 'نبتون', 'بلوتو', 'تيتان', 'حلقات زحل', 'البقعه الحمراء'],
    badgeId: 'planetary-scout',
    title: 'Wonders of Our Solar System',
    arabicTitle: 'عجائب كواكب مجموعتنا الشمسية',
    suggestedQuestion: {
      en: 'What are the planets and wonders of our Solar System?',
      ar: 'ما هي كواكب وعجائب مجموعتنا الشمسية؟',
    },
    answer:
      'Our Solar System has 8 major planets! Mercury is closest and fastest; Venus is the hottest due to a runaway greenhouse effect; Mars has the tallest volcano (Olympus Mons, 3x Mount Everest!); Jupiter is a gas giant so huge that over 1,300 Earths could fit inside; Saturn features glorious icy rings; and Uranus spins sideways like a rolling ball!',
    arabicAnswer:
      'تضم مجموعتنا الشمسية 8 كواكب مذهلة! عطارد هو الأسرع والأقرب للشمس، والزهرة هو الأشد حرارة، والمريخ يضم أعلى بركان في المجموعة الشمسية (أوليمبوس مونس بارتفاع 3 أضعاف إيفرست!)، والمشتري عملاق غازي يتسع لأكثر من 1,300 كرة أرضية، وزحل يتميز بحلقاته الجليدية الباهرة.',
    source: 'NASA Planetary Science & Solar System Exploration',
    arabicSource: 'علوم الكواكب في ناسا — استكشاف المجموعة الشمسية',
    url: 'https://science.nasa.gov/solar-system/planets/',
    jargon: ['GAS GIANT: A large planet composed mostly of hydrogen and helium without a solid surface, like Jupiter and Saturn.', 'OLYMPUS MONS: Giant shield volcano on Mars standing ~21.9 km tall.'],
    arabicJargon: [
      'العملاق الغازي: كوكب ضخم يتكون أساساً من الهيدروجين والهيليوم بلا سطح صلب مثل المشتري وزحل.',
      'أوليمبوس مونس (Olympus Mons): أضخم بركان على المريخ بارتفاع يقارب 21.9 كم.',
    ],
    followUps: {
      en: ['Could life exist on Europa or Enceladus?', 'How does NASA make oxygen on Mars?'],
      ar: ['هل يمكن وجود حياة على يوروبا أو إنسيلادوس؟', 'كيف تصنع ناسا الأكسجين على المريخ؟'],
    },
  },
  {
    keywords: ['star', 'supernova', 'galaxy', 'milky way', 'nebula', 'andromeda', 'light year'],
    arabicKeywords: ['نجوم', 'نجم', 'مجره', 'درب التبانه', 'سنه ضوئيه', 'سديم'],
    badgeId: 'deep-space',
    title: 'Stars, Supernovas & The Milky Way Galaxy',
    arabicTitle: 'النجوم والمستعرات العظمى ومجرة درب التبانة',
    suggestedQuestion: {
      en: 'How are stars born and how do supernovas happen?',
      ar: 'كيف تولد النجوم وتنفجر كمستعرات عظمى في مجرة درب التبانة؟',
    },
    answer:
      'Stars are cosmic nuclear factories born inside swirling clouds of gas and dust called nebulae. When giant stars run out of fuel, they collapse and detonate in catastrophic explosions called Supernovas, scattering elements like iron, calcium, and gold across the universe. Our solar system belongs to the Milky Way galaxy, which contains over 100 billion stars!',
    arabicAnswer:
      'النجوم مصانع نووية كونية تولد داخل سحب ضخمة من الغاز والغبار تُسمى السُدُم (Nebulae). وعندما ينفد وقود النجوم العملاقة تنفجر في مستعر أعظم (Supernova) ينشر عناصر مثل الحديد والذهب في الكون، وتنتمي مجموعتنا الشمسية لمجرة درب التبانة التي تضم أكثر من 100 مليار نجم!',
    source: 'NASA Universe Exploration & Hubble Heritage',
    arabicSource: 'استكشاف الكون في ناسا وتراث تلسكوب هابل',
    url: 'https://science.nasa.gov/universe/stars/',
    jargon: ['SUPERNOVA: The titanic explosion of a massive dying star that outshines entire galaxies.', 'LIGHT-YEAR: The distance light travels in one Earth year—about 9.46 trillion kilometers (5.88 trillion miles)!'],
    arabicJargon: [
      'المستعر الأعظم (Supernova): الانفجار الهائل لنجم ضخم في نهاية عمره ويفوق لمعانه مجرة كاملة.',
      'السنة الضوئية: المسافة التي يقطعها الضوء في سنة أرضية واحدة — نحو 9.46 تريليون كيلومتر!',
    ],
    followUps: {
      en: ['What is a Black Hole?', 'How does James Webb see early galaxies?'],
      ar: ['ما هو الثقب الأسود؟', 'كيف يرى جيمس ويب المجرات الأولى؟'],
    },
  },
  {
    keywords: ['alien life', 'extraterrestrial', 'exoplanet', 'goldilocks', 'europa', 'enceladus', 'habitable', 'search for life', 'space life'],
    arabicKeywords: ['حياه فضائيه', 'كائنات فضائيه', 'كواكب خارجيه', 'يوروبا', 'صالح للحياه'],
    badgeId: 'space-biologist',
    title: 'Astrobiology & Hunting for Habitable Worlds',
    arabicTitle: 'علم الأحياء الفلكية والبحث عن الكواكب الصالحة للحياة',
    suggestedQuestion: {
      en: 'Could life exist on exoplanets or moons like Europa?',
      ar: 'هل توجد حياة فضائية على الكواكب الخارجية أو قمر يوروبا؟',
    },
    answer:
      'Astrobiology is the search for life beyond Earth! Astronomers search for "exoplanets" orbiting distant stars in the "Goldilocks Zone" where liquid water can exist. In our own solar system, moons like Jupiter’s Europa and Saturn’s Enceladus hide warm, salty oceans beneath their thick outer ice shells—promising spots where microbial space life might thrive!',
    arabicAnswer:
      'علم الأحياء الفلكية (Astrobiology) يبحث عن الحياة خارج الأرض! يبحث العلماء عن كواكب خارجية في «المنطقة الصالحة للسكن» (Goldilocks Zone) حيث يمكن بقاء الماء السائل، كما أن أقماراً مثل يوروبا وإنسيلادوس تخفي محيطات مالحة دافئة تحت قشرتها الجليدية.',
    source: 'NASA Astrobiology & Exoplanet Exploration',
    arabicSource: 'علم الأحياء الفلكية واستكشاف الكواكب الخارجية في ناسا',
    url: 'https://exoplanets.nasa.gov/',
    jargon: ['GOLDILOCKS ZONE: The habitable zone around a star where temperatures are just right for liquid surface water.', 'EXOPLANET: Any planet orbiting a star outside our solar system.'],
    arabicJargon: [
      'المنطقة الصالحة للسكن (Goldilocks Zone): النطاق المداري حول النجم حيث تسمح الحرارة بوجود ماء سائل.',
      'الكوكب الخارجي (Exoplanet): أي كوكب يدور حول نجم آخر خارج مجموعتنا الشمسية.',
    ],
    followUps: {
      en: ['Where is water ice hidden on the Moon?', 'How do Mars habitats grow food?'],
      ar: ['أين يختبئ الجليد المائي على القمر؟', 'كيف تزرع قواعد المريخ الغذاء؟'],
    },
  },
  {
    keywords: ['moon', 'apollo', 'apollo 11', 'neil armstrong', 'lunar eclipse', 'solar eclipse', 'eclipse', 'tides', 'lunar landing', 'buzz aldrin'],
    arabicKeywords: ['القمر', 'قمر', 'ابولو', 'ابولو 11', 'نيل ارمسترونج', 'ارمسترونج', 'هبوط القمر', 'خسوف', 'كسوف', 'المد والجزر', 'اطوار القمر'],
    badgeId: 'planetary-scout',
    title: 'The Moon, Apollo 11, Eclipses & Tides',
    arabicTitle: 'القمر، مهمة أبولو 11، الكسوف والخسوف والمد والجزر',
    suggestedQuestion: {
      en: 'Tell me about the Moon, Apollo 11, and eclipses!',
      ar: 'احكيلي عن القمر ومهمة أبولو 11 والكسوف والخسوف!',
    },
    answer:
      'The Moon orbits ~384,400 km from Earth with 1/6th of Earth’s gravity, driving our ocean tides through its gravitational pull! On July 20, 1969, NASA’s Apollo 11 landed Neil Armstrong and Buzz Aldrin on the Moon—the first humans to walk on another world. A solar eclipse happens when the Moon passes between Earth and the Sun, while a lunar eclipse happens when Earth’s shadow falls across the Moon.',
    arabicAnswer:
      'يدور القمر على بُعد متوسط 384,400 كم من الأرض بجاذبية تساوي سُدس جاذبية الأرض، وهو السبب الرئيسي في ظاهرة المد والجزر في المحيطات! وفي 20 يوليو 1969 هبطت مهمة NASA Apollo 11 ليصبح نيل أرمسترونج وباز ألدرين أول بشر يمشون على سطح القمر. ويحدث كسوف الشمس عندما يمر القمر بين الأرض والشمس، بينما يحدث خسوف القمر عندما يقع القمر في ظل الأرض.',
    source: 'NASA Moon Exploration & Apollo Program',
    arabicSource: 'استكشاف القمر في ناسا وبرنامج أبولو',
    url: 'https://science.nasa.gov/moon/',
    jargon: [
      'SOLAR ECLIPSE: When the Moon moves directly between Earth and the Sun, casting a shadow on Earth.',
      'APOLLO 11: The historic 1969 NASA mission that landed the first humans on the Moon.',
    ],
    arabicJargon: [
      'كسوف الشمس: مرور القمر مباشرة بين الأرض والشمس فيحجب ضوءها جزئياً أو كلياً.',
      'أبولو 11 (Apollo 11): المهمة التاريخية عام 1969 التي هبطت بأول بشر على القمر.',
    ],
    followUps: {
      en: ['Tell me about Artemis II returning humans around the Moon!', 'Where is water ice hidden on the Moon?'],
      ar: ['احكيلي عن مهمة أرتميس 2 وعودة البشر للقمر!', 'أين يختبئ الجليد المائي عند القطب الجنوبي للقمر؟'],
    },
  },
  {
    keywords: ['earth', 'planet earth', 'international space station', 'iss', 'low earth orbit', 'leo', 'earth atmosphere', 'ozone'],
    arabicKeywords: ['الارض', 'كوكب الارض', 'محطه الفضاء الدوليه', 'محطه الفضاء', 'الكرة الارضيه', 'غلاف الارض', 'طبقه الاوزون'],
    badgeId: 'planetary-scout',
    title: 'Planet Earth & The International Space Station (ISS)',
    arabicTitle: 'كوكب الأرض ومحطة الفضاء الدولية (ISS)',
    suggestedQuestion: {
      en: 'Tell me about Planet Earth and the International Space Station (ISS)!',
      ar: 'احكيلي عن كوكب الأرض ومحطة الفضاء الدولية (ISS)!',
    },
    answer:
      'Earth is the only known world with liquid surface oceans, a breathable nitrogen-oxygen atmosphere, and a protective global magnetic field. High above us (~400 km up), the International Space Station (ISS) races around Earth at 28,000 km/h—completing 16 sunrises and sunsets every single day as astronauts run biology, physics, and life-support experiments for future Mars missions!',
    arabicAnswer:
      'الأرض هي الكوكب الوحيد المعروف حتى الآن الذي يضم محيطات ماء سائل وغلافاً جوياً غنياً بالأكسجين ومجالاً مغناطيسياً يحمي الحياة من الإشعاع الفضائي. وعلى ارتفاع ~400 كم فوقنا تدور محطة الفضاء الدولية (ISS) بسرعة 28,000 كم/ساعة فتدور حول الأرض 16 مرة يومياً (16 شروقاً وغروباً كل يوم!) ويجري فيها الرواد تجارب تجهز البشر للعيش على القمر والمريخ.',
    source: 'NASA Earth Science & International Space Station',
    arabicSource: 'علوم الأرض في ناسا ومحطة الفضاء الدولية (ISS)',
    url: 'https://www.nasa.gov/international-space-station/',
    jargon: [
      'LOW EARTH ORBIT (LEO): Orbits roughly 160–2,000 km above Earth, home to the ISS and many satellites.',
      'MAGNETOSPHERE: Earth’s protective magnetic bubble that deflects harmful solar wind.',
    ],
    arabicJargon: [
      'المدار الأرضي المنخفض (LEO): مدار على ارتفاع 160 إلى 2,000 كم حيث تدور محطة الفضاء الدولية.',
      'الغلاف المغناطيسي: الدرع المغناطيسي للأرض الذي يصد الرياح الشمسية الضارة.',
    ],
    followUps: {
      en: ['How do astronauts eat and sleep on the ISS?', 'How much radiation is inside the ISS?'],
      ar: ['كيف يعيش وينام رواد الفضاء في المحطة؟', 'كم يبلغ الإشعاع داخل محطة الفضاء الدولية؟'],
    },
  },
  {
    keywords: ['satellite', 'satellites', 'gps', 'starlink', 'geostationary', 'how satellites stay in orbit', 'why satellites dont fall'],
    arabicKeywords: ['قمر صناعي', 'اقمار صناعيه', 'الاقمار الصناعيه', 'جي بي اس', 'ستارلينك', 'مدار ثابت', 'ليه القمر الصناعي مبيقعش'],
    badgeId: 'rocket-engineer',
    title: 'How Satellites Stay in Orbit & Power Modern Life',
    arabicTitle: 'الأقمار الصناعية: كيف تبقى في المدار ولا تسقط على الأرض؟',
    suggestedQuestion: {
      en: 'How do satellites stay in orbit without falling to Earth?',
      ar: 'كيف تبقى الأقمار الصناعية في المدار ولا تسقط على الأرض؟',
    },
    answer:
      'Satellites actually ARE falling toward Earth—but they move sideways so fast (~28,000 km/h in low orbit) that Earth’s surface curves away beneath them at the exact same rate! That continuous balance between gravity and sideways speed is an orbit. Satellites power GPS navigation, weather forecasts, global internet, Earth climate monitoring, and deep-space relays.',
    arabicAnswer:
      'الأقمار الصناعية في الحقيقة تسقط باستمرار نحو الأرض بفعل الجاذبية، لكنها تتحرك جانبياً بسرعة هائلة (~28,000 كم/ساعة في المدار المنخفض) تجعل سطح الأرض ينحني تحتها بنفس معدل سقوطها، فتظل تدور حول الأرض للأبد دون أن تصطدم بها! وتُستخدم الأقمار الصناعية في الملاحة (GPS) والطقس والإنترنت ومراقبة المناخ.',
    source: 'NASA Space Place — What Is a Satellite?',
    arabicSource: 'ناسا Space Place — كيف تعمل الأقمار الصناعية؟',
    url: 'https://spaceplace.nasa.gov/satellite/',
    jargon: [
      'ORBITAL VELOCITY: The sideways speed required to continuously circle a planet without falling back.',
      'GEOSTATIONARY ORBIT: A 35,786 km altitude orbit where a satellite matches Earth’s rotation and hovers over one spot.',
    ],
    arabicJargon: [
      'السرعة المدارية: السرعة الجانبية اللازمة للدوران المستمر حول الكوكب دون السقوط عليه.',
      'المدار الثابت (GEO): مدار على ارتفاع 35,786 كم يدور فيه القمر بنفس سرعة دوران الأرض فيبدو ثابتاً فوق نقطة واحدة.',
    ],
    followUps: {
      en: ['How does NASA track orbital debris around satellites?', 'How do rockets reach escape velocity?'],
      ar: ['كيف تتابع ناسا الحطام الفضائي حول الأقمار الصناعية؟', 'كيف تنطلق الصواريخ وتصل إلى المدار؟'],
    },
  },
  {
    keywords: ['spacesuit', 'space suit', 'spacewalk', 'eva', 'emu', 'astronaut helmet', 'xemu', 'vacuum of space'],
    arabicKeywords: ['بدله الفضاء', 'بدله فضاء', 'بدله رائد الفضاء', 'السير في الفضاء', 'خوذه الفضاء', 'فراغ الفضاء'],
    badgeId: 'astronaut-cadet',
    title: 'Spacesuits (EMU) & Spacewalks (EVA)',
    arabicTitle: 'بدلة الفضاء والسير خارج المركبة (EVA)',
    suggestedQuestion: {
      en: 'How does an astronaut spacesuit protect them during a spacewalk?',
      ar: 'كيف تحمي بدلة الفضاء رواد الفضاء أثناء السير في الفضاء؟',
    },
    answer:
      'A spacesuit is a miniature personal spacecraft! Outside the station, vacuum has zero breathable air and temperatures swing from +120°C in sunlight to -150°C in shadow. NASA’s EMU spacesuit supplies pure pressurized oxygen, scrubs CO₂, circulates chilled water through a cooling garment, blocks micrometeoroids with 14 protective layers, and uses a gold-coated visor to shield eyes from intense solar glare.',
    arabicAnswer:
      'بدلة الفضاء هي مركبة فضائية شخصية مصغّرة! في فراغ الفضاء لا يوجد هواء وتتأرجح الحرارة بين +120°C في الشمس و-150°C في الظل. لذلك تتكون بدلة ناسا من 14 طبقة حماية، وتوفر أكسجيناً مضغوطاً وتنقي CO₂، وتحتوي على شبكة أنابيب مياه لتبريد جسم الرائد، وواقي خوذة مطلي بالذهب لحماية العينين من وهج الشمس القاتل.',
    source: 'NASA Spacesuits & Extravehicular Activity (EVA)',
    arabicSource: 'ناسا — بدلات الفضاء والسير خارج المركبة (EVA)',
    url: 'https://www.nasa.gov/suits-and-spacesuits/',
    jargon: [
      'EVA (EXTRAVEHICULAR ACTIVITY): A spacewalk performed by an astronaut outside a spacecraft.',
      'VACUUM: Space devoid of air pressure, requiring pressurized habitats and spacesuits.',
    ],
    arabicJargon: [
      'النشاط خارج المركبة (EVA): السير في الفضاء خارج المحطة لإجراء الإصلاحات والتجارب.',
      'الفراغ الفضائي: غياب الهواء والضغط الجوي مما يجعل البدلة المضغوطة ضرورة فورية للحياة.',
    ],
    followUps: {
      en: ['How do astronauts eat and sleep in microgravity?', 'How does ECLSS recycle air and water?'],
      ar: ['كيف يعيش وينام رواد الفضاء في انعدام الجاذبية؟', 'كيف يعيد نظام ECLSS تدوير الهواء والماء؟'],
    },
  },
  {
    keywords: ['comet', 'comets', 'meteor', 'meteors', 'meteorite', 'shooting star', 'halley', 'asteroid belt', 'dinosaur'],
    arabicKeywords: ['مذنب', 'مذنبات', 'نيزك', 'نيازك', 'شهاب', 'شهب', 'مذنب هالي', 'حزام الكويكبات', 'الديناصورات'],
    badgeId: 'planetary-scout',
    title: 'Comets, Meteors, Shooting Stars & Meteorites',
    arabicTitle: 'المذنبات والنيازك والشهب وحزام الكويكبات',
    suggestedQuestion: {
      en: 'What is the difference between comets, asteroids, meteors, and meteorites?',
      ar: 'ما الفرق بين المذنبات والكويكبات والشهب والنيازك؟',
    },
    answer:
      'Comets are "cosmic snowballs" of frozen gases, rock, and dust that grow glowing tails millions of kilometers long when heated by the Sun (like Halley’s Comet). Asteroids are rocky remnants mostly orbiting between Mars and Jupiter. When a small space rock burns up in Earth’s atmosphere, we see a bright streak called a meteor ("shooting star")—and if a piece survives to hit the ground, it’s called a meteorite!',
    arabicAnswer:
      'المذنبات هي «كرات ثلج كونية» من الجليد والصخور والغبار، وعندما تقترب من الشمس يتبخر جليدها فيكوّن ذيلاً مضيئاً يمتد لملايين الكيلومترات (مثل مذنب هالي). أما الكويكبات فمعظمها صخور تدور في حزام الكويكبات بين المريخ والمشتري. وعندما يحترق حجر فضائي صغير في غلاف الأرض نراه كـ «شهاب»، وإذا وصلت منه قطعة للأرض تُسمى «نيزكاً»!',
    source: 'NASA Solar System — Comets, Meteors & Meteorites',
    arabicSource: 'ناسا — المذنبات والشهب والنيازك',
    url: 'https://science.nasa.gov/solar-system/comets/',
    jargon: [
      'METEOR: A bright streak of light ("shooting star") as space debris vaporizes in Earth’s atmosphere.',
      'METEORITE: A rocky or metallic fragment from space that survives atmospheric entry and lands on the surface.',
    ],
    arabicJargon: [
      'الشهاب (Meteor): وميض ضوئي ناتج عن احتراق صخرة فضائية صغيرة في الغلاف الجوي.',
      'النيزك (Meteorite): جزء صخري أو معدني من الفضاء ينجو من الاحتراق ويصل لسطح الأرض.',
    ],
    followUps: {
      en: ['How does NASA NeoWs track near-Earth asteroids?', 'How did OSIRIS-REx sample Asteroid Bennu?'],
      ar: ['كيف تتبع خدمة NeoWs الكويكبات القريبة من الأرض؟', 'كيف جمعت مهمة OSIRIS-REx عينات من كويكب؟'],
    },
  },
  {
    keywords: ['big bang', 'universe', 'age of universe', 'dark matter', 'dark energy', 'speed of light', 'time travel', 'spacetime', 'cosmos'],
    arabicKeywords: ['الانفجار العظيم', 'نشاه الكون', 'عمر الكون', 'الكون', 'الماده المظلمه', 'الطاقه المظلمه', 'سرعه الضوء', 'السفر عبر الزمن', 'الزمكان'],
    badgeId: 'deep-space',
    title: 'The Big Bang, Dark Matter, Dark Energy & Speed of Light',
    arabicTitle: 'الانفجار العظيم، عمر الكون، المادة المظلمة وسرعة الضوء',
    suggestedQuestion: {
      en: 'How did the universe begin and what are dark matter and dark energy?',
      ar: 'كيف نشأ الكون بالانفجار العظيم وما هي المادة المظلمة وسرعة الضوء؟',
    },
    answer:
      'According to NASA observations (like Hubble, Planck, and JWST), our universe began ~13.8 billion years ago in the Big Bang and has been expanding ever since! Ordinary matter (stars, planets, us) makes up only ~5% of the cosmos—while invisible Dark Matter accounts for ~27% and mysterious Dark Energy (speeding up cosmic expansion) makes up ~68%. Light travels at 300,000 km/s, the cosmic speed limit!',
    arabicAnswer:
      'تشير أرصاد ناسا وتلسكوبات هابل وجيمس ويب إلى أن الكون نشأ قبل نحو 13.8 مليار سنة في حدث الانفجار العظيم وما زال يتمدد حتى اليوم! المذهل أن المادة العادية (النجوم والكواكب والبشر) تمثل ~5% فقط من الكون، بينما تشكل «المادة المظلمة» ~27% و«الطاقة المظلمة» التي تسرّع تمدد الكون ~68%. وتبلغ سرعة الضوء 300,000 كم/ثانية وهي السرعة القصوى في الكون!',
    source: 'NASA Universe Exploration — Big Bang & Cosmology',
    arabicSource: 'استكشاف الكون في ناسا — الانفجار العظيم وعلم الكونيات',
    url: 'https://science.nasa.gov/universe/overview/',
    jargon: [
      'SPEED OF LIGHT: 299,792 km/s — nothing with mass can travel faster through space.',
      'DARK MATTER: Invisible matter detected only through its gravitational pull on galaxies.',
    ],
    arabicJargon: [
      'سرعة الضوء: نحو 300,000 كم/ثانية — الحد الأقصى للسرعة في الكون.',
      'المادة المظلمة: مادة غير مرئية لا تصدر ضوءاً ونرصدها عبر تأثير جاذبيتها على المجرات.',
    ],
    followUps: {
      en: ['What is a Black Hole?', 'What has the James Webb Space Telescope discovered?'],
      ar: ['ما هو الثقب الأسود وماذا يحدث لو اقتربت منه؟', 'ماذا اكتشف تلسكوب جيمس ويب الفضائي؟'],
    },
  },
  {
    keywords: ['nasa', 'spacex', 'starship', 'falcon 9', 'elon musk', 'voyager', 'cassini', 'parker solar probe', 'juno', 'new horizons'],
    arabicKeywords: ['ناسا', 'وكاله ناسا', 'سبيس اكس', 'ايلون ماسك', 'ستارشيب', 'فالكون', 'فوياجر', 'كاسيني', 'باركر', 'جونو'],
    badgeId: 'cosmic-observer',
    title: 'NASA, SpaceX & Legendary Deep-Space Probes',
    arabicTitle: 'وكالة ناسا، سبيس إكس، وأشهر المسبارات الفضائية (فوياجر وستارشيب)',
    suggestedQuestion: {
      en: 'Tell me about NASA, SpaceX Starship, and historic probes like Voyager!',
      ar: 'احكيلي عن وكالة ناسا وسبيس إكس وأشهر المسبارات مثل فوياجر!',
    },
    answer:
      'Founded in 1958, NASA leads human and robotic exploration—from Apollo and Artemis to Mars rovers and JWST—partnering with commercial rocket makers like SpaceX (whose reusable Falcon 9 and giant Starship rockets dramatically cut launch costs). Historic probes include Voyager 1 & 2 (now over 24 billion km away in interstellar space!), Cassini at Saturn, Juno at Jupiter, and Parker Solar Probe touching the Sun’s corona!',
    arabicAnswer:
      'تأسست وكالة الفضاء الأمريكية (NASA) عام 1958 وتقود استكشاف الفضاء من أبولو وأرتميس حتى روفرات المريخ وتلسكوب جيمس ويب، بالشراكة مع شركات مثل SpaceX التي طورت صواريخ Falcon 9 القابلة لإعادة الاستخدام وStarship العملاق لخفض تكلفة الوصول للفضاء. ومن أعظم المسبارات التاريخية: Voyager 1 و2 اللذان تجاوزا 24 مليار كم خارج المجموعة الشمسية، وCassini عند زحل، وParker Solar Probe الذي لمس هالة الشمس!',
    source: 'NASA Missions & Voyager Interstellar Mission',
    arabicSource: 'مهمات ناسا ومهمة فوياجر بين النجوم',
    url: 'https://www.nasa.gov/missions/',
    jargon: [
      'INTERSTELLAR SPACE: The region beyond the Sun’s protective magnetic bubble, entered by Voyager 1 & 2.',
      'REUSABLE ROCKET: A launch vehicle whose booster lands back on Earth to fly again.',
    ],
    arabicJargon: [
      'الفضاء بين النجوم: المنطقة الواقعة خارج الفقاعة المغناطيسية للشمس التي وصل إليها مسبارا Voyager 1 و2.',
      'الصواريخ القابلة لإعادة الاستخدام: صواريخ تهبط مرحلتها الأولى بسلام لإعادة إطلاقها وتقليل التكلفة.',
    ],
    followUps: {
      en: ['Tell me about Artemis II returning humans around the Moon!', 'How do space rockets reach escape velocity?'],
      ar: ['احكيلي عن مهمة أرتميس 2!', 'كيف تنطلق الصواريخ وتصل إلى المدار؟'],
    },
  },
]

export interface SpaceBadge {
  id: string
  name: string
  nameAr: string
  icon: string
  description: string
  descriptionAr: string
  category: string
  categoryAr: string
}

export const SPACE_BADGES: SpaceBadge[] = [
  { id: 'planetary-scout', name: 'Planetary Scout', nameAr: 'مستكشف الكواكب', icon: '🪐', description: 'Explored Mars, planets & moons across the Solar System.', descriptionAr: 'استكشف المريخ والكواكب والأقمار عبر المجموعة الشمسية.', category: 'Planets', categoryAr: 'الكواكب' },
  { id: 'rocket-engineer', name: 'Rocket Engineer', nameAr: 'مهندس الصواريخ', icon: '🚀', description: 'Learned how propulsion, thrust & orbital escape work.', descriptionAr: 'أتقن أساسيات الدفع الصاروخي والمدارات وتفادي الحطام.', category: 'Engineering', categoryAr: 'الهندسة' },
  { id: 'astronaut-cadet', name: 'Astronaut Cadet', nameAr: 'رائد الفضاء المتدرب', icon: '🧑‍🚀', description: 'Discovered spacesuits, microgravity & astronaut training.', descriptionAr: 'تعرّف على الحياة في انعدام الجاذبية وطعام وتدريب الرواد.', category: 'Astronauts', categoryAr: 'رواد الفضاء' },
  { id: 'solar-physicist', name: 'Solar Physicist', nameAr: 'عالم الفيزياء الشمسية', icon: '☀️', description: 'Studied the Sun, solar flares, and space weather.', descriptionAr: 'درس الشمس والتوهجات الشمسية وطقس الفضاء.', category: 'Heliophysics', categoryAr: 'الفيزياء الشمسية' },
  { id: 'deep-space', name: 'Deep Space Explorer', nameAr: 'مكتشف الفضاء العميق', icon: '🌌', description: 'Investigated black holes, supernovas & distant galaxies.', descriptionAr: 'استكشف الثقوب السوداء والمستعرات العظمى والمجرات.', category: 'Astrophysics', categoryAr: 'الفيزياء الفلكية' },
  { id: 'cosmic-observer', name: 'Cosmic Observer', nameAr: 'الراصد الكوني', icon: '🔭', description: 'Explored deep space telescopes like James Webb & Hubble.', descriptionAr: 'استكشف تلسكوبات الفضاء مثل جيمس ويب وهابل.', category: 'Observatories', categoryAr: 'المراصد' },
  { id: 'space-biologist', name: 'Space Biologist', nameAr: 'عالم أحياء الفضاء', icon: '🧬', description: 'Studied hydroponics, space farming & the search for life.', descriptionAr: 'درس الزراعة المائية ونباتات الفضاء والبحث عن الحياة.', category: 'Biology', categoryAr: 'الأحياء الفلكية' },
  { id: 'life-support', name: 'Life Support Tech', nameAr: 'خبير دعم الحياة', icon: '🛡️', description: 'Mastered oxygen generation, water recycling & radiation shields.', descriptionAr: 'أتقن إنتاج الأكسجين وتدوير المياه ودروع الإشعاع.', category: 'Life Support', categoryAr: 'دعم الحياة' },
]

export const SPACE_GLOSSARY: Record<string, string> = {
  cme: 'Coronal Mass Ejection: A giant bubble of hot gas shot from the Sun.',
  'solar flare': 'A sudden bright burst of electromagnetic energy on the Sun.',
  radiation: 'High-energy cosmic particles and solar wind that can damage living cells.',
  regolith: 'The powdery dust and broken rock covering the Moon or Mars.',
  moxie: 'Mars Oxygen In-Situ Resource Utilization Experiment that creates oxygen from CO₂.',
  eclss: 'Environmental Control and Life Support System that scrubs air and recycles water.',
  tau: 'Measurement of atmospheric opacity (how thick the dust is in the sky).',
  microgravity: 'The condition of near-weightlessness experienced in orbit.',
  hydroponics: 'Growing plants in mineral-rich water without soil.',
  perchlorates: 'Toxic chemical salts found naturally in Martian soil.',
  radioisotope: 'A heat and power source using decaying space-grade isotopes.',
  autonav: 'Onboard AI rover vision system that avoids rocks autonomously on Mars.',
  dsn: 'Deep Space Network: NASA global 70m antenna array for interplanetary comms.',
}

interface BilingualGlossaryEntry {
  matchTerms: string[]
  en: string
  ar: string
}

const BILINGUAL_GLOSSARY: BilingualGlossaryEntry[] = [
  { matchTerms: ['cme', 'انبعاث اكليلي'], en: 'CME: Coronal Mass Ejection — a giant cloud of solar plasma and magnetic field shot from the Sun.', ar: 'CME (الانبعاث الإكليلي): سحابة عملاقة من البلازما والمجال المغناطيسي تقذفها الشمس.' },
  { matchTerms: ['solar flare', 'توهج شمسي', 'توهجات'], en: 'SOLAR FLARE: A sudden bright burst of X-ray and electromagnetic energy on the Sun.', ar: 'التوهج الشمسي (Solar Flare): ومضة مفاجئة هائلة من الأشعة السينية والطاقة تنبعث من الشمس.' },
  { matchTerms: ['radiation', 'اشعاع', 'ميكروغراي'], en: 'RADIATION: High-energy cosmic particles and solar wind that can damage living cells.', ar: 'الإشعاع الفضائي: جسيمات كونية وشمسية عالية الطاقة تتطلب دروعاً وملاجئ لحماية الطاقم.' },
  { matchTerms: ['regolith', 'ريغوليث', 'تربه القمر'], en: 'REGOLITH: The powdery dust and broken rock covering the Moon or Mars.', ar: 'الريغوليث (Regolith): طبقة الغبار والصخور المفتتة التي تغطي سطح القمر أو المريخ.' },
  { matchTerms: ['moxie', 'موكسي'], en: 'MOXIE: NASA experiment on Perseverance that converts Martian CO₂ into breathable oxygen.', ar: 'MOXIE: تجربة ناسا على روفر Perseverance التي حوّلت CO₂ المريخي إلى أكسجين نقي.' },
  { matchTerms: ['eclss', 'دعم الحياه'], en: 'ECLSS: Environmental Control and Life Support System that scrubs air and recycles ~98% of water.', ar: 'نظام ECLSS: نظام التحكم البيئي ودعم الحياة لتنقية الهواء وتدوير نحو 98% من المياه.' },
  { matchTerms: ['tau', 'عتامه'], en: 'TAU: Measurement of atmospheric optical depth (how thickly dust blocks sunlight).', ar: 'معامل العتامة (Tau): مقياس لمدى كثافة الغبار الجوي وحجبه لضوء الشمس.' },
  { matchTerms: ['microgravity', 'انعدام الجاذبيه', 'الجاذبيه الصغري'], en: 'MICROGRAVITY: The near-weightless environment experienced in orbital free-fall.', ar: 'الجاذبية الصغرى (Microgravity): حالة شبه انعدام الوزن التي يعيشها الرواد في المدار.' },
  { matchTerms: ['hydroponics', 'زراعه مائيه', 'xroots'], en: 'HYDROPONICS: Growing plants in nutrient-rich water without soil.', ar: 'الزراعة المائية (Hydroponics): زراعة النباتات في ماء غني بالمغذيات بدون تربة.' },
  { matchTerms: ['autonav', 'قياده ذاتيه'], en: 'AUTONAV: Onboard AI rover vision system that avoids rocks autonomously on Mars.', ar: 'AutoNav: نظام الرؤية بالذكاء الاصطناعي الذي يقود روفر المريخ تلقائياً حول الصخور.' },
  { matchTerms: ['dsn', 'شبكه الفضاء العميق'], en: 'DSN: Deep Space Network — NASA’s global 70m antenna array for interplanetary comms.', ar: 'شبكة DSN: شبكة الفضاء العميق التابعة لناسا (غولدستون ومدريد وكانبيرا) للتواصل مع المريخ.' },
  { matchTerms: ['conjunction', 'cdm', 'اقتران مداري', 'مؤشر pc', 'pc'], en: 'CONJUNCTION / Pc: A predicted orbital close approach and its calculated Probability of Collision.', ar: 'الاقتران المداري (Conjunction) و Pc: اقتراب متوقع بين جسمين في المدار واحتمالية تصادمهما.' },
  { matchTerms: ['kp', 'جيومغناطيسيه'], en: 'Kp INDEX: A 0–9 geomagnetic activity scale where Kp ≥ 5 indicates a geomagnetic storm.', ar: 'مؤشر Kp: مقياس من 0 إلى 9 للنشاط الجيومغناطيسي وتبدأ العاصفة عند مستوى 5 فأكثر.' },
  { matchTerms: ['psr', 'الظل الدائم'], en: 'PSR: Permanently Shadowed Region inside lunar polar craters trapping ancient water ice.', ar: 'PSR (منطقة الظل الدائم): فوهات قطبية قمرية لا تصلها الشمس وتحفظ الجليد المائي.' },
  { matchTerms: ['osdr', 'radlab'], en: 'NASA OSDR / RadLab: NASA’s Open Science Data Repository for space biology & radiation data.', ar: 'مستودع NASA OSDR و RadLab: أرشيف ناسا المفتوح لبيانات بيولوجيا الفضاء وقياسات الإشعاع.' },
]

export const SPACE_QUIZ_QUESTIONS: SpaceQuizQuestion[] = [
  {
    id: 'q-mars-sunlight',
    badgeId: 'planetary-scout',
    question: {
      en: 'Approximately how much sunlight reaches Mars compared to Earth?',
      ar: 'ما نسبة ضوء الشمس الذي يصل إلى المريخ مقارنة بالأرض تقريباً؟',
    },
    options: {
      en: ['About 43% of Earth sunlight', 'About 95% of Earth sunlight', 'About 5% of Earth sunlight'],
      ar: ['حوالي 43% من ضوء الشمس على الأرض', 'حوالي 95% من ضوء الشمس على الأرض', 'حوالي 5% فقط'],
    },
    correctIndex: 0,
    explanation: {
      en: 'At ~1.52 AU from the Sun, Mars receives ~43% of Earth’s solar intensity—making dust storms especially dangerous for solar-powered craft!',
      ar: 'لأن المريخ يبعد ~1.52 وحدة فلكية عن الشمس، يصل إليه نحو 43% فقط من شدة شمس الأرض—ولهذا تشكّل العواصف الرملية خطراً كبيراً على الألواح الشمسية!',
    },
    sourceUrl: 'https://science.nasa.gov/mars/facts/',
  },
  {
    id: 'q-moxie',
    badgeId: 'life-support',
    question: {
      en: 'What gas does NASA’s MOXIE experiment split to create breathable oxygen on Mars?',
      ar: 'ما الغاز الذي تحوّله تجربة MOXIE التابعة لناسا لإنتاج أكسجين قابل للتنفس على المريخ؟',
    },
    options: {
      en: ['Liquid Methane', 'Carbon Dioxide (CO₂ — 95% of Mars air)', 'Nitrogen Ice'],
      ar: ['الميثان السائل', 'ثاني أكسيد الكربون (CO₂ — 95% من غلاف المريخ)', 'جليد النيتروجين'],
    },
    correctIndex: 1,
    explanation: {
      en: 'MOXIE on Perseverance proved solid-oxide electrolysis can split Martian CO₂ molecules into pure O₂ for future astronauts and rocket oxidizer!',
      ar: 'أثبتت تجربة MOXIE على روفر Perseverance إمكانية شطر جزيئات CO₂ المريخية كهربائياً لإنتاج أكسجين نقي لرواد الفضاء ووقود العودة!',
    },
    sourceUrl: 'https://www.nasa.gov/space-technology-mission-directorate/tdm/mars-oxygen-in-situ-resource-utilization-experiment-moxie/',
  },
  {
    id: 'q-light-delay',
    badgeId: 'rocket-engineer',
    question: {
      en: 'Why can’t Earth engineers joystick a Mars rover live in real time?',
      ar: 'لماذا لا يستطيع مهندسو الأرض قيادة روفر المريخ مباشرة بالريموت لحظياً؟',
    },
    options: {
      en: ['Mars has no radio waves', 'One-way light delay is 4 to 20 minutes', 'Rovers have no wheels'],
      ar: ['المريخ يمنع موجات الراديو', 'تأخير سرعة الضوء من 4 إلى 20 دقيقة في الاتجاه الواحد', 'الروفرات بدون عجلات'],
    },
    correctIndex: 1,
    explanation: {
      en: 'Even at light speed, signals take 4–20 minutes one way—so rovers use onboard AI like Enhanced AutoNav to dodge rocks safely on their own.',
      ar: 'حتى بسرعة الضوء تستغرق الإشارة من 4 إلى 20 دقيقة في الاتجاه الواحد—لذلك تعتمد الروفرات على الذكاء الاصطناعي المحلي (AutoNav) لتفادي الصخور تلقائياً.',
    },
    sourceUrl: 'https://www.jpl.nasa.gov/news/how-an-atomic-clock-will-get-humans-to-mars-on-time/',
  },
  {
    id: 'q-lunar-psr',
    badgeId: 'planetary-scout',
    question: {
      en: 'Where is ancient water ice trapped near the Moon’s South Pole?',
      ar: 'أين يختبئ الجليد المائي القديم قرب القطب الجنوبي للقمر؟',
    },
    options: {
      en: ['Inside Permanently Shadowed Craters (PSRs)', 'Floating in lunar clouds', 'At the sunny lunar equator'],
      ar: ['داخل فوهات الظل الدائم (PSRs)', 'في سحب القمر', 'على خط الاستواء المشمس للقمر'],
    },
    correctIndex: 0,
    explanation: {
      en: 'Permanently Shadowed Regions stay below -200°C forever, keeping ancient water-ice molecules frozen for billions of years.',
      ar: 'تبقى فوهات الظل الدائم أبرد من -200°C طوال الوقت، مما يحفظ جزيئات الجليد المائي متجمدة لمليارات السنين.',
    },
    sourceUrl: 'https://science.nasa.gov/moon/lunar-water/',
  },
  {
    id: 'q-veggie-leds',
    badgeId: 'space-biologist',
    question: {
      en: 'Which LED colors does NASA’s Veggie chamber primarily use to grow space crops efficiently?',
      ar: 'ما ألوان مصابيح LED التي تعتمد عليها غرفة NASA Veggie أساساً لزراعة النباتات بكفاءة في الفضاء؟',
    },
    options: {
      en: ['Ultraviolet only', 'Red & Blue (plus soft Green for inspection)', 'Infrared heat lamps'],
      ar: ['الأشعة فوق البنفسجية فقط', 'الأحمر والأزرق (مع لمسة أخضر لفحص الأوراق)', 'مصابيح حرارية فقط'],
    },
    correctIndex: 1,
    explanation: {
      en: 'Plants absorb red and blue wavelengths most efficiently for photosynthesis, saving electrical power while soft green makes leaves look natural to astronauts.',
      ar: 'تمتص النباتات الضوء الأحمر والأزرق بأعلى كفاءة للبناء الضوئي، مما يوفر الكهرباء مع إضافة ضوء أخضر خفيف لفحص صحة الأوراق.',
    },
    sourceUrl: 'https://www.nasa.gov/exploration-research-and-technology/growing-plants-in-space/',
  },
  {
    id: 'q-dsn',
    badgeId: 'cosmic-observer',
    question: {
      en: 'Which 3 Earth hubs form NASA’s Deep Space Network (DSN) for 24/7 planetary tracking?',
      ar: 'ما المحطات الأرضية الثلاث التي تكوّن شبكة الفضاء العميق (DSN) لتغطية 24/7؟',
    },
    options: {
      en: ['Goldstone, Madrid, and Canberra', 'New York, Tokyo, and Cairo', 'Svalbard, Iceland, and Hawaii'],
      ar: ['غولدستون (كاليفورنيا)، مدريد (إسبانيا)، وكانبيرا (أستراليا)', 'نيويورك، طوكيو، والقاهرة', 'سفالبارد، أيسلندا، وهاواي'],
    },
    correctIndex: 0,
    explanation: {
      en: 'Spaced ~120° apart around Earth, Goldstone, Madrid, and Canberra ensure at least one giant dish always faces Mars as Earth rotates!',
      ar: 'تتوزع المحطات الثلاث بزاوية ~120 درجة حول الأرض بحيث يواجه طبق عملاق واحد على الأقل كوكب المريخ باستمرار مع دوران الأرض!',
    },
    sourceUrl: 'https://www.nasa.gov/deep-space-network/',
  },
]

const RESOURCE_NAMES_EN: Record<ResourceKey, string> = {
  oxygen: 'Oxygen',
  water: 'Water',
  food: 'Food',
  energy: 'Energy',
  radiationProtection: 'Radiation Protection',
  temperature: 'Temperature Control',
}

const RESOURCE_NAMES_AR: Record<ResourceKey, string> = {
  oxygen: 'الأكسجين',
  water: 'المياه',
  food: 'الغذاء',
  energy: 'الطاقة الكهربائية',
  radiationProtection: 'الحماية من الإشعاع',
  temperature: 'التحكم الحراري',
}

/**
 * Real-time AI Telemetry & Cascading Risk Analyzer for Aster Base gameplay.
 */
export function analyzeMissionTelemetry(
  resources: Resources,
  missionContext = 'Aster Base',
  language: BotLanguage = 'en',
): TelemetryDiagnosis {
  const entries = (Object.entries(resources) as [ResourceKey, number][]).sort(
    (a, b) => a[1] - b[1],
  )
  const [weakestKey, weakestValue] = entries[0]
  const [strongestKey, strongestValue] = entries[entries.length - 1]
  const avg = Math.round(entries.reduce((sum, [, val]) => sum + val, 0) / entries.length)
  const threatLevel: TelemetryDiagnosis['threatLevel'] =
    weakestValue < 30 ? 'CRITICAL' : weakestValue < 50 ? 'CAUTION' : 'NOMINAL'

  const cascadingRisks: string[] = []
  if (resources.energy < 45) {
    cascadingRisks.push(
      language === 'ar'
        ? 'انخفاض الطاقة يهدد تشغيل مولّد الأكسجين ومعالج المياه والتدفئة معاً.'
        : 'Low Energy threatens Oxygen generation, Water recycling, and Habitat heating simultaneously.',
    )
  }
  if (resources.water < 45) {
    cascadingRisks.push(
      language === 'ar'
        ? 'نقص المياه سيؤثر مباشرة على ري الصوبة الزراعية وإنتاج الغذاء.'
        : 'Low Water will cascade into Greenhouse crop loss and reduced Food reserves.',
    )
  }
  if (resources.radiationProtection < 45) {
    cascadingRisks.push(
      language === 'ar'
        ? 'ضعف الدرع الإشعاعي يعرّض الطاقم لخطر الجسيمات الشمسية السريعة.'
        : 'Low Radiation Protection leaves the crew exposed to fast-arriving solar particles.',
    )
  }
  if (resources.temperature < 45) {
    cascadingRisks.push(
      language === 'ar'
        ? 'انخفاض التحكم الحراري يرفع استهلاك البطاريات أثناء ليل المريخ المتجمّد.'
        : 'Dropping Thermal stability forces heavy heater draw during freezing Martian nights.',
    )
  }

  const names = language === 'ar' ? RESOURCE_NAMES_AR : RESOURCE_NAMES_EN
  const recommendation =
    language === 'ar'
      ? weakestValue < 45
        ? `أولوية عاجلة: ثبّت نظام ${names[weakestKey]} (${weakestValue}%) أولاً، واستغل فائض ${names[strongestKey]} (${strongestValue}%) في التوازنات القادمة.`
        : `كل الأنظمة مستقرة (أدنى مورد هو ${names[weakestKey]} عند ${weakestValue}%). اختر حلولاً متوازنة تحافظ على الطاقة والمياه للمراحل التالية.`
      : weakestValue < 45
        ? `Priority Action: Stabilize ${names[weakestKey]} (${weakestValue}%) immediately, and avoid heavy drains on it while leveraging your ${names[strongestKey]} (${strongestValue}%) margin.`
        : `Systems look balanced (lowest bar: ${names[weakestKey]} at ${weakestValue}%). Favor balanced engineering choices that preserve Energy and Water margin for upcoming events.`

  const summary =
    language === 'ar'
      ? `تشخيص AstroBot AI لسياق "${missionContext}": صحة القاعدة ${avg}/100 (الحالة: ${threatLevel}). أضعف نظام حالياً هو ${names[weakestKey]} (${weakestValue}%). ${recommendation}`
      : `AstroBot AI Diagnosis for "${missionContext}": Colony Health ${avg}/100 (${threatLevel}). Lowest subsystem is ${names[weakestKey]} (${weakestValue}%). ${recommendation}`

  return {
    healthScore: avg,
    threatLevel,
    weakestKey,
    weakestValue,
    strongestKey,
    strongestValue,
    cascadingRisks,
    recommendation,
    summary,
  }
}

const ARABIC_STOP_WORDS = new Set([
  'في', 'من', 'علي', 'عن', 'الي', 'مع', 'او', 'هل', 'ما', 'ايه', 'ازاي', 'ليه', 'كيف',
  'متي', 'اين', 'فين', 'كم', 'كام', 'هو', 'هي', 'هم', 'هذا', 'هذه', 'التي', 'الذي',
  'ان', 'كل', 'بعد', 'قبل', 'تحت', 'فوق', 'بين', 'عند', 'بسبب', 'عشان', 'علشان',
  'بتاع', 'بتاعه', 'احكيلي', 'قولي', 'اشرحلي', 'ممكن', 'عايز', 'اعرف', 'يعني', 'ليه',
  'هو', 'ده', 'دي', 'اللي', 'فيه', 'عليها', 'منها', 'عنها', 'جوه', 'بره', 'كان', 'يكون',
  'ماذا', 'لماذا', 'تحدث', 'يحدث', 'يوجد', 'توجد', 'كم', 'اي',
])

const ENGLISH_STOP_WORDS = new Set([
  'about', 'and', 'are', 'can', 'does', 'for', 'from', 'have', 'hello', 'help', 'how',
  'please', 'should', 'start', 'that', 'the', 'their', 'there', 'these', 'they',
  'this', 'what', 'when', 'where', 'which', 'who', 'why', 'with', 'would', 'your', 'tell',
])

interface SearchHit {
  enDoc: KnowledgeDoc
  arDoc?: KnowledgeDocAr
  doc: KnowledgeDoc
  score: number
  titleOrKeywordHits: number
  matchedRatio: number
}

/**
 * Bilingual client-side BM25-style keyword + Arabic-stem search over ALL 92 NASA/CSA documents
 * (English KNOWLEDGE + 1-to-1 Arabic KNOWLEDGE_AR mirror).
 */
function searchClientKnowledge(
  query: string,
  language: BotLanguage = 'en',
  maxResults = 3,
): SearchHit[] {
  const rawTokens = normalizeForMatching(query).split(/\s+/).filter(Boolean)
  const queryTokens = rawTokens
    .map((t) => (hasArabic(t) ? stemArabicToken(t) : t))
    .filter((token) => {
      if (hasArabic(token)) {
        return token.length >= 2 && !ARABIC_STOP_WORDS.has(token)
      }
      // Keep 2-letter domain acronyms like pc, kp, co2, o2
      if (['pc', 'kp', 'o2', 'l2'].includes(token)) return true
      return token.length > 2 && !ENGLISH_STOP_WORDS.has(token)
    })

  if (queryTokens.length === 0) return []
  if (
    queryTokens.length === 1 &&
    ['life', 'mission', 'system', 'weather', 'مهمه', 'نظام', 'حياه', 'طقس'].includes(queryTokens[0])
  ) {
    return []
  }

  const scored: SearchHit[] = KNOWLEDGE.map((enDoc, idx) => {
    const arDoc = KNOWLEDGE_AR[idx]
    let score = 0
    let matchedTokens = 0
    let titleOrKeywordHits = 0

    const enTitleTokens = normalizeForMatching(enDoc.title).split(/\s+/)
    const enTextTokens = normalizeForMatching(enDoc.text).split(/\s+/)
    const arTitleStems = arDoc ? normalizeArabicStems(arDoc.title) : []
    const arTextStems = arDoc ? normalizeArabicStems(arDoc.text) : []

    // Exact phrase bonus on curated Arabic keywords (huge accuracy boost for natural Arabic queries!)
    if (arDoc) {
      for (const kw of arDoc.keywords) {
        if (containsKeyword(query, kw)) {
          const normKw = normalizeForMatching(kw)
          score += normKw.includes(' ') ? 10 : 6.5
          titleOrKeywordHits += 1
        }
      }
    }

    const genericSearchTokens = new Set([
      'space', 'nasa', 'mars', 'moon', 'earth', 'data', 'mission', 'weather',
      'فضاء', 'ناسا', 'مريخ', 'قمر', 'ارض', 'مسبار', 'مهمه', 'بيانات', 'كوكب',
    ])

    for (const token of queryTokens) {
      const enTitleMatches = enTitleTokens.filter((w) => w === token).length
      const enTextMatches = enTextTokens.filter((w) => w === token).length
      const arTitleMatches = arTitleStems.filter(
        (w) => w === token || (token.length >= 4 && w.includes(token)),
      ).length
      const arTextMatches = arTextStems.filter(
        (w) => w === token || (token.length >= 4 && w.includes(token)),
      ).length

      const totalTitle = enTitleMatches + arTitleMatches
      const totalText = enTextMatches + arTextMatches

      if (totalTitle > 0 && !genericSearchTokens.has(token)) titleOrKeywordHits += 1
      if (totalTitle + totalText > 0) matchedTokens += 1

      const weight = genericSearchTokens.has(token) ? 0.4 : 1
      score += Math.min(totalTitle, 2) * 3.8 * weight
      score += Math.min(totalText, 5) * 0.9 * weight
    }

    const coverage = matchedTokens / queryTokens.length
    const passesThreshold =
      titleOrKeywordHits > 0
        ? coverage >= 0.34 || score >= 6.5
        : queryTokens.length === 1
          ? score >= 1.8
          : matchedTokens >= 2 && coverage >= 0.75
    const localizedDoc: KnowledgeDoc =
      language === 'ar' && arDoc
        ? { title: arDoc.title, source: arDoc.source, url: arDoc.url, text: arDoc.text }
        : enDoc

    return {
      enDoc,
      arDoc,
      doc: localizedDoc,
      score: passesThreshold ? score : 0,
      titleOrKeywordHits,
      matchedRatio: coverage,
    }
  })
    .filter((item) => item.score > 0)
    .sort((a, b) => b.score - a.score)

  return scored.slice(0, maxResults)
}

interface TypoCandidate {
  score: number
  specificity: number
  suggestedQuestion: string
  kind: 'general' | 'doc' | 'game-help'
  generalEntry?: GeneralKnowledgeEntry
  docIndex?: number
}

const FUZZY_GENERIC_TOKENS = new Set([
  'space', 'nasa', 'mission', 'missions', 'system', 'systems', 'data', 'life', 'weather', 'earth',
  'mars', 'planet', 'moon', 'habitat', 'station', 'colony', 'surface', 'science', 'research',
  'explorer', 'control', 'living', 'working', 'growing', 'advanced', 'astronaut', 'astronauts',
  'فضاء', 'ناسا', 'مهمه', 'مهمات', 'نظام', 'انظمه', 'بيانات', 'حياه', 'طقس', 'ارض', 'مسبار',
  'مريخ', 'كوكب', 'قمر', 'قاعده', 'محطه', 'مستعمره', 'سطح', 'علوم', 'ابحاث',
])

function formatDocQuestion(enDoc: KnowledgeDoc, arDoc: KnowledgeDocAr | undefined, lang: BotLanguage): string {
  if (lang === 'ar' && arDoc) {
    return arDoc.title.endsWith('؟') ? arDoc.title : `أخبرني عن: ${arDoc.title}`
  }
  return enDoc.title.endsWith('?') ? enDoc.title : `Tell me about: ${enDoc.title}`
}

function bestPhraseFuzzySimilarity(queryTokens: string[], phrase: string): number {
  const phraseTokens = normalizeForMatching(phrase)
    .split(/\s+/)
    .filter(Boolean)
    .map((t) => (hasArabic(t) ? stemArabicToken(t) : t))
    .filter((t) => (hasArabic(t) ? t.length >= 2 && !ARABIC_STOP_WORDS.has(t) : t.length >= 3 && !ENGLISH_STOP_WORDS.has(t)))

  if (phraseTokens.length === 0) return 0

  let sum = 0
  let matched = 0
  for (const pt of phraseTokens) {
    let bestForPt = 0
    for (const qt of queryTokens) {
      const sim = fuzzyTokenSimilarity(qt, pt)
      if (sim > bestForPt) bestForPt = sim
    }
    if (bestForPt >= 0.72) {
      sum += bestForPt
      matched += 1
    }
  }

  if (matched === 0) return 0
  if (phraseTokens.length === 1) {
    // Single-word keyword must not be a generic word alone
    if (FUZZY_GENERIC_TOKENS.has(phraseTokens[0])) return 0
    return sum
  }
  // Multi-word phrase: require at least half of phrase tokens to match fuzzily
  const coverage = matched / phraseTokens.length
  if (coverage < 0.5) return 0
  return (sum / phraseTokens.length) * (coverage === 1 ? 1.08 : 0.92)
}

/**
 * Predicts what the user meant when their message has Arabic/English typos or spelling mistakes.
 * Never hallucinates on unrelated gibberish (returns empty array if no candidate passes threshold).
 */
function predictCorrectedIntents(query: string, language: BotLanguage): TypoCandidate[] {
  const rawTokens = normalizeForMatching(query).split(/\s+/).filter(Boolean)
  const queryTokens = rawTokens
    .map((t) => (hasArabic(t) ? stemArabicToken(t) : t))
    .filter((token) => {
      if (hasArabic(token)) return token.length >= 2 && !ARABIC_STOP_WORDS.has(token)
      return token.length >= 3 && !ENGLISH_STOP_WORDS.has(token)
    })

  if (queryTokens.length === 0) return []
  const specificQueryTokens = queryTokens.filter(
    (t) => !FUZZY_GENERIC_TOKENS.has(t) && !GENERAL_COVERAGE_IGNORE.has(t),
  )
  if (specificQueryTokens.length === 0) return []

  const countQueryTokenCoverage = (candidatePhrases: string[]): { covered: number; hasActualTypo: boolean } => {
    const candidateTokens = Array.from(
      new Set(
        candidatePhrases.flatMap((p) =>
          normalizeForMatching(p)
            .split(/\s+/)
            .filter(Boolean)
            .map((t) => (hasArabic(t) ? stemArabicToken(t) : t))
            .filter((t) => (hasArabic(t) ? t.length >= 2 && !ARABIC_STOP_WORDS.has(t) : t.length >= 3 && !ENGLISH_STOP_WORDS.has(t))),
        ),
      ),
    )

    let covered = 0
    let hasActualTypo = false
    for (const qt of specificQueryTokens) {
      let bestSim = 0
      for (const ct of candidateTokens) {
        const sim = fuzzyTokenSimilarity(qt, ct)
        if (sim > bestSim) bestSim = sim
      }
      if (bestSim >= 0.72) {
        covered += 1
        if (bestSim < 0.99) hasActualTypo = true
      }
    }
    return { covered, hasActualTypo }
  }

  const passesCoverageGuard = (cov: { covered: number; hasActualTypo: boolean }): boolean => {
    const queryCoverage = cov.covered / specificQueryTokens.length
    if (cov.hasActualTypo) {
      return cov.covered >= 1 && queryCoverage >= 0.32
    }
    return queryCoverage >= 0.75
  }

  const candidates: TypoCandidate[] = []

  // 1. Check Game Help typos (e.g., "ازي العب اللعبه", "حيف العب")
  const gameHelpPhrases = [
    'how to play', 'game controls', 'aster odyssey', 'aster base',
    'اللعبه', 'العب', 'ازاي العب', 'التحكم', 'شرح اللعبه', 'التحكم في اللعبه',
  ]
  let bestHelp = 0
  for (const p of gameHelpPhrases) {
    const s = bestPhraseFuzzySimilarity(queryTokens, p)
    if (s > bestHelp) bestHelp = s
  }
  const helpCov = countQueryTokenCoverage(gameHelpPhrases)
  if (bestHelp >= 0.74 && passesCoverageGuard(helpCov)) {
    candidates.push({
      score: bestHelp,
      specificity: 2,
      suggestedQuestion:
        language === 'ar'
          ? 'ازاي ألعب لعبة Aster Odyssey والمهمات؟'
          : 'How do I play Aster Odyssey and its missions?',
      kind: 'game-help',
    })
  }

  // 2. Check all GENERAL_SPACE_KNOWLEDGE entries
  for (const entry of GENERAL_SPACE_KNOWLEDGE) {
    const allKw = [...entry.keywords, ...(entry.arabicKeywords ?? [])]
    let bestSim = 0
    let matchedCount = 0
    for (const kw of allKw) {
      const sim = bestPhraseFuzzySimilarity(queryTokens, kw)
      if (sim >= 0.72) {
        matchedCount += 1
        if (sim > bestSim) bestSim = sim
      }
    }
    if (bestSim >= (language === 'ar' ? 0.65 : 0.74)) {
      const cov = countQueryTokenCoverage([entry.title, entry.arabicTitle ?? '', ...allKw])
      if (!passesCoverageGuard(cov)) {
        continue
      }
      const q = entry.suggestedQuestion
        ? entry.suggestedQuestion[language]
        : language === 'ar' && entry.arabicTitle
          ? `أخبرني عن: ${entry.arabicTitle}`
          : `Tell me about: ${entry.title}`
      candidates.push({
        score: Math.min(1.15, bestSim + Math.min(matchedCount - 1, 2) * 0.05),
        specificity: matchedCount,
        suggestedQuestion: q,
        kind: 'general',
        generalEntry: entry,
      })
    }
  }

  // 3. Check all 92 NASA/CSA documents (KNOWLEDGE + KNOWLEDGE_AR)
  KNOWLEDGE.forEach((enDoc, idx) => {
    const arDoc = KNOWLEDGE_AR[idx]
    const enTitleKeywords = normalizeForMatching(enDoc.title)
      .split(/\s+/)
      .filter((w) => w.length >= 6 && !ENGLISH_STOP_WORDS.has(w) && !FUZZY_GENERIC_TOKENS.has(w))
    const phrases = [
      enDoc.title,
      ...enTitleKeywords,
      ...(arDoc ? [arDoc.title, ...arDoc.keywords] : []),
    ]
    let bestSim = 0
    let hits = 0
    for (const p of phrases) {
      const sim = bestPhraseFuzzySimilarity(queryTokens, p)
      if (sim >= 0.74) {
        hits += 1
        if (sim > bestSim) bestSim = sim
      }
    }
    if (bestSim >= (language === 'ar' ? 0.66 : 0.75)) {
      const cov = countQueryTokenCoverage(phrases)
      if (!passesCoverageGuard(cov)) {
        return
      }
      candidates.push({
        score: Math.min(1.15, bestSim + Math.min(hits - 1, 2) * 0.04),
        specificity: hits + 1,
        suggestedQuestion: formatDocQuestion(enDoc, arDoc, language),
        kind: 'doc',
        docIndex: idx,
      })
    }
  })

  // Deduplicate by suggestedQuestion and sort best first
  candidates.sort((a, b) => b.score - a.score || b.specificity - a.specificity)
  const seen = new Set<string>()
  const unique: TypoCandidate[] = []
  for (const c of candidates) {
    if (!seen.has(c.suggestedQuestion)) {
      seen.add(c.suggestedQuestion)
      unique.push(c)
    }
    if (unique.length >= 3) break
  }
  return unique
}

function extractRelevantJargon(text: string, language: BotLanguage = 'en'): string[] {
  const found: string[] = []
  for (const item of BILINGUAL_GLOSSARY) {
    if (item.matchTerms.some((term) => containsKeyword(text, term))) {
      found.push(language === 'ar' ? item.ar : item.en)
    }
  }
  return found.slice(0, 3)
}

function asksForMoreDetails(text: string): boolean {
  const norm = normalizeForMatching(text)
  const wordCount = norm.split(/\s+/).filter(Boolean).length
  if (wordCount > 6) return false
  return [
    'tell me more',
    'explain more',
    'more details',
    'go deeper',
    'continue',
    'elaborate',
    'more info',
    'anything else',
    'what else',
    'اشرح اكتر',
    'اشرحلي اكتر',
    'تفاصيل اكتر',
    'كمل',
    'قولي اكتر',
    'معلومات اكتر',
    'وضح اكتر',
    'ايه تاني',
    'المزيد',
    'اكثر',
    'اكتر',
  ].some((kw) => containsKeyword(text, kw))
}

function getRecentBotTexts(history?: BotHistoryTurn[]): string[] {
  if (!history || history.length === 0) return []
  return history
    .filter((h) => h.sender === 'bot' && h.text.trim().length > 0)
    .slice(-5)
    .map((h) => normalizeForMatching(h.text))
}

function wasRecentlyAnswered(candidateAnswer: string, history?: BotHistoryTurn[]): boolean {
  const recentBots = getRecentBotTexts(history)
  if (recentBots.length === 0) return false
  const normCandidate = normalizeForMatching(candidateAnswer)
  if (normCandidate.length < 24) return false
  const probe = normCandidate.slice(0, Math.min(72, normCandidate.length))
  return recentBots.some((prev) => prev.includes(probe))
}

function extractRecentTopicContext(history?: BotHistoryTurn[]): string {
  if (!history || history.length === 0) return ''
  const recent = history.slice(-4)
  const lastCadet = [...recent].reverse().find((h) => h.sender === 'cadet' && !asksForMoreDetails(h.text))
  const lastBot = [...recent].reverse().find((h) => h.sender === 'bot')
  return `${lastCadet?.text ?? ''} ${(lastBot?.text ?? '').slice(0, 180)}`.trim()
}

function synthesizeKbAnswer(
  hits: SearchHit[],
  query: string,
  language: BotLanguage,
  history?: BotHistoryTurn[],
): string {
  const top = hits[0]
  const recentBots = getRecentBotTexts(history)
  const rawTokens = normalizeForMatching(query).split(/\s+/).filter(Boolean)
  const queryStems = rawTokens
    .map((t) => (hasArabic(t) ? stemArabicToken(t) : t))
    .filter((t) => (hasArabic(t) ? t.length >= 2 && !ARABIC_STOP_WORDS.has(t) : t.length >= 3 && !ENGLISH_STOP_WORDS.has(t)))

  const wantsNumber = /(?:كم|كام|متي|متى|عدد|مسافه|حراره|سرعه|how many|how much|how far|how long|when|distance|temperature|speed)/i.test(query)
  const wantsReason = /(?:ليه|لماذا|سبب|why|reason|cause)/i.test(query)
  const wantsMethod = /(?:ازاي|كيف|طريقه|how|work|process)/i.test(query)

  const rankSentences = (docText: string, maxPick: number) => {
    const sentences = docText
      .split(/(?<=[.!?؟])\s+/)
      .map((s) => s.trim())
      .filter((s) => s.length > 18)
    if (sentences.length <= maxPick) return sentences

    const scored = sentences.map((sentence, idx) => {
      const normSent = normalizeForMatching(sentence)
      const sentStems = normSent.split(/\s+/).map((t) => (hasArabic(t) ? stemArabicToken(t) : t))
      let score = idx === 0 ? 1.2 : 0.4
      for (const qt of queryStems) {
        if (sentStems.some((st) => st === qt || (qt.length >= 4 && st.includes(qt)))) {
          score += 3.2
        } else if (sentStems.some((st) => fuzzyTokenSimilarity(qt, st) >= 0.78)) {
          score += 1.6
        }
      }
      if (wantsNumber && /\d/.test(sentence)) score += 2.2
      if (wantsReason && /(?:لأن|بسبب|نتيجة|because|since|causes|due to)/i.test(sentence)) score += 2.0
      if (wantsMethod && /(?:يستخدم|تستخدم|يعمل|عن طريق|خلال|uses|works|through|by\s)/i.test(sentence)) score += 1.6

      // Penalize sentences already shown to the cadet in recent conversation turns
      const probe = normSent.slice(0, Math.min(55, normSent.length))
      if (probe.length > 16 && recentBots.some((prev) => prev.includes(probe))) {
        score -= 6
      }
      return { sentence, idx, score }
    })

    const picked = scored
      .sort((a, b) => b.score - a.score)
      .slice(0, maxPick)
      .sort((a, b) => a.idx - b.idx)
      .map((x) => x.sentence)

    return picked
  }

  const primarySentences = rankSentences(top.doc.text, 3)
  let combined = primarySentences.join(' ')

  // If a second distinct KB document adds strong complementary evidence, weave in its sharpest sentence
  if (hits.length > 1 && hits[1].score >= Math.max(5.5, top.score * 0.65) && hits[1].doc.title !== top.doc.title) {
    const extraSentences = rankSentences(hits[1].doc.text, 1)
    if (extraSentences[0] && combined.length + extraSentences[0].length < 560) {
      combined = `${combined} ${extraSentences[0]}`
    }
  }

  return language === 'ar'
    ? `${combined} (المصدر: ${top.doc.source}).`
    : `${combined} Source: ${top.doc.source}.`
}

function buildDynamicKbFollowUps(
  hits: SearchHit[],
  language: BotLanguage,
  history?: BotHistoryTurn[],
): string[] {
  const recentBots = getRecentBotTexts(history)
  const suggestions: string[] = []

  for (const hit of hits.slice(1)) {
    const q = formatDocQuestion(hit.enDoc, hit.arDoc, language)
    if (!suggestions.includes(q)) suggestions.push(q)
  }

  // Fill remaining slots with fresh unseen related KB documents near the top hit's topic
  const topIndex = hits[0] ? KNOWLEDGE.findIndex((d) => d.title === hits[0].enDoc.title) : 0
  for (let offset = 1; offset <= 12 && suggestions.length < 3; offset += 1) {
    const idx = (Math.max(0, topIndex) + offset * 7) % KNOWLEDGE.length
    const enDoc = KNOWLEDGE[idx]
    const arDoc = KNOWLEDGE_AR[idx]
    const q = formatDocQuestion(enDoc, arDoc, language)
    const normTitle = normalizeForMatching(language === 'ar' && arDoc ? arDoc.title : enDoc.title)
    if (!suggestions.includes(q) && !recentBots.some((prev) => prev.includes(normTitle.slice(0, 24)))) {
      suggestions.push(q)
    }
  }

  return suggestions.slice(0, 3)
}

/**
 * Relaxed semantic & bigram search across all 92 NASA/CSA documents when exact search missed,
 * strictly guarding against unrelated nonsense or pure stopwords.
 */
function searchSoftSemanticKnowledge(
  query: string,
  language: BotLanguage,
  history?: BotHistoryTurn[],
): SearchHit[] {
  const rawTokens = normalizeForMatching(query).split(/\s+/).filter(Boolean)
  const queryTokens = rawTokens
    .map((t) => (hasArabic(t) ? stemArabicToken(t) : t))
    .filter((t) => {
      if (hasArabic(t)) return t.length >= 3 && !ARABIC_STOP_WORDS.has(t) && !FUZZY_GENERIC_TOKENS.has(t)
      return t.length >= 4 && !ENGLISH_STOP_WORDS.has(t) && !FUZZY_GENERIC_TOKENS.has(t)
    })

  if (queryTokens.length === 0) return []
  const recentBots = getRecentBotTexts(history)

  const scored: SearchHit[] = KNOWLEDGE.map((enDoc, idx) => {
    const arDoc = KNOWLEDGE_AR[idx]
    const localizedDoc: KnowledgeDoc =
      language === 'ar' && arDoc
        ? { title: arDoc.title, source: arDoc.source, url: arDoc.url, text: arDoc.text }
        : enDoc

    const candidateTokens = Array.from(
      new Set([
        ...normalizeForMatching(enDoc.title).split(/\s+/),
        ...normalizeForMatching(enDoc.text).split(/\s+/),
        ...(arDoc ? normalizeArabicStems(arDoc.title) : []),
        ...(arDoc ? arDoc.keywords.flatMap((k) => normalizeArabicStems(k)) : []),
        ...(arDoc ? normalizeArabicStems(arDoc.text) : []),
      ]),
    ).filter((w) => w.length >= 3)

    let score = 0
    let matched = 0
    let strongHits = 0
    for (const qt of queryTokens) {
      let bestSim = 0
      for (const ct of candidateTokens) {
        if (ct === qt) {
          bestSim = 1
          break
        }
        if (qt.length >= 4 && ct.includes(qt)) {
          bestSim = Math.max(bestSim, 0.9)
        } else {
          const sim = fuzzyTokenSimilarity(qt, ct)
          if (sim > bestSim) bestSim = sim
        }
      }
      if (bestSim >= 0.8) {
        matched += 1
        score += bestSim * 4.5
        if (bestSim >= 0.88) strongHits += 1
      }
    }

    const coverage = matched / queryTokens.length
    const passes =
      queryTokens.length === 1
        ? strongHits >= 1 && score >= 4.0
        : matched >= 2 && coverage >= 0.5 && strongHits >= 1

    // Mild diversity penalty if this document was just served in the previous turn
    const normTitle = normalizeForMatching(localizedDoc.title)
    const repeatPenalty = recentBots.some((prev) => prev.includes(normTitle.slice(0, 22))) ? 2.5 : 0

    return {
      enDoc,
      arDoc,
      doc: localizedDoc,
      score: passes ? Math.max(0, score - repeatPenalty) : 0,
      titleOrKeywordHits: strongHits,
      matchedRatio: coverage,
    }
  })
    .filter((h) => h.score > 0)
    .sort((a, b) => b.score - a.score)

  return scored.slice(0, 3)
}

function pickDynamicUnseenKbSuggestions(
  query: string,
  missionContext: string,
  language: BotLanguage,
  history?: BotHistoryTurn[],
  count = 4,
): string[] {
  const recentBots = getRecentBotTexts(history)
  const seedStr = `${query}|${missionContext}|${history?.length ?? 0}`
  let hash = 0
  for (let i = 0; i < seedStr.length; i += 1) {
    hash = (hash * 31 + seedStr.charCodeAt(i)) >>> 0
  }

  const picked: string[] = []
  const total = KNOWLEDGE.length
  const step = 13 // coprime with 92 so every rotation covers distinct NASA domains

  for (let attempt = 0; attempt < total && picked.length < count; attempt += 1) {
    const idx = (hash + attempt * step) % total
    const enDoc = KNOWLEDGE[idx]
    const arDoc = KNOWLEDGE_AR[idx]
    const questionStr = formatDocQuestion(enDoc, arDoc, language)
    const normTitle = normalizeForMatching(language === 'ar' && arDoc ? arDoc.title : enDoc.title)
    const alreadyShown = recentBots.some(
      (prev) => prev.includes(normTitle.slice(0, Math.min(24, normTitle.length))),
    )
    if (!alreadyShown && !picked.includes(questionStr)) {
      picked.push(questionStr)
    }
  }

  return picked
}

async function queryConnectedAiBackend(
  question: string,
  missionContext: string,
  detectedLang: BotLanguage,
  options?: AskAstroBotOptions,
): Promise<BotResponse | null> {
  try {
    const controller = new AbortController()
    const timeoutId = setTimeout(() => controller.abort(), 7000)

    const res = await fetch('/api/v1/ask-astro-bot', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        question,
        current_mission_context: missionContext,
        language: detectedLang,
        live_resources: options?.liveResources ?? undefined,
        spacecraft_summary: options?.spacecraftSummary ?? undefined,
        history: options?.history?.slice(-6) ?? undefined,
      }),
      signal: controller.signal,
    })

    clearTimeout(timeoutId)

    if (!res.ok) return null
    const data = await res.json()
    const sources = Array.isArray(data.sources)
      ? data.sources.filter(
          (source: BotSource) =>
            source && typeof source.title === 'string' && /^https:\/\//.test(source.url),
        )
      : []
    if (typeof data.answer !== 'string' || data.answer.trim().length === 0 || sources.length === 0) {
      return null
    }
    const detectedBadge = detectBadgeForQuery(`${question} ${data.answer || ''}`)
    return {
      answer: data.answer,
      sources,
      jargon: Array.isArray(data.jargon) ? data.jargon : [],
      followUps: Array.isArray(data.followUps) ? data.followUps.slice(0, 3) : undefined,
      confidence: 'high',
      language: detectedLang,
      backend: 'connected-service',
      unlockedBadgeId: detectedBadge,
    }
  } catch {
    return null
  }
}

function isPersonOrEntityLookup(text: string): boolean {
  return /(?:^|\s)(?:من\s+هو|من\s+هي|مين\s+هو|مين\s+هي|مين\s+اول|من\s+اول|who\s+is|who\s+was|who\s+invented|who\s+discovered)(?:\s|$)/i.test(
    normalizeForMatching(text),
  )
}

const GENERAL_COVERAGE_IGNORE = new Set([
  // Broad domain nouns and generic verbs that shouldn't force a mismatch when the entry IS about the topic
  'space', 'mars', 'moon', 'earth', 'planet', 'planets', 'star', 'stars', 'sun', 'solar',
  'astronaut', 'astronauts', 'mission', 'missions', 'nasa', 'system', 'systems', 'work',
  'works', 'make', 'makes', 'made', 'grow', 'protect', 'protects', 'difference', 'between',
  'فضاء', 'مريخ', 'قمر', 'ارض', 'كوكب', 'كواكب', 'نجم', 'نجوم', 'شمس', 'شمسي', 'شمسيه',
  'رائد', 'رواد', 'مهمه', 'مهمات', 'ناسا', 'نظام', 'انظمه', 'يعمل', 'تعمل', 'صنع', 'نصنع',
  'تصنع', 'اصنع', 'تحمي', 'بتحمي', 'يحمي', 'فرق', 'مختلف', 'مختلفه', 'حوالين', 'حول', 'عن',
  'ازاي', 'ليه', 'ايه', 'كيف', 'لماذا', 'ما', 'من', 'مين',
])

function textCoversSpecificQuery(corpusText: string, question: string): boolean {
  const rawTokens = normalizeForMatching(question).split(/\s+/).filter(Boolean)
  const specificTokens = rawTokens
    .map((t) => (hasArabic(t) ? stemArabicToken(t) : t))
    .filter((t) => {
      if (hasArabic(t)) {
        return t.length >= 2 && !ARABIC_STOP_WORDS.has(t) && !GENERAL_COVERAGE_IGNORE.has(t)
      }
      return t.length >= 3 && !ENGLISH_STOP_WORDS.has(t) && !GENERAL_COVERAGE_IGNORE.has(t)
    })

  if (specificTokens.length === 0) return !isPersonOrEntityLookup(question)

  const corpusEn = normalizeForMatching(corpusText)
  const corpusArStems = normalizeArabicStems(corpusText)

  let covered = 0
  for (const qt of specificTokens) {
    if (hasArabic(qt)) {
      if (
        corpusArStems.some(
          (st) => st === qt || (qt.length >= 3 && (st.includes(qt) || qt.includes(st))),
        )
      ) {
        covered += 1
      }
    } else if (corpusEn.includes(qt)) {
      covered += 1
    } else if (qt.length >= 5) {
      const enStem = qt.replace(/(?:ing|ers|er|ed|es|s)$/, '')
      if (enStem.length >= 4 && corpusEn.includes(enStem)) {
        covered += 1
      }
    }
  }

  const ratio = covered / specificTokens.length
  if (isPersonOrEntityLookup(question)) {
    return ratio >= 0.75
  }
  return ratio >= 0.5
}

function generalEntryCoversSpecificQuery(
  entry: GeneralKnowledgeEntry,
  question: string,
): boolean {
  const entryCorpus = [
    entry.title,
    entry.arabicTitle ?? '',
    entry.answer,
    entry.arabicAnswer ?? '',
    ...entry.keywords,
    ...(entry.arabicKeywords ?? []),
  ].join(' ')
  return textCoversSpecificQuery(entryCorpus, question)
}

/**
 * Ask AstroBot AI 2.0 with seamless hybrid intelligence:
 * 1. Instant bilingual NASA/CSA 92-document KB with sentence-level synthesis, conversation memory & anti-repetition.
 * 2. Smart typo prediction ("Did you mean...?") for misspelled Arabic & English space queries.
 * 3. Live Open-Knowledge Escalation via /api/v1/ask-astro-bot (Gemini cascade: gemini-3.5-flash-lite → gemini-3-flash-preview → gemini-2.5-flash, plus Zero-Key Bilingual Wikipedia + NASA Library)
 *    for ANY question outside the local KB — never repeating canned fallbacks!
 * 4. Offline relaxed semantic KB synthesis + dynamic non-repeating KB topic navigator.
 */
export async function askAstroBot(
  question: string,
  missionContext: string = 'Mars Base Aster Alpha',
  options?: AskAstroBotOptions,
): Promise<BotResponse> {
  const detectedLang: BotLanguage = options?.language ?? (hasArabic(question) ? 'ar' : 'en')

  // 1. Conversational greetings, gratitude, non-repeating space facts, and game-guide intents
  if (asksForGreetingOrIdentity(question)) {
    const dynamicFollowUps = pickDynamicUnseenKbSuggestions(question, missionContext, detectedLang, options?.history, 3)
    return {
      answer:
        detectedLang === 'ar'
          ? 'أهلاً بك يا بطل في Aster Odyssey! أنا AstroBot AI 2.0 — مساعدك الذكي للفضاء والعلوم. اسألني أي سؤال بالعربي أو الإنجليزي عن المريخ، الفضاء، الفيزياء، الصواريخ، أو حتى أي موضوع علمي عام، وكمان أقدر أشخّص موارد قاعدتك لايف وأراجع مركبتك في Xploration!'
          : 'Welcome aboard Aster Odyssey! I am AstroBot AI 2.0 — your bilingual NASA-grounded space & science copilot. Ask me anything about Mars, life support, rockets, black holes, or open science questions, run a Live Base Diagnosis, or audit your Xploration spacecraft!',
      sources: [
        {
          title: detectedLang === 'ar' ? 'برنامج ناسا لاستكشاف المريخ' : 'NASA Mars Exploration Program',
          dataset: detectedLang === 'ar' ? 'علوم ناسا' : 'NASA Science',
          url: 'https://science.nasa.gov/mars/',
        },
      ],
      jargon: [],
      followUps:
        dynamicFollowUps.length >= 2
          ? dynamicFollowUps
          : detectedLang === 'ar'
            ? ['احكيلي عن المريخ وحرارته وجاذبيته', 'كيف نصنع الأكسجين على المريخ؟', 'ازاي ألعب اللعبة والمهمات؟']
            : ['Tell me about Mars temperature & gravity', 'How does NASA make oxygen on Mars?', 'How do I play Aster Odyssey?'],
      confidence: 'high',
      language: detectedLang,
      backend: 'client-kb',
    }
  }

  if (asksForGratitudeOrFarewell(question)) {
    const nextTopics = pickDynamicUnseenKbSuggestions(question, missionContext, detectedLang, options?.history, 3)
    return {
      answer:
        detectedLang === 'ar'
          ? 'العفو يا قائد! سعيد جداً بمساعدتك في رحلة Aster Odyssey. أنا موجود دايماً لو حبيت تسأل عن أي موضوع علمي أو فضائي جديد، تشخّص موارد القاعدة، أو تكمّل تحدي الفضاء!'
          : 'You are very welcome, Commander! Happy to help anytime on your Aster Odyssey journey — ask any new space or science question, run a live base diagnosis, or try the AI Space Quiz whenever you are ready!',
      sources: [
        {
          title: detectedLang === 'ar' ? 'برنامج ناسا لاستكشاف الفضاء' : 'NASA Space Exploration',
          dataset: detectedLang === 'ar' ? 'علوم ناسا' : 'NASA Science',
          url: 'https://science.nasa.gov/',
        },
      ],
      jargon: [],
      followUps: nextTopics,
      confidence: 'high',
      language: detectedLang,
      backend: 'client-kb',
    }
  }

  if (asksForRandomSpaceFact(question)) {
    const factsPool =
      detectedLang === 'ar'
        ? [
            'معلومة فضائية مذهلة: يوم واحد على كوكب الزهرة أطول من سنته الكاملة! كما أن بركان «أوليمبوس مونس» على المريخ يرتفع نحو 21.9 كم — أي قرابة 3 أضعاف جبل إيفرست!',
            'معلومة فضائية مذهلة: الصوت لا ينتقل في فراغ الفضاء، لكن ميكروفون روفر Perseverance التقط أصوات الرياح المريخية الحقيقية (وهي نفسها التي تسمعها في Aster Odyssey)! كما يزيد طول رواد الفضاء بنحو 5 سم مؤقتاً في انعدام الجاذبية.',
            'معلومة فضائية مذهلة: على محطة الفضاء الدولية يشاهد رواد الفضاء 16 شروقاً وغروباً للشمس كل يوم واحد لأنهم يدورون حول الأرض بسرعة 28,000 كم/ساعة!',
            'معلومة فضائية مذهلة: ملعقة شاي واحدة فقط من مادة نجم نيوتروني تزن على الأرض أكثر من مليار طن — أي أكثر من وزن جبل إيفرست بالكامل!',
            'معلومة فضائية مذهلة: آثار أقدام رواد فضاء أبولو على سطح القمر ستبقى محفوظة لملايين السنين لأن القمر بلا رياح ولا أمطار ولا غلاف جوي يمحوها!',
            'معلومة فضائية مذهلة: كوكب المريخ يحتوي على أكبر أخدود في المجموعة الشمسية وهو «فاليس مارينيريس» بطول يتجاوز 4,000 كم — أي يعرض قارة كاملة!',
          ]
        : [
            'Fun NASA Space Fact: A single day on Venus is longer than its entire year, and Mars’s Olympus Mons volcano rises 21.9 km—nearly 3x taller than Mount Everest!',
            'Fun NASA Space Fact: While space itself is silent, NASA’s Perseverance rover recorded real Martian wind audio—and astronauts temporarily grow ~5 cm taller in microgravity as their spines decompress!',
            'Fun NASA Space Fact: Astronauts aboard the International Space Station witness 16 sunrises and sunsets every 24 hours while orbiting Earth at 28,000 km/h!',
            'Fun NASA Space Fact: One teaspoon of neutron-star matter would weigh over a billion tons on Earth—heavier than Mount Everest!',
            'Fun NASA Space Fact: Apollo astronaut footprints on the Moon can survive for millions of years because the Moon has no wind, rain, or atmosphere to erode them!',
          ]
    const recentBots = getRecentBotTexts(options?.history)
    const unseenFact =
      factsPool.find((f) => !recentBots.some((prev) => prev.includes(normalizeForMatching(f).slice(0, 42)))) ??
      factsPool[(question.length + (options?.history?.length ?? 0)) % factsPool.length]

    return {
      answer: unseenFact,
      sources: [
        {
          title: detectedLang === 'ar' ? 'حقائق ناسا المذهلة عن المجموعة الشمسية' : 'NASA Solar System Exploration Facts',
          dataset: detectedLang === 'ar' ? 'علوم ناسا' : 'NASA Science',
          url: 'https://science.nasa.gov/solar-system/',
        },
      ],
      jargon: [
        detectedLang === 'ar'
          ? 'SOL (اليوم المريخي): يوم واحد على المريخ ومدته 24 ساعة و39 دقيقة.'
          : 'SOL: One Martian day — 24 hours and 39 minutes.',
      ],
      followUps: pickDynamicUnseenKbSuggestions(unseenFact, missionContext, detectedLang, options?.history, 3),
      confidence: 'high',
      language: detectedLang,
      backend: 'client-kb',
      unlockedBadgeId: 'planetary-scout',
    }
  }

  if (asksForGameHelp(question)) {
    return {
      answer:
        detectedLang === 'ar'
          ? 'في لعبة Aster Odyssey (قاعدة Aster Base) عندك 12 مهمة متدرجة من Beginner لحد Capstone + مهمة Xploration: Mission Control الحصرية! داخل المهمات تحرك بـ WASD أو الأسهم (أو أزرار اللمس)، اقترب من النظام المضيء باللون الأصفر واضغط E لاتخاذ قرار هندسي يوازن الـ 6 موارد. ولازم تحقق سكور 700+ من 1000 بدون ما أي مورد يوصل للصفر علشان تفتح المهمة اللي بعدها!'
          : 'In Aster Odyssey (Aster Base), play through 12 progressive NASA-grounded missions (Act I–IV) plus the exclusive 3D Xploration: Mission Control simulator! Move with WASD or Arrow keys, walk near the glowing highlighted system, and press E to make engineering trade-offs across all 6 survival resources. Score 700+ out of 1000 with zero exhausted systems to unlock the next mission!',
      sources: [
        {
          title: detectedLang === 'ar' ? 'دليل هندسة الأنظمة الفضائية من ناسا' : 'NASA Systems Engineering Handbook',
          dataset: detectedLang === 'ar' ? 'تصميم مهمات ناسا' : 'NASA Mission Design',
          url: 'https://www.nasa.gov/reference/systems-engineering-handbook/',
        },
      ],
      jargon: [
        detectedLang === 'ar'
          ? 'المقايضة الهندسية (Trade-Off): موازنة المكاسب في نظام (مثل الأكسجين أو الغذاء) مقابل التكلفة في الطاقة أو المياه.'
          : 'TRADE-OFF: Balancing gains in one subsystem (like Oxygen or Food) against costs in Energy or Water.',
      ],
      followUps:
        detectedLang === 'ar'
          ? ['شخص موارد القاعدة الآن', 'كيف أصمم مركبة ناجحة في Xploration؟']
          : ['Diagnose base status', 'How do I design a Mars mission in Xploration?'],
      confidence: 'high',
      language: detectedLang,
      backend: 'client-kb',
    }
  }

  // 1.75 Follow-up continuation intent ("Tell me more" / "اشرحلي اكتر") using conversation history!
  if (asksForMoreDetails(question) && options?.history && options.history.length > 0) {
    const topicContext = extractRecentTopicContext(options.history)
    if (topicContext) {
      const deeperHits = searchClientKnowledge(topicContext, detectedLang, 5)
      const recentBots = getRecentBotTexts(options.history)
      const freshHit =
        deeperHits.find(
          (h) => !recentBots.some((prev) => prev.includes(normalizeForMatching(h.doc.text).slice(0, 48))),
        ) ?? deeperHits[0]

      if (freshHit) {
        const orderedHits = [freshHit, ...deeperHits.filter((h) => h.doc.title !== freshHit.doc.title)]
        const deepAnswer = synthesizeKbAnswer(orderedHits, topicContext, detectedLang, options.history)
        if (!wasRecentlyAnswered(deepAnswer, options.history)) {
          return {
            answer: deepAnswer,
            sources: orderedHits.slice(0, 3).map((r) => ({
              title: r.doc.title,
              dataset: r.doc.source,
              url: r.doc.url,
            })),
            jargon: extractRelevantJargon(`${topicContext} ${freshHit.enDoc.text} ${freshHit.doc.text}`, detectedLang),
            followUps: buildDynamicKbFollowUps(orderedHits, detectedLang, options.history),
            confidence: 'high',
            language: detectedLang,
            backend: 'client-kb',
            unlockedBadgeId: detectBadgeForQuery(`${topicContext} ${freshHit.enDoc.text}`),
          }
        }
      }

      // If local KB has no unseen deeper doc, escalate follow-up to live connected AI / open-knowledge engine
      const liveFollowUp = await queryConnectedAiBackend(
        `${topicContext} — ${question}`,
        missionContext,
        detectedLang,
        options,
      )
      if (liveFollowUp) return liveFollowUp
    }
  }

  // 2. Live Telemetry / Spacecraft Diagnosis Intent (when real gameplay/Xploration telemetry is attached)
  if (asksForBaseDiagnosis(question) && (options?.liveResources || options?.spacecraftSummary)) {
    if (options?.spacecraftSummary) {
      return {
        answer:
          detectedLang === 'ar'
            ? `تحليل مهندس AstroBot AI لمركبتك في Xploration:\n${options.spacecraftSummary}`
            : `AstroBot AI Spacecraft Engineering Review:\n${options.spacecraftSummary}`,
        sources: [
          {
            title: detectedLang === 'ar' ? 'دليل هندسة الأنظمة الفضائية من ناسا' : 'NASA Systems Engineering Handbook',
            dataset: detectedLang === 'ar' ? 'مرجع هندسة ناسا' : 'NASA Engineering Reference',
            url: 'https://www.nasa.gov/reference/systems-engineering-handbook/',
          },
        ],
        jargon:
          detectedLang === 'ar'
            ? [
                'هامش الأمان (Margin): احتياطي إضافي في الكتلة أو الطاقة أو الميزانية يمنع فشل المهمة عند المفاجآت.',
                'شبكة DSN: أطباق شبكة الفضاء العميق المطلوبة للتواصل مع مهمات القمر والمريخ.',
              ]
            : [
                'MARGIN: Extra mass, power, or budget buffer that prevents mission failure under surprises.',
                'DSN: Deep Space Network antennas required for Moon and Mars missions.',
              ],
        followUps:
          detectedLang === 'ar'
            ? ['كيف أتفادى عجز الطاقة على المريخ؟', 'متى أحتاج درع الهبوط Mars EDL؟']
            : ['How do I fix a Mars solar power deficit?', 'When do I need the Mars EDL kit?'],
        confidence: 'high',
        language: detectedLang,
        backend: 'client-kb',
        unlockedBadgeId: 'rocket-engineer',
      }
    }

    if (options?.liveResources) {
      const diag = analyzeMissionTelemetry(options.liveResources, missionContext, detectedLang)
      const riskText =
        diag.cascadingRisks.length > 0
          ? (detectedLang === 'ar' ? ' تنبيهات متسلسلة: ' : ' Cascading risks: ') +
            diag.cascadingRisks.join(' ')
          : ''
      return {
        answer: `${diag.summary}${riskText}`,
        sources: [
          {
            title:
              detectedLang === 'ar'
                ? 'ناسا — أنظمة دعم الحياة المغلقة (ECLSS)'
                : 'NASA Closed-Loop Habitat Life Support (ECLSS)',
            dataset: detectedLang === 'ar' ? 'هندسة أنظمة ناسا' : 'NASA Systems Engineering',
            url: 'https://www.nasa.gov/reference/environmental-control-and-life-support-systems-eclss/',
          },
        ],
        jargon: extractRelevantJargon(`${missionContext} eclss moxie`, detectedLang),
        followUps:
          detectedLang === 'ar'
            ? ['كيف أحافظ على الطاقة والأكسجين معاً؟', 'كيف تعمل ملاجئ الإشعاع على المريخ؟']
            : ['How do Oxygen and Energy connect in ECLSS?', 'How do Mars shelters block radiation?'],
        confidence: 'high',
        language: detectedLang,
        backend: 'client-kb',
        unlockedBadgeId: 'life-support',
      }
    }
  }

  // 3. Client-side 92-doc NASA/CSA knowledge & bilingual NLU engine.
  const wantsLiveCurrent = asksForLiveCurrent(question)
  // Score every general knowledge topic by specificity (specific multi-word/domain keywords beat generic "mars"/"المريخ")
  const genericTerms = new Set(['mars', 'planet', 'space', 'مريخ', 'المريخ', 'كوكب', 'الفضاء'])
  let generalMatch: GeneralKnowledgeEntry | undefined
  let bestGeneralScore = 0
  for (const item of GENERAL_SPACE_KNOWLEDGE) {
    const allKw = [...item.keywords, ...(item.arabicKeywords ?? [])]
    let score = 0
    for (const kw of allKw) {
      if (containsKeyword(question, kw)) {
        const norm = normalizeForMatching(kw)
        score += genericTerms.has(norm) ? 1 : norm.includes(' ') ? 4 : 3
      }
    }
    if (score > bestGeneralScore) {
      bestGeneralScore = score
      generalMatch = item
    }
  }

  const searchResults = searchClientKnowledge(question, detectedLang, 4)
  const snapshotMatch = searchResults.find(
    (result) =>
      /saved snapshot/i.test(result.enDoc.title) ||
      /saved historical snapshot|does not describe current conditions/i.test(result.enDoc.text),
  )

  const pickAnswer = (entry: GeneralKnowledgeEntry) =>
    detectedLang === 'ar' && entry.arabicAnswer ? entry.arabicAnswer : entry.answer

  const pickTitle = (entry: GeneralKnowledgeEntry) =>
    detectedLang === 'ar' && entry.arabicTitle ? entry.arabicTitle : entry.title

  const pickSource = (entry: GeneralKnowledgeEntry) =>
    detectedLang === 'ar' && entry.arabicSource ? entry.arabicSource : entry.source

  const pickJargon = (entry: GeneralKnowledgeEntry) =>
    detectedLang === 'ar' && entry.arabicJargon ? entry.arabicJargon : entry.jargon

  const pickFollowUps = (entry: GeneralKnowledgeEntry) =>
    entry.followUps ? entry.followUps[detectedLang] : undefined

  const formatDocAnswer = (hits: SearchHit[]) =>
    synthesizeKbAnswer(hits, question, detectedLang, options?.history)

  if (wantsLiveCurrent && snapshotMatch) {
    const disclaimer = detectedLang === 'ar' ? LIVE_DATA_UNAVAILABLE_AR : LIVE_DATA_UNAVAILABLE
    return {
      answer: `${disclaimer} ${formatDocAnswer([snapshotMatch])}`,
      sources: [
        {
          title: snapshotMatch.doc.title,
          dataset: snapshotMatch.doc.source,
          url: snapshotMatch.doc.url,
        },
      ],
      jargon: extractRelevantJargon(`${question} ${snapshotMatch.enDoc.text} ${snapshotMatch.doc.text}`, detectedLang),
      followUps: buildDynamicKbFollowUps([snapshotMatch, ...searchResults.filter((r) => r !== snapshotMatch)], detectedLang, options?.history),
      confidence: 'high',
      language: detectedLang,
      backend: 'client-kb',
      unlockedBadgeId: detectBadgeForQuery(`${question} ${snapshotMatch.enDoc.text}`),
    }
  }

  if (wantsLiveCurrent && generalMatch) {
    const disclaimer = detectedLang === 'ar' ? LIVE_DATA_UNAVAILABLE_AR : LIVE_DATA_UNAVAILABLE
    return {
      answer: `${disclaimer} ${pickAnswer(generalMatch)}`,
      sources: [
        {
          title: pickTitle(generalMatch),
          dataset: pickSource(generalMatch),
          url: generalMatch.url,
        },
      ],
      jargon: pickJargon(generalMatch),
      followUps: pickFollowUps(generalMatch),
      confidence: 'high',
      language: detectedLang,
      backend: 'client-kb',
      unlockedBadgeId: generalMatch.badgeId,
    }
  }

  if (wantsLiveCurrent) {
    return {
      answer: detectedLang === 'ar' ? LIVE_DATA_UNAVAILABLE_AR : LIVE_DATA_UNAVAILABLE,
      sources: [],
      jargon: extractRelevantJargon(question, detectedLang),
      confidence: 'low',
      language: detectedLang,
      backend: 'client-kb',
    }
  }

  // Prefer a razor-sharp deep NASA/CSA 92-document match over a generic summary whenever
  // the deep KB hit matches specific title/curated terms strongly, OR when the generic answer was ALREADY sent!
  const topSearch = searchResults[0]
  const generalAlreadyRepeated = Boolean(generalMatch && wasRecentlyAnswered(pickAnswer(generalMatch), options?.history))
  const preferDeepKb =
    Boolean(topSearch) &&
    (!generalMatch ||
      generalAlreadyRepeated ||
      (topSearch.titleOrKeywordHits >= 1 &&
        topSearch.score >= 8 &&
        (bestGeneralScore <= 3 || topSearch.score >= bestGeneralScore * 2.4)))

  // If generalMatch only matched a single generic word (like "mars"/"المريخ") OR failed to cover
  // specific entity/topic words in the user's question (e.g. "من هو أول رائد فضاء عربي؟" or "ما هو كوكب كيبلر؟"),
  // do NOT hijack with a canned generic summary — let deep KB / live Open-Knowledge answer it properly!
  const queryWordCount = normalizeForMatching(question).split(/\s+/).filter(Boolean).length
  const generalCoversQuery = generalMatch ? generalEntryCoversSpecificQuery(generalMatch, question) : false
  const weakGenericOnlyMatch =
    Boolean(generalMatch) &&
    (!generalCoversQuery ||
      (bestGeneralScore <= 1 &&
        queryWordCount >= 2 &&
        (predictCorrectedIntents(question, detectedLang).some((c) => c.score >= 0.78) || queryWordCount >= 3)))

  if (generalMatch && !preferDeepKb && !weakGenericOnlyMatch && !generalAlreadyRepeated) {
    return {
      answer: pickAnswer(generalMatch),
      sources: [
        {
          title: pickTitle(generalMatch),
          dataset: pickSource(generalMatch),
          url: generalMatch.url,
        },
      ],
      jargon: pickJargon(generalMatch),
      followUps: pickFollowUps(generalMatch),
      confidence: 'high',
      language: detectedLang,
      backend: 'client-kb',
      unlockedBadgeId: generalMatch.badgeId,
    }
  }

  const topSearchCoversQuery =
    searchResults.length > 0 &&
    (searchResults[0].titleOrKeywordHits > 0 || searchResults[0].matchedRatio >= 0.75) &&
    textCoversSpecificQuery(
      `${searchResults[0].enDoc.title} ${searchResults[0].enDoc.text} ${searchResults[0].arDoc?.title ?? ''} ${searchResults[0].arDoc?.text ?? ''} ${(searchResults[0].arDoc?.keywords ?? []).join(' ')}`,
      question,
    )

  if (searchResults.length > 0 && topSearchCoversQuery) {
    // Anti-repetition: if top KB doc was already shown in recent turns, promote an unseen KB hit!
    const recentBots = getRecentBotTexts(options?.history)
    const unseenSearchHit = searchResults.find(
      (r) => !recentBots.some((prev) => prev.includes(normalizeForMatching(r.doc.text).slice(0, 48))),
    )
    const orderedResults =
      unseenSearchHit && unseenSearchHit !== searchResults[0]
        ? [unseenSearchHit, ...searchResults.filter((r) => r !== unseenSearchHit)]
        : searchResults
    const top = orderedResults[0]

    // If key query words failed exact matching (likely a typo like "فوهه جيزبرو"),
    // let the typo predictor surface "Did you mean...?" alongside the answer.
    if (top.matchedRatio < 0.8 && top.score < 7) {
      const partialTypo = predictCorrectedIntents(question, detectedLang)
      if (partialTypo.length > 0 && partialTypo[0].score >= 0.78) {
        const best = partialTypo[0]
        const cleanBest = best.suggestedQuestion.replace(/[؟?]+$/, '')
        const didYouMeanHeader =
          detectedLang === 'ar'
            ? `هل تقصد أن تقول: «${cleanBest}؟»`
            : `Did you mean: "${cleanBest}?"`
        const jargon = extractRelevantJargon(
          `${question} ${top.enDoc.text} ${top.doc.text}`,
          detectedLang,
        )
        return {
          answer: `${didYouMeanHeader}\n\n${formatDocAnswer(orderedResults)}`,
          didYouMean: best.suggestedQuestion,
          sources: orderedResults.slice(0, 3).map((r) => ({
            title: r.doc.title,
            dataset: r.doc.source,
            url: r.doc.url,
          })),
          jargon,
          followUps: partialTypo.map((c) => c.suggestedQuestion).slice(0, 3),
          confidence: 'medium',
          language: detectedLang,
          backend: 'client-kb',
          unlockedBadgeId: detectBadgeForQuery(`${question} ${top.enDoc.text}`),
        }
      }
    }

    const jargon = extractRelevantJargon(
      `${question} ${top.enDoc.text} ${top.doc.text}`,
      detectedLang,
    )
    const detectedBadge = detectBadgeForQuery(`${question} ${top.enDoc.text}`)

    return {
      answer: formatDocAnswer(orderedResults),
      sources: orderedResults.slice(0, 3).map((r) => ({
        title: r.doc.title,
        dataset: r.doc.source,
        url: r.doc.url,
      })),
      jargon,
      followUps: buildDynamicKbFollowUps(orderedResults, detectedLang, options?.history),
      confidence: top.score >= 8 ? 'high' : 'medium',
      language: detectedLang,
      backend: 'client-kb',
      unlockedBadgeId: detectedBadge,
    }
  }

  // 4. High-Confidence Bilingual Typo Prediction ("Did you mean ...?") for clear misspellings of known space topics
  const formatDidYouMean = (suggested: string, lang: BotLanguage) => {
    const clean = suggested.replace(/[؟?]+$/, '')
    return lang === 'ar' ? `هل تقصد أن تقول: «${clean}؟»` : `Did you mean: "${clean}?"`
  }

  const typoCandidates = isPersonOrEntityLookup(question)
    ? []
    : predictCorrectedIntents(question, detectedLang)
  if (typoCandidates.length > 0 && typoCandidates[0].score >= 0.76) {
    const best = typoCandidates[0]
    const altSuggestions = typoCandidates.map((c) => c.suggestedQuestion)
    const didYouMeanHeader = formatDidYouMean(best.suggestedQuestion, detectedLang)

    if (best.kind === 'game-help') {
      const helpAnswer =
        detectedLang === 'ar'
          ? 'في لعبة Aster Odyssey (قاعدة Aster Base) عندك 12 مهمة متدرجة من Beginner لحد Capstone + مهمة Xploration: Mission Control الحصرية! داخل المهمات تحرك بـ WASD أو الأسهم، اقترب من النظام المضيء باللون الأصفر واضغط E لاتخاذ قرار هندسي يوازن الـ 6 موارد وتحقق سكور 700+ لفتح المهمة التالية!'
          : 'In Aster Odyssey (Aster Base), play through 12 progressive NASA-grounded missions plus Xploration: Mission Control! Move with WASD or Arrow keys, walk near the glowing system, press E to make engineering trade-offs, and score 700+ to unlock the next mission.'
      return {
        answer: `${didYouMeanHeader}\n\n${helpAnswer}`,
        didYouMean: best.suggestedQuestion,
        sources: [
          {
            title: detectedLang === 'ar' ? 'دليل هندسة الأنظمة الفضائية من ناسا' : 'NASA Systems Engineering Handbook',
            dataset: detectedLang === 'ar' ? 'تصميم مهمات ناسا' : 'NASA Mission Design',
            url: 'https://www.nasa.gov/reference/systems-engineering-handbook/',
          },
        ],
        jargon: [],
        followUps: altSuggestions.slice(0, 3),
        confidence: 'medium',
        language: detectedLang,
        backend: 'client-kb',
      }
    }

    if (best.kind === 'general' && best.generalEntry) {
      const entry = best.generalEntry
      const combinedFollowUps = Array.from(
        new Set([...altSuggestions.slice(1), ...(pickFollowUps(entry) ?? [])]),
      ).slice(0, 3)
      return {
        answer: `${didYouMeanHeader}\n\n${pickAnswer(entry)}`,
        didYouMean: best.suggestedQuestion,
        sources: [
          {
            title: pickTitle(entry),
            dataset: pickSource(entry),
            url: entry.url,
          },
        ],
        jargon: pickJargon(entry),
        followUps: combinedFollowUps,
        confidence: 'medium',
        language: detectedLang,
        backend: 'client-kb',
        unlockedBadgeId: entry.badgeId,
      }
    }

    if (best.kind === 'doc' && best.docIndex !== undefined) {
      const enDoc = KNOWLEDGE[best.docIndex]
      const arDoc = KNOWLEDGE_AR[best.docIndex]
      const localizedDoc: KnowledgeDoc =
        detectedLang === 'ar' && arDoc
          ? { title: arDoc.title, source: arDoc.source, url: arDoc.url, text: arDoc.text }
          : enDoc
      const syntheticHit: SearchHit = {
        enDoc,
        arDoc,
        doc: localizedDoc,
        score: 8,
        titleOrKeywordHits: 1,
        matchedRatio: 1,
      }
      const body = synthesizeKbAnswer([syntheticHit], question, detectedLang, options?.history)
      return {
        answer: `${didYouMeanHeader}\n\n${body}`,
        didYouMean: best.suggestedQuestion,
        sources: [
          {
            title: localizedDoc.title,
            dataset: localizedDoc.source,
            url: localizedDoc.url,
          },
        ],
        jargon: extractRelevantJargon(`${enDoc.text} ${localizedDoc.text}`, detectedLang),
        followUps: altSuggestions.slice(0, 3),
        confidence: 'medium',
        language: detectedLang,
        backend: 'client-kb',
        unlockedBadgeId: detectBadgeForQuery(enDoc.text),
      }
    }
  }

  // 5. LIVE OPEN-KNOWLEDGE ESCALATION: For ANY question outside our local 92-doc NASA/CSA library,
  // query /api/v1/ask-astro-bot (Gemini cascade: gemini-3.5-flash-lite → gemini-3-flash-preview → gemini-2.5-flash, or Zero-Key Bilingual Wikipedia + NASA Science Library)
  // so AstroBot genuinely answers unfamiliar questions instead of repeating canned fallbacks!
  const connectedAnswer = await queryConnectedAiBackend(question, missionContext, detectedLang, options)
  if (connectedAnswer) {
    return connectedAnswer
  }

  // 6. If offline/external returned no match, use any earlier partial KB match or run a relaxed semantic scan
  if (searchResults.length > 0) {
    const top = searchResults[0]
    return {
      answer: formatDocAnswer(searchResults),
      sources: searchResults.slice(0, 3).map((r) => ({
        title: r.doc.title,
        dataset: r.doc.source,
        url: r.doc.url,
      })),
      jargon: extractRelevantJargon(`${question} ${top.enDoc.text} ${top.doc.text}`, detectedLang),
      followUps: buildDynamicKbFollowUps(searchResults, detectedLang, options?.history),
      confidence: 'medium',
      language: detectedLang,
      backend: 'client-kb',
      unlockedBadgeId: detectBadgeForQuery(`${question} ${top.enDoc.text}`),
    }
  }

  const softHits = searchSoftSemanticKnowledge(question, detectedLang, options?.history)
  if (softHits.length > 0) {
    const topSoft = softHits[0]
    return {
      answer: synthesizeKbAnswer(softHits, question, detectedLang, options?.history),
      sources: softHits.map((r) => ({
        title: r.doc.title,
        dataset: r.doc.source,
        url: r.doc.url,
      })),
      jargon: extractRelevantJargon(`${question} ${topSoft.enDoc.text} ${topSoft.doc.text}`, detectedLang),
      followUps: buildDynamicKbFollowUps(softHits, detectedLang, options?.history),
      confidence: 'medium',
      language: detectedLang,
      backend: 'client-kb',
      unlockedBadgeId: detectBadgeForQuery(`${question} ${topSoft.enDoc.text}`),
    }
  }

  // 7. If we had a weak generic match (e.g. mentioned Mars/space with an unfamiliar angle) and external was offline,
  // still prefer a fresh unseen Mars/space KB doc before falling back!
  if (generalMatch && !generalAlreadyRepeated) {
    return {
      answer: pickAnswer(generalMatch),
      sources: [
        {
          title: pickTitle(generalMatch),
          dataset: pickSource(generalMatch),
          url: generalMatch.url,
        },
      ],
      jargon: pickJargon(generalMatch),
      followUps: pickFollowUps(generalMatch),
      confidence: 'medium',
      language: detectedLang,
      backend: 'client-kb',
      unlockedBadgeId: generalMatch.badgeId,
    }
  }

  // 8. Moderate typo candidates (0.65 - 0.75) when offline
  if (typoCandidates.length > 0) {
    const best = typoCandidates[0]
    const altSuggestions = typoCandidates.map((c) => c.suggestedQuestion)
    const didYouMeanHeader = formatDidYouMean(best.suggestedQuestion, detectedLang)
    return {
      answer:
        detectedLang === 'ar'
          ? `يبدو أن هناك خطأ إملائي بسيط — ${didYouMeanHeader} اضغط على الجملة الصحيحة بالأسفل وسأجيبك فوراً:`
          : `It looks like there was a small spelling mistake — ${didYouMeanHeader} Tap the corrected sentence below and I will answer right away:`,
      didYouMean: best.suggestedQuestion,
      sources: [],
      jargon: [],
      followUps: altSuggestions.slice(0, 3),
      confidence: 'low',
      language: detectedLang,
      backend: 'client-kb',
    }
  }

  // 9. Dynamic Non-Repeating Explorer drawn live from our 92-document KB (NEVER repeats a hardcoded list!)
  const dynamicSuggestions = pickDynamicUnseenKbSuggestions(
    question,
    missionContext,
    detectedLang,
    options?.history,
    4,
  )

  if (detectedLang === 'ar') {
    const leadTopic = dynamicSuggestions[0] ?? 'أخبرني عن: المريخ ومهمة أرتميس 2'
    return {
      answer: `لم أجد تطابقاً مباشراً لهذا السؤال حالياً — هل تقصد أن تسأل عن أحد هذه المواضيع من مكتبة ناسا العلمية؟ اضغط على أي سؤال بالأسفل أو أعد صياغة سؤالك وسأجيبك فوراً:`,
      didYouMean: leadTopic,
      sources: [],
      jargon: extractRelevantJargon(question, 'ar'),
      followUps: dynamicSuggestions,
      confidence: 'low',
      language: 'ar',
      backend: 'client-kb',
    }
  }

  return {
    answer:
      'I do not have enough source evidence in the available library to answer that reliably. Try asking a more specific question about Mars, the Moon, Artemis II, Jezero Crater, life support, rockets, space weather, astronauts, satellites, or telescopes.',
    sources: [],
    jargon: extractRelevantJargon(question, detectedLang),
    followUps: dynamicSuggestions.slice(0, 3),
    confidence: 'low',
    language: detectedLang,
    backend: 'client-kb',
  }
}

/**
 * Generate a contextual tactical hint for the current in-game crisis/task.
 */
export function generateContextualHint(
  levelTitle: string,
  eventHeadline: string,
  eventPrompt: string,
  targetHotspot: string,
  resources: Resources | Record<string, number>,
  language: BotLanguage = 'en',
): string {
  const names = language === 'ar' ? RESOURCE_NAMES_AR : RESOURCE_NAMES_EN
  const lowResources = Object.entries(resources as Record<string, number>)
    .filter(([, val]) => typeof val === 'number' && val < 40)
    .map(([key, val]) => `${names[key as ResourceKey] ?? key} (${val}%)`)

  if (language === 'ar') {
    const resourceWarning =
      lowResources.length > 0
        ? ` ⚠️ تنبيه: قياسات القاعدة تُظهر انخفاضاً حرجاً في: ${lowResources.join('، ')}!`
        : ''
    return `سياق المهمة: "${levelTitle} — ${eventHeadline}". النظام المستهدف: ${targetHotspot.replace('_', ' ')}. ${eventPrompt}${resourceWarning} ما هو أفضل قرار هندسي لحماية الطاقم؟`
  }

  let resourceWarning = ''
  if (lowResources.length > 0) {
    resourceWarning = ` ⚠️ Note: Base telemetry shows critical levels in: ${lowResources.join(', ')}!`
  }

  return `Mission Context: "${levelTitle} - ${eventHeadline}". Your target is the ${targetHotspot.replace('_', ' ')} system. ${eventPrompt}${resourceWarning} What is the best engineering response to protect the crew?`
}
