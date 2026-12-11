import { useEffect, useMemo, useState } from 'react'
import {
  generateAiCrisisMission,
  loadAdaptiveMastery,
  previewAiCrisisMission,
  type AiMissionDestination,
  type AiMissionDifficulty,
  type AiMissionHazard,
} from '../../science/aiCommandEngine'
import type { BotLanguage } from '../../science/astroBotService'
import type { MissionLevel } from '../../game/types'
import { ArrowRightIcon, PlanetIcon, SignalIcon, SunIcon } from './icons'
import { StemCertificateModal } from './StemCertificateModal'

interface LiveBriefingPayload {
  mode: 'live-nasa' | 'verified-snapshot'
  updatedAt: string
  sourceStatus?: {
    apod: 'live' | 'fallback'
    donki: 'live' | 'fallback'
    neows: 'live' | 'fallback'
  }
  apod: {
    title: string
    date: string
    explanation: string
    url: string
    mediaType: string
  }
  spaceWeather: {
    flaresLast7Days: number
    strongestFlare: string
    cmesLast7Days: number
    alertLevel: 'QUIET' | 'MODERATE' | 'ELEVATED'
  }
  asteroidsToday: {
    count: number
    hazardousCount: number
    closestName: string
    closestMissKm: number
  }
  aiSummaryEn: string
  aiSummaryAr: string
}

const DEFAULT_BRIEFING: LiveBriefingPayload = {
  mode: 'verified-snapshot',
  updatedAt: new Date().toISOString(),
  sourceStatus: {
    apod: 'fallback',
    donki: 'fallback',
    neows: 'fallback',
  },
  apod: {
    title: 'Perseverance & Jezero Crater Ancient River Delta',
    date: 'NASA Archive',
    explanation:
      'NASA’s Perseverance rover studies sedimentary layers left by an ancient Martian lake inside Jezero Crater.',
    url: 'https://science.nasa.gov/mission/mars-2020-perseverance/',
    mediaType: 'link',
  },
  spaceWeather: {
    flaresLast7Days: 6,
    strongestFlare: 'M3.5',
    cmesLast7Days: 14,
    alertLevel: 'MODERATE',
  },
  asteroidsToday: {
    count: 11,
    hazardousCount: 1,
    closestName: '2018 NE1',
    closestMissKm: 6385660,
  },
  aiSummaryEn:
    'NASA DONKI & NeoWs AI Briefing: Moderate solar activity (peak M3.5 flare) with nominal planetary defense tracking — keep storm-shelter power margins healthy!',
  aiSummaryAr:
    'نشرة ناسا الذكية (DONKI و NeoWs): نشاط شمسي متوسط (أقوى توهج M3.5) وتتبع مستقر للكويكبات القريبة من الأرض — حافظ على احتياطي طاقة لملجأ الإشعاع!',
}

interface NasaLiveAndAiLabProps {
  completedCount: number
  totalCampaign: number
  onLaunchAiMission: (level: MissionLevel) => void
}

function formatFreshnessTimestamp(raw: string | undefined, lang: BotLanguage): string {
  const cleaned = typeof raw === 'string' ? raw.trim() : ''
  if (cleaned) {
    const parsed = Date.parse(cleaned)
    if (!Number.isNaN(parsed)) {
      try {
        return new Date(parsed).toLocaleString(lang === 'ar' ? 'ar-EG' : 'en-US', {
          dateStyle: 'medium',
          timeStyle: 'short',
        })
      } catch {
        return cleaned
      }
    }
    return cleaned
  }
  return lang === 'ar' ? 'لقطة مرجعية موثّقة من ناسا' : 'Verified NASA Snapshot'
}

