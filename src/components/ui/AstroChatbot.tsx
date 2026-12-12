import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { prefetchBilingualSpeech, speakBilingual, stopBilingualSpeech } from '../../audio/bilingualSpeech'
import {
  analyzeMissionTelemetry,
  askAstroBot,
  hasArabic,
  SPACE_BADGES,
  SPACE_QUIZ_QUESTIONS,
  type BotLanguage,
  type BotResponse,
  type SpaceBadge,
  type SpaceQuizQuestion,
} from '../../science/astroBotService'
import { chooseUnusedQuizIndex, generateSpaceQuizQuestion, getQuizQuestionKey, shuffleQuizQuestionOptions } from '../../science/spaceQuizClient'
import {
  getNextQuizRoundIndex,
  getQuizRoundQuestions,
  loadQuizDatabaseProgress,
  QUIZ_ROUND_SIZE,
  saveQuizDatabaseProgress,
} from '../../science/spaceQuizDatabase'
import {
  getDomainMasteryPct,
  loadAdaptiveMastery,
  pickAdaptiveQuizIndex,
  recordAdaptiveQuizAttempt,
  STEM_DOMAIN_LABELS,
  type MasteryMap,
  type StemDomainId,
} from '../../science/aiCommandEngine'
import type { Resources } from '../../game/types'
import { BRAND } from './brand'
import {
  ArrowRightIcon,
  AstronautIcon,
  BotIcon,
  CheckIcon,
  LeafIcon,
  PlanetIcon,
  RocketIcon,
  ShieldIcon,
  SignalIcon,
  SparkIcon,
  SunIcon,
} from './icons'

export interface ChatMessage {
  id: string
  sender: 'cadet' | 'bot'
  text: string
  responseDetails?: BotResponse
  timestamp: string
}

type AstroTab = 'chat' | 'diagnostics' | 'quiz'

interface BrowserSpeechRecognition {
  lang: string
  interimResults: boolean
  maxAlternatives: number
  onresult: ((event: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null
  onerror: (() => void) | null
  onend: (() => void) | null
  start: () => void
  stop: () => void
}

const BADGES_KEY = 'mars-base:collected-badges:v1'

const badgeGlyphs: Record<string, ReactNode> = {
  'planetary-scout': <PlanetIcon key="planet" />,
  'rocket-engineer': <RocketIcon key="rocket" />,
  'astronaut-cadet': <AstronautIcon key="astronaut" />,
  'solar-physicist': <SunIcon key="sun" />,
  'deep-space': <SparkIcon key="spark" />,
  'cosmic-observer': <SignalIcon key="signal" />,
  'space-biologist': <LeafIcon key="leaf" />,
  'life-support': <ShieldIcon key="shield" />,
}

function BadgeGlyph({ badgeId }: { badgeId: string }) {
  return <>{badgeGlyphs[badgeId] ?? <SparkIcon />}</>
}

function getStoredBadges(): string[] {
  try {
    const raw = window.localStorage.getItem(BADGES_KEY)
    return raw ? JSON.parse(raw) : ['planetary-scout']
  } catch {
    return ['planetary-scout']
  }
}

function persistBadges(badgeIds: string[]) {
  try {
    window.localStorage.setItem(BADGES_KEY, JSON.stringify(badgeIds))
  } catch {
    // Storage unavailable
  }
}

interface AstroChatbotProps {
  isOpen: boolean
  onClose: () => void
  currentMissionContext: string
  initialPrompt?: string | null
  onClearInitialPrompt?: () => void
  mode?: 'pre-mission' | 'gameplay' | 'xploration'
  liveResources?: Resources | null
  spacecraftSummary?: string | null
  initialTab?: AstroTab
}

export function AstroChatbot({
  isOpen,
  onClose,
  currentMissionContext,
  initialPrompt,
  onClearInitialPrompt,
  mode = 'pre-mission',
  liveResources = null,
  spacecraftSummary = null,
  initialTab = 'chat',
}: AstroChatbotProps) {
  const [lang, setLang] = useState<BotLanguage>('en')
  const [activeTab, setActiveTab] = useState<AstroTab>(initialTab)
  const [messages, setMessages] = useState<ChatMessage[]>(() => [
    {
      id: 'welcome',
      sender: 'bot',
      text:
        mode === 'xploration'
          ? `AstroBot AI 2.0 online! Ask me about your Xploration spacecraft mass, Mars 43% sunlight, DSN radio links, or run a live pre-launch engineering audit.`
          : mode === 'pre-mission'
            ? `Welcome, Cadet! ${BRAND.assistantName} AI 2.0 online. Ask in English or العربية about Mars, rockets, AutoNav AI, black holes, or launch a live Space Quiz!`
            : `Greetings Cadet! ${BRAND.assistantName} AI 2.0 is monitoring ${BRAND.siteName} telemetry. Ask in English or العربية, run a Base Diagnosis, or request a tactical hint!`,
      timestamp: 'NOW',
    },
  ])

  const [inputText, setInputText] = useState('')
  const [isThinking, setIsThinking] = useState(false)
  const [isListening, setIsListening] = useState(false)
  const [speakingMsgId, setSpeakingMsgId] = useState<string | null>(null)
  const [preparingMsgId, setPreparingMsgId] = useState<string | null>(null)
  const [collectedBadges, setCollectedBadges] = useState<string[]>(getStoredBadges)
  const [newlyUnlockedBadge, setNewlyUnlockedBadge] = useState<SpaceBadge | null>(null)
  const [showBadgeDeck, setShowBadgeDeck] = useState(false)

  // Adaptive Space AI Quiz state
  const [mastery, setMastery] = useState<MasteryMap>(loadAdaptiveMastery)
  const [quizIndex, setQuizIndex] = useState(0)
  const [quizDatabaseProgress, setQuizDatabaseProgress] = useState(() => loadQuizDatabaseProgress(SPACE_QUIZ_QUESTIONS.length))
  const [quizAnsweredCount, setQuizAnsweredCount] = useState(0)
  const [quizFinished, setQuizFinished] = useState(false)
  const [usedQuizIds, setUsedQuizIds] = useState<string[]>([])
  const [usedQuizKeys, setUsedQuizKeys] = useState<string[]>([])
  const [quizSelected, setQuizSelected] = useState<number | null>(null)
  const [quizScore, setQuizScore] = useState(0)
  const [quizStreak, setQuizStreak] = useState(0)
  const [generatedQuiz, setGeneratedQuiz] = useState<SpaceQuizQuestion | null>(null)
  const [isGeneratingQuiz, setIsGeneratingQuiz] = useState(false)
  const [quizGenerationStatus, setQuizGenerationStatus] = useState<'generated' | 'fallback' | null>(null)

  const messagesEndRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)
  const recognitionRef = useRef<BrowserSpeechRecognition | null>(null)

  const diagnosis = useMemo(
    () => (liveResources ? analyzeMissionTelemetry(liveResources, currentMissionContext, lang) : null),
    [liveResources, currentMissionContext, lang],
  )
  const sessionQuestions = useMemo(
    () => getQuizRoundQuestions(SPACE_QUIZ_QUESTIONS, quizDatabaseProgress.nextRoundIndex),
    [quizDatabaseProgress.nextRoundIndex],
  )
  const currentQuiz = generatedQuiz ?? sessionQuestions[quizIndex % sessionQuestions.length]
  const displayedQuiz = useMemo(
    () => shuffleQuizQuestionOptions(currentQuiz),
    [currentQuiz],
  )

  const unlockBadge = useCallback((badgeId?: string) => {
    if (!badgeId) return
    setCollectedBadges((prev) => {
      if (!prev.includes(badgeId)) {
        const updated = [...prev, badgeId]
        persistBadges(updated)
        const badgeObj = SPACE_BADGES.find((b) => b.id === badgeId)
        if (badgeObj) setNewlyUnlockedBadge(badgeObj)
        return updated
      }
      return prev
    })
  }, [])

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }

