import { useEffect, useMemo, useState } from 'react'
import { prefetchBilingualSpeech, speakBilingual, stopBilingualSpeech } from '../../audio/bilingualSpeech'
import { generateFlightDirectorDebrief, type SkillAxis } from '../../science/aiCommandEngine'
import type { BotLanguage } from '../../science/astroBotService'
import type { ChoiceRecord, MissionLevel, Resources } from '../../game/types'
import { SparkIcon } from './icons'

interface AiFlightDirectorCardProps {
  level: MissionLevel
  finalResources: Resources
  choiceHistory: ChoiceRecord[]
  planningScore: number
  isStabilization: boolean
}

function SkillRadarSvg({ axes }: { axes: SkillAxis[] }) {
  const cx = 130
  const cy = 118
  const radius = 78
  const count = axes.length

  const pointAt = (index: number, pct: number) => {
    const angle = (Math.PI * 2 * index) / count - Math.PI / 2
    const r = (pct / 100) * radius
    return {
      x: cx + Math.cos(angle) * r,
      y: cy + Math.sin(angle) * r,
    }
  }

  const polygonPoints = axes
    .map((axis, i) => {
      const p = pointAt(i, axis.score)
      return `${p.x.toFixed(1)},${p.y.toFixed(1)}`
    })
    .join(' ')

  const rings = [25, 50, 75, 100]

  return (
    <svg className="ai-radar-svg" viewBox="0 0 260 236" role="img" aria-label="6-Axis AI Engineering Skill Radar">
      <defs>
        <linearGradient id="ai-radar-fill" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#38bdf8" stopOpacity="0.55" />
          <stop offset="100%" stopColor="#fb923c" stopOpacity="0.45" />
        </linearGradient>
      </defs>

      {rings.map((ring) => (
        <polygon
          key={ring}
          points={axes
            .map((_, i) => {
              const p = pointAt(i, ring)
              return `${p.x.toFixed(1)},${p.y.toFixed(1)}`
            })
            .join(' ')}
          fill="none"
          stroke="rgba(148, 163, 184, 0.2)"
          strokeWidth="1"
        />
      ))}

      {axes.map((_, i) => {
        const outer = pointAt(i, 100)
        return (
          <line
            key={i}
            x1={cx}
            y1={cy}
            x2={outer.x}
            y2={outer.y}
            stroke="rgba(148, 163, 184, 0.22)"
            strokeWidth="1"
          />
        )
      })}

      <polygon
        points={polygonPoints}
        fill="url(#ai-radar-fill)"
        stroke="#38bdf8"
        strokeWidth="2.2"
      />

      {axes.map((axis, i) => {
        const pt = pointAt(i, axis.score)
        const lbl = pointAt(i, 124)
        return (
          <g key={axis.id}>
            <circle cx={pt.x} cy={pt.y} r="3.6" fill="#fb923c" stroke="#fff" strokeWidth="1" />
            <text
              x={lbl.x}
              y={lbl.y}
              textAnchor="middle"
              dominantBaseline="middle"
              fill="#e2e8f0"
              fontSize="10.5"
              fontWeight="700"
            >
              {axis.label}
            </text>
          </g>
        )
      })}
    </svg>
  )
}

