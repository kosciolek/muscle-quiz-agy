import { useEffect, useMemo, useRef } from 'react'
import { CheckCircle2, Compass, Eye, RotateCw, X } from 'lucide-react'
import type { Card } from 'ts-fsrs'
import { ExerciseStrip } from '@/components/ExerciseStrip'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { MUSCLE_PRIORITY, MUSCLES } from '@/data/muscles'
import { formatInterval, type Translations } from '@/i18n/translations'
import { previewRatings, type RatingChoice } from '@/lib/fsrs'
import { cn } from '@/lib/utils'
import type { Locale, MuscleDefinition } from '@/types/anatomy'

interface QuizPanelProps {
  muscle: MuscleDefinition | null
  card: Card | null
  revealed: boolean
  revealedAt: Date | null
  isPracticeAhead: boolean
  showRegionHint: boolean
  reviewedToday: number
  nextDueDate: Date | null
  locale: Locale
  t: Translations
  onReveal: () => void
  onRate: (choice: RatingChoice, nextCard?: Card) => void
  onPracticeAhead: () => void
  onExitPracticeAhead: () => void
  onOpenAtlas: () => void
}

const RATING_CONFIG: Array<{
  choice: RatingChoice
  style: string
}> = [
  {
    choice: 'again',
    style:
      'border-rose-500/40 bg-rose-500/12 text-rose-700 hover:bg-rose-500/20 dark:text-rose-300',
  },
  {
    choice: 'hard',
    style:
      'border-amber-500/40 bg-amber-500/12 text-amber-700 hover:bg-amber-500/20 dark:text-amber-300',
  },
  {
    choice: 'good',
    style:
      'border-emerald-500/40 bg-emerald-500/12 text-emerald-700 hover:bg-emerald-500/20 dark:text-emerald-300',
  },
  {
    choice: 'easy',
    style:
      'border-sky-500/40 bg-sky-500/12 text-sky-700 hover:bg-sky-500/20 dark:text-sky-300',
  },
]

