import { useCallback, useEffect, useMemo, useState } from 'react'
import type { Card } from 'ts-fsrs'
import { AnatomyViewport } from '@/components/AnatomyViewport'
import { AtlasPanel } from '@/components/AtlasPanel'
import { QuizPanel } from '@/components/QuizPanel'
import { SettingsDialog } from '@/components/SettingsDialog'
import { TopBar } from '@/components/TopBar'
import { MUSCLE_BY_ID, MUSCLES } from '@/data/muscles'
import { TRANSLATIONS } from '@/i18n/translations'
import {
  applyRating,
  buildQuizQueue,
  createInitialCards,
  getProgressStats,
  type RatingChoice,
} from '@/lib/fsrs'
import {
  deserializeState,
  getTodayDateKey,
  loadState,
  saveState,
  serializeState,
  type PersistedState,
} from '@/lib/storage'
import type { SceneDiagnostics, XrayMode } from '@/lib/three/AnatomyScene'
import type { AppMode, Locale, ThemeMode } from '@/types/anatomy'

export function App() {
  const [persisted, setPersisted] = useState<PersistedState>(() => loadState())
  const [mode, setMode] = useState<AppMode>('quiz')

  // Latched active quiz card ID so periodic 15s ticks NEVER hijack a card mid-question or mid-reveal
  const [latchedQuizId, setLatchedQuizId] = useState<string | null>(() => {
    const initial = loadState()
    const q = buildQuizQueue(initial.cards, MUSCLES, new Date())
    return q[0]?.id ?? null
  })
  const [revealed, setRevealed] = useState(false)
  const [revealedAt, setRevealedAt] = useState<Date | null>(null)
  const [atlasSelectedId, setAtlasSelectedId] = useState<string | null>(null)
  const [practiceAheadIndex, setPracticeAheadIndex] = useState<number | null>(
    null,
  )

  // Manual X-ray state:
  // - In Quiz mode: scoped to the active muscle so moving to the next muscle resets synchronously with no flash.
  // - In Atlas mode: persists across taps until the user toggles it off so they can tap multiple deep muscles!
  const [quizXrayOverride, setQuizXrayOverride] = useState<{
    muscleId: string | null
    mode: XrayMode
  } | null>(null)
  const [atlasManualXray, setAtlasManualXray] = useState(false)

  const [settingsOpen, setSettingsOpen] = useState(false)
  const [diagnostics, setDiagnostics] = useState<SceneDiagnostics | null>(null)
  const [tick, setTick] = useState(0)

  const { locale, theme, showRegionHint } = persisted.preferences
  const t = TRANSLATIONS[locale]

  // Persist to localStorage on every state update
  useEffect(() => {
    saveState(persisted)
  }, [persisted])

  // Sync Tailwind dark class + meta theme-color
  useEffect(() => {
    const root = document.documentElement
    root.classList.toggle('dark', theme === 'dark')
    root.lang = locale
    const metaTheme = document.querySelector('meta[name="theme-color"]')
    if (metaTheme) {
      metaTheme.setAttribute(
        'content',
        theme === 'dark' ? '#0b0e14' : '#f4f5f8',
      )
    }
  }, [theme, locale])

  // Periodic tick to update midnight date rollover & surface newly due cards ONLY when idle
  useEffect(() => {
    const timer = window.setInterval(() => setTick((v) => v + 1), 15_000)
    return () => window.clearInterval(timer)
  }, [])

  const nowForStats = useMemo(() => new Date(), [persisted.cards, tick])

  const queue = useMemo(
    () => buildQuizQueue(persisted.cards, MUSCLES, nowForStats),
    [persisted.cards, nowForStats],
  )

  const stats = useMemo(
    () => getProgressStats(persisted.cards, MUSCLES, nowForStats),
    [persisted.cards, nowForStats],
  )

  // If currently on the session-complete screen (no latched card & not practicing ahead)
  // and a card becomes due on tick, surface it automatically.
  useEffect(() => {
    if (latchedQuizId === null && practiceAheadIndex === null && queue.length > 0) {
      setLatchedQuizId(queue[0].id)
      setRevealed(false)
      setRevealedAt(null)
    }
  }, [latchedQuizId, practiceAheadIndex, queue])

  const reviewedToday = useMemo(() => {
    const todayKey = getTodayDateKey(nowForStats)
    return persisted.reviewsToday.dateKey === todayKey
      ? persisted.reviewsToday.count
      : 0
  }, [persisted.reviewsToday, nowForStats])

  const isPracticeAhead = latchedQuizId === null && practiceAheadIndex !== null

  const currentQuizMuscle = useMemo(() => {
    if (latchedQuizId) return MUSCLE_BY_ID[latchedQuizId] ?? null
    if (practiceAheadIndex !== null) {
      return MUSCLES[practiceAheadIndex % MUSCLES.length]
    }
    return null
  }, [latchedQuizId, practiceAheadIndex])

  const activeMuscle =
    mode === 'quiz'
      ? currentQuizMuscle
      : atlasSelectedId
        ? MUSCLE_BY_ID[atlasSelectedId] ?? null
        : null

  const activeMuscleId = activeMuscle?.id ?? null
  const isDeepMuscle = Boolean(activeMuscle?.deep)

  // Synchronously derive X-ray mode (zero effect-race flash on muscle change)
  const xrayMode: XrayMode = useMemo(() => {
    if (mode === 'atlas') {
      if (atlasManualXray) return 'full'
      return isDeepMuscle ? 'contextual' : 'off'
    }
    if (quizXrayOverride && quizXrayOverride.muscleId === activeMuscleId) {
      return quizXrayOverride.mode
    }
    return isDeepMuscle ? 'contextual' : 'off'
  }, [mode, atlasManualXray, quizXrayOverride, activeMuscleId, isDeepMuscle])

  const handleToggleXray = useCallback(() => {
    if (mode === 'atlas') {
      setAtlasManualXray((prev) => !prev)
      return
    }
    setQuizXrayOverride({
      muscleId: activeMuscleId,
      mode: xrayMode === 'off' ? (isDeepMuscle ? 'contextual' : 'full') : 'off',
    })
  }, [mode, activeMuscleId, xrayMode, isDeepMuscle])

  const handleReveal = useCallback(() => {
    setRevealed(true)
    setRevealedAt(new Date())
  }, [])

  const handleRate = useCallback(
    (choice: RatingChoice, precomputedCard?: Card) => {
      if (!revealed || !currentQuizMuscle) return
      const now = revealedAt ?? new Date()
      const currentCard = persisted.cards[currentQuizMuscle.id]
      if (!currentCard) return

      const nextCard = precomputedCard ?? applyRating(currentCard, choice, now)
      const nextCards = {
        ...persisted.cards,
        [currentQuizMuscle.id]: nextCard,
      }
      const todayKey = getTodayDateKey(now)

      setPersisted((prev) => ({
        ...prev,
        cards: nextCards,
        reviewsToday:
          prev.reviewsToday.dateKey === todayKey
            ? { dateKey: todayKey, count: prev.reviewsToday.count + 1 }
            : { dateKey: todayKey, count: 1 },
      }))

      setRevealed(false)
      setRevealedAt(null)

      if (isPracticeAhead) {
        setPracticeAheadIndex((idx) => (idx === null ? null : idx + 1))
      } else {
        const nextQueue = buildQuizQueue(nextCards, MUSCLES, new Date())
        setLatchedQuizId(nextQueue[0]?.id ?? null)
      }
    },
    [revealed, revealedAt, currentQuizMuscle, persisted.cards, isPracticeAhead],
  )

  const handleModeChange = useCallback((nextMode: AppMode) => {
    setMode(nextMode)
    setRevealed(false)
    setRevealedAt(null)
    if (nextMode === 'atlas') {
      setPracticeAheadIndex(null)
    }
  }, [])

  const handleLocaleChange = useCallback((nextLocale: Locale) => {
    setPersisted((prev) => ({
      ...prev,
      preferences: { ...prev.preferences, locale: nextLocale },
    }))
  }, [])

  const handleToggleLocale = useCallback(() => {
    handleLocaleChange(locale === 'en' ? 'pl' : 'en')
  }, [locale, handleLocaleChange])

  const handleThemeChange = useCallback((nextTheme: ThemeMode) => {
    setPersisted((prev) => ({
      ...prev,
      preferences: { ...prev.preferences, theme: nextTheme },
    }))
  }, [])

  const handleRegionHintChange = useCallback((show: boolean) => {
    setPersisted((prev) => ({
      ...prev,
      preferences: { ...prev.preferences, showRegionHint: show },
    }))
  }, [])

  const handleResetProgress = useCallback(() => {
    const now = new Date()
    const freshCards = createInitialCards(MUSCLES, now)
    setPersisted((prev) => ({
      ...prev,
      cards: freshCards,
      reviewsToday: { dateKey: getTodayDateKey(now), count: 0 },
    }))
    setRevealed(false)
    setRevealedAt(null)
    setPracticeAheadIndex(null)
    setLatchedQuizId(MUSCLES[0]?.id ?? null)
  }, [])

  const handleExportJson = useCallback(
    () => serializeState(persisted),
    [persisted],
  )

  const handleImportJson = useCallback((raw: string) => {
    const restored = deserializeState(raw)
    if (!restored) return false
    setPersisted(restored)
    setRevealed(false)
    setRevealedAt(null)
    setPracticeAheadIndex(null)
    const nextQueue = buildQuizQueue(restored.cards, MUSCLES, new Date())
    setLatchedQuizId(nextQueue[0]?.id ?? null)
    return true
  }, [])

  const handleMuscleTap = useCallback((muscleId: string) => {
    setAtlasSelectedId(muscleId)
  }, [])

  // Keyboard shortcuts for desktop convenience (Space/Enter reveal, 1-4 rate)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (settingsOpen || mode !== 'quiz' || !currentQuizMuscle) return
      const tag = (e.target as HTMLElement | null)?.tagName
      if (tag === 'INPUT' || tag === 'TEXTAREA') return

      if (!revealed && (e.code === 'Space' || e.key === 'Enter')) {
        e.preventDefault()
        handleReveal()
        return
      }
      if (revealed) {
        if (e.key === '1') handleRate('again')
        else if (e.key === '2') handleRate('hard')
        else if (e.key === '3') handleRate('good')
        else if (e.key === '4') handleRate('easy')
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [settingsOpen, mode, currentQuizMuscle, revealed, handleReveal, handleRate])

  return (
    <div className="flex h-[100dvh] w-full flex-col overflow-hidden bg-background text-foreground">
      <TopBar
        mode={mode}
        onModeChange={handleModeChange}
        locale={locale}
        onToggleLocale={handleToggleLocale}
        dueCount={stats.dueCount}
        onOpenSettings={() => setSettingsOpen(true)}
        t={t}
      />

      <main className="flex min-h-0 flex-1 flex-col">
        <AnatomyViewport
          mode={mode}
          theme={theme}
          activeMuscleId={activeMuscleId}
          isDeepMuscle={isDeepMuscle}
          xrayMode={xrayMode}
          onToggleXray={handleToggleXray}
          onMuscleTap={handleMuscleTap}
          onReady={setDiagnostics}
          t={t}
        />

        {mode === 'quiz' ? (
          <QuizPanel
            muscle={currentQuizMuscle}
            card={
              currentQuizMuscle
                ? persisted.cards[currentQuizMuscle.id] ?? null
                : null
            }
            revealed={revealed}
            revealedAt={revealedAt}
            isPracticeAhead={isPracticeAhead}
            showRegionHint={showRegionHint}
            reviewedToday={reviewedToday}
            nextDueDate={stats.nextDueDate}
            locale={locale}
            t={t}
            onReveal={handleReveal}
            onRate={handleRate}
            onPracticeAhead={() => {
              setPracticeAheadIndex(0)
              setRevealed(false)
              setRevealedAt(null)
            }}
            onExitPracticeAhead={() => {
              setPracticeAheadIndex(null)
              setRevealed(false)
              setRevealedAt(null)
            }}
            onOpenAtlas={() => handleModeChange('atlas')}
          />
        ) : (
          <AtlasPanel
            selectedMuscle={
              atlasSelectedId ? MUSCLE_BY_ID[atlasSelectedId] ?? null : null
            }
            cards={persisted.cards}
            locale={locale}
            t={t}
            onSelectMuscle={setAtlasSelectedId}
          />
        )}
      </main>

      <SettingsDialog
        open={settingsOpen}
        onOpenChange={setSettingsOpen}
        theme={theme}
        onThemeChange={handleThemeChange}
        locale={locale}
        onLocaleChange={handleLocaleChange}
        showRegionHint={showRegionHint}
        onShowRegionHintChange={handleRegionHintChange}
        stats={stats}
        reviewedToday={reviewedToday}
        diagnostics={diagnostics}
        t={t}
        onExportJson={handleExportJson}
        onImportJson={handleImportJson}
        onResetProgress={handleResetProgress}
      />
    </div>
  )
}

export default App
