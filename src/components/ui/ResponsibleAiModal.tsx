import { useEffect, useState } from 'react'
import type { BotLanguage } from '../../science/astroBotService'
import { ShieldIcon, SparkIcon } from './icons'

interface ResponsibleAiModalProps {
  isOpen: boolean
  onClose: () => void
}

const MODEL_DISCLOSURES = [
  {
    name: 'Google Gemini (gemini-3.5-flash-lite → gemini-3-flash-preview → gemini-2.5-flash)',
    roleEn: 'Ordered 3-model live bilingual LLM cascade via /api/v1/ask-astro-bot with automatic failover to zero-key Wikipedia & NASA APIs.',
    roleAr: 'سلسلة ذكاء اصطناعي حية مرتّبة من 3 نماذج عبر /api/v1/ask-astro-bot مع تحويل تلقائي إلى ويكيبيديا ومكتبة ناسا بدون مفتاح.',
    privacyEn: 'Sends question, mission context, 0–100 game bars, spacecraft summary (in Xploration), and up to last 6 chat turns via POST (private, no-store); server applies best-effort email/phone redaction across all outbound text fields (avoid entering personal info).',
    privacyAr: 'يُرسل السؤال، سياق المهمة، موارد اللعبة (0–100)، ملخص المركبة عند وجوده، وآخر 6 رسائل محادثة عبر POST (بدون تخزين مؤقت عام) مع تنقية تلقائية للبريد/الهاتف في جميع الحقول النصية المرسلة (تجنّب إدخال بيانات شخصية).',
  },
  {
    name: 'NASA Open APIs (APOD · CCMC DONKI · JPL NeoWs · NASA Images)',
    roleEn: 'Real-time space weather flares, asteroid tracking, Astronomy Picture of the Day, and verified NASA science library.',
    roleAr: 'توهجات الشمس الحية، تتبع الكويكبات، صورة اليوم الفلكية، ومكتبة ناسا العلمية.',
    privacyEn: 'Read-only public NASA endpoints via /api/v1/nasa-live with explicit Live/Snapshot badges.',
    privacyAr: 'واجهات ناسا العامة للقراءة فقط مع توضيح حالة Live أو Snapshot لكل مصدر.',
  },
  {
    name: 'Wikipedia REST API (AR & EN)',
    roleEn: 'Zero-key open-knowledge encyclopedia escalation for unfamiliar questions with clickable citations.',
    roleAr: 'موسوعة علمية مفتوحة (عربي وإنجليزي) للإجابة عن الأسئلة الجديدة بروابط مصادر موثّقة.',
    privacyEn: 'Search query only; zero cookies or user tracking.',
    privacyAr: 'نص البحث العلمي فقط بدون أي تتبع أو ملفات تعريف.',
  },
  {
    name: 'Client-Side AI Engines (TypeScript)',
    roleEn: '92×2 Bilingual NASA/CSA KB, Fuzzy Typo Predictor, Adaptive Gameplay Director, AI Risk Scan, Passing-Path Solver, Xploration Auto-Optimizer & Adaptive STEM Quiz.',
    roleAr: 'موسوعة ناسا (92×2)، متوقّع الأخطاء الإملائية، المخرج التكيّفي، تحليل المخاطر، مسار النجاح، محسّن المركبات، والاختبار التكيّفي.',
    privacyEn: '100% local in-browser execution — works offline with zero server cost.',
    privacyAr: 'يعمل 100% محلياً داخل المتصفح بدون إرسال بيانات أو تكلفة خوادم.',
  },
  {
    name: 'Browser Web Speech API & HTML5 Canvas',
    roleEn: 'Hands-free voice commands, native OS English speech synthesis, custom helmet visor photo framing, and 1600×1130 HD STEM Certificate export.',
    roleAr: 'الأوامر الصوتية، والنطق الإنجليزي المحلي، وتركيب صورة الخوذة، وتصدير الشهادة بجودة HD.',
    privacyEn: 'All camera photos and certificates stay 100% on-device in localStorage/Canvas.',
    privacyAr: 'كل صور الكاميرا والشهادات تبقى 100% على جهازك ولا تُرفع لأي خادم.',
  },
  {
    name: 'Gemini 3.8 Flash-Lite TTS → Flash TTS (Arabic) & Google Translate fallback',
    roleEn: 'Arabic tries low-latency Gemini 3.8 Flash-Lite TTS first, then full Gemini 3.8 Flash TTS, both with Egyptian Arabic delivery, before Google Translate TTS. English uses a matching browser voice, falling back to Google Translate TTS when none is available. AstroBot can also request a fresh bilingual NASA-grounded quiz question from Gemini.',
    roleAr: 'تبدأ العربية بنموذج Gemini 3.8 Flash-Lite TTS الأقل زمنًا للاستجابة، ثم Gemini 3.8 Flash TTS الكامل، وكلاهما بأداء مصري، ثم Google Translate كاحتياطي. ويستخدم الإنجليزي صوت المتصفح المطابق، ثم Google Translate عند عدم توفره. كما يمكن لـ AstroBot طلب سؤال جديد ثنائي اللغة مستند إلى ناسا من Gemini.',
    privacyEn: 'POST /api/v1/tts (private, no-store) sends up to 1200 characters of the selected read-aloud text when you hover over, focus, or activate its control so audio can be ready sooner; common email and phone patterns are removed before it reaches the speech provider. Quiz generation sends only the selected science domain and language. Generated clips stay in browser memory for up to five minutes and are never saved to storage.',
    privacyAr: 'يرسل POST /api/v1/tts (بدون تخزين مؤقت عام) ما يصل إلى 1200 حرف من النص المحدد للاستماع عند تمرير المؤشر فوق زر الصوت أو الانتقال إليه بلوحة المفاتيح أو تفعيله، حتى يصبح الصوت جاهزًا أسرع. تُحذف أنماط البريد الإلكتروني وأرقام الهاتف الشائعة قبل إرسال النص لمزود الصوت. ولا يرسل طلب توليد الاختبار إلا المجال العلمي واللغة المحددين. تبقى المقاطع المُولّدة في ذاكرة المتصفح حتى خمس دقائق ولا تُحفظ في التخزين الدائم.',
  },
]