export function AiFlightDirectorCard({
  level,
  finalResources,
  choiceHistory,
  planningScore,
  isStabilization,
}: AiFlightDirectorCardProps) {
  const [lang, setLang] = useState<BotLanguage>('en')
  const [isSpeaking, setIsSpeaking] = useState(false)
  const [isPreparingVoice, setIsPreparingVoice] = useState(false)

  const debrief = useMemo(
    () =>
      generateFlightDirectorDebrief(
        level,
        finalResources,
        choiceHistory,
        planningScore,
        isStabilization,
        lang,
      ),
    [level, finalResources, choiceHistory, planningScore, isStabilization, lang],
  )

  useEffect(() => () => stopBilingualSpeech(), [])

  const handleToggleVoice = () => {
    if (isSpeaking) {
      stopBilingualSpeech()
      setIsSpeaking(false)
      setIsPreparingVoice(false)
      return
    }
    setIsSpeaking(true)
    void speakBilingual(debrief.voiceScript, lang, {
      onPreparing: () => setIsPreparingVoice(true),
      onStart: () => setIsPreparingVoice(false),
      onEnd: () => {
        setIsSpeaking(false)
        setIsPreparingVoice(false)
      },
      onError: () => {
        setIsSpeaking(false)
        setIsPreparingVoice(false)
      },
    })
  }

  return (
    <section className="ai-director-card" dir={lang === 'ar' ? 'rtl' : 'ltr'}>
      <header className="ai-director-card__header">
        <div>
          <span className="section-kicker">
            <SparkIcon size={13} />{' '}
            {lang === 'ar' ? 'تقييم مدير الرحلة الذكي (AI FLIGHT DIRECTOR)' : 'AI FLIGHT DIRECTOR · COGNITIVE DEBRIEF'}
          </span>
          <h2>{debrief.archetypeTitle}</h2>
        </div>
        <div className="ai-director-card__actions">
          <button
            type="button"
            className="ai-mini-pill-btn"
            onClick={() => {
              stopBilingualSpeech()
              setIsSpeaking(false)
              setIsPreparingVoice(false)
              setLang((prev) => (prev === 'en' ? 'ar' : 'en'))
            }}
          >
            {lang === 'en' ? 'عربي' : 'EN'}
          </button>
          <button
            type="button"
            className="ai-mini-pill-btn ai-mini-pill-btn--accent"
            onClick={handleToggleVoice}
            onPointerEnter={() => prefetchBilingualSpeech(debrief.voiceScript, lang)}
            onFocus={() => prefetchBilingualSpeech(debrief.voiceScript, lang)}
          >
            {isPreparingVoice
              ? lang === 'ar' ? '⏳ جارٍ تجهيز الصوت…' : '⏳ Preparing audio…'
              : isSpeaking
              ? lang === 'ar'
                ? '⏹ إيقاف الصوت'
                : '⏹ Stop Voice'
              : lang === 'ar'
                ? '🔊 استمع للتقرير'
                : '🔊 Voice Debrief'}
          </button>
        </div>
      </header>

      <div className="ai-director-card__grid">
        <div className="ai-director-card__radar">
          <SkillRadarSvg axes={debrief.skillAxes} />
          <div className="ai-director-card__accuracy">
            <span>{lang === 'ar' ? 'دقة القرارات الهندسية' : 'Optimal Decision Accuracy'}</span>
            <strong>{debrief.optimalHitRatePct}%</strong>
          </div>
        </div>

        <div className="ai-director-card__insights">
          <p className="ai-director-card__summary">{debrief.archetypeSummary}</p>

          {debrief.counterfactual ? (
            <div className="ai-whatif-box">
              <span className="ai-whatif-box__kicker">
                ⚡ {lang === 'ar' ? 'محاكاة «ماذا لو؟» بالذكاء الاصطناعي (تغيير قرار واحد)' : 'AI SINGLE-SWAP "WHAT-IF" SIMULATION'}
              </span>
              <p>{debrief.counterfactual.explanation}</p>
              <div className="ai-whatif-box__delta">
                <span>
                  {debrief.counterfactual.actualScore} → <strong>{debrief.counterfactual.projectedScore}</strong> / 700
                </span>
                <span className="ai-whatif-badge">+{debrief.counterfactual.deltaScore} PTS</span>
                {debrief.counterfactual.wouldUnlockNext ? (
                  <span className="ai-whatif-badge ai-whatif-badge--unlock">
                    {lang === 'ar' ? '✅ يفتح المهمة التالية!' : '✅ UNLOCKS NEXT MISSION!'}
                  </span>
                ) : !debrief.counterfactual.passesGate && debrief.counterfactual.pointsShort > 0 ? (
                  <span className="ai-whatif-badge ai-whatif-badge--short">
                    {lang === 'ar'
                      ? `⚠️ ينقص ${debrief.counterfactual.pointsShort} نقطة للاجتياز`
                      : `⚠️ ${debrief.counterfactual.pointsShort} PTS SHORT OF 700`}
                  </span>
                ) : null}
              </div>
            </div>
          ) : (
            <div className="ai-whatif-box ai-whatif-box--perfect">
              <span className="ai-whatif-box__kicker">
                🏆 {lang === 'ar' ? 'أداء مثالي 100%!' : '100% OPTIMAL SYSTEMS RUN'}
              </span>
              <p>
                {lang === 'ar'
                  ? 'كل قراراتك تطابقت مع المعيار الهندسي الأمثل لوكالة ناسا — لا توجد أي نقطة ضائعة في هذه المهمة!'
                  : 'Every engineering choice matched the optimal NASA systems trajectory — zero missed optimization opportunities!'}
              </p>
            </div>
          )}

          {debrief.passingPath && (
            <div className="ai-whatif-box ai-whatif-box--pass-path">
              <span className="ai-whatif-box__kicker">
                🎯 {lang === 'ar' ? 'أقصر مسار آمن للوصول إلى +700 وفتح المهمة التالية' : 'FASTEST SAFE PATH TO 700+ PASS'}
              </span>
              <p>{debrief.passingPath.summary}</p>
              <ul className="ai-pass-path-list">
                {debrief.passingPath.changes.map((chg) => (
                  <li key={chg.stepNumber}>
                    <strong>
                      {lang === 'ar' ? `الخطوة ${chg.stepNumber}` : `Step ${chg.stepNumber}`} · {chg.eventTitle}:
                    </strong>{' '}
                    <span className="ai-pass-path-old">{chg.chosenLabel}</span> →{' '}
                    <span className="ai-pass-path-new">{chg.recommendedLabel}</span>
                  </li>
                ))}
              </ul>
              <div className="ai-whatif-box__delta">
                <span>
                  {debrief.passingPath.actualScore} → <strong>{debrief.passingPath.projectedScore}</strong> / 1000
                </span>
                <span className="ai-whatif-badge ai-whatif-badge--unlock">
                  {lang === 'ar'
                    ? `✅ يجتاز +700 · أقل مورد ${debrief.passingPath.minProjectedResource}%`
                    : `✅ CLEARS 700+ · MIN RESOURCE ${debrief.passingPath.minProjectedResource}%`}
                </span>
              </div>
            </div>
          )}

          <div className="ai-skill-bars">
            {debrief.skillAxes.map((axis) => (
              <div key={axis.id} className="ai-skill-bar-row">
                <span>{axis.label}</span>
                <div className="ai-skill-bar-track">
                  <div className="ai-skill-bar-fill" style={{ width: `${axis.score}%` }} />
                </div>
                <strong>{axis.score}</strong>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  )
}