export function QuizPanel({
  muscle,
  card,
  revealed,
  revealedAt,
  isPracticeAhead,
  showRegionHint,
  reviewedToday,
  nextDueDate,
  locale,
  t,
  onReveal,
  onRate,
  onPracticeAhead,
  onExitPracticeAhead,
  onOpenAtlas,
}: QuizPanelProps) {
  const scrollRef = useRef<HTMLDivElement | null>(null)

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = 0
    }
  }, [muscle?.id, revealed])

  const previews = useMemo(
    () => (card && revealed && revealedAt ? previewRatings(card, revealedAt) : null),
    [card, revealed, revealedAt],
  )

  if (!muscle || !card) {
    const now = new Date()
    const dueSoon =
      nextDueDate !== null && nextDueDate.getTime() - now.getTime() < 3_600_000

    return (
      <section
        data-testid="quiz-complete-panel"
        className="z-20 shrink-0 border-t border-border/80 bg-card/95 px-4 pt-5 backdrop-blur-xl safe-pb"
      >
        <div className="mx-auto flex max-w-lg flex-col items-center text-center">
          <div className="flex size-11 items-center justify-center rounded-full bg-emerald-500/15 text-emerald-400">
            <CheckCircle2 className="size-6" />
          </div>
          <h2 className="mt-2.5 text-lg font-bold tracking-tight">
            {t.quiz.sessionDoneTitle}
          </h2>
          <p className="mt-1 text-xs text-muted-foreground max-w-sm">
            {dueSoon ? t.quiz.sessionSoonSubtitle : t.quiz.sessionDoneSubtitle}
          </p>

          <div className="mt-3 flex flex-wrap items-center justify-center gap-2">
            <Badge variant="secondary">
              {t.quiz.reviewedToday(reviewedToday)}
            </Badge>
            {nextDueDate && (
              <Badge variant="outline">
                {t.quiz.nextDueIn(formatInterval(nextDueDate, now, locale))}
              </Badge>
            )}
          </div>

          <div className="mt-4 grid w-full grid-cols-1 min-[380px]:grid-cols-2 gap-2">
            <Button
              type="button"
              variant="secondary"
              onClick={onPracticeAhead}
              data-testid="practice-ahead-btn"
              className="gap-1.5"
            >
              <RotateCw className="size-4" />
              <span className="truncate">{t.quiz.practiceAhead}</span>
            </Button>
            <Button type="button" onClick={onOpenAtlas} className="gap-1.5">
              <Compass className="size-4" />
              <span className="truncate">{t.quiz.openAtlas}</span>
            </Button>
          </div>
        </div>
      </section>
    )
  }

  const rank = (MUSCLE_PRIORITY[muscle.id] ?? 0) + 1

  return (
    <section
      data-testid="quiz-panel"
      data-muscle-id={muscle.id}
      className={cn(
        'z-20 shrink-0 border-t border-border/80 bg-card/95 backdrop-blur-xl safe-pb',
        revealed ? 'max-h-[54dvh] flex flex-col' : '',
      )}
    >
      <div className="mx-auto flex w-full max-w-lg flex-col min-h-0">
        {isPracticeAhead && (
          <div className="flex items-center justify-between border-b border-border/60 bg-secondary/50 px-4 py-1.5 text-xs">
            <span className="font-medium text-muted-foreground">
              {t.quiz.practiceAheadBanner}
            </span>
            <button
              type="button"
              onClick={onExitPracticeAhead}
              data-testid="exit-practice-btn"
              className="inline-flex items-center gap-1 font-semibold text-primary hover:underline cursor-pointer"
            >
              <X className="size-3.5" />
              <span>{t.quiz.exitPractice}</span>
            </button>
          </div>
        )}

        {!revealed ? (
          /* Question / Prompt state */
          <div className="px-4 pt-3.5 pb-1 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5">
                <Badge
                  variant={muscle.tier === 1 ? 'default' : 'secondary'}
                  className="text-[11px]"
                >
                  {t.tiers[muscle.tier]}
                </Badge>
                {showRegionHint && (
                  <Badge variant="outline" className="text-[11px]">
                    {t.regions[muscle.region]}
                  </Badge>
                )}
              </div>
              <span className="font-mono text-[11px] text-muted-foreground">
                {t.quiz.priorityBadge(rank, MUSCLES.length)}
              </span>
            </div>

            <div>
              <h2 className="text-base font-bold tracking-tight text-foreground">
                {t.quiz.promptTitle}
              </h2>
              <p className="mt-0.5 text-xs text-muted-foreground">
                {t.quiz.promptSubtitle}
              </p>
            </div>

            <Button
              type="button"
              size="lg"
              onClick={onReveal}
              data-testid="reveal-answer-btn"
              className="w-full h-12 text-base font-semibold shadow-md shadow-primary/20"
            >
              <Eye className="size-4" />
              <span>{t.quiz.showAnswer}</span>
            </Button>
          </div>
        ) : (
          /* Revealed Answer + Exercises + FSRS Rating Buttons */
          <>
            <div
              ref={scrollRef}
              className="overflow-y-auto overscroll-contain px-4 pt-3.5 pb-3 space-y-3 min-h-0"
            >
              {/* Muscle Name Header */}
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-1.5">
                  <Badge variant="secondary" className="text-[11px]">
                    {t.regions[muscle.region]}
                  </Badge>
                  <Badge variant="outline" className="text-[11px]">
                    {t.tiers[muscle.tier]}
                  </Badge>
                  {muscle.nickname && (
                    <span className="text-xs font-medium text-primary">
                      • {muscle.nickname[locale]}
                    </span>
                  )}
                </div>

                <h2
                  data-testid="revealed-muscle-name"
                  className="text-lg font-bold leading-snug tracking-tight text-foreground"
                >
                  {muscle.name[locale]}
                </h2>
                <p className="text-[11px] italic text-muted-foreground">
                  {muscle.latin}
                </p>
                <p className="pt-0.5 text-xs leading-relaxed text-foreground/85">
                  {muscle.role[locale]}
                </p>
              </div>

              {/* Exercises with visual icons */}
              <ExerciseStrip
                exerciseIds={muscle.exercises}
                locale={locale}
                heading={t.quiz.keyExercises}
              />
            </div>

            {/* Sticky Bottom FSRS Rating Bar */}
            <div className="shrink-0 border-t border-border/70 bg-card px-4 pt-2.5 pb-0.5">
              <p className="mb-1.5 text-center text-[11px] font-medium text-muted-foreground">
                {t.quiz.rateRecall}
              </p>
              <div className="grid grid-cols-4 gap-1.5">
                {RATING_CONFIG.map(({ choice, style }) => {
                  const previewItem = previews?.[choice]
                  const intervalText =
                    previewItem && revealedAt
                      ? formatInterval(previewItem.card.due, revealedAt, locale)
                      : ''
                  return (
                    <button
                      key={choice}
                      type="button"
                      onClick={() => onRate(choice, previewItem?.card)}
                      data-testid={`rate-${choice}-btn`}
                      className={cn(
                        'flex min-h-[50px] flex-col items-center justify-center rounded-xl border px-1 py-2 transition-all active:scale-[0.97] cursor-pointer select-none',
                        style,
                      )}
                    >
                      <span className="text-xs font-bold leading-tight whitespace-nowrap">
                        {t.quiz.ratings[choice]}
                      </span>
                      <span className="mt-0.5 font-mono text-[10px] opacity-85 whitespace-nowrap">
                        {intervalText}
                      </span>
                    </button>
                  )
                })}
              </div>
            </div>
          </>
        )}
      </div>
    </section>
  )
}
