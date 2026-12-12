import type { SpaceQuizQuestion } from './astroBotService'

type BilingualChoice = { en: string; ar: string }

function question(
  id: string,
  badgeId: string,
  prompt: BilingualChoice,
  choices: [BilingualChoice, BilingualChoice, BilingualChoice],
  correctIndex: number,
  explanation: BilingualChoice,
  sourceUrl: string,
): SpaceQuizQuestion {
  return {
    id,
    badgeId,
    question: prompt,
    options: { en: choices.map((choice) => choice.en), ar: choices.map((choice) => choice.ar) },
    correctIndex,
    explanation,
    sourceUrl,
  }
}

const MARS = 'https://science.nasa.gov/mars/facts/'
const ECLSS = 'https://www.nasa.gov/reference/environmental-control-and-life-support-systems-eclss/'
const VEGGIE = 'https://www.nasa.gov/exploration-research-and-technology/growing-plants-in-space/'
const MOON = 'https://science.nasa.gov/moon/'
const NASA_SPACE = 'https://www.nasa.gov/humans-in-space/'
const SPACE_WEATHER = 'https://science.nasa.gov/heliophysics/space-weather/'
const DSN = 'https://www.nasa.gov/missions/dsn/'

/**
 * Local question bank for the six-question practice rounds. Each complete round
 * draws the next six records; the browser stores the next round cursor so a new
 * round or page reload does not restart at question one.
 */