  useEffect(() => () => stopBilingualSpeech(), [])

  const handleSpeak = (msgId: string, text: string) => {
    if (speakingMsgId === msgId) {
      stopBilingualSpeech()
      setSpeakingMsgId(null)
      setPreparingMsgId(null)
      return
    }
    const targetLang: BotLanguage = hasArabic(text) ? 'ar' : 'en'
    setSpeakingMsgId(msgId)
    void speakBilingual(text, targetLang, {
      onPreparing: () => setPreparingMsgId(msgId),
      onStart: () => setPreparingMsgId(null),
      onEnd: () => {
        setSpeakingMsgId(null)
        setPreparingMsgId(null)
      },
      onError: () => {
        setSpeakingMsgId(null)
        setPreparingMsgId(null)
      },
    })
  }

  const handleToggleVoiceInput = () => {
    const win = window as unknown as {
      SpeechRecognition?: new () => BrowserSpeechRecognition
      webkitSpeechRecognition?: new () => BrowserSpeechRecognition
    }
    const SpeechRec = win.SpeechRecognition || win.webkitSpeechRecognition
    if (!SpeechRec) return

    if (isListening) {
      recognitionRef.current?.stop()
      setIsListening(false)
      return
    }

    const rec = new SpeechRec()
    rec.lang = lang === 'ar' ? 'ar-EG' : 'en-US'
    rec.interimResults = false
    rec.maxAlternatives = 1
    rec.onresult = (e) => {
      const transcript = e.results?.[0]?.[0]?.transcript ?? ''
      if (transcript.trim()) {
        setInputText(transcript.trim())
      }
    }
    rec.onerror = () => setIsListening(false)
    rec.onend = () => setIsListening(false)
    recognitionRef.current = rec
    setIsListening(true)
    rec.start()
  }

  const speechSupported =
    typeof window !== 'undefined' &&
    Boolean(
      (window as unknown as { SpeechRecognition?: unknown; webkitSpeechRecognition?: unknown })
        .SpeechRecognition ||
        (window as unknown as { webkitSpeechRecognition?: unknown }).webkitSpeechRecognition,
    )

  const handleSend = useCallback(
    async (questionToSend?: string) => {
      const text = (questionToSend ?? inputText).trim()
      if (!text || isThinking) return

      setActiveTab('chat')
      const effectiveLang: BotLanguage = hasArabic(text) ? 'ar' : lang
      if (hasArabic(text) && lang !== 'ar') setLang('ar')

      const userMsg: ChatMessage = {
        id: `user-${Date.now()}`,
        sender: 'cadet',
        text,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      }

      const historyPayload = messages
        .slice(-6)
        .map((m) => ({ sender: m.sender, text: m.text }))

      setMessages((prev) => [...prev, userMsg])
      setInputText('')
      setIsThinking(true)

      try {
        const botResponse = await askAstroBot(text, currentMissionContext, {
          language: effectiveLang,
          liveResources,
          spacecraftSummary,
          history: historyPayload,
        })

        unlockBadge(botResponse.unlockedBadgeId)

        const botMsg: ChatMessage = {
          id: `bot-${Date.now()}`,
          sender: 'bot',
          text: botResponse.answer,
          responseDetails: botResponse,
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        }
        setMessages((prev) => [...prev, botMsg])
      } catch {
        setMessages((prev) => [
          ...prev,
          {
            id: `bot-err-${Date.now()}`,
            sender: 'bot',
            text:
              effectiveLang === 'ar'
                ? 'حدث تداخل راديوي مؤقت مع قاعدة Aster Base — حاول إرسال سؤالك مرة أخرى!'
                : 'AstroBot experienced radio interference with Aster Base telemetry. Try asking again!',
            timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
          },
        ])
      } finally {
        setIsThinking(false)
      }
    },
    [inputText, isThinking, lang, messages, currentMissionContext, liveResources, spacecraftSummary, unlockBadge],
  )

