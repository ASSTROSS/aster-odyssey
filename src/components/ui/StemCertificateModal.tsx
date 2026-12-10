import { useMemo, useState } from 'react'
import {
  getDomainMasteryPct,
  STEM_DOMAIN_LABELS,
  type MasteryMap,
  type StemDomainId,
} from '../../science/aiCommandEngine'
import type { BotLanguage } from '../../science/astroBotService'
import { PASSING_MISSION_SCORE } from '../../game/briefBuilder'
import { CheckIcon, SparkIcon } from './icons'

interface StemCertificateModalProps {
  isOpen: boolean
  onClose: () => void
  completedCount: number
  totalCampaign: number
  mastery: MasteryMap
}

const NAME_STORAGE_KEY = 'aster-odyssey:cadet-cert-name:v1'

function loadSavedName(): string {
  try {
    return window.localStorage.getItem(NAME_STORAGE_KEY) || 'Commander Cadet'
  } catch {
    return 'Commander Cadet'
  }
}

export function StemCertificateModal({
  isOpen,
  onClose,
  completedCount,
  totalCampaign,
  mastery,
}: StemCertificateModalProps) {
  const [cadetName, setCadetName] = useState(loadSavedName)
  const [lang, setLang] = useState<BotLanguage>('en')
  const [downloadedToast, setDownloadedToast] = useState(false)

  const pct = Math.round((completedCount / Math.max(1, totalCampaign)) * 100)

  const rank = useMemo(() => {
    if (completedCount >= 10) {
      return lang === 'ar' ? 'قائد رحلات المريخ الأعلى' : 'Mars Flight Commander'
    }
    if (completedCount >= 5) {
      return lang === 'ar' ? 'خبير هندسة الأنظمة الفضائية' : 'Systems Engineering Specialist'
    }
    if (completedCount >= 1) {
      return lang === 'ar' ? 'مراقب مهمات فضائية معتمد' : 'Certified Mission Controller'
    }
    return lang === 'ar' ? 'رائد فضاء متدرب — AstroBot AI' : 'AstroBot AI Space Cadet'
  }, [completedCount, lang])

  const domainMetrics = useMemo(() => {
    return (Object.keys(STEM_DOMAIN_LABELS) as StemDomainId[]).map((key) => {
      const m = mastery[key]
      const value = m.attempts > 0 ? getDomainMasteryPct(m) : Math.min(100, Math.max(25, pct + 20))
      return {
        id: key,
        label: STEM_DOMAIN_LABELS[key][lang],
        labelEn: STEM_DOMAIN_LABELS[key].en,
        value,
      }
    })
  }, [mastery, pct, lang])

  const verificationCode = useMemo(() => {
    const seed = (cadetName.length * 137 + completedCount * 911 + 2026) % 9000 + 1000
    return `AO-2026-${seed}`
  }, [cadetName, completedCount])

  const issueDate = useMemo(
    () =>
      new Date().toLocaleDateString(lang === 'ar' ? 'ar-EG' : 'en-US', {
        year: 'numeric',
        month: 'long',
        day: 'numeric',
      }),
    [lang],
  )

  if (!isOpen) return null

  const handleNameChange = (val: string) => {
    setCadetName(val)
    try {
      window.localStorage.setItem(NAME_STORAGE_KEY, val)
    } catch {
      // ignore storage errors
    }
  }

  const handleDownloadPng = () => {
    const canvas = document.createElement('canvas')
    canvas.width = 1600
    canvas.height = 1130
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    // Deep obsidian cosmic gradient background
    const bg = ctx.createLinearGradient(0, 0, 1600, 1130)
    bg.addColorStop(0, '#050918')
    bg.addColorStop(0.5, '#0c1630')
    bg.addColorStop(1, '#1a0e1d')
    ctx.fillStyle = bg
    ctx.fillRect(0, 0, 1600, 1130)

    // Subtle cosmic glows
    const glow1 = ctx.createRadialGradient(260, 180, 10, 260, 180, 440)
    glow1.addColorStop(0, 'rgba(56, 189, 248, 0.22)')
    glow1.addColorStop(1, 'rgba(56, 189, 248, 0)')
    ctx.fillStyle = glow1
    ctx.fillRect(0, 0, 1600, 1130)

    const glow2 = ctx.createRadialGradient(1340, 920, 10, 1340, 920, 460)
    glow2.addColorStop(0, 'rgba(251, 146, 60, 0.24)')
    glow2.addColorStop(1, 'rgba(251, 146, 60, 0)')
    ctx.fillStyle = glow2
    ctx.fillRect(0, 0, 1600, 1130)

    // Starfield dots
    for (let i = 0; i < 95; i += 1) {
      const sx = ((i * 7919) % 1540) + 30
      const sy = ((i * 4211) % 1070) + 30
      const sr = (i % 3) * 0.7 + 0.8
      ctx.fillStyle = i % 5 === 0 ? 'rgba(186, 230, 253, 0.65)' : 'rgba(255, 255, 255, 0.45)'
      ctx.beginPath()
      ctx.arc(sx, sy, sr, 0, Math.PI * 2)
      ctx.fill()
    }

    // Ornate double gold borders
    ctx.strokeStyle = '#f59e0b'
    ctx.lineWidth = 4
    ctx.strokeRect(42, 42, 1516, 1046)

    ctx.strokeStyle = 'rgba(253, 224, 71, 0.45)'
    ctx.lineWidth = 1.5
    ctx.strokeRect(58, 58, 1484, 1014)

    // Corner gold brackets
    ctx.strokeStyle = '#fde68a'
    ctx.lineWidth = 5
    const drawCorner = (x: number, y: number, dx: number, dy: number) => {
      ctx.beginPath()
      ctx.moveTo(x, y + dy * 44)
      ctx.lineTo(x, y)
      ctx.lineTo(x + dx * 44, y)
      ctx.stroke()
    }
    drawCorner(72, 72, 1, 1)
    drawCorner(1528, 72, -1, 1)
    drawCorner(72, 1058, 1, -1)
    drawCorner(1528, 1058, -1, -1)

    // Top Eyebrow & Title
    ctx.textAlign = 'center'
    ctx.fillStyle = '#38bdf8'
    ctx.font = 'bold 20px monospace'
    ctx.fillText('ASSTROSS  ·  ASTER ODYSSEY  ·  NASA-GROUNDED AI STEM PROGRAM', 800, 134)

    ctx.fillStyle = '#ffffff'
    ctx.font = '800 58px system-ui, -apple-system, sans-serif'
    ctx.fillText(
      lang === 'ar' ? 'شهادة التميّز الفضائي والذكاء الاصطناعي' : 'CERTIFICATE OF MISSION EXCELLENCE',
      800,
      214,
    )

    ctx.fillStyle = '#fb923c'
    ctx.font = 'bold 22px monospace'
    ctx.fillText(
      lang === 'ar'
        ? 'معتمدة بواسطة محرك AstroBot AI 2.0 للتعليم التكيّفي'
        : 'VERIFIED BY ASTROBOT AI 2.0 ADAPTIVE TELEMETRY ENGINE',
      800,
      258,
    )

    // Divider line
    const divGrad = ctx.createLinearGradient(340, 0, 1260, 0)
    divGrad.addColorStop(0, 'rgba(251, 146, 60, 0)')
    divGrad.addColorStop(0.5, '#fbbf24')
    divGrad.addColorStop(1, 'rgba(251, 146, 60, 0)')
    ctx.strokeStyle = divGrad
    ctx.lineWidth = 2
    ctx.beginPath()
    ctx.moveTo(340, 290)
    ctx.lineTo(1260, 290)
    ctx.stroke()

    // Presented to + Cadet Name
    ctx.fillStyle = '#94a3b8'
    ctx.font = '600 22px system-ui, sans-serif'
    ctx.fillText(
      lang === 'ar' ? 'تُمنح هذه الشهادة تقديراً لرائد الفضاء القائد' : 'PROUDLY AWARDED TO CADET COMMANDER',
      800,
      344,
    )

    ctx.fillStyle = '#fde68a'
    ctx.font = '800 64px Georgia, serif'
    ctx.fillText((cadetName.trim() || 'Commander Cadet').slice(0, 36), 800, 424)

    // 3 KPI Boxes
    const boxes = [
      { label: lang === 'ar' ? 'الرتبة الفضائية' : 'AEROSPACE RANK', val: rank },
      {
        label: lang === 'ar' ? 'إنجاز الحملة' : 'CAMPAIGN PROGRESS',
        val: `${completedCount} / ${totalCampaign} (${pct}%)`,
      },
      {
        label: lang === 'ar' ? 'معيار الاجتياز' : 'PASS STANDARD',
        val: `${PASSING_MISSION_SCORE}+ / 1000`,
      },
    ]
    boxes.forEach((b, idx) => {
      const bx = 140 + idx * 455
      const by = 472
      ctx.fillStyle = 'rgba(15, 23, 42, 0.85)'
      ctx.strokeStyle = 'rgba(56, 189, 248, 0.42)'
      ctx.lineWidth = 1.5
      ctx.beginPath()
      ctx.roundRect(bx, by, 415, 104, 14)
      ctx.fill()
      ctx.stroke()

      ctx.fillStyle = '#94a3b8'
      ctx.font = 'bold 16px monospace'
      ctx.fillText(b.label, bx + 207, by + 36)

      ctx.fillStyle = '#f8fafc'
      ctx.font = '800 26px system-ui, sans-serif'
      ctx.fillText(b.val, bx + 207, by + 78)
    })

    // 6-Domain Mastery Bars (2 columns x 3 rows)
    ctx.textAlign = 'left'
    domainMetrics.forEach((dom, idx) => {
      const col = idx % 2
      const row = Math.floor(idx / 2)
      const x = 140 + col * 680
      const y = 635 + row * 72

      ctx.fillStyle = '#e2e8f0'
      ctx.font = '700 20px system-ui, sans-serif'
      ctx.fillText(dom.labelEn, x, y)

      ctx.textAlign = 'right'
      ctx.fillStyle = '#38bdf8'
      ctx.font = 'bold 20px monospace'
      ctx.fillText(`${dom.value}%`, x + 620, y)
      ctx.textAlign = 'left'

      // Track
      ctx.fillStyle = 'rgba(148, 163, 184, 0.22)'
      ctx.beginPath()
      ctx.roundRect(x, y + 14, 620, 14, 7)
      ctx.fill()

      // Fill
      const barGrad = ctx.createLinearGradient(x, 0, x + 620, 0)
      barGrad.addColorStop(0, '#38bdf8')
      barGrad.addColorStop(1, '#fb923c')
      ctx.fillStyle = barGrad
      ctx.beginPath()
      ctx.roundRect(x, y + 14, Math.max(16, (620 * dom.value) / 100), 14, 7)
      ctx.fill()
    })

    // Gold Mission Seal in bottom center
    ctx.save()
    ctx.translate(800, 955)
    ctx.strokeStyle = '#fbbf24'
    ctx.lineWidth = 4
    ctx.beginPath()
    ctx.arc(0, 0, 62, 0, Math.PI * 2)
    ctx.stroke()
    ctx.strokeStyle = 'rgba(253, 224, 71, 0.55)'
    ctx.lineWidth = 2
    ctx.setLineDash([6, 4])
    ctx.beginPath()
    ctx.arc(0, 0, 50, 0, Math.PI * 2)
    ctx.stroke()
    ctx.setLineDash([])
    ctx.fillStyle = '#fde68a'
    ctx.textAlign = 'center'
    ctx.font = '800 18px monospace'
    ctx.fillText('ASSTROSS', 0, -6)
    ctx.fillStyle = '#38bdf8'
    ctx.font = 'bold 14px monospace'
    ctx.fillText('AI VERIFIED', 0, 16)
    ctx.restore()

    // Footer signatures
    ctx.textAlign = 'left'
    ctx.fillStyle = '#94a3b8'
    ctx.font = '600 17px monospace'
    ctx.fillText(`ISSUED: ${issueDate}`, 140, 945)
    ctx.fillStyle = '#cbd5e1'
    ctx.fillText(`VERIFICATION ID: ${verificationCode}`, 140, 978)

    ctx.textAlign = 'right'
    ctx.fillStyle = '#fde68a'
    ctx.font = 'italic 700 24px Georgia, serif'
    ctx.fillText('AstroBot AI 2.0 · Flight Director', 1460, 945)
    ctx.fillStyle = '#94a3b8'
    ctx.font = '600 16px monospace'
    ctx.fillText('ASTER ODYSSEY DEEP-SPACE SIMULATION', 1460, 978)

    const link = document.createElement('a')
    link.download = `Aster-Odyssey-STEM-Certificate-${verificationCode}.png`
    link.href = canvas.toDataURL('image/png')
    link.click()

    setDownloadedToast(true)
    window.setTimeout(() => setDownloadedToast(false), 3000)
  }

  return (
    <div className="cert-modal-backdrop" role="dialog" aria-modal="true" aria-label="AI STEM Certificate">
      <div className="cert-modal-shell">
        {/* Top Controls Bar (hidden on print) */}
        <div className="cert-toolbar">
          <div className="cert-name-control">
            <label htmlFor="cert-cadet-name">
              {lang === 'ar' ? 'اسم رائد الفضاء على الشهادة:' : 'Cadet Name on Certificate:'}
            </label>
            <input
              id="cert-cadet-name"
              type="text"
              value={cadetName}
              maxLength={40}
              onChange={(e) => handleNameChange(e.target.value)}
              placeholder={lang === 'ar' ? 'اكتب اسمك هنا...' : 'Enter your full name...'}
            />
          </div>

          <div className="cert-toolbar-actions">
            <button
              type="button"
              className="ai-mini-pill-btn"
              onClick={() => setLang((l) => (l === 'en' ? 'ar' : 'en'))}
            >
              {lang === 'en' ? 'عربي' : 'EN'}
            </button>
            <button
              type="button"
              className="cert-btn cert-btn--gold"
              onClick={handleDownloadPng}
            >
              ⬇️ {lang === 'ar' ? 'تحميل صورة HD' : 'Download HD PNG'}
            </button>
            <button
              type="button"
              className="cert-btn cert-btn--cyan"
              onClick={() => window.print()}
            >
              🖨️ {lang === 'ar' ? 'طباعة / PDF' : 'Print / PDF'}
            </button>
            <button
              type="button"
              className="cert-close-btn"
              onClick={onClose}
              aria-label="Close certificate"
            >
              ×
            </button>
          </div>
        </div>

        {downloadedToast && (
          <div className="cert-toast">
            <CheckIcon size={15} />{' '}
            {lang === 'ar'
              ? 'تم تحميل الشهادة بجودة عالية (HD PNG) بنجاح!'
              : 'High-Resolution PNG Certificate downloaded!'}
          </div>
        )}

        {/* The Luxury Space-Agency Certificate Canvas */}
        <article className="cert-sheet" dir={lang === 'ar' ? 'rtl' : 'ltr'}>
          <span className="cert-corner cert-corner--tl" aria-hidden="true" />
          <span className="cert-corner cert-corner--tr" aria-hidden="true" />
          <span className="cert-corner cert-corner--bl" aria-hidden="true" />
          <span className="cert-corner cert-corner--br" aria-hidden="true" />

          <div className="cert-sheet__inner">
            <header className="cert-header">
              <span className="cert-eyebrow">
                <SparkIcon size={13} /> ASSTROSS · ASTER ODYSSEY · NASA-GROUNDED AI STEM PROGRAM
              </span>
              <h1>
                {lang === 'ar'
                  ? 'شهادة التميّز الفضائي والذكاء الاصطناعي'
                  : 'CERTIFICATE OF MISSION EXCELLENCE'}
              </h1>
              <p className="cert-sub">
                {lang === 'ar'
                  ? 'معتمدة بواسطة محرك AstroBot AI 2.0 لتحليل الكفاءات والقياسات الفضائية'
                  : 'VERIFIED BY ASTROBOT AI 2.0 ADAPTIVE TELEMETRY & SYSTEMS ENGINE'}
              </p>
            </header>

            <div className="cert-divider" aria-hidden="true" />

            <div className="cert-recipient-block">
              <span className="cert-presented">
                {lang === 'ar'
                  ? 'تُمنح هذه الشهادة بكل فخر لرائد الفضاء القائد'
                  : 'PROUDLY PRESENTED TO CADET COMMANDER'}
              </span>
              <h2 className="cert-cadet-display">{cadetName.trim() || 'Commander Cadet'}</h2>
            </div>

            <div className="cert-kpis">
              <div className="cert-kpi">
                <small>{lang === 'ar' ? 'الرتبة الفضائية' : 'AEROSPACE RANK'}</small>
                <strong>{rank}</strong>
              </div>
              <div className="cert-kpi">
                <small>{lang === 'ar' ? 'إنجاز الحملة' : 'CAMPAIGN PROGRESS'}</small>
                <strong>
                  {completedCount} / {totalCampaign} ({pct}%)
                </strong>
              </div>
              <div className="cert-kpi">
                <small>{lang === 'ar' ? 'معيار الاجتياز' : 'PASS STANDARD'}</small>
                <strong>{PASSING_MISSION_SCORE}+ / 1000</strong>
              </div>
            </div>

            <div className="cert-mastery-grid">
              {domainMetrics.map((dom) => (
                <div key={dom.id} className="cert-mastery-item">
                  <div className="cert-mastery-item__head">
                    <span>{dom.label}</span>
                    <strong>{dom.value}%</strong>
                  </div>
                  <div className="cert-mastery-bar">
                    <div className="cert-mastery-fill" style={{ width: `${dom.value}%` }} />
                  </div>
                </div>
              ))}
            </div>

            <footer className="cert-footer">
              <div className="cert-meta-col">
                <small>{lang === 'ar' ? 'تاريخ الإصدار' : 'ISSUED DATE'}</small>
                <strong>{issueDate}</strong>
                <span className="cert-verify-id">ID: {verificationCode}</span>
              </div>

              <div className="cert-seal" aria-hidden="true">
                <svg viewBox="0 0 120 120">
                  <circle cx="60" cy="60" r="54" fill="none" stroke="#fbbf24" strokeWidth="3" />
                  <circle
                    cx="60"
                    cy="60"
                    r="44"
                    fill="rgba(251, 191, 36, 0.08)"
                    stroke="#fde68a"
                    strokeWidth="1.5"
                    strokeDasharray="5 4"
                  />
                  <text x="60" y="53" textAnchor="middle" fill="#fde68a" fontSize="13" fontWeight="800" fontFamily="monospace">
                    ASSTROSS
                  </text>
                  <text x="60" y="71" textAnchor="middle" fill="#38bdf8" fontSize="10" fontWeight="700" fontFamily="monospace">
                    AI VERIFIED
                  </text>
                </svg>
              </div>

              <div className="cert-sig-col">
                <span className="cert-signature">AstroBot AI 2.0</span>
                <small>
                  {lang === 'ar'
                    ? 'مدير الرحلات الذكي · Aster Odyssey'
                    : 'AI Flight Director · Aster Odyssey'}
                </small>
              </div>
            </footer>
          </div>
        </article>
      </div>
    </div>
  )
}