export const SPACE_QUIZ_QUESTIONS: SpaceQuizQuestion[] = [
  question('q-mars-sunlight', 'planetary-scout',
    { en: 'Approximately how much sunlight reaches Mars compared with Earth?', ar: 'ما مقدار ضوء الشمس الذي يصل إلى المريخ مقارنةً بالأرض تقريباً؟' },
    [{ en: 'About 43%', ar: 'نحو 43٪' }, { en: 'About 95%', ar: 'نحو 95٪' }, { en: 'About 5%', ar: 'نحو 5٪' }], 0,
    { en: 'Mars receives about 43% of Earth’s solar intensity because it orbits farther from the Sun.', ar: 'يصل إلى المريخ نحو 43٪ من شدة ضوء الشمس على الأرض لأنه أبعد عن الشمس.' }, MARS),
  question('q-moxie', 'life-support',
    { en: 'Which gas did NASA’s MOXIE experiment use to make oxygen on Mars?', ar: 'أي غاز استخدمته تجربة MOXIE التابعة لناسا لإنتاج الأكسجين على المريخ؟' },
    [{ en: 'Carbon dioxide', ar: 'ثاني أكسيد الكربون' }, { en: 'Methane', ar: 'الميثان' }, { en: 'Nitrogen', ar: 'النيتروجين' }], 0,
    { en: 'MOXIE demonstrated oxygen production by processing carbon dioxide from the Martian atmosphere.', ar: 'أثبتت MOXIE إمكانية إنتاج الأكسجين عبر معالجة ثاني أكسيد الكربون من جو المريخ.' }, 'https://science.nasa.gov/mission/mars-2020-perseverance/moxie/'),
  question('q-light-delay', 'rocket-engineer',
    { en: 'Why can’t Earth engineers steer a Mars rover in real time?', ar: 'لماذا لا يستطيع المهندسون على الأرض قيادة عربة المريخ لحظياً؟' },
    [{ en: 'Radio signals take minutes to travel between the planets', ar: 'تستغرق الإشارات الراديوية دقائق بين الكوكبين' }, { en: 'Mars blocks all radio waves', ar: 'يحجب المريخ كل موجات الراديو' }, { en: 'Rovers have no onboard computers', ar: 'لا تحتوي العربات على حواسيب' }], 0,
    { en: 'The one-way light-time delay varies from roughly 4 to 20 minutes, so rovers need onboard autonomy.', ar: 'يتراوح تأخر الإشارة في اتجاه واحد تقريباً بين 4 و20 دقيقة، لذلك تحتاج العربات إلى أنظمة مستقلة.' }, 'https://www.jpl.nasa.gov/news/how-an-atomic-clock-will-get-humans-to-mars-on-time/'),
  question('q-lunar-psr', 'planetary-scout',
    { en: 'Where can ancient water ice remain trapped near the Moon’s poles?', ar: 'أين يمكن أن يبقى الجليد المائي القديم محصوراً قرب قطبي القمر؟' },
    [{ en: 'In permanently shadowed craters', ar: 'داخل الفوهات المظللة دائماً' }, { en: 'In clouds above the equator', ar: 'في سحب فوق خط الاستواء' }, { en: 'On sunlit crater rims', ar: 'على حواف الفوهات المشمسة' }], 0,
    { en: 'Some polar craters receive little or no direct sunlight, allowing cold traps to preserve water ice.', ar: 'لا يصل ضوء الشمس مباشرة إلى بعض الفوهات القطبية، ما يساعد المصائد الباردة على حفظ الجليد.' }, 'https://science.nasa.gov/moon/lunar-water/'),
  question('q-veggie-leds', 'space-biologist',
    { en: 'Which light colors are especially useful for growing plants in NASA’s Veggie system?', ar: 'ما ألوان الضوء المفيدة خصوصاً لنمو النباتات في نظام Veggie التابع لناسا؟' },
    [{ en: 'Red and blue', ar: 'الأحمر والأزرق' }, { en: 'Ultraviolet only', ar: 'الأشعة فوق البنفسجية فقط' }, { en: 'Infrared only', ar: 'الأشعة تحت الحمراء فقط' }], 0,
    { en: 'Plants use red and blue wavelengths efficiently; green LEDs can also help crews inspect the plants.', ar: 'تستخدم النباتات موجات الضوء الأحمر والأزرق بكفاءة، كما تساعد الإضاءة الخضراء الطاقم على فحصها.' }, VEGGIE),
  question('q-dsn', 'cosmic-observer',
    { en: 'Which three locations host NASA’s Deep Space Network antennas?', ar: 'ما المواقع الثلاثة التي تستضيف هوائيات شبكة الفضاء العميق التابعة لناسا؟' },
    [{ en: 'California, Spain, and Australia', ar: 'كاليفورنيا وإسبانيا وأستراليا' }, { en: 'Cairo, Tokyo, and New York', ar: 'القاهرة وطوكيو ونيويورك' }, { en: 'Iceland, Chile, and India', ar: 'آيسلندا وتشيلي والهند' }], 0,
    { en: 'Goldstone, Madrid, and Canberra are spaced around Earth so at least one site can communicate with distant spacecraft.', ar: 'تتوزع محطات غولدستون ومدريد وكانبيرا حول الأرض ليبقى أحدها قادراً على التواصل مع المركبات البعيدة.' }, DSN),
  question('q-eclss-water', 'life-support',
    { en: 'What does the ECLSS Water Recovery System do?', ar: 'ما وظيفة نظام استعادة المياه ضمن ECLSS؟' },
    [{ en: 'Cleans and reuses wastewater and humidity condensate', ar: 'ينقّي مياه الصرف وتكاثف الرطوبة لإعادة استخدامها' }, { en: 'Makes water by burning cabin oxygen', ar: 'ينتج الماء بحرق أكسجين المقصورة' }, { en: 'Stores all water outside the station', ar: 'يخزن كل المياه خارج المحطة' }], 0,
    { en: 'The system recovers water from wastewater and cabin humidity, then processes it to meet strict purity standards.', ar: 'يستعيد النظام المياه من مياه الصرف ورطوبة المقصورة ثم يعالجها وفق معايير نقاء صارمة.' }, ECLSS),
  question('q-eclss-oxygen', 'life-support',
    { en: 'How does the station’s Oxygen Generation System make oxygen?', ar: 'كيف ينتج نظام توليد الأكسجين في المحطة الأكسجين؟' },
    [{ en: 'By splitting water using electrolysis', ar: 'بفصل الماء باستخدام التحليل الكهربائي' }, { en: 'By filtering nitrogen from cabin air', ar: 'بترشيح النيتروجين من هواء المقصورة' }, { en: 'By melting oxygen ice', ar: 'بإذابة جليد الأكسجين' }], 0,
    { en: 'Electrolysis separates water into oxygen and hydrogen; the oxygen is added to the cabin atmosphere.', ar: 'يفصل التحليل الكهربائي الماء إلى أكسجين وهيدروجين، ثم يضاف الأكسجين إلى هواء المقصورة.' }, ECLSS),
  question('q-mars-gravity', 'planetary-scout',
    { en: 'About how strong is gravity at the surface of Mars compared with Earth?', ar: 'ما مقدار جاذبية سطح المريخ تقريباً مقارنةً بالأرض؟' },
    [{ en: 'About 38% of Earth’s gravity', ar: 'نحو 38٪ من جاذبية الأرض' }, { en: 'About 100% of Earth’s gravity', ar: 'نحو 100٪ من جاذبية الأرض' }, { en: 'About 10% of Earth’s gravity', ar: 'نحو 10٪ من جاذبية الأرض' }], 0,
    { en: 'Mars surface gravity is a little over one-third of Earth’s, so a 100-pound object would weigh about 38 pounds there.', ar: 'جاذبية المريخ تزيد قليلاً على ثلث جاذبية الأرض؛ فيصبح وزن جسم وزنه 100 رطل نحو 38 رطلاً هناك.' }, MARS),
  question('q-mars-air', 'planetary-scout',
    { en: 'Which gas makes up most of the Martian atmosphere?', ar: 'ما الغاز الذي يشكل معظم الغلاف الجوي للمريخ؟' },
    [{ en: 'Carbon dioxide', ar: 'ثاني أكسيد الكربون' }, { en: 'Oxygen', ar: 'الأكسجين' }, { en: 'Hydrogen', ar: 'الهيدروجين' }], 0,
    { en: 'The Martian atmosphere is very thin and is composed mostly of carbon dioxide.', ar: 'الغلاف الجوي للمريخ رقيق جداً ويتكون في معظمه من ثاني أكسيد الكربون.' }, MARS),
  question('q-mars-day', 'planetary-scout',
    { en: 'How long is one Martian day, called a sol, approximately?', ar: 'كم تبلغ مدة اليوم المريخي، أو السول، تقريباً؟' },
    [{ en: '24 hours and 39 minutes', ar: '24 ساعة و39 دقيقة' }, { en: '12 hours', ar: '12 ساعة' }, { en: '48 hours', ar: '48 ساعة' }], 0,
    { en: 'A sol lasts about 24 hours and 39 minutes, only slightly longer than an Earth day.', ar: 'يستمر السول نحو 24 ساعة و39 دقيقة، أي أطول قليلاً من اليوم الأرضي.' }, MARS),
  question('q-mars-year', 'planetary-scout',
    { en: 'How long does Mars take to orbit the Sun once?', ar: 'كم يستغرق المريخ تقريباً ليكمل دورة واحدة حول الشمس؟' },
    [{ en: 'About 687 Earth days', ar: 'نحو 687 يوماً أرضياً' }, { en: 'About 365 Earth days', ar: 'نحو 365 يوماً أرضياً' }, { en: 'About 30 Earth days', ar: 'نحو 30 يوماً أرضياً' }], 0,
    { en: 'A Martian year is about 687 Earth days, nearly twice as long as an Earth year.', ar: 'تبلغ السنة المريخية نحو 687 يوماً أرضياً، أي قرابة ضعف السنة الأرضية.' }, MARS),
  question('q-rover-autonomy', 'rocket-engineer',
    { en: 'Why do Mars rovers use onboard autonomous navigation?', ar: 'لماذا تستخدم عربات المريخ الملاحة الذاتية على متنها؟' },
    [{ en: 'To choose safe paths while Earth signals are delayed', ar: 'لاختيار مسارات آمنة أثناء تأخر إشارات الأرض' }, { en: 'Because cameras cannot take pictures', ar: 'لأن الكاميرات لا تستطيع التقاط الصور' }, { en: 'To avoid communicating with Earth forever', ar: 'لتجنب التواصل مع الأرض نهائياً' }], 0,
    { en: 'Long communication delays mean rovers must detect hazards and make some driving decisions on their own.', ar: 'تأخر الاتصال الطويل يجعل العربات بحاجة إلى اكتشاف المخاطر واتخاذ بعض قرارات القيادة ذاتياً.' }, 'https://science.nasa.gov/mission/mars-2020-perseverance/'),
  question('q-perseverance-samples', 'planetary-scout',
    { en: 'What is Perseverance doing with selected Martian rock and soil samples?', ar: 'ماذا تفعل عربة Perseverance بعينات مختارة من صخور وتربة المريخ؟' },
    [{ en: 'Sealing and caching them for possible return to Earth', ar: 'تحفظها في أنابيب محكمة تمهيداً لاحتمال إعادتها إلى الأرض' }, { en: 'Releasing them into the atmosphere', ar: 'تطلقها في الغلاف الجوي' }, { en: 'Turning them into rocket fuel', ar: 'تحولها إلى وقود للصواريخ' }], 0,
    { en: 'Perseverance collects carefully selected samples and places sealed tubes on the surface as part of a sample-return campaign.', ar: 'تجمع Perseverance عينات مختارة بعناية وتضع أنابيب محكمة على السطح ضمن حملة لإعادة العينات.' }, 'https://science.nasa.gov/mission/mars-2020-perseverance/'),
  question('q-skycrane', 'rocket-engineer',
    { en: 'What lowered NASA’s Curiosity rover gently onto Mars in 2012?', ar: 'ما النظام الذي أنزل عربة Curiosity التابعة لناسا برفق على المريخ عام 2012؟' },
    [{ en: 'A rocket-powered sky crane and cables', ar: 'رافعة سماوية صاروخية وحبال' }, { en: 'A giant inflatable balloon', ar: 'بالون هوائي ضخم' }, { en: 'A solid metal ramp from orbit', ar: 'منحدر معدني صلب من المدار' }], 0,
    { en: 'The descent stage hovered with rockets and lowered Curiosity on nylon bridles before flying away.', ar: 'حلقت مرحلة الهبوط بمحركات صاروخية وأنزلت Curiosity بحبال نايلون ثم ابتعدت.' }, 'https://www.jpl.nasa.gov/missions/mars-science-laboratory-curiosity-rover-msl/'),
  question('q-dust-solar', 'solar-physicist',
    { en: 'Why can a long dust storm threaten a solar-powered Mars mission?', ar: 'لماذا قد تهدد عاصفة غبار طويلة مهمة مريخية تعمل بالطاقة الشمسية؟' },
    [{ en: 'Dust can reduce sunlight reaching solar panels', ar: 'قد يقلل الغبار ضوء الشمس الواصل إلى الألواح' }, { en: 'Dust makes the Sun move farther away', ar: 'يجعل الغبار الشمس تبتعد' }, { en: 'Dust stops radio waves permanently', ar: 'يوقف الغبار موجات الراديو نهائياً' }], 0,
    { en: 'Dust in the atmosphere and on panels can lower available solar power, so missions manage energy carefully.', ar: 'قد يقلل الغبار في الجو وعلى الألواح الطاقة الشمسية المتاحة، لذلك تدير المهمات الطاقة بحذر.' }, MARS),
  question('q-solar-flare', 'solar-physicist',
    { en: 'What is a solar flare?', ar: 'ما التوهج الشمسي؟' },
    [{ en: 'A sudden release of energy and radiation from the Sun', ar: 'إطلاق مفاجئ للطاقة والإشعاع من الشمس' }, { en: 'A shadow crossing the Moon', ar: 'ظل يعبر سطح القمر' }, { en: 'A new planet forming near the Sun', ar: 'كوكب جديد يتكون قرب الشمس' }], 0,
    { en: 'Solar flares are bursts of electromagnetic radiation associated with magnetic activity on the Sun.', ar: 'التوهجات الشمسية دفعات من الإشعاع الكهرومغناطيسي ترتبط بالنشاط المغناطيسي على الشمس.' }, SPACE_WEATHER),
  question('q-aurora', 'solar-physicist',
    { en: 'What produces many auroras near Earth’s polar regions?', ar: 'ما الذي ينتج كثيراً من الشفق القطبي قرب قطبي الأرض؟' },
    [{ en: 'Charged particles interacting with the upper atmosphere', ar: 'تفاعل جسيمات مشحونة مع طبقات الجو العليا' }, { en: 'Moonlight reflected by ice clouds', ar: 'ضوء القمر المنعكس عن سحب جليدية' }, { en: 'Volcanoes lighting the sky', ar: 'براكين تضيء السماء' }], 0,
    { en: 'Energetic charged particles guided by Earth’s magnetic environment excite gases in the upper atmosphere, producing light.', ar: 'تثير جسيمات مشحونة نشطة غازات الجو العليا، فتنتج أضواء الشفق.' }, 'https://science.nasa.gov/heliophysics/space-weather/auroras/'),
  question('q-neo-tracking', 'cosmic-observer',
    { en: 'What do astronomers compare to determine whether an asteroid may pass near Earth?', ar: 'ما الذي يقارنه الفلكيون لمعرفة ما إذا كان كويكب قد يمر قرب الأرض؟' },
    [{ en: 'Its measured orbit with Earth’s future position', ar: 'مداره المقاس مع موقع الأرض المتوقع' }, { en: 'Its color with the Moon’s phases', ar: 'لونه مع أطوار القمر' }, { en: 'Its temperature with Mars weather', ar: 'حرارته مع طقس المريخ' }], 0,
    { en: 'Repeated observations refine an asteroid’s orbit, allowing scientists to calculate possible close approaches.', ar: 'تحسن الملاحظات المتكررة حساب مدار الكويكب، ما يساعد على تقدير الاقترابات المحتملة.' }, 'https://science.nasa.gov/solar-system/asteroids/'),
  question('q-webb-infrared', 'cosmic-observer',
    { en: 'Which kind of light is the James Webb Space Telescope designed to observe primarily?', ar: 'أي نوع من الضوء صُمم تلسكوب جيمس ويب لرصده أساساً؟' },
    [{ en: 'Infrared', ar: 'الأشعة تحت الحمراء' }, { en: 'Radio waves only', ar: 'موجات الراديو فقط' }, { en: 'Ultraviolet only', ar: 'الأشعة فوق البنفسجية فقط' }], 0,
    { en: 'Webb is optimized for infrared observations, which help it study distant and cool objects.', ar: 'يُحسّن ويب رصد الأشعة تحت الحمراء لدراسة الأجرام البعيدة والباردة.' }, 'https://science.nasa.gov/mission/webb/'),
  question('q-hubble-ultraviolet', 'cosmic-observer',
    { en: 'Why can Hubble observe some ultraviolet light better than ground telescopes?', ar: 'لماذا يستطيع هابل رصد بعض الأشعة فوق البنفسجية أفضل من التلسكوبات الأرضية؟' },
    [{ en: 'It operates above most of Earth’s absorbing atmosphere', ar: 'يعمل فوق معظم طبقات الجو التي تمتصها' }, { en: 'Ultraviolet light exists only in space', ar: 'الأشعة فوق البنفسجية توجد في الفضاء فقط' }, { en: 'It uses no mirrors', ar: 'لا يستخدم مرايا' }], 0,
    { en: 'Earth’s atmosphere blocks much ultraviolet light, while Hubble observes from above most of that atmosphere.', ar: 'يحجب جو الأرض كثيراً من الأشعة فوق البنفسجية، بينما يرصدها هابل من خارج معظم الغلاف الجوي.' }, 'https://science.nasa.gov/mission/hubble/'),
  question('q-space-suit', 'life-support',
    { en: 'Which combination is part of a spacesuit’s life-support job?', ar: 'أي مجموعة تدخل ضمن مهام دعم الحياة في بدلة الفضاء؟' },
    [{ en: 'Pressure, oxygen, and temperature control', ar: 'الضغط والأكسجين والتحكم في الحرارة' }, { en: 'Making gravity and sunlight', ar: 'صنع الجاذبية وضوء الشمس' }, { en: 'Changing the astronaut’s mass', ar: 'تغيير كتلة رائد الفضاء' }], 0,
    { en: 'A spacesuit provides a pressurized environment, breathable oxygen, and thermal protection for the astronaut.', ar: 'توفر البدلة بيئة مضغوطة وأكسجيناً للتنفس وحماية حرارية لرائد الفضاء.' }, 'https://www.nasa.gov/humans-in-space/spacesuits/'),
  question('q-astronaut-exercise', 'space-biologist',
    { en: 'Why do astronauts exercise regularly during long stays in microgravity?', ar: 'لماذا يتمرن رواد الفضاء بانتظام خلال الإقامة الطويلة في انعدام الوزن؟' },
    [{ en: 'To help limit muscle and bone loss', ar: 'للمساعدة في الحد من فقدان العضلات والعظام' }, { en: 'To make the station orbit faster', ar: 'لزيادة سرعة مدار المحطة' }, { en: 'To create oxygen by running', ar: 'لإنتاج الأكسجين بالجري' }], 0,
    { en: 'Exercise equipment helps crew members counter some effects of living in microgravity, including muscle and bone loss.', ar: 'تساعد أجهزة التمرين الطاقم على مقاومة بعض آثار انعدام الوزن، ومنها فقدان العضلات والعظام.' }, NASA_SPACE),
  question('q-rocket-staging', 'rocket-engineer',
    { en: 'Why do many rockets discard an empty stage during flight?', ar: 'لماذا تتخلص صواريخ كثيرة من مرحلة فارغة أثناء الرحلة؟' },
    [{ en: 'To reduce mass after its propellant is used', ar: 'لتقليل الكتلة بعد استهلاك وقودها' }, { en: 'To create more gravity', ar: 'لإنشاء جاذبية إضافية' }, { en: 'To slow light signals', ar: 'لإبطاء إشارات الضوء' }], 0,
    { en: 'Dropping an empty stage removes dead weight so the remaining rocket can accelerate more efficiently.', ar: 'يسقط الصاروخ المرحلة الفارغة للتخلص من الكتلة غير المفيدة ومواصلة التسارع بكفاءة.' }, 'https://www.nasa.gov/learning-resources/what-is-a-rocket/'),
  question('q-rocket-oxidizer', 'rocket-engineer',
    { en: 'Why does a rocket carry an oxidizer along with its fuel?', ar: 'لماذا يحمل الصاروخ مؤكسداً إلى جانب الوقود؟' },
    [{ en: 'There is not enough oxygen in space to burn fuel', ar: 'لا يوجد في الفضاء أكسجين كافٍ لاحتراق الوقود' }, { en: 'The oxidizer is used as drinking water', ar: 'يستخدم المؤكسد كماء للشرب' }, { en: 'It makes the rocket invisible', ar: 'يجعل الصاروخ غير مرئي' }], 0,
    { en: 'Rockets carry both fuel and oxidizer because engines must burn propellant where atmospheric oxygen is unavailable.', ar: 'تحمل الصواريخ الوقود والمؤكسد لأن المحركات تحتاجهما للاحتراق حيث لا يتوفر أكسجين الجو.' }, 'https://www.nasa.gov/learning-resources/what-is-a-rocket/'),
  question('q-moon-gravity', 'planetary-scout',
    { en: 'About how strong is gravity on the Moon compared with Earth?', ar: 'ما مقدار الجاذبية على القمر مقارنةً بالأرض تقريباً؟' },
    [{ en: 'About one-sixth as strong', ar: 'نحو سدس جاذبية الأرض' }, { en: 'About twice as strong', ar: 'نحو ضعف جاذبية الأرض' }, { en: 'Exactly the same', ar: 'مساوية تماماً' }], 0,
    { en: 'The Moon’s surface gravity is about one-sixth of Earth’s, which is why astronauts can make long hops.', ar: 'جاذبية سطح القمر نحو سدس جاذبية الأرض، لذلك يستطيع الرواد القفز لمسافات أطول.' }, MOON),
  question('q-moon-cycle', 'planetary-scout',
    { en: 'About how long is one full lunar day-night cycle?', ar: 'كم تستغرق دورة نهار وليل قمرية كاملة تقريباً؟' },
    [{ en: 'About 29.5 Earth days', ar: 'نحو 29.5 يوماً أرضياً' }, { en: 'About 24 Earth hours', ar: 'نحو 24 ساعة أرضية' }, { en: 'About 365 Earth days', ar: 'نحو 365 يوماً أرضياً' }], 0,
    { en: 'A complete lunar cycle from sunrise to sunrise lasts roughly 29.5 Earth days.', ar: 'تستغرق دورة القمر الكاملة من شروق إلى الشروق التالي نحو 29.5 يوماً أرضياً.' }, MOON),
  question('q-mars-water', 'planetary-scout',
    { en: 'Where is much of the water known to remain on Mars today?', ar: 'أين يُعرف أن كثيراً من مياه المريخ ما زال موجوداً اليوم؟' },
    [{ en: 'Frozen as ice, including beneath the surface and at the poles', ar: 'متجمداً كجليد، ومنها ما تحت السطح وعند القطبين' }, { en: 'In large open oceans', ar: 'في محيطات مفتوحة واسعة' }, { en: 'Only as liquid rivers year-round', ar: 'في أنهار سائلة طوال العام فقط' }], 0,
    { en: 'Mars has water ice at its poles and underground; liquid water is not stable on most of the present surface.', ar: 'يوجد جليد الماء عند قطبي المريخ وتحت سطحه، ولا يستقر الماء السائل على معظم سطحه الحالي.' }, 'https://science.nasa.gov/mars/mars-water-and-the-search-for-life/'),
  question('q-isru', 'life-support',
    { en: 'What does in-situ resource utilization (ISRU) mean for space exploration?', ar: 'ماذا يعني استخدام الموارد المحلية (ISRU) في استكشاف الفضاء؟' },
    [{ en: 'Using materials found at the destination', ar: 'استخدام مواد موجودة في موقع الوصول' }, { en: 'Sending every supply from Earth', ar: 'إرسال كل الإمدادات من الأرض' }, { en: 'Recycling radio signals into food', ar: 'تحويل الإشارات الراديوية إلى طعام' }], 0,
    { en: 'ISRU means collecting and processing local resources, such as lunar ice or Martian atmospheric carbon dioxide.', ar: 'يعني ISRU جمع الموارد المحلية ومعالجتها، مثل جليد القمر أو ثاني أكسيد الكربون في جو المريخ.' }, 'https://www.nasa.gov/technology/in-situ-resource-utilization/'),
  question('q-plant-pillows', 'space-biologist',
    { en: 'What is inside a Veggie plant pillow on the International Space Station?', ar: 'ماذا يوجد داخل وسادة زراعة نباتات Veggie على محطة الفضاء؟' },
    [{ en: 'Growing media, nutrients, and seeds', ar: 'وسط زراعة ومغذيات وبذور' }, { en: 'Ordinary garden soil and worms', ar: 'تربة حديقة عادية وديدان' }, { en: 'Only compressed oxygen', ar: 'أكسجين مضغوط فقط' }], 0,
    { en: 'Veggie pillows hold seeds in a clay-based growing medium with fertilizer and help manage water around roots.', ar: 'تحتوي وسائد Veggie على بذور ووسط زراعة طيني ومغذيات، وتساعد على توزيع الماء حول الجذور.' }, VEGGIE),
  question('q-mars-thin-air', 'rocket-engineer',
    { en: 'Why do Mars landers use parachutes even though its atmosphere is thin?', ar: 'لماذا تستخدم مركبات الهبوط مظلات على المريخ رغم رقة غلافه الجوي؟' },
    [{ en: 'The atmosphere still provides some drag to slow descent', ar: 'يوفر الغلاف الجوي مقاومة تساعد على إبطاء الهبوط' }, { en: 'Parachutes work only in a vacuum', ar: 'تعمل المظلات في الفراغ فقط' }, { en: 'They are used to increase landing speed', ar: 'تستخدم لزيادة سرعة الهبوط' }], 0,
    { en: 'Mars’s thin atmosphere can still slow a spacecraft with aerodynamic drag, and parachutes are part of the descent system.', ar: 'يمكن لغلاف المريخ الرقيق إبطاء المركبة بمقاومة الهواء، وتكون المظلات جزءاً من نظام الهبوط.' }, 'https://www1.grc.nasa.gov/beginners-guide-to-aeronautics/mars/'),
  question('q-space-station-orbit', 'cosmic-observer',
    { en: 'Why does the International Space Station and its crew appear weightless?', ar: 'لماذا تبدو محطة الفضاء الدولية وطاقمها في حالة انعدام وزن؟' },
    [{ en: 'They are continuously falling around Earth together', ar: 'لأنها تسقط باستمرار حول الأرض مع طاقمها' }, { en: 'There is no gravity in low Earth orbit', ar: 'لعدم وجود جاذبية في المدار الأرضي المنخفض' }, { en: 'The station is beyond Earth’s gravity', ar: 'لأن المحطة خارج جاذبية الأرض' }], 0,
    { en: 'Earth’s gravity remains strong in low orbit; the station and crew are in continuous free fall around Earth.', ar: 'تبقى جاذبية الأرض قوية في المدار المنخفض، لكن المحطة والطاقم في سقوط حر مستمر حولها.' }, 'https://www.nasa.gov/international-space-station/'),
  question('q-moon-regolith', 'planetary-scout',
    { en: 'What is lunar regolith?', ar: 'ما المقصود بريغوليث القمر؟' },
    [{ en: 'The loose dust and broken rock covering the surface', ar: 'الغبار والصخور المفتتة التي تغطي السطح' }, { en: 'A layer of liquid water', ar: 'طبقة من الماء السائل' }, { en: 'The Moon’s magnetic core', ar: 'النواة المغناطيسية للقمر' }], 0,
    { en: 'Regolith is the loose layer of dust, soil, and fragmented rock covering the Moon.', ar: 'الريغوليث هو طبقة من الغبار والتربة وشظايا الصخور التي تغطي سطح القمر.' }, MOON),
  question('q-space-suit-purpose', 'life-support',
    { en: 'What is a primary job of a spacesuit during a spacewalk?', ar: 'ما الوظيفة الأساسية لبدلة الفضاء أثناء السير خارج المركبة؟' },
    [{ en: 'Provide pressure, oxygen, and temperature control', ar: 'توفير الضغط والأكسجين والتحكم في الحرارة' }, { en: 'Increase gravity around the astronaut', ar: 'زيادة الجاذبية حول رائد الفضاء' }, { en: 'Replace the spacecraft radio network', ar: 'استبدال شبكة اتصالات المركبة' }], 0,
    { en: 'A spacesuit acts as a small personal spacecraft, maintaining a pressurized and thermally controlled environment.', ar: 'تعمل بدلة الفضاء كمركبة شخصية صغيرة تحافظ على الضغط ودرجة حرارة مناسبة.' }, NASA_SPACE),
  question('q-solar-wind', 'solar-physicist',
    { en: 'What is the solar wind?', ar: 'ما الرياح الشمسية؟' },
    [{ en: 'A stream of charged particles flowing outward from the Sun', ar: 'تيار من الجسيمات المشحونة يتدفق مبتعداً عن الشمس' }, { en: 'Air moving through Earth’s atmosphere', ar: 'هواء يتحرك داخل الغلاف الجوي للأرض' }, { en: 'Light reflected from the Moon', ar: 'ضوء ينعكس عن القمر' }], 0,
    { en: 'The solar wind is a continuous flow of charged particles released from the Sun’s outer atmosphere.', ar: 'الرياح الشمسية تدفق مستمر من الجسيمات المشحونة المنبعثة من الغلاف الخارجي للشمس.' }, SPACE_WEATHER),
  question('q-deep-space-comms', 'cosmic-observer',
    { en: 'Why are large Deep Space Network antennas useful?', ar: 'لماذا تُعد هوائيات شبكة الفضاء العميق الكبيرة مفيدة؟' },
    [{ en: 'They can send and receive very faint signals across vast distances', ar: 'يمكنها إرسال واستقبال إشارات ضعيفة جداً عبر مسافات هائلة' }, { en: 'They shorten the speed-of-light delay', ar: 'تقلل تأخر سرعة الضوء' }, { en: 'They create oxygen for spacecraft', ar: 'تنتج الأكسجين للمركبات' }], 0,
    { en: 'Large sensitive antennas help communicate with distant spacecraft whose signals arrive extremely faint.', ar: 'تساعد الهوائيات الكبيرة والحساسة على التواصل مع المركبات البعيدة التي تصل إشاراتها ضعيفة جداً.' }, DSN),
]