export function ResponsibleAiModal({ isOpen, onClose }: ResponsibleAiModalProps) {
  const [lang, setLang] = useState<BotLanguage>('en')

  useEffect(() => {
    if (!isOpen) return
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [isOpen, onClose])

  if (!isOpen) return null

  return (
    <div
      className="responsible-ai-backdrop"
      role="presentation"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose()
      }}
    >
      <section
        className="responsible-ai-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="responsible-ai-title"
        dir={lang === 'ar' ? 'rtl' : 'ltr'}
      >
        <header className="responsible-ai-modal__header">
          <div>
            <span className="section-kicker">
              <ShieldIcon size={13} />{' '}
              {lang === 'ar' ? 'الذكاء الاصطناعي المسؤول والشفافية' : 'RESPONSIBLE AI · TRANSPARENCY & DISCLOSURE'}
            </span>
            <h2 id="responsible-ai-title">
              {lang === 'ar'
                ? 'سياسة الخصوصية وحدود النظام والإفصاح التقني'
                : 'Privacy, Fairness, System Limits & Model Disclosure'}
            </h2>
          </div>
          <div className="responsible-ai-modal__actions">
            <button
              type="button"
              className="ai-mini-pill-btn"
              onClick={() => setLang((l) => (l === 'en' ? 'ar' : 'en'))}
            >
              {lang === 'en' ? 'عربي' : 'EN'}
            </button>
            <button
              type="button"
              className="ai-mini-pill-btn"
              onClick={onClose}
              aria-label="Close Responsible AI dialog"
            >
              ✕
            </button>
          </div>
        </header>

        <div className="responsible-ai-grid">
          <article className="responsible-ai-card">
            <h3>🔒 {lang === 'ar' ? 'خصوصية البيانات (100% محلياً)' : 'Data Privacy & On-Device Safety'}</h3>
            <p>
              {lang === 'ar'
                ? 'لا يطلب Aster Odyssey إنشاء حسابات ولا يضيف ملفات تتبع إعلاني؛ تقدمك وشاراتك وصورة خوذة رائد الفضاء تُحفظ وتُعالج محلياً داخل المتصفح (Canvas & localStorage). عند التصعيد عبر POST /api/v1/ask-astro-bot تُرسل نص السؤال، سياق المهمة، موارد اللعبة (0–100)، ملخص المركبة عند وجوده، وآخر 6 رسائل من المحادثة؛ وعند تمرير المؤشر على زر الصوت أو الانتقال إليه بلوحة المفاتيح أو تفعيله، يرسل POST /api/v1/tts نص القراءة (≤1200 حرف) لتجهيز الصوت. ويرسل توليد سؤال الاختبار المجال العلمي واللغة فقط. يطبّق الخادم تنقية تلقائية لأنماط البريد الإلكتروني وأرقام الهواتف الشائعة عبر الحقول النصية، وتبقى المقاطع الصوتية في ذاكرة المتصفح حتى خمس دقائق فقط، دون حفظ دائم. ننصح بعدم إدخال بيانات شخصية حساسة.'
                : 'Aster Odyssey requires no accounts and uses no ad trackers; mission progress, badges, and helmet-visor photos stay local in your browser (Canvas & localStorage). Escalating via POST /api/v1/ask-astro-bot transmits the question, mission context, 0–100 game bars, spacecraft summary (when present), and up to the last 6 chat turns; hovering over, focusing, or activating a read-aloud control sends up to 1200 characters to POST /api/v1/tts (private, no-store) so audio can be ready sooner. Quiz generation sends only the selected science domain and language. The server applies best-effort email/phone redaction across text fields, though free-text prompts are not guaranteed PII-free. Generated audio is held only in browser memory for up to five minutes and is never persisted. Please avoid entering personal data.'}
            </p>
          </article>

          <article className="responsible-ai-card">
            <h3>⚖️ {lang === 'ar' ? 'العدالة اللغوية وتوثيق المصادر' : 'Bilingual Fairness & Grounded Evidence'}</h3>
            <p>
              {lang === 'ar'
                ? 'موسوعة ناسا متكافئة 100% بالعربية والإنجليزية (بما فيها العامية المصرية وتصحيح الأخطاء الإملائية)، ويتحقق AstroBot من أن كل رابط مصدر قادم من الخادم يبدأ بـ https:// (مع الرجوع لمراجع ناسا الموثّقة عند غياب الروابط)، علماً أن الفحص يتحقق من صيغة الرابط وليس من محتوى الصفحة لحظياً.'
                : 'Equal first-class Arabic (including Egyptian Arabic & typo resilience) and English access across 92×2 NASA/CSA references. AstroBot enforces an https:// URL format check on external source links (falling back to curated NASA links when missing), noting that it validates link format rather than verifying live page content.'}
            </p>
          </article>

          <article className="responsible-ai-card">
            <h3>🧭 {lang === 'ar' ? 'حدود النظام والتحكم البشري' : 'System Limits & Human-in-the-Loop'}</h3>
            <p>
              {lang === 'ar'
                ? 'أشرطة موارد القاعدة (0–100) هي مؤشرات محاكاة تعليمية وليست قياسات حية من مركبات ناسا الحقيقية، وبطاقة NASA توضح صراحةً حالة Live أو Snapshot لكل مصدر. جميع أنظمة الذكاء الاصطناعي استشارية ويبقى القرار النهائي دائماً بيد المتدرب.'
                : 'In-game colony bars (0–100) are educational simulation indicators—never presented as live spacecraft telemetry—and NASA feeds explicitly label Live vs. Snapshot status. All AI tools (Adaptive Director, Risk Scan, Passing-Path Solver, Optimizer) are advisory, keeping the human learner in command.'}
            </p>
          </article>

          <article className="responsible-ai-card">
            <h3>🌍 {lang === 'ar' ? 'الاستدامة وأهداف الأمم المتحدة' : 'Sustainability & UN SDG Alignment'}</h3>
            <p>
              {lang === 'ar'
                ? 'يدعم المشروع أهداف الأمم المتحدة: SDG 4 (التعليم الجيد المجاني عبر المتصفح)، SDG 9 (الابتكار وهندسة الأنظمة)، وSDG 13 (الاستدامة وإعادة تدوير المياه والطاقة النظيفة) بتكلفة تشغيل صفرية للمدارس.'
                : 'Directly supports UN SDGs 4 (free, zero-install bilingual STEM education), 9 (aerospace systems innovation), and 13 (closed-loop water recycling, solar energy & sustainable hydroponics) with a resilient $0/month zero-key fallback architecture for schools.'}
            </p>
          </article>
        </div>

        <div className="responsible-ai-disclosure">
          <h3>
            <SparkIcon size={14} />{' '}
            {lang === 'ar'
              ? 'الإفصاح الكامل عن النماذج والأدوات وواجهات البرمجة المستخدمة'
              : 'Full Disclosure of Models, Tools & APIs Used'}
          </h3>
          <div className="responsible-ai-table-wrap">
            <table className="responsible-ai-table">
              <thead>
                <tr>
                  <th>{lang === 'ar' ? 'الأداة / الموديل / API' : 'Model / Tool / API'}</th>
                  <th>{lang === 'ar' ? 'الدور في Aster Odyssey' : 'Role in Aster Odyssey'}</th>
                  <th>{lang === 'ar' ? 'نطاق البيانات والخصوصية' : 'Data & Privacy Scope'}</th>
                </tr>
              </thead>
              <tbody>
                {MODEL_DISCLOSURES.map((item) => (
                  <tr key={item.name}>
                    <td><strong>{item.name}</strong></td>
                    <td>{lang === 'ar' ? item.roleAr : item.roleEn}</td>
                    <td>{lang === 'ar' ? item.privacyAr : item.privacyEn}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>
    </div>
  )
}