  useEffect(() => {
    if (isOpen) {
      setTimeout(() => inputRef.current?.focus(), 150)
      scrollToBottom()
    } else if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel()
    }
  }, [isOpen])

  const handleCloseDialog = () => {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel()
    }
    setSpeakingMsgId(null)
    onClose()
  }

  useEffect(() => {
    if (activeTab === 'chat') scrollToBottom()
  }, [messages, isThinking, activeTab])

  useEffect(() => {
    if (isOpen && initialPrompt) {
      const timer = setTimeout(() => {
        handleSend(initialPrompt)
        onClearInitialPrompt?.()
      }, 50)
      return () => clearTimeout(timer)
    }
  }, [isOpen, initialPrompt, handleSend, onClearInitialPrompt])

  if (!isOpen) return null

  const quizComplete = quizFinished

  const handleQuizPick = (optionIndex: number) => {
    if (quizSelected !== null || isGeneratingQuiz || quizComplete || quizAnsweredCount >= QUIZ_ROUND_SIZE) return
    setQuizSelected(optionIndex)
    setQuizAnsweredCount((count) => count + 1)
    const reservedQuestionId = sessionQuestions[quizIndex]?.id
    setUsedQuizIds((ids) => [...new Set([...ids, currentQuiz.id, ...(reservedQuestionId ? [reservedQuestionId] : [])])])
    const questionKey = getQuizQuestionKey(currentQuiz)
    setUsedQuizKeys((keys) => keys.includes(questionKey) ? keys : [...keys, questionKey])
    if (generatedQuiz) {
      const updatedProgress = {
        ...quizDatabaseProgress,
        recentGeneratedKeys: [...quizDatabaseProgress.recentGeneratedKeys, questionKey].slice(-60),
      }
      setQuizDatabaseProgress(updatedProgress)
      saveQuizDatabaseProgress(updatedProgress)
    }
    const isCorrect = optionIndex === displayedQuiz.correctIndex
    const updatedMastery = recordAdaptiveQuizAttempt(currentQuiz.badgeId, isCorrect)
    setMastery(updatedMastery)
    if (isCorrect) {
      setQuizScore((s) => s + 100)
      setQuizStreak((st) => st + 1)
      unlockBadge(currentQuiz.badgeId)
    } else {
      setQuizStreak(0)
    }
  }

  const handleNextQuiz = () => {
    if (quizComplete) return
    if (quizAnsweredCount >= QUIZ_ROUND_SIZE) {
      setQuizFinished(true)
      return
    }
    setQuizSelected(null)
    setGeneratedQuiz(null)
    setQuizGenerationStatus(null)
    const preferredIndex = pickAdaptiveQuizIndex(sessionQuestions, quizIndex, mastery)
    setQuizIndex(chooseUnusedQuizIndex(sessionQuestions, preferredIndex, usedQuizIds))
  }

  const handleRestartQuiz = () => {
    const nextRoundIndex = getNextQuizRoundIndex(quizDatabaseProgress.nextRoundIndex, SPACE_QUIZ_QUESTIONS.length)
    const updatedProgress = { ...quizDatabaseProgress, nextRoundIndex }
    setQuizDatabaseProgress(updatedProgress)
    saveQuizDatabaseProgress(updatedProgress)
    setQuizIndex(0)
    setQuizAnsweredCount(0)
    setQuizFinished(false)
    setUsedQuizIds([])
    setUsedQuizKeys([])
    setQuizSelected(null)
    setQuizScore(0)
    setQuizStreak(0)
    setGeneratedQuiz(null)
    setQuizGenerationStatus(null)
  }

  const handleGenerateQuiz = async () => {
    if (isGeneratingQuiz || quizSelected !== null || quizComplete) return
    setIsGeneratingQuiz(true)
    setQuizSelected(null)
    setQuizGenerationStatus(null)
    try {
      const question = await generateSpaceQuizQuestion(currentQuiz.badgeId, lang)
      const questionKey = getQuizQuestionKey(question)
      const currentKey = getQuizQuestionKey(currentQuiz)
      const matchesCuratedQuestion = SPACE_QUIZ_QUESTIONS.some(
        (curatedQuestion) => getQuizQuestionKey(curatedQuestion) === questionKey,
      )
      if (usedQuizKeys.includes(questionKey) || quizDatabaseProgress.recentGeneratedKeys.includes(questionKey) || questionKey === currentKey || matchesCuratedQuestion) {
        const preferredIndex = pickAdaptiveQuizIndex(sessionQuestions, quizIndex, mastery)
        const fallbackIndex = chooseUnusedQuizIndex(
          sessionQuestions,
          preferredIndex,
          [...usedQuizIds, currentQuiz.id],
        )
        setQuizIndex(fallbackIndex)
        setGeneratedQuiz(null)
        setQuizGenerationStatus('fallback')
      } else {
        setGeneratedQuiz(question)
        setQuizGenerationStatus('generated')
      }
    } catch {
      const preferredIndex = pickAdaptiveQuizIndex(sessionQuestions, quizIndex, mastery)
      const fallbackIndex = chooseUnusedQuizIndex(
        sessionQuestions,
        preferredIndex,
        [...usedQuizIds, currentQuiz.id],
      )
      setQuizIndex(fallbackIndex)
      setGeneratedQuiz(null)
      setQuizGenerationStatus('fallback')
    } finally {
      setIsGeneratingQuiz(false)
    }
  }

  return (
    <div className="astro-chatbot-overlay" role="presentation">
      <section
        className="astro-chatbot-panel"
        role="dialog"
        aria-modal="true"
        aria-labelledby="astro-chat-title"
      >
        {/* Header */}
        <header className="astro-chatbot-header">
          <div className="astro-chatbot-brand">
            <span className="astro-chatbot-avatar"><BotIcon size={20} /></span>
            <div>
              <div className="astro-chatbot-title-row">
                <h2 id="astro-chat-title">{BRAND.assistantName} AI</h2>
                <span className="astro-status-badge">COPILOT 2.0</span>
                {diagnosis && (
                  <span
                    className={`astro-threat-pill astro-threat-pill--${diagnosis.threatLevel.toLowerCase()}`}
                  >
                    {diagnosis.threatLevel} · {diagnosis.healthScore}%
                  </span>
                )}
              </div>
              <small className="astro-chatbot-sub">
                {lang === 'ar'
                  ? mode === 'pre-mission'
                    ? `مساعد ناسا الذكي · ${BRAND.siteName}`
                    : `سياق القياسات المباشرة: ${currentMissionContext}`
                  : mode === 'pre-mission'
                    ? `Bilingual NASA AI Copilot · ${BRAND.siteName}`
                    : `Live Telemetry Context: ${currentMissionContext}`}
              </small>
            </div>
          </div>

          <div className="astro-header-controls">
            <button
              type="button"
              className="astro-lang-btn"
              onClick={() => setLang((prev) => (prev === 'en' ? 'ar' : 'en'))}
              title="Switch AstroBot language between English and Arabic"
            >
              {lang === 'en' ? 'عربي' : 'EN'}
            </button>
            <button
              type="button"
              className="astro-chatbot-close"
              onClick={handleCloseDialog}
              aria-label="Close AstroBot dialog"
            >
              ×
            </button>
          </div>
        </header>

        {/* AI Copilot Mode Tabs */}
        <div
          className="astro-mode-tabs"
          role="tablist"
          aria-label="AstroBot AI modes"
          dir={lang === 'ar' ? 'rtl' : 'ltr'}
        >
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'chat'}
            className={`astro-mode-tab ${activeTab === 'chat' ? 'astro-mode-tab--active' : ''}`}
            onClick={() => setActiveTab('chat')}
          >
            💬 {lang === 'ar' ? 'المساعد الذكي' : 'AI Copilot Chat'}
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'diagnostics'}
            className={`astro-mode-tab ${activeTab === 'diagnostics' ? 'astro-mode-tab--active' : ''}`}
            onClick={() => setActiveTab('diagnostics')}
          >
            📊 {lang === 'ar' ? 'تشخيص لايف' : 'Live Diagnostics'}
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'quiz'}
            className={`astro-mode-tab ${activeTab === 'quiz' ? 'astro-mode-tab--active' : ''}`}
            onClick={() => setActiveTab('quiz')}
          >
            🧠 {lang === 'ar' ? 'تحدي الفضاء' : 'AI Space Quiz'}
          </button>
        </div>

        {/* Space Cadet Knowledge Badges Bar */}
        <div className="astro-badges-bar" dir={lang === 'ar' ? 'rtl' : 'ltr'}>
          <div className="astro-badges-summary">
            <span className="astro-badges-icon"><SparkIcon /></span>
            <strong>{lang === 'ar' ? 'شارات المعرفة:' : 'Space Knowledge Badges:'}</strong>
            <span className="astro-badges-count">
              {collectedBadges.length} / {SPACE_BADGES.length}
            </span>
          </div>
          <button
            type="button"
            className="astro-badge-toggle-btn"
            onClick={() => setShowBadgeDeck(!showBadgeDeck)}
          >
            {showBadgeDeck
              ? lang === 'ar' ? 'إخفاء الشارات' : 'Hide Badges'
              : lang === 'ar' ? 'عرض الشارات' : 'View Badge Showcase'}
          </button>
        </div>

        {/* Badge Showcase Drawer */}
        {showBadgeDeck && (
          <div className="astro-badge-deck" role="region" aria-label="Collected space badges" dir={lang === 'ar' ? 'rtl' : 'ltr'}>
            <div className="astro-badge-grid">
              {SPACE_BADGES.map((badge) => {
                const isUnlocked = collectedBadges.includes(badge.id)
                const displayName = lang === 'ar' ? badge.nameAr : badge.name
                const displayDesc = lang === 'ar' ? badge.descriptionAr : badge.description
                return (
                  <div
                    key={badge.id}
                    className={`astro-badge-card ${isUnlocked ? 'astro-badge-card--unlocked' : ''}`}
                    onClick={() => {
                      if (!isUnlocked) {
                        handleSend(
                          lang === 'ar'
                            ? `احكيلي عن ${badge.nameAr} و${badge.categoryAr}`
                            : `Tell me about ${badge.name} and ${badge.category}`,
                        )
                      }
                    }}
                    title={
                      isUnlocked
                        ? displayDesc
                        : lang === 'ar'
                          ? `اضغط لسؤال AstroBot عن ${badge.nameAr}`
                          : `Click to ask AstroBot about ${badge.name}!`
                    }
                  >
                    <span className="astro-badge-avatar"><BadgeGlyph badgeId={badge.id} /></span>
                    <div className="astro-badge-info">
                      <strong>{displayName}</strong>
                      <small>
                        {isUnlocked ? (
                          <>
                            <CheckIcon size={12} /> {lang === 'ar' ? 'مكتسبة' : 'Collected'}
                          </>
                        ) : lang === 'ar' ? (
                          'اضغط للاستكشاف'
                        ) : (
                          'Tap to unlock'
                        )}
                      </small>
                    </div>
                  </div>
                )
              })}
            </div>
          </div>
        )}

        {/* Newly Unlocked Badge Toast */}
        {newlyUnlockedBadge && (
          <div className="astro-unlocked-toast" dir={lang === 'ar' ? 'rtl' : 'ltr'}>
            <span>{lang === 'ar' ? 'تم فتح شارة معرفية جديدة!' : 'NEW KNOWLEDGE BADGE UNLOCKED'}</span>
            <strong>
              <BadgeGlyph badgeId={newlyUnlockedBadge.id} />{' '}
              {lang === 'ar' ? newlyUnlockedBadge.nameAr : newlyUnlockedBadge.name}
            </strong>
            <button
              type="button"
              className="toast-dismiss-btn"
              onClick={() => setNewlyUnlockedBadge(null)}
            >
              <CheckIcon size={14} />
            </button>
          </div>
        )}

        {/* TAB 1: AI CHAT */}
        {activeTab === 'chat' && (
          <>
            {/* Quick Suggestion Chips */}
            <div className="astro-quick-chips" dir={lang === 'ar' ? 'rtl' : 'ltr'}>
              {mode === 'xploration' ? (
                <>
                  <button
                    type="button"
                    className="astro-chip astro-chip--ai"
                    onClick={() =>
                      handleSend(
                        lang === 'ar'
                          ? 'شخص تصميم مركبتي في Xploration الآن'
                          : 'Diagnose my current Xploration spacecraft design',
                      )
                    }
                  >
                    <SparkIcon size={14} /> <span>{lang === 'ar' ? 'تحليل ذكي للمركبة' : 'AI Spacecraft Audit'}</span>
                  </button>
                  <button
                    type="button"
                    className="astro-chip"
                    onClick={() =>
                      handleSend(
                        lang === 'ar'
                          ? 'كيف أتفادى عجز الطاقة على المريخ؟'
                          : 'How do I design a Mars mission with 43% sunlight and MMRTG?',
                      )
                    }
                  >
                    <SunIcon size={14} /> <span>{lang === 'ar' ? 'طاقة المريخ الشمسية' : 'Mars Power & MMRTG'}</span>
                  </button>
                  <button
                    type="button"
                    className="astro-chip"
                    onClick={() =>
                      handleSend(
                        lang === 'ar'
                          ? 'ما متطلبات اتصالات شبكة DSN؟'
                          : 'Why do Moon and Mars missions need X-Band and DSN?',
                      )
                    }
                  >
                    <SignalIcon size={14} /> <span>{lang === 'ar' ? 'اتصالات الفضاء العميق' : 'DSN & X-Band'}</span>
                  </button>
                </>
              ) : mode === 'gameplay' ? (
                <>
                  <button
                    type="button"
                    className="astro-chip astro-chip--ai"
                    onClick={() =>
                      handleSend(
                        lang === 'ar'
                          ? 'شخص القاعدة وحلل الموارد الحالية'
                          : 'Diagnose base status and analyze resources for this mission',
                      )
                    }
                  >
                    <SparkIcon size={14} /> <span>{lang === 'ar' ? 'تشخيص ذكي للقاعدة' : 'AI Diagnose Base'}</span>
                  </button>
                  <button
                    type="button"
                    className="astro-chip"
                    onClick={() =>
                      handleSend(
                        lang === 'ar'
                          ? 'كيف تصنع ناسا الأكسجين وتعيد تدوير المياه على المريخ؟'
                          : 'How does NASA MOXIE make breathable oxygen on Mars?',
                      )
                    }
                  >
                    <ShieldIcon size={14} /> <span>{lang === 'ar' ? 'الأكسجين والمياه' : 'Oxygen & ECLSS'}</span>
                  </button>
                  <button
                    type="button"
                    className="astro-chip"
                    onClick={() =>
                      handleSend(
                        lang === 'ar'
                          ? 'كيف يتعامل الروفر مع تأخير الإشارة بالذكاء الاصطناعي؟'
                          : 'How does Perseverance AutoNav handle light delay on Mars?',
                      )
                    }
                  >
                    <RocketIcon size={14} /> <span>{lang === 'ar' ? 'القيادة الذاتية وتأخير الإشارة' : 'AutoNav & Delay'}</span>
                  </button>
                  <button
                    type="button"
                    className="astro-chip"
                    onClick={() =>
                      handleSend(
                        lang === 'ar'
                          ? 'كيف تعمل الزراعة المائية NASA Veggie؟'
                          : 'How does Martian hydroponics grow food without soil?',
                      )
                    }
                  >
                    <LeafIcon size={14} /> <span>{lang === 'ar' ? 'الصوبة المريخية' : 'Martian Greenhouse'}</span>
                  </button>
                </>
              ) : (
                <>
                  <button
                    type="button"
                    className="astro-chip"
                    onClick={() =>
                      handleSend(
                        lang === 'ar'
                          ? 'ما هو الثقب الأسود وماذا يحدث لو اقتربت منه؟'
                          : 'What is a black hole and what happens if you fall in?',
                      )
                    }
                  >
                    <PlanetIcon size={14} /> <span>{lang === 'ar' ? 'الثقوب السوداء' : 'Black Holes'}</span>
                  </button>
                  <button
                    type="button"
                    className="astro-chip"
                    onClick={() =>
                      handleSend(
                        lang === 'ar'
                          ? 'كيف تنطلق الصواريخ وتصل إلى المدار؟'
                          : 'How do rockets launch into space and reach escape velocity?',
                      )
                    }
                  >
                    <RocketIcon size={14} /> <span>{lang === 'ar' ? 'كيف تعمل الصواريخ' : 'How Rockets Work'}</span>
                  </button>
                  <button
                    type="button"
                    className="astro-chip"
                    onClick={() =>
                      handleSend(
                        lang === 'ar'
                          ? 'كيف نصنع الأكسجين ونعيد تدوير المياه على المريخ؟'
                          : 'How do humans make oxygen and clean water on Mars?',
                      )
                    }
                  >
                    <ShieldIcon size={14} /> <span>{lang === 'ar' ? 'دعم الحياة بالمريخ' : 'Mars Life Support'}</span>
                  </button>
                  <button
                    type="button"
                    className="astro-chip"
                    onClick={() =>
                      handleSend(
                        lang === 'ar'
                          ? 'كيف يقود روفر Perseverance نفسه بالذكاء الاصطناعي AutoNav؟'
                          : 'How does Perseverance AutoNav drive autonomously on Mars?',
                      )
                    }
                  >
                    <SparkIcon size={14} /> <span>{lang === 'ar' ? 'ذكاء الروفر الذاتي' : 'Rover AutoNav AI'}</span>
                  </button>
                  <button
                    type="button"
                    className="astro-chip"
                    onClick={() =>
                      handleSend(
                        lang === 'ar'
                          ? 'ماذا اكتشف تلسكوب جيمس ويب؟'
                          : 'What has the James Webb Space Telescope discovered?',
                      )
                    }
                  >
                    <SignalIcon size={14} /> <span>{lang === 'ar' ? 'تلسكوب جيمس ويب' : 'James Webb'}</span>
                  </button>
                  <button
                    type="button"
                    className="astro-chip"
                    onClick={() =>
                      handleSend(
                        lang === 'ar'
                          ? 'ما هي العواصف الشمسية وكيف نحمي رواد الفضاء؟'
                          : 'What are solar flares and coronal mass ejections?',
                      )
                    }
                  >
                    <SunIcon size={14} /> <span>{lang === 'ar' ? 'العواصف الشمسية' : 'Solar Storms'}</span>
                  </button>
                </>
              )}
            </div>

            {/* Message Stream */}
            <div className="astro-chatbot-messages" tabIndex={0}>
              {messages.map((msg) => {
                const isWelcome = msg.id === 'welcome'
                const isRtl = isWelcome ? lang === 'ar' : hasArabic(msg.text)
                const messageText = isWelcome
                  ? mode === 'xploration'
                    ? lang === 'ar'
                      ? 'AstroBot AI 2.0 متصل! اسألني عن كتلة مركبتك، وضوء الشمس على المريخ، وروابط DSN، أو اطلب فحصاً هندسياً قبل الإطلاق.'
                      : 'AstroBot AI 2.0 online! Ask me about your Xploration spacecraft mass, Mars 43% sunlight, DSN radio links, or run a live pre-launch engineering audit.'
                    : mode === 'pre-mission'
                      ? lang === 'ar'
                        ? 'مرحباً رائد الفضاء! AstroBot AI 2.0 جاهز. اسأل بالعربية أو الإنجليزية عن المريخ والصواريخ والقيادة الذاتية والثقوب السوداء، أو ابدأ تحدي الفضاء.'
                        : `Welcome, Cadet! ${BRAND.assistantName} AI 2.0 online. Ask in English or العربية about Mars, rockets, AutoNav AI, black holes, or launch a live Space Quiz!`
                      : lang === 'ar'
                        ? `أهلاً بك! ${BRAND.assistantName} AI 2.0 يراقب قياسات ${BRAND.siteName}. اسأل بالعربية أو الإنجليزية، أو اطلب تشخيص القاعدة وتلميحاً للمهمة.`
                        : `Greetings Cadet! ${BRAND.assistantName} AI 2.0 is monitoring ${BRAND.siteName} telemetry. Ask in English or العربية, run a Base Diagnosis, or request a tactical hint!`
                  : msg.text
                return (
                  <div
                    key={msg.id}
                    className={`astro-message-row ${
                      msg.sender === 'cadet' ? 'astro-message-row--cadet' : 'astro-message-row--bot'
                    }`}
                  >
                    <div className="astro-message-bubble" dir={isRtl ? 'rtl' : 'ltr'}>
                      <div className="astro-message-meta">
                        <strong>
                          {msg.sender === 'cadet'
                            ? lang === 'ar' ? 'رائد الفضاء' : 'Cadet Explorer'
                            : 'AstroBot AI'}
                        </strong>
                        <div className="astro-meta-right">
                          {msg.responseDetails && (
                            <span className="astro-engine-tag">
                              {msg.responseDetails.backend === 'connected-service'
                                ? isRtl ? 'ذكاء مباشر' : 'LIVE AI'
                                : isRtl ? 'موسوعة ناسا' : 'NASA ENGINE'}
                            </span>
                          )}
                          {msg.sender === 'bot' && (
                            <button
                              type="button"
                              className={`astro-speak-btn ${preparingMsgId === msg.id ? 'astro-speak-btn--loading' : ''}`}
                              onClick={() => handleSpeak(msg.id, messageText)}
                              onPointerEnter={() => prefetchBilingualSpeech(messageText, hasArabic(messageText) ? 'ar' : 'en')}
                              onFocus={() => prefetchBilingualSpeech(messageText, hasArabic(messageText) ? 'ar' : 'en')}
                              title={preparingMsgId === msg.id
                                ? isRtl ? 'جارٍ تجهيز الصوت' : 'Preparing audio'
                                : speakingMsgId === msg.id
                                  ? isRtl ? 'إيقاف الصوت' : 'Stop audio'
                                  : isRtl ? 'استمع للرد' : 'Read aloud'}
                              aria-label={preparingMsgId === msg.id
                                ? isRtl ? 'جارٍ تجهيز الصوت' : 'Preparing audio'
                                : speakingMsgId === msg.id
                                  ? isRtl ? 'إيقاف الصوت' : 'Stop audio'
                                  : isRtl ? 'استمع للرد' : 'Read aloud'}
                            >
                              {preparingMsgId === msg.id ? '⏳' : speakingMsgId === msg.id ? '⏹' : '🔊'}
                            </button>
                          )}
                          <span>{isWelcome && lang === 'ar' ? 'الآن' : msg.timestamp}</span>
                        </div>
                      </div>
                      {msg.responseDetails?.didYouMean && (
                        <button
                          type="button"
                          className="astro-did-you-mean"
                          onClick={() => handleSend(msg.responseDetails?.didYouMean)}
                        >
                          <SparkIcon size={13} />
                          <span>
                            {isRtl ? 'هل تقصد:' : 'Did you mean:'}{' '}
                            <strong>{msg.responseDetails.didYouMean}</strong>
                          </span>
                        </button>
                      )}
                      <p className="astro-message-text">{messageText}</p>

                      {/* Citations, Terms & Interactive AI Follow-Ups */}
                      {msg.responseDetails && (
                        <div className="astro-message-extra">
                          {msg.responseDetails.jargon.length > 0 && (
                            <div className="astro-jargon-box">
                              <span className="astro-extra-title">
                                <SparkIcon size={12} /> {isRtl ? 'مصطلحات علمية' : 'SCIENCE TERMS'}
                              </span>
                              <div className="astro-jargon-tags">
                                {msg.responseDetails.jargon.map((item, i) => (
                                  <span key={i} className="astro-jargon-pill">
                                    {item}
                                  </span>
                                ))}
                              </div>
                            </div>
                          )}

                          {msg.responseDetails.sources.length > 0 && (
                            <div className="astro-sources-box">
                              <span className="astro-extra-title">
                                <SignalIcon size={12} /> {isRtl ? 'مصادر ناسا الرسمية' : 'NASA SOURCES'}
                              </span>
                              <div className="astro-sources-list">
                                {msg.responseDetails.sources.map((src, i) => (
                                  <a
                                    key={i}
                                    href={src.url}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="astro-source-link"
                                  >
                                    <span>{src.title}</span>
                                    <small>{src.dataset || (isRtl ? 'بيانات علوم ناسا' : 'NASA Science Data')}</small>
                                  </a>
                                ))}
                              </div>
                            </div>
                          )}

                          {msg.responseDetails.followUps &&
                            msg.responseDetails.followUps.length > 0 && (
                              <div className="astro-followups">
                                {msg.responseDetails.followUps.map((f, i) => (
                                  <button
                                    key={i}
                                    type="button"
                                    className="astro-followup-chip"
                                    onClick={() => handleSend(f)}
                                  >
                                    ↳ {f}
                                  </button>
                                ))}
                              </div>
                            )}
                        </div>
                      )}
                    </div>
                  </div>
                )
              })}

              {isThinking && (
                <div className="astro-message-row astro-message-row--bot">
                  <div className="astro-message-bubble astro-thinking-bubble">
                    <span className="astro-pulse" />{' '}
                    {lang === 'ar'
                      ? 'AstroBot AI يحلل البيانات ومصادر ناسا...'
                      : `${BRAND.assistantName} AI is analyzing NASA sources & telemetry...`}
                  </div>
                </div>
              )}
              <div ref={messagesEndRef} />
            </div>

            {/* Input Bar with Voice Mic */}
            <form
              className="astro-chatbot-input-bar"
              onSubmit={(e) => {
                e.preventDefault()
                handleSend()
              }}
            >
              {speechSupported && (
                <button
                  type="button"
                  className={`astro-mic-btn ${isListening ? 'astro-mic-btn--active' : ''}`}
                  onClick={handleToggleVoiceInput}
                  title={lang === 'ar' ? 'تحدث بصوتك' : 'Ask with your voice'}
                  aria-label="Voice input"
                >
                  {isListening ? '⏹' : '🎙️'}
                </button>
              )}
              <input
                ref={inputRef}
                type="text"
                dir={lang === 'ar' ? 'rtl' : 'ltr'}
                className="astro-chat-input"
                placeholder={
                  lang === 'ar'
                    ? 'اسأل AstroBot AI أي سؤال بالعربي أو الإنجليزي...'
                    : mode === 'xploration'
                      ? 'Ask about spacecraft mass, Mars power, DSN, or EDL...'
                      : 'Ask AstroBot AI in English or Arabic...'
                }
                value={inputText}
                onChange={(e) => setInputText(e.target.value)}
                disabled={isThinking}
              />
              <button
                type="submit"
                className="primary-button astro-chat-submit"
                disabled={!inputText.trim() || isThinking}
              >
                {lang === 'ar' ? 'اسأل' : 'Ask'} <ArrowRightIcon size={14} />
              </button>
            </form>
          </>
        )}

        {/* TAB 2: LIVE AI DIAGNOSTICS */}
        {activeTab === 'diagnostics' && (
          <div className="astro-diagnostics-pane" dir={lang === 'ar' ? 'rtl' : 'ltr'}>
            {diagnosis ? (
              <>
                <div className="astro-diag-hero">
                  <div>
                    <span className="astro-extra-title">
                      {lang === 'ar' ? 'تحليل AstroBot AI الفوري' : 'REAL-TIME AI COLONY AUDIT'}
                    </span>
                    <h3>
                      {lang === 'ar'
                        ? `صحة القاعدة: ${diagnosis.healthScore}/100`
                        : `Colony Health Score: ${diagnosis.healthScore}/100`}
                    </h3>
                  </div>
                  <span
                    className={`astro-threat-pill astro-threat-pill--${diagnosis.threatLevel.toLowerCase()}`}
                  >
                    {diagnosis.threatLevel}
                  </span>
                </div>

                <p className="astro-diag-rec">{diagnosis.recommendation}</p>

                {diagnosis.cascadingRisks.length > 0 && (
                  <div className="astro-diag-risks">
                    <strong>
                      {lang === 'ar' ? '⚠️ مخاطر متسلسلة متوقعة:' : '⚠️ Predicted Cascading Risks:'}
                    </strong>
                    <ul>
                      {diagnosis.cascadingRisks.map((risk, i) => (
                        <li key={i}>{risk}</li>
                      ))}
                    </ul>
                  </div>
                )}

                <button
                  type="button"
                  className="primary-button"
                  onClick={() =>
                    handleSend(
                      lang === 'ar'
                        ? 'شخص القاعدة وحلل الموارد الحالية واعطني أفضل خطوة'
                        : 'Diagnose base status and analyze resources for this mission',
                    )
                  }
                >
                  🤖 {lang === 'ar' ? 'اطلب خطة إنقاذ تفصيلية في الشات' : 'Ask AstroBot for Detailed Action Plan'}
                </button>
              </>
            ) : spacecraftSummary ? (
              <>
                <div className="astro-diag-hero">
                  <div>
                    <span className="astro-extra-title">XPLORATION PRE-LAUNCH AI AUDIT</span>
                    <h3>{lang === 'ar' ? 'تحليل المركبة الفضائية' : 'Live Spacecraft Telemetry Audit'}</h3>
                  </div>
                </div>
                <pre className="astro-diag-pre">{spacecraftSummary}</pre>
                <button
                  type="button"
                  className="primary-button"
                  onClick={() =>
                    handleSend(
                      lang === 'ar'
                        ? 'شخص تصميم مركبتي في Xploration الآن'
                        : 'Diagnose my current Xploration spacecraft design',
                    )
                  }
                >
                  🤖 {lang === 'ar' ? 'شرح الإصلاحات في الشات' : 'Explain Fixes in AI Chat'}
                </button>
              </>
            ) : (
              <div className="astro-diag-empty">
                <BotIcon size={32} />
                <h3>{lang === 'ar' ? 'ابدأ مهمة لتفعيل التشخيص المباشر' : 'Enter a Mission for Live Telemetry AI'}</h3>
                <p>
                  {lang === 'ar'
                    ? 'أثناء اللعب في أي مهمة من الـ 12 مهمة أو داخل Xploration، يقوم AstroBot AI بتحليل كل الموارد لحظياً وتوقع المخاطر المتسلسلة.'
                    : 'Inside any of the 12 Mars missions or Xploration Mission Control, AstroBot AI inspects your live 6-system telemetry and predicts cascading risks automatically.'}
                </p>
              </div>
            )}
          </div>
        )}

        {/* TAB 3: SPACE AI QUIZ CHALLENGE */}
        {activeTab === 'quiz' && (
          <div className="astro-quiz-pane" dir={lang === 'ar' ? 'rtl' : 'ltr'}>
            {quizComplete ? (
              <div className="astro-quiz-complete" role="status">
                <span aria-hidden="true">🏆</span>
                <h3>{lang === 'ar' ? 'أكملت الاختبار!' : 'Quiz complete!'}</h3>
                <p>{lang === 'ar'
                  ? `أجبت عن الأسئلة الستة بدون تكرار، وجمعت ${quizScore} نقطة خبرة.`
                  : `You answered all six questions without repeats and earned ${quizScore} XP.`}</p>
                <button type="button" className="primary-button" onClick={handleRestartQuiz}>
                  {lang === 'ar' ? 'ابدأ جولة جديدة' : 'Start a new round'}
                </button>
              </div>
            ) : <>
            <div className="astro-quiz-header">
              <div className="astro-quiz-header__stats">
                <span>
                  {lang === 'ar'
                    ? `🧠 اختبار تكيّفي · سؤال ${Math.min(quizAnsweredCount + 1, QUIZ_ROUND_SIZE)}/${QUIZ_ROUND_SIZE}`
                    : `🧠 Adaptive practice · Q${Math.min(quizAnsweredCount + 1, QUIZ_ROUND_SIZE)}/${QUIZ_ROUND_SIZE}`}
                  {generatedQuiz && <small> · ✨ {lang === 'ar' ? 'مولّد بالذكاء الاصطناعي' : 'AI-generated'}</small>}
                </span>
                <strong>⭐ {quizScore} XP · 🔥 {quizStreak} {lang === 'ar' ? 'تتابع' : 'streak'}</strong>
              </div>
              <button
                type="button"
                className="primary-button"
                onClick={() => void handleGenerateQuiz()}
                disabled={isGeneratingQuiz || quizSelected !== null || quizComplete}
                style={{ fontSize: '0.72rem', padding: '0.5rem 0.75rem' }}
              >
                {isGeneratingQuiz
                  ? lang === 'ar' ? 'جارٍ إعداد سؤال جديد…' : 'Generating a fresh question…'
                  : lang === 'ar' ? '✨ ولّد سؤالًا جديدًا' : '✨ Generate a new quiz'}
              </button>
            </div>

            {quizGenerationStatus && (
              <p
                role="status"
                style={{
                  margin: 0,
                  color: quizGenerationStatus === 'fallback' ? '#fcd34d' : '#86efac',
                  fontSize: '0.78rem',
                }}
              >
                {quizGenerationStatus === 'generated'
                  ? lang === 'ar' ? 'سؤال جديد ثنائي اللغة من Gemini ومطابق لمجال التدريب.' : 'A new bilingual Gemini question was created for this focus area.'
                  : lang === 'ar' ? 'التوليد غير متاح الآن؛ انتقلت إلى سؤال NASA تدريبي جديد.' : 'AI generation is unavailable; showing another curated NASA practice question.'}
              </p>
            )}

            {(() => {
              const domKey = (
                currentQuiz.badgeId in STEM_DOMAIN_LABELS
                  ? currentQuiz.badgeId
                  : 'planetary-scout'
              ) as StemDomainId
              const domMastery = getDomainMasteryPct(mastery[domKey])
              return (
                <div className="astro-adaptive-pill">
                  <span>
                    🎯 {lang === 'ar' ? 'المجال المستهدف:' : 'Focus Domain:'}{' '}
                    <strong>{STEM_DOMAIN_LABELS[domKey][lang]}</strong>
                  </span>
                  <small>{domMastery}%</small>
                </div>
              )
            })()}

            <h3 className="astro-quiz-question">{displayedQuiz.question[lang]}</h3>

            <div className="astro-quiz-options">
              {displayedQuiz.options[lang].map((opt, idx) => {
                const isPicked = quizSelected === idx
                const isCorrect = idx === displayedQuiz.correctIndex
                const stateClass =
                  quizSelected === null
                    ? ''
                    : isCorrect
                      ? 'astro-quiz-opt--correct'
                      : isPicked
                        ? 'astro-quiz-opt--wrong'
                        : ''
                return (
                  <button
                    key={idx}
                    type="button"
                    className={`astro-quiz-opt ${stateClass}`}
                    disabled={quizSelected !== null}
                    onClick={() => handleQuizPick(idx)}
                  >
                    {opt}
                  </button>
                )
              })}
            </div>

            {quizSelected !== null && (
              <div className="astro-quiz-feedback">
                <strong>
                  {quizSelected === displayedQuiz.correctIndex
                    ? lang === 'ar' ? '✅ إجابة ممتازة! (+100 XP)' : '✅ Correct! (+100 XP & Badge Progress)'
                    : lang === 'ar' ? '❌ قريبة! إليك التفسير العلمي:' : '❌ Not quite — here is the NASA science:'}
                </strong>
                <p>{displayedQuiz.explanation[lang]}</p>
                <div className="astro-quiz-footer">
                  <a href={displayedQuiz.sourceUrl} target="_blank" rel="noopener noreferrer">
                    🔗 {lang === 'ar' ? 'مرجع ناسا الرسمي ↗' : 'NASA Reference ↗'}
                  </a>
                  <button type="button" className="primary-button" onClick={handleNextQuiz}>
                    {quizAnsweredCount >= QUIZ_ROUND_SIZE
                      ? lang === 'ar' ? 'إنهاء الاختبار 🏆' : 'Finish Quiz 🏆'
                      : lang === 'ar' ? 'السؤال التالي →' : 'Next Question →'}
                  </button>
                </div>
              </div>
            )}
            </>}
          </div>
        )}
      </section>
    </div>
  )
}