export const QUIZ_ROUND_SIZE = 6
export const QUIZ_DATABASE_STORAGE_KEY = 'aster-odyssey.quiz-database.v1'
const MAX_RECENT_GENERATED_KEYS = 60

export interface QuizDatabaseProgress {
  nextRoundIndex: number
  recentGeneratedKeys: string[]
}

type StorageLike = Pick<Storage, 'getItem' | 'setItem'>

function getBrowserStorage(): StorageLike | null {
  try {
    return typeof window === 'undefined' ? null : window.localStorage
  } catch {
    return null
  }
}

function normalizeRoundIndex(index: number, bankLength: number, roundSize = QUIZ_ROUND_SIZE): number {
  if (bankLength <= 0 || roundSize <= 0 || bankLength < roundSize) return 0
  if (!Number.isFinite(index) || index < 0 || index >= bankLength) return 0
  const roundCount = Math.floor(bankLength / roundSize)
  const safeIndex = Math.trunc(index)
  const selectedRound = Math.floor(safeIndex / roundSize) % roundCount
  return selectedRound * roundSize
}

export function getQuizRoundQuestions(
  questions: SpaceQuizQuestion[],
  startIndex: number,
  roundSize = QUIZ_ROUND_SIZE,
): SpaceQuizQuestion[] {
  if (questions.length === 0 || roundSize <= 0) return []
  const size = Math.min(Math.trunc(roundSize), questions.length)
  const start = normalizeRoundIndex(startIndex, questions.length, size)
  return Array.from({ length: size }, (_, offset) => questions[(start + offset) % questions.length])
}