export function NasaLiveAndAiLab({
  completedCount,
  totalCampaign,
  onLaunchAiMission,
}: NasaLiveAndAiLabProps) {
  const [lang, setLang] = useState<BotLanguage>('en')
  const [briefing, setBriefing] = useState<LiveBriefingPayload>(DEFAULT_BRIEFING)
  const [isCertOpen, setIsCertOpen] = useState(false)

  // AI Crisis Lab Controls
  const [destination, setDestination] = useState<AiMissionDestination>('mars-canyon')
  const [hazard, setHazard] = useState<AiMissionHazard>('solar-storm')
  const [difficulty, setDifficulty] = useState<AiMissionDifficulty>('Advanced')

  const blueprintPreview = useMemo(
    () => previewAiCrisisMission({ destination, hazard, difficulty }),
    [destination, hazard, difficulty],
  )

  useEffect(() => {
    let active = true
    fetch('/api/v1/nasa-live')
      .then((r) => (r.ok ? r.json() : null))
      .then((data: LiveBriefingPayload | null) => {
        if (active && data && data.spaceWeather && data.asteroidsToday) {
          setBriefing(data)
        }
      })
      .catch(() => {
        // Keep verified fallback silently
      })
    return () => {
      active = false
    }
  }, [])

  const handleGenerateAndLaunch = () => {
    const customMission = generateAiCrisisMission({ destination, hazard, difficulty })
    onLaunchAiMission(customMission)
  }

  return (
    <div className="ai-suite-stack">
      {/* 1. Live NASA Open-Data Space Weather & APOD AI Briefing */}
      <section className="nasa-live-bar" dir={lang === 'ar' ? 'rtl' : 'ltr'} aria-label="Live NASA Space Weather AI Briefing">
        <div className="nasa-live-bar__top">
          <div className="nasa-live-bar__title">
            <span className={`nasa-live-dot ${briefing.mode === 'live-nasa' ? 'nasa-live-dot--live' : ''}`} />
            <strong>
              {briefing.mode === 'live-nasa'
                ? lang === 'ar'
                  ? 'بث ناسا المفتوح المباشر · AI BRIEFING'
                  : 'LIVE NASA OPEN-DATA · AI BRIEFING'
                : lang === 'ar'
                  ? 'نشرة ناسا الذكية (DONKI + NeoWs + APOD)'
                  : 'NASA AI SPACE WEATHER BRIEFING'}
            </strong>
          </div>
          <div className="nasa-live-bar__actions">
            <button
              type="button"
              className="ai-mini-pill-btn"
              onClick={() => setLang((l) => (l === 'en' ? 'ar' : 'en'))}
            >
              {lang === 'en' ? 'عربي' : 'EN'}
            </button>
            <button
              type="button"
              className="ai-mini-pill-btn ai-mini-pill-btn--accent"
              onClick={() => setIsCertOpen(true)}
            >
              🎓 {lang === 'ar' ? 'شهادة STEM بالـ AI' : 'AI STEM Certificate'}
            </button>
          </div>
        </div>

        <div className="nasa-live-bar__signals" aria-label="Space weather and asteroid tracking summary">
          <div className="nasa-signal-card nasa-signal-card--solar">
            <span className="nasa-signal-card__label"><SunIcon size={13} /> {lang === 'ar' ? 'النشاط الشمسي · آخر ٧ أيام' : 'SOLAR ACTIVITY · 7 DAYS'}</span>
            <strong>{briefing.spaceWeather.flaresLast7Days} <small>{lang === 'ar' ? 'توهجات' : 'flares'}</small></strong>
            <span>{lang === 'ar' ? `الأقوى ${briefing.spaceWeather.strongestFlare}` : `Peak intensity ${briefing.spaceWeather.strongestFlare}`}</span>
          </div>
          <div className="nasa-signal-card nasa-signal-card--asteroid">
            <span className="nasa-signal-card__label"><PlanetIcon size={13} /> {lang === 'ar' ? 'مراقبة الأجسام القريبة' : 'NEAR-EARTH OBJECT WATCH'}</span>
            <strong>{briefing.asteroidsToday.count} <small>{lang === 'ar' ? 'أجسام' : 'tracked'}</small></strong>
            <span>{lang === 'ar' ? `أقرب مرور: ${(briefing.asteroidsToday.closestMissKm / 1_000_000).toFixed(2)} مليون كم` : `Closest pass ${ (briefing.asteroidsToday.closestMissKm / 1_000_000).toFixed(2)}M km`}</span>
          </div>
          <p className="nasa-live-bar__summary">{lang === 'ar' ? briefing.aiSummaryAr : briefing.aiSummaryEn}</p>
        </div>

        <div className="nasa-live-bar__footer">
          <a href={briefing.apod.url} target="_blank" rel="noopener noreferrer">
            <SignalIcon size={12} />
            <span><small>{lang === 'ar' ? 'من أرشيف ناسا اليوم' : 'FROM NASA’S ARCHIVE'}</small>{briefing.apod.title}</span>
            <span aria-hidden="true">↗</span>
          </a>
          <span>
            {lang === 'ar'
              ? `مستوى نشاط الشمس: ${briefing.spaceWeather.alertLevel} · أقرب كويكب: ${(briefing.asteroidsToday.closestMissKm / 1_000_000).toFixed(2)} مليون كم`
              : `Solar Alert: ${briefing.spaceWeather.alertLevel} · Closest NEO: ${(briefing.asteroidsToday.closestMissKm / 1_000_000).toFixed(2)}M km`}
          </span>
        </div>

        <div className="nasa-freshness-strip" aria-label="NASA data freshness status">
          <span className={`nasa-freshness-pill ${briefing.mode === 'live-nasa' ? 'nasa-freshness-pill--live' : 'nasa-freshness-pill--fallback'}`}>
            {briefing.mode === 'live-nasa'
              ? lang === 'ar'
                ? '🟢 مصدر مباشر: NASA APIs'
                : '🟢 LIVE · NASA Open APIs'
              : lang === 'ar'
                ? '🟡 لقطة مرجعية محفوظة (Fallback)'
                : '🟡 FALLBACK · Verified NASA Snapshot'}
          </span>
          <span className="nasa-source-list">
            {[['APOD', briefing.sourceStatus?.apod], ['DONKI', briefing.sourceStatus?.donki], ['NeoWs', briefing.sourceStatus?.neows]].map(([source, status]) => (
              <span className="nasa-source" key={source}>
                <i className={status === 'live' ? 'nasa-source__dot nasa-source__dot--live' : 'nasa-source__dot'} />
                <strong>{source}</strong>
                <small>{lang === 'ar' ? status === 'live' ? 'مباشر' : 'لقطة' : status === 'live' ? 'LIVE' : 'SNAPSHOT'}</small>
              </span>
            ))}
          </span>
          <span className="nasa-updated-at">
            {lang === 'ar' ? 'آخر تحديث: ' : 'Last updated: '}
            <strong>{formatFreshnessTimestamp(briefing.updatedAt, lang)}</strong>
          </span>
        </div>
      </section>

      {/* 2. Pro AI Procedural Crisis Lab with Live NASA Blueprint Preview */}
      <section className="ai-crisis-lab" aria-labelledby="ai-crisis-lab-title">
        <div className="ai-crisis-lab__header">
          <div className="ai-crisis-lab__header-copy">
            <div className="ai-crisis-lab__kicker">
              <span>SCENARIO DESIGN</span>
              <i />
              <small>36 combinations · 3 phases</small>
            </div>
            <h2 id="ai-crisis-lab-title">Build a mission around one crisis.</h2>
            <p>Choose where it happens, what goes wrong, and how difficult the response should be.</p>
          </div>
          <div className="ai-crisis-lab__format">
            <span>MISSION FORMAT</span>
            <strong>Three-phase response</strong>
            <small>Ends with a flight director debrief</small>
          </div>
        </div>

        <div className="ai-crisis-lab__controls">
          <label className="ai-lab-field">
            <span><i>01</i> Destination</span>
            <select
              value={destination}
              onChange={(e) => setDestination(e.target.value as AiMissionDestination)}
            >
              <option value="mars-canyon">Valles Marineris (Mars · 0.38G)</option>
              <option value="lunar-south-pole">Shackleton Crater (Moon · -200°C)</option>
              <option value="earth-orbit">LEO Orbital Station (28,000 km/h)</option>
            </select>
          </label>

          <label className="ai-lab-field">
            <span><i>02</i> Crisis scenario</span>
            <select
              value={hazard}
              onChange={(e) => setHazard(e.target.value as AiMissionHazard)}
            >
              <option value="solar-storm">X4.2 Solar Flare &amp; SEP Surge (DONKI)</option>
              <option value="life-support-leak">ECLSS Pressure &amp; Brine Cascade (MOXIE)</option>
              <option value="dust-blackout">Tau-4.5 Dust Blackout &amp; -95°C Night (MEDA)</option>
              <option value="orbital-debris">High-Speed Conjunction Pc Alert (CARA)</option>
            </select>
          </label>

          <label className="ai-lab-field">
            <span><i>03</i> Difficulty</span>
            <select
              value={difficulty}
              onChange={(e) => setDifficulty(e.target.value as AiMissionDifficulty)}
            >
              <option value="Intermediate">Intermediate</option>
              <option value="Advanced">Advanced</option>
              <option value="Capstone">Capstone (Extreme)</option>
            </select>
          </label>

          <button
            type="button"
            className="primary-button ai-lab-launch-btn"
            onClick={handleGenerateAndLaunch}
          >
            <span>Begin mission</span> <ArrowRightIcon size={16} />
          </button>
        </div>

        {/* Live Mission Blueprint Preview */}
        <div className="ai-lab-preview">
          <div className="ai-lab-preview__meta">
            <div className="ai-lab-preview__identity">
              <span className="ai-lab-preview__overline"><i /> LIVE SCENARIO PREVIEW</span>
              <strong>{blueprintPreview.missionTitle}</strong>
            </div>
            <span className="ai-lab-env-pill">{blueprintPreview.environmentTag}</span>
            <div className="ai-lab-datasets" aria-label="Reference datasets">
              {blueprintPreview.nasaDatasets.map((ds) => (
                <span key={ds} className="ai-lab-dataset-tag">
                  {ds}
                </span>
              ))}
            </div>
          </div>
          <ol className="ai-lab-phases">
            {blueprintPreview.phaseHeadlines.map((headline, idx) => (
              <li key={idx}>
                <span className="ai-lab-phase-num">0{idx + 1}<small>{['DETECT', 'RESPOND', 'RECOVER'][idx]}</small></span>
                <span className="ai-lab-phase-copy">{headline}</span>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* Luxury Popup-Free In-App AI STEM Certificate Modal */}
      <StemCertificateModal
        isOpen={isCertOpen}
        onClose={() => setIsCertOpen(false)}
        completedCount={completedCount}
        totalCampaign={totalCampaign}
        mastery={loadAdaptiveMastery()}
      />
    </div>
  )
}

