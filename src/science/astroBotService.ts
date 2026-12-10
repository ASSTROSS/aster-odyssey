import { KNOWLEDGE, type KnowledgeDoc } from '../data/knowledge'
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
    .replace(/[^a-z0-9\u0600-\u06FF]+/g, ' ')
    .trim()
}

function stemArabicToken(token: string): string {
  if (!hasArabic(token) || token.length <= 3) return token
  return token
    .replace(/^(وال|بال|كال|فال|لل|ال)/, '')
    .replace(/^(وب|ول|وك|وف)/, '')
    .replace(/^(و|ب|ل|ف|ك)(?=.{3,})/, '')
}

function normalizeArabicStems(text: string): string[] {
  return normalizeForMatching(text)
    .split(/\s+/)
    .filter(Boolean)
    .map(stemArabicToken)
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

function asksForGameHelp(text: string): boolean {
  return [
    'how to play',
    'game controls',
    'how does this game work',
    'what is aster base',
    'what is aster odyssey',
    'ازاي العب',
    'كيف العب',
    'العب ازاي',
    'اللعبه',
    'التحكم',
    'المهمات',
    'اعمل ايه',
    'ساعدني',
    'مساعده',
    'شرح اللعبه',
    'فكره اللعبه',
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
  if (matchesAny(['food', 'sleep', 'float', 'astronaut', 'suit', 'spacewalk', 'رائد فضاء', 'بدله', 'طعام', 'انعدام الجاذبيه'])) {
    return 'astronaut-cadet'
  }
  if (matchesAny(['sun', 'solar', 'space weather', 'cme', 'flare', 'aurora', 'شمس', 'عاصفه شمسيه', 'توهج', 'طقس الفضاء'])) {
    return 'solar-physicist'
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
  answer: string
  arabicAnswer?: string
  source: string
  url: string
  jargon: string[]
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
    answer:
      'Mars averages ~225 million km from Earth (a 6–9 month spacecraft journey). Its surface gravity is only 38% of Earth’s, its thin atmosphere is 95% CO₂, and iron-oxide dust gives the Red Planet its rusty color! Daytime equator highs can touch +20°C, while Martian nights plunge below -70°C (and -140°C at the poles)—making habitat insulation and thermal control vital for crew survival.',
    arabicAnswer:
      'يبعد المريخ عن الأرض بمتوسط 225 مليون كم (تستغرق الرحلة 6 إلى 9 أشهر!). جاذبيته 38% فقط من جاذبية الأرض، وغلافه الجوي رقيق جداً ويتكوّن من 95% ثاني أكسيد الكربون، ولونه الأحمر سببه غبار أكسيد الحديد (الصدأ). وتصل حرارته نهاراً عند خط الاستواء إلى +20°C لكنها تهبط ليلاً تحت -70°C (وحتى -140°C عند القطبين)، ولذلك يعد العزل والتحكم الحراري أساسياً لبقاء الطاقم في Aster Base!',
    source: 'NASA Mars Facts — Atmosphere, Gravity & Climate',
    url: 'https://science.nasa.gov/mars/facts/',
    jargon: [
      'SOL: One Martian day — 24 hours and 39 minutes.',
      'IRON OXIDE: Rusty mineral dust covering the Martian surface and tinting its sky.',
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
    answer:
      'NASA’s Deep Space Network uses large radio antennas at several Earth stations to communicate with distant spacecraft. A rover and relay also need a clear line of sight; terrain and orbital geometry can block a signal even when the hardware is healthy. Mission controllers compare timestamps with route and orbit data to predict the next contact window. In this training mission, check that evidence before increasing transmitter power or replacing equipment.',
    arabicAnswer:
      'تعتمد شبكة الفضاء العميق التابعة لناسا (DSN) على أطباق راديو عملاقة في كاليفورنيا وإسبانيا وأستراليا للتواصل مع المركبات البعيدة. ولأن الإشارة بين الأرض والمريخ تستغرق من 4 إلى 20 دقيقة في الاتجاه الواحد، يحتاج الروفر إلى خط رؤية واضح مع القمر الصناعي الناقل (Relay) — لذلك افحص التضاريس ونافذة الاتصال أولاً قبل رفع طاقة الإرسال أو تغيير الأجهزة.',
    source: 'NASA — Deep Space Network',
    url: 'https://www.nasa.gov/deep-space-network/',
    jargon: [
      'LINE OF SIGHT: An unobstructed path between a transmitter and receiver.',
      'CONTACT WINDOW: A predicted period when spacecraft can communicate.',
      'TELEMETRY: Measurements sent by a spacecraft about its condition.',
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
    answer:
      'Because radio signals take 4–20 minutes one way between Earth and Mars, humans cannot joystick rovers in real time. NASA’s Perseverance uses Enhanced AutoNav—an onboard AI vision processor that builds 3D terrain hazard maps while driving—paired with Visual Odometry to detect wheel slip in soft regolith and steer safely around boulders autonomously.',
    arabicAnswer:
      'بسبب تأخير الإشارة من 4 إلى 20 دقيقة بين الأرض والمريخ، يستحيل قيادة الروفر مباشرة بالريموت! لذلك يستخدم روفر Perseverance نظام Enhanced AutoNav بالذكاء الاصطناعي لبناء خرائط ثلاثية الأبعاد للعوائق أثناء السير، مع تقنية Visual Odometry لقياس انزلاق العجلات في الرمال المريخية وتفادي الصخور تلقائياً.',
    source: 'NASA Mars 2020 — Perseverance Surface Operations',
    url: 'https://science.nasa.gov/mission/mars-2020-perseverance/',
    jargon: [
      'AUTONAV: Onboard computer-vision navigation that steers a Mars rover around hazards automatically.',
      'VISUAL ODOMETRY: Comparing sequential camera frames to detect exact wheel slip on loose sand.',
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
    answer:
      'NASA’s Veggie and VEG-04 experiments on the ISS grow fresh crops like lettuce and mizuna using tuned red, blue, and soft green LEDs—maximizing photosynthesis per watt because Mars gets only 43% of Earth’s sunlight. Closed-loop hydroponics delivers metered water directly to roots while dehumidifiers recapture plant transpiration back into clean drinking water.',
    arabicAnswer:
      'تجارب NASA Veggie على محطة الفضاء الدولية تزرع خضروات طازجة باستخدام مصابيح LED حمراء وزرقاء مضبوطة لزيادة البناء الضوئي بأقل كهرباء ممكنة (لأن ضوء الشمس على المريخ 43% فقط من الأرض). والزراعة المائية المغلقة (Hydroponics) تقلل استهلاك المياه بنسبة 90% وتعيد تجميع بخار النباتات كمياه شرب نقية.',
    source: 'NASA — Growing Plants in Space (Veggie)',
    url: 'https://www.nasa.gov/exploration-research-and-technology/growing-plants-in-space/',
    jargon: [
      'HYDROPONICS: Growing crops in nutrient-rich water without Martian soil.',
      'TRANSPIRATION: Clean water vapor released by plant leaves that habitats can condense and reuse.',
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
    answer:
      'Fine iron-oxide Martian dust lifts high into the thin atmosphere during regional and global storms, raising optical depth (tau) and blocking sunlight from solar arrays. Mars already receives only ~43% of Earth’s solar intensity, so dust storms can starve rovers like Opportunity and InSight—which is why flagship missions like Curiosity and Perseverance carry MMRTG nuclear generators.',
    arabicAnswer:
      'العواصف الرملية على المريخ ترفع غباراً دقيقاً غنياً بأكسيد الحديد يحجب ضوء الشمس عن الألواح الشمسية (زيادة معامل العتامة tau). وبما أن المريخ يستقبل أصلاً 43% فقط من شمس الأرض، فقدت مهمات مثل Opportunity و InSight طاقتها بسبب الغبار—ولذلك تستخدم مهمات Perseverance و Curiosity مولدات MMRTG النووية.',
    source: 'NASA Mars Exploration — Dust Storms & Solar Power',
    url: 'https://science.nasa.gov/helio-and-you-seasons-on-earth-mars-and-beyond/',
    jargon: [
      'TAU (OPTICAL DEPTH): Measures how much atmospheric dust blocks sunlight from reaching the surface.',
      'MMRTG: Radioisotope generator converting plutonium heat into steady 24/7 electricity.',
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
    answer:
      'Every spacecraft is a tight mass-and-power balancing act! For Mars missions in Xploration: remember sunlight is 43% (use Deep-Space Solar Arrays or MMRTG nuclear power), protect computers from deep-space cosmic rays with Rad-Hard Avionics, match Attitude Control pointing level (L1–L3) to your instruments, pair a High-Gain Dish + X-Band + DSN stations, and always bring the Mars EDL Heatshield & Skycrane Kit for surface landings!',
    arabicAnswer:
      'تصميم أي مركبة فضائية في مهمة Xploration يعتمد على موازنة الكتلة والطاقة والاتصالات: للمريخ تذكر أن ضوء الشمس 43% فقط (استخدم Deep-Space Solar أو مولد MMRTG النووي)، واحمِ الكمبيوتر بـ Rad-Hard Avionics ضد الإشعاع، وطابق مستوى التوجيه (L1–L3) مع الأجهزة، واستخدم طبق High-Gain مع X-Band ومحطات DSN، ولا تنسَ درع الهبوط Mars EDL لمهمات السطح!',
    source: 'NASA Systems Engineering & Mars EDL',
    url: 'https://science.nasa.gov/mission/mars-2020-perseverance/entry-descent-and-landing/',
    jargon: [
      'EDL: Entry, Descent, and Landing — heatshield, parachute & powered descent to survive Mars atmosphere.',
      'POINTING ACCURACY: How steadily a spacecraft aims telescopes, cameras, and dishes.',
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
    answer:
      'Because the Moon’s axis tilts only 1.5°, deep craters near the Lunar South Pole never see sunlight—creating Permanently Shadowed Regions (PSRs) colder than -200°C that trap ancient water ice! NASA’s LRO, LCROSS, and SOFIA confirmed water signatures there, which future Artemis crews can convert into drinking water, breathable oxygen, and rocket fuel.',
    arabicAnswer:
      'بسبب ميل محور القمر البسيط (1.5 درجة فقط)، توجد فوهات عميقة عند القطب الجنوبي للقمر لا تصلها الشمس أبداً (مناطق الظل الدائم PSRs) وتصل حرارتها لأقل من -200°C مما يحفظ جليد الماء القديم! وقد أكدت مهمات LRO و LCROSS و SOFIA وجوده ليستخدمه رواد Artemis للشرب والأكسجين ووقود الصواريخ.',
    source: 'NASA Moon Exploration — Water Ice at the Lunar Poles',
    url: 'https://science.nasa.gov/moon/lunar-water/',
    jargon: [
      'PSR: Permanently Shadowed Region inside a polar crater that never receives direct sunlight.',
      'NEUTRON SPECTROMETER: Instrument that detects hydrogen signatures beneath planetary soil.',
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
    answer:
      'Near-Earth asteroids like Bennu (visited by NASA’s OSIRIS-REx) are spinning, low-gravity rubble piles covered in hazards—so spacecraft build 3D stereo shape models before executing a brief Touch-and-Go sample grab. Meanwhile in Earth orbit, NASA’s Conjunction Assessment Risk Analysis (CARA) tracks tens of thousands of debris fragments moving at 28,000 km/h and calculates tiny fuel-efficient trim burns whenever collision odds pass safety thresholds.',
    arabicAnswer:
      'الكويكبات القريبة من الأرض مثل Bennu (التي زارتها مهمة OSIRIS-REx) تدور بسرعة ومليئة بالصخور بجاذبية شبه منعدمة—لذا تبني المركبة خريطة 3D أولاً قبل لمس السطح لثوانٍ لجمع العينة. وفي مدار الأرض، يراقب برنامج NASA CARA عشرات الآلاف من شظايا الحطام بسرعة 28,000 كم/ساعة لحساب مناورات تفادي دقيقة بأقل وقود.',
    source: 'NASA OSIRIS-REx & Orbital Debris Program',
    url: 'https://science.nasa.gov/mission/osiris-rex/',
    jargon: [
      'CONJUNCTION: A predicted close approach between an active spacecraft and tracked orbital debris.',
      'TAGSAM: Touch-And-Go Sample Acquisition Mechanism used on Asteroid Bennu.',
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
    answer:
      'A black hole is a region in space where gravity is so intense that nothing—not even light—can escape! At the boundary called the "event horizon," escape velocity exceeds light speed. In the center sits a supermassive point called a singularity. If an astronaut got too close, gravity would stretch them into a long noodle, a fun scientific term called "spaghettification"!',
    arabicAnswer:
      'الثقب الأسود منطقة في الفضاء جاذبيتها هائلة لدرجة أن حتى الضوء لا يستطيع الهروب منها! الحد الخارجي يسمى «أفق الحدث» (Event Horizon) وفي المركز نقطة كثيفة للغاية. ولو اقترب رائد فضاء كثيراً ستمدّده قوى المد الجاذبي بشكل طولي في ظاهرة علمية طريفة تُسمى Spaghettification!',
    source: 'NASA Astrophysics & Chandra X-ray Observatory',
    url: 'https://science.nasa.gov/astrophysics/focus-areas/black-holes/',
    jargon: ['EVENT HORIZON: The boundary of a black hole where light cannot escape.', 'SPAGHETTIFICATION: The vertical stretching of an object caused by extreme tidal gravitational forces.'],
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
    answer:
      'Rockets work by Newton’s Third Law: for every action, there is an equal and opposite reaction! Rocket engines burn liquid fuel and oxidizer to blast hot gas downward at hypersonic speeds, pushing the rocket upward into space. To leave Earth’s gravitational pull, a rocket must accelerate to escape velocity—about 40,000 km/h (25,000 mph)!',
    arabicAnswer:
      'تعمل الصواريخ بقانون نيوتن الثالث: لكل فعل رد فعل مساوٍ له في المقدار ومضاد في الاتجاه! تحرق المحركات الوقود والمؤكسد وتقذف غازات ساخنة بسرعة فائقة للأسفل فتدفع الصاروخ للأعلى. وللإفلات من جاذبية الأرض يحتاج الصاروخ لسرعة إفلات تقارب 40,000 كم/ساعة (11.2 كم/ثانية)!',
    source: 'NASA Space Launch System (SLS) & Rocket Propulsion Basics',
    url: 'https://www.nasa.gov/humans-in-space/space-launch-system/',
    jargon: ['ESCAPE VELOCITY: The speed needed to break free from a planet’s gravitational field (11.2 km/s on Earth).', 'THRUST: The forward pushing force produced by a rocket engine.'],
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
    answer:
      'In microgravity, astronauts float everywhere! They sleep strapped inside sleeping bags fastened to cabin walls so they don’t drift away. Space food is freeze-dried or vacuum-sealed—astronauts inject hot water into pouches to eat macaroni or stew. Because muscles and bones weaken when floating, every astronaut must exercise on a specialized treadmill and bike for 2 hours every single day!',
    arabicAnswer:
      'في بيئة الجاذبية الصغرى يطفو رواد الفضاء في كل مكان! ينامون داخل أكياس نوم مثبّتة بجدران الكابينة حتى لا ينجرفوا، ويأكلون وجبات مجففة بالتجميد بعد حقنها بالماء الساخن. ولحماية العضلات والعظام من الضعف يتدرب كل رائد فضاء ساعتين يومياً على أجهزة رياضية مخصصة!',
    source: 'NASA Human Research Program — Living in Space',
    url: 'https://www.nasa.gov/hrp/',
    jargon: ['MICROGRAVITY: The near-weightless environment experienced while in free-fall orbit around Earth.', 'BONE DENSITY LOSS: The reduction of bone mass in space that astronauts prevent with daily exercise.'],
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
    answer:
      'The Sun is a giant ball of glowing plasma powered by nuclear fusion, fusing 600 million tons of hydrogen into helium every second! It frequently erupts with Solar Flares and Coronal Mass Ejections (CMEs)—giant magnetic plasma bubbles traveling millions of miles per hour. When solar particles hit Earth’s magnetic field, they create the colorful glowing Aurora (Northern Lights)!',
    arabicAnswer:
      'الشمس كرة عملاقة من البلازما تدمج 600 مليون طن من الهيدروجين كل ثانية! وتطلق توهجات شمسية وانبعاثات إكليلية (CMEs) من الجسيمات المشحونة. وبما أن المريخ لا يملك مجالاً مغناطيسياً قوياً مثل الأرض، يحتاج رواد Aster Base لملاجئ مبطّنة بالتربة أو جدران المياه للحماية أثناء العواصف الشمسية.',
    source: 'NASA Heliophysics & Space Weather Database (DONKI)',
    url: 'https://science.nasa.gov/heliophysics/',
    jargon: ['CORONAL MASS EJECTION (CME): A colossal burst of solar wind and magnetic fields shot from the Sun.', 'AURORA: Beautiful dancing light displays in polar skies created when solar particles collide with Earth’s atmosphere.'],
    followUps: {
      en: ['What do saved NASA solar storm snapshots show?', 'How do Mars shelters block radiation?'],
      ar: ['ماذا تظهر بيانات ناسا التاريخية للعواصف الشمسية؟', 'كيف تحمي ملاجئ المريخ من الإشعاع؟'],
    },
  },
  {
    keywords: ['life support', 'eclss', 'oxygen generation', 'water recycling', 'air recycling', 'moxie', 'oxygen', 'water'],
    arabicKeywords: ['دعم الحياه', 'اكسجين', 'الاكسجين', 'مياه', 'المياه', 'تدوير المياه', 'موكسي'],
    badgeId: 'life-support',
    title: 'Environmental Control and Life Support Systems',
    answer:
      'Spacecraft life-support systems manage breathable air and clean water. NASA’s ECLSS includes air revitalization, oxygen generation, and water recovery equipment. On the International Space Station, the water system treats wastewater to strict purity standards so it can be reused, reducing the amount launched from Earth.',
    arabicAnswer:
      'أنظمة دعم الحياة (ECLSS) مسؤولة عن توفير هواء نقي ومياه شرب متجددة داخل القواعد الفضائية. تعيد محطة الفضاء الدولية تدوير نحو 98% من المياه، بينما أثبتت تجربة MOXIE على روفر Perseverance إمكانية تحويل ثاني أكسيد الكربون (95% من غلاف المريخ) إلى أكسجين نقي للتنفس!',
    source: 'NASA Environmental Control and Life Support Systems',
    url: 'https://www.nasa.gov/reference/environmental-control-and-life-support-systems-eclss/',
    jargon: ['ECLSS: Environmental Control and Life Support System.', 'MOXIE: Experiment that converts Martian CO₂ into breathable oxygen.'],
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
    answer:
      'The James Webb Space Telescope (JWST) is the largest and most powerful space telescope ever built! It orbits 1.5 million kilometers from Earth at Lagrange Point 2. Equipped with a giant tennis-court-sized sunshield and gold-coated beryllium mirrors, Webb detects invisible infrared light to see the very first stars and galaxies born over 13.5 billion years ago!',
    arabicAnswer:
      'تلسكوب جيمس ويب (JWST) هو أقوى تلسكوب فضائي بُني على الإطلاق، ويدور على بعد 1.5 مليون كم عند نقطة لاغرانج L2. بفضل مراياه المطلية بالذهب ودرعه الشمسي العملاق، يلتقط الأشعة تحت الحمراء لرؤية أولى النجوم والمجرات التي تشكلت منذ أكثر من 13.5 مليار سنة!',
    source: 'NASA James Webb Space Telescope Mission',
    url: 'https://webb.nasa.gov/',
    jargon: ['INFRARED ASTRONOMY: Observing light with wavelengths longer than visible red light to peer through cosmic dust.', 'LAGRANGE POINT (L2): A gravitationally balanced parking spot in space 1.5 million km behind Earth.'],
    followUps: {
      en: ['Why do space telescopes need Level 3 pointing?', 'Tell me about habitable exoplanets!'],
      ar: ['لماذا تحتاج التلسكوبات الفضائية لتوجيه دقيق L3؟', 'أخبرني عن الكواكب الصالحة للحياة!'],
    },
  },
  {
    keywords: ['planet', 'jupiter', 'saturn', 'venus', 'mercury', 'neptune', 'uranus', 'solar system', 'pluto', 'rings', 'mars'],
    arabicKeywords: ['كواكب', 'كوكب', 'المجموعه الشمسيه', 'المريخ', 'المشتري', 'زحل'],
    badgeId: 'planetary-scout',
    title: 'Wonders of Our Solar System',
    answer:
      'Our Solar System has 8 major planets! Mercury is closest and fastest; Venus is the hottest due to a runaway greenhouse effect; Mars has the tallest volcano (Olympus Mons, 3x Mount Everest!); Jupiter is a gas giant so huge that over 1,300 Earths could fit inside; Saturn features glorious icy rings; and Uranus spins sideways like a rolling ball!',
    arabicAnswer:
      'تضم مجموعتنا الشمسية 8 كواكب مذهلة! عطارد هو الأسرع والأقرب للشمس، والزهرة هو الأشد حرارة، والمريخ يضم أعلى بركان في المجموعة الشمسية (أوليمبوس مونس بارتفاع 3 أضعاف إيفرست!)، والمشتري عملاق غازي يتسع لأكثر من 1,300 كرة أرضية، وزحل يتميز بحلقاته الجليدية الباهرة.',
    source: 'NASA Planetary Science & Solar System Exploration',
    url: 'https://science.nasa.gov/solar-system/planets/',
    jargon: ['GAS GIANT: A large planet composed mostly of hydrogen and helium without a solid surface, like Jupiter and Saturn.', 'OLYMPUS MONS: Giant shield volcano on Mars standing ~21.9 km tall.'],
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
    answer:
      'Stars are cosmic nuclear factories born inside swirling clouds of gas and dust called nebulae. When giant stars run out of fuel, they collapse and detonate in catastrophic explosions called Supernovas, scattering elements like iron, calcium, and gold across the universe. Our solar system belongs to the Milky Way galaxy, which contains over 100 billion stars!',
    arabicAnswer:
      'النجوم مصانع نووية كونية تولد داخل سحب ضخمة من الغاز والغبار تُسمى السُدُم (Nebulae). وعندما ينفد وقود النجوم العملاقة تنفجر في مستعر أعظم (Supernova) ينشر عناصر مثل الحديد والذهب في الكون، وتنتمي مجموعتنا الشمسية لمجرة درب التبانة التي تضم أكثر من 100 مليار نجم!',
    source: 'NASA Universe Exploration & Hubble Heritage',
    url: 'https://science.nasa.gov/universe/stars/',
    jargon: ['SUPERNOVA: The titanic explosion of a massive dying star that outshines entire galaxies.', 'LIGHT-YEAR: The distance light travels in one Earth year—about 9.46 trillion kilometers (5.88 trillion miles)!'],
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
    answer:
      'Astrobiology is the search for life beyond Earth! Astronomers search for "exoplanets" orbiting distant stars in the "Goldilocks Zone" where liquid water can exist. In our own solar system, moons like Jupiter’s Europa and Saturn’s Enceladus hide warm, salty oceans beneath their thick outer ice shells—promising spots where microbial space life might thrive!',
    arabicAnswer:
      'علم الأحياء الفلكية (Astrobiology) يبحث عن الحياة خارج الأرض! يبحث العلماء عن كواكب خارجية في «المنطقة الصالحة للسكن» (Goldilocks Zone) حيث يمكن بقاء الماء السائل، كما أن أقماراً مثل يوروبا وإنسيلادوس تخفي محيطات مالحة دافئة تحت قشرتها الجليدية.',
    source: 'NASA Astrobiology & Exoplanet Exploration',
    url: 'https://exoplanets.nasa.gov/',
    jargon: ['GOLDILOCKS ZONE: The habitable zone around a star where temperatures are just right for liquid surface water.', 'EXOPLANET: Any planet orbiting a star outside our solar system.'],
    followUps: {
      en: ['Where is water ice hidden on the Moon?', 'How do Mars habitats grow food?'],
      ar: ['أين يختبئ الجليد المائي على القمر؟', 'كيف تزرع قواعد المريخ الغذاء؟'],
    },
  },
]

export interface SpaceBadge {
  id: string
  name: string
  icon: string
  description: string
  category: string
}

export const SPACE_BADGES: SpaceBadge[] = [
  { id: 'planetary-scout', name: 'Planetary Scout', icon: '🪐', description: 'Explored Mars, planets & moons across the Solar System.', category: 'Planets' },
  { id: 'rocket-engineer', name: 'Rocket Engineer', icon: '🚀', description: 'Learned how propulsion, thrust & orbital escape work.', category: 'Engineering' },
  { id: 'astronaut-cadet', name: 'Astronaut Cadet', icon: '🧑‍🚀', description: 'Discovered spacesuits, microgravity & astronaut training.', category: 'Astronauts' },
  { id: 'solar-physicist', name: 'Solar Physicist', icon: '☀️', description: 'Studied the Sun, solar flares, and space weather.', category: 'Heliophysics' },
  { id: 'deep-space', name: 'Deep Space Explorer', icon: '🌌', description: 'Investigated black holes, supernovas & distant galaxies.', category: 'Astrophysics' },
  { id: 'cosmic-observer', name: 'Cosmic Observer', icon: '🔭', description: 'Explored deep space telescopes like James Webb & Hubble.', category: 'Observatories' },
  { id: 'space-biologist', name: 'Space Biologist', icon: '🧬', description: 'Studied hydroponics, space farming & the search for life.', category: 'Biology' },
  { id: 'life-support', name: 'Life Support Tech', icon: '🛡️', description: 'Mastered oxygen generation, water recycling & radiation shields.', category: 'Life Support' },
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

/**
 * Client-side BM25-style keyword search over the bundled NASA documents.
 */
function searchClientKnowledge(query: string, maxResults = 3): { doc: KnowledgeDoc; score: number }[] {
  const stopWords = new Set([
    'about', 'and', 'can', 'does', 'for', 'from', 'have', 'hello', 'help', 'how',
    'please', 'should', 'start', 'that', 'the', 'their', 'there', 'these', 'they',
    'this', 'what', 'when', 'where', 'which', 'who', 'why', 'with', 'would', 'your',
  ])
  const queryTokens = normalizeForMatching(query)
    .split(/\s+/)
    .filter((token) => token.length > 2 && !stopWords.has(token))

  if (queryTokens.length === 0) return []
  if (queryTokens.length === 1 && ['life', 'mission', 'system', 'weather'].includes(queryTokens[0])) return []

  const scored = KNOWLEDGE.map((doc) => {
    let score = 0
    let matchedTokens = 0
    const titleTokens = normalizeForMatching(doc.title).split(/\s+/)
    const textTokens = normalizeForMatching(doc.text).split(/\s+/)

    for (const token of queryTokens) {
      const titleMatches = titleTokens.filter((word) => word === token).length
      const textMatches = textTokens.filter((word) => word === token).length
      if (titleMatches + textMatches > 0) matchedTokens += 1
      score += Math.min(titleMatches, 2) * 3.5
      score += Math.min(textMatches, 5) * 0.8
    }

    const coverage = matchedTokens / queryTokens.length
    return { doc, score: coverage >= 0.5 ? score : 0 }
  })
    .filter((item) => item.score > 0)
    .sort((a, b) => b.score - a.score)

  return scored.slice(0, maxResults)
}

function extractRelevantJargon(text: string): string[] {
  const found: string[] = []
  for (const [term, def] of Object.entries(SPACE_GLOSSARY)) {
    if (containsKeyword(text, term)) {
      found.push(`${term.toUpperCase()}: ${def}`)
    }
  }
  return found.slice(0, 3)
}

/**
 * Ask AstroBot AI 2.0 with seamless hybrid fallback:
 * 1. Tries the connected Vercel AI Serverless Service at /api/v1/ask-astro-bot (Gemini LLM + NASA grounding).
 * 2. If offline/unconfigured or unsourced, uses the bilingual Client AI Copilot + NASA source library + Live Telemetry Diagnostics.
 */
export async function askAstroBot(
  question: string,
  missionContext: string = 'Mars Base Aster Alpha',
  options?: AskAstroBotOptions,
): Promise<BotResponse> {
  const detectedLang: BotLanguage = options?.language ?? (hasArabic(question) ? 'ar' : 'en')

  // 1. Try connected Vercel AI service. Unsourced answers are never accepted.
  try {
    const controller = new AbortController()
    const timeoutId = setTimeout(() => controller.abort(), 6500)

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

    if (res.ok) {
      const data = await res.json()
      const sources = Array.isArray(data.sources)
        ? data.sources.filter(
            (source: BotSource) =>
              source && typeof source.title === 'string' && /^https:\/\//.test(source.url),
          )
        : []
      if (typeof data.answer !== 'string' || data.answer.trim().length === 0 || sources.length === 0) {
        throw new Error('Connected service returned an answer without usable sources')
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
    }
  } catch {
    // Backend offline or API key not configured — fall through seamlessly to upgraded Client AI Copilot
  }

  // 1.5 Conversational greetings, identity, and game-guide intents (both Arabic & English)
  if (asksForGreetingOrIdentity(question)) {
    return {
      answer:
        detectedLang === 'ar'
          ? 'أهلاً بك يا بطل في Aster Odyssey! أنا AstroBot AI 2.0 — مساعدك الذكي للفضاء وهندسة المهمات. أقدر أجاوبك بالعربي أو الإنجليزي عن المريخ، الأكسجين، الزراعة المائية، الصواريخ، الثقوب السوداء، أشخّص موارد قاعدتك لايف، أراجع مركبتك في Xploration، وأعملك تحدي Space Quiz! تحب نبدأ بإيه؟'
          : 'Welcome aboard Aster Odyssey! I am AstroBot AI 2.0 — your bilingual NASA-grounded space engineering copilot. Ask me anything about Mars, life support, rockets, black holes, run a Live Base Diagnosis, audit your Xploration spacecraft, or try the Space AI Quiz!',
      sources: [
        {
          title: 'NASA Mars Exploration Program',
          dataset: 'NASA Science',
          url: 'https://science.nasa.gov/mars/',
        },
      ],
      jargon: [],
      followUps:
        detectedLang === 'ar'
          ? ['احكيلي عن المريخ وحرارته وجاذبيته', 'كيف نصنع الأكسجين على المريخ؟', 'ازاي ألعب اللعبة والمهمات؟']
          : ['Tell me about Mars temperature & gravity', 'How does NASA make oxygen on Mars?', 'How do I play Aster Odyssey?'],
      confidence: 'high',
      language: detectedLang,
      backend: 'client-kb',
    }
  }

  if (asksForGameHelp(question)) {
    return {
      answer:
        detectedLang === 'ar'
          ? 'في لعبة Aster Odyssey (قاعدة Aster Base) عندك 12 مهمة متدرجة من Beginner لحد Capstone + مهمة Xploration: Mission Control الحصرية! داخل المهمات تحرك بـ WASD أو الأسهم (أو أزرار اللمس)، اقترب من النظام المضيء باللون الأصفر واضغط E لفحصه واتخاذ قرار هندسي يوازن الـ 6 موارد (الأكسجين، المياه، الغذاء، الطاقة، الإشعاع، الحرارة). وفي Xploration بتصمم مركبة 3D وتطلقها وتديرها من مركز التحكم!'
          : 'In Aster Odyssey (Aster Base), play through 12 progressive NASA-grounded missions (Act I–IV) plus the exclusive 3D Xploration: Mission Control simulator! Move around the 3D Mars base with WASD or Arrow keys, walk near the glowing highlighted system, and press E to inspect and make engineering trade-offs across all 6 survival resources.',
      sources: [
        {
          title: 'NASA Systems Engineering Handbook',
          dataset: 'NASA Mission Design',
          url: 'https://www.nasa.gov/reference/systems-engineering-handbook/',
        },
      ],
      jargon: [
        'TRADE-OFF: Balancing gains in one subsystem (like Oxygen or Food) against costs in Energy or Water.',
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
            title: 'NASA Systems Engineering Handbook',
            dataset: 'NASA Engineering Reference',
            url: 'https://www.nasa.gov/reference/systems-engineering-handbook/',
          },
        ],
        jargon: [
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
            title: 'NASA Closed-Loop Habitat Life Support (ECLSS)',
            dataset: 'NASA Systems Engineering',
            url: 'https://www.nasa.gov/reference/environmental-control-and-life-support-systems-eclss/',
          },
        ],
        jargon: extractRelevantJargon(`${missionContext} eclss moxie`),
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

  // 3. Client-side NASA knowledge & bilingual NLU engine.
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

  const searchResults = searchClientKnowledge(question)
  const snapshotMatch = searchResults.find(
    (result) =>
      /saved snapshot/i.test(result.doc.title) ||
      /saved historical snapshot|does not describe current conditions/i.test(result.doc.text),
  )

  const pickAnswer = (entry: GeneralKnowledgeEntry) =>
    detectedLang === 'ar' && entry.arabicAnswer ? entry.arabicAnswer : entry.answer

  const pickFollowUps = (entry: GeneralKnowledgeEntry) =>
    entry.followUps ? entry.followUps[detectedLang] : undefined

  if (wantsLiveCurrent && snapshotMatch) {
    const top = snapshotMatch.doc
    const cleanSentences = top.text
      .split(/(?<=[.!?])\s+/)
      .slice(0, 3)
      .join(' ')
    const disclaimer = detectedLang === 'ar' ? LIVE_DATA_UNAVAILABLE_AR : LIVE_DATA_UNAVAILABLE
    return {
      answer: `${disclaimer} ${cleanSentences} Source: ${top.source}.`,
      sources: [
        {
          title: top.title,
          dataset: top.source,
          url: top.url,
        },
      ],
      jargon: extractRelevantJargon(`${question} ${top.text}`),
      confidence: 'high',
      language: detectedLang,
      backend: 'client-kb',
      unlockedBadgeId: detectBadgeForQuery(`${question} ${top.text}`),
    }
  }

  if (wantsLiveCurrent && generalMatch) {
    const disclaimer = detectedLang === 'ar' ? LIVE_DATA_UNAVAILABLE_AR : LIVE_DATA_UNAVAILABLE
    return {
      answer: `${disclaimer} ${pickAnswer(generalMatch)}`,
      sources: [
        {
          title: generalMatch.title,
          dataset: generalMatch.source,
          url: generalMatch.url,
        },
      ],
      jargon: generalMatch.jargon,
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
      jargon: extractRelevantJargon(question),
      confidence: 'low',
      language: detectedLang,
      backend: 'client-kb',
    }
  }

  if (generalMatch) {
    return {
      answer: pickAnswer(generalMatch),
      sources: [
        {
          title: generalMatch.title,
          dataset: generalMatch.source,
          url: generalMatch.url,
        },
      ],
      jargon: generalMatch.jargon,
      followUps: pickFollowUps(generalMatch),
      confidence: 'high',
      language: detectedLang,
      backend: 'client-kb',
      unlockedBadgeId: generalMatch.badgeId,
    }
  }

  if (searchResults.length > 0) {
    const top = searchResults[0].doc
    const jargon = extractRelevantJargon(`${question} ${top.text}`)
    const detectedBadge = detectBadgeForQuery(`${question} ${top.text}`)

    const cleanSentences = top.text
      .split(/(?<=[.!?])\s+/)
      .slice(0, 3)
      .join(' ')

    return {
      answer: `${cleanSentences} Source: ${top.source}.`,
      sources: searchResults.map((r) => ({
        title: r.doc.title,
        dataset: r.doc.source,
        url: r.doc.url,
      })),
      jargon,
      followUps: [
        'How does this apply to Aster Base on Mars?',
        'What NASA mission studied this?',
      ],
      confidence: 'medium',
      language: detectedLang,
      backend: 'client-kb',
      unlockedBadgeId: detectedBadge,
    }
  }

  return {
    answer:
      detectedLang === 'ar'
        ? 'لا توجد مصادر كافية في المكتبة الحالية للإجابة بدقة عن هذا السؤال. جرّب تسألني عن المريخ، الأكسجين، الزراعة المائية، الصواريخ، العواصف الشمسية، جليد القمر، الثقوب السوداء، أو تصميم المركبات في Xploration!'
        : 'I do not have enough source evidence in the available library to answer that reliably. Try asking a more specific question about Mars, life support, rockets, space weather, astronauts, or telescopes.',
    sources: [],
    jargon: extractRelevantJargon(question),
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
): string {
  const lowResources = Object.entries(resources as Record<string, number>)
    .filter(([, val]) => typeof val === 'number' && val < 40)
    .map(([key, val]) => `${key} (${val}%)`)

  let resourceWarning = ''
  if (lowResources.length > 0) {
    resourceWarning = ` ⚠️ Note: Base telemetry shows critical levels in: ${lowResources.join(', ')}!`
  }

  return `Mission Context: "${levelTitle} - ${eventHeadline}". Your target is the ${targetHotspot.replace('_', ' ')} system. ${eventPrompt}${resourceWarning} What is the best engineering response to protect the crew?`
}