export function getNextQuizRoundIndex(currentIndex: number, bankLength: number, roundSize = QUIZ_ROUND_SIZE): number {
  if (bankLength < roundSize || roundSize <= 0) return 0
  return normalizeRoundIndex(normalizeRoundIndex(currentIndex, bankLength, roundSize) + roundSize, bankLength, roundSize)
}

export function loadQuizDatabaseProgress(
  bankLength: number,
  storage: StorageLike | null = getBrowserStorage(),
): QuizDatabaseProgress {
  if (!storage) return { nextRoundIndex: 0, recentGeneratedKeys: [] }
  try {
    const parsed = JSON.parse(storage.getItem(QUIZ_DATABASE_STORAGE_KEY) ?? 'null') as Partial<QuizDatabaseProgress> | null
    const keys = Array.isArray(parsed?.recentGeneratedKeys)
      ? parsed.recentGeneratedKeys.filter((key): key is string => typeof key === 'string').slice(-MAX_RECENT_GENERATED_KEYS)
      : []
    return {
      nextRoundIndex: normalizeRoundIndex(Number(parsed?.nextRoundIndex) || 0, bankLength),
      recentGeneratedKeys: keys,
    }
  } catch {
    return { nextRoundIndex: 0, recentGeneratedKeys: [] }
  }
}

export function saveQuizDatabaseProgress(
  progress: QuizDatabaseProgress,
  storage: StorageLike | null = getBrowserStorage(),
): void {
  if (!storage) return
  try {
    storage.setItem(QUIZ_DATABASE_STORAGE_KEY, JSON.stringify({
      nextRoundIndex: progress.nextRoundIndex,
      recentGeneratedKeys: progress.recentGeneratedKeys.slice(-MAX_RECENT_GENERATED_KEYS),
    }))
  } catch {
    // The quiz remains usable if browser storage is unavailable or full.
  }
}
