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
import { ArrowRightIcon, PlanetIcon, SignalIcon, SparkIcon, SunIcon } from './icons'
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
            <span className="nasa-live-chip">
              <SunIcon size={12} />{' '}
              {lang === 'ar'
                ? `${briefing.spaceWeather.flaresLast7Days} توهجات شمسية (${briefing.spaceWeather.strongestFlare})`
                : `${briefing.spaceWeather.flaresLast7Days} Flares (${briefing.spaceWeather.strongestFlare})`}
            </span>
            <span className="nasa-live-chip">
              <PlanetIcon size={12} />{' '}
              {lang === 'ar'
                ? `${briefing.asteroidsToday.count} أجسام قريبة من الأرض (${briefing.asteroidsToday.closestName})`
                : `${briefing.asteroidsToday.count} NEOs (${briefing.asteroidsToday.closestName})`}
            </span>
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

        <p className="nasa-live-bar__summary">
          {lang === 'ar' ? briefing.aiSummaryAr : briefing.aiSummaryEn}
        </p>

        <div className="nasa-live-bar__footer">
          <a href={briefing.apod.url} target="_blank" rel="noopener noreferrer">
            <SignalIcon size={12} /> {lang === 'ar' ? 'صورة ناسا الفلكية لليوم (APOD): ' : 'APOD: '}{briefing.apod.title} ↗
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
          <span>
            {lang === 'ar' ? 'المصادر: ' : 'Sources: '}
            <strong>APOD</strong> ({lang === 'ar' ? briefing.sourceStatus?.apod === 'live' ? 'مباشر' : 'لقطة' : briefing.sourceStatus?.apod === 'live' ? 'Live' : 'Snapshot'}) ·{' '}
            <strong>DONKI</strong> ({lang === 'ar' ? briefing.sourceStatus?.donki === 'live' ? 'مباشر' : 'لقطة' : briefing.sourceStatus?.donki === 'live' ? 'Live' : 'Snapshot'}) ·{' '}
            <strong>NeoWs</strong> ({lang === 'ar' ? briefing.sourceStatus?.neows === 'live' ? 'مباشر' : 'لقطة' : briefing.sourceStatus?.neows === 'live' ? 'Live' : 'Snapshot'})
          </span>
          <span>
            {lang === 'ar' ? 'آخر تحديث: ' : 'Last updated: '}
            <strong>{formatFreshnessTimestamp(briefing.updatedAt, lang)}</strong>
          </span>
        </div>
      </section>

      {/* 2. Pro AI Procedural Crisis Lab with Live NASA Blueprint Preview */}
      <section className="ai-crisis-lab" aria-labelledby="ai-crisis-lab-title">
        <div className="ai-crisis-lab__header">
          <div>
            <span className="eyebrow">
              <SparkIcon size={12} /> AI PROCEDURAL MISSION ARCHITECT · 36 UNIQUE NASA SCENARIOS
            </span>
            <h2 id="ai-crisis-lab-title">AI Crisis Lab — Synthesize Custom NASA Mission</h2>
            <p>
              Every hazard and destination generates a distinct 3-phase aerospace scenario grounded in
              real NASA flight rules (DONKI, ECLSS/MOXIE, MEDA, CARA) with live 3D simulation &amp;
              700+ Flight Director scoring.
            </p>
          </div>
        </div>

        <div className="ai-crisis-lab__controls">
          <label className="ai-lab-field">
            <span>DESTINATION PHYSICS</span>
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
            <span>BESPOKE NASA HAZARD</span>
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
            <span>DIFFICULTY TIER</span>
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
            <SparkIcon size={16} /> Launch Custom Mission <ArrowRightIcon size={16} />
          </button>
        </div>

        {/* Live Mission Blueprint Preview */}
        <div className="ai-lab-preview">
          <div className="ai-lab-preview__meta">
            <strong>{blueprintPreview.missionTitle}</strong>
            <span className="ai-lab-env-pill">{blueprintPreview.environmentTag}</span>
            <div className="ai-lab-datasets">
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
                <span className="ai-lab-phase-num">0{idx + 1}</span>
                <span>{headline}</span>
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
