import { useEffect, useMemo, useRef, useState } from 'react'
import { ListFilter, Search, X } from 'lucide-react'
import type { Card } from 'ts-fsrs'
import { ExerciseStrip } from '@/components/ExerciseStrip'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { ScrollArea } from '@/components/ui/scroll-area'
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet'
import { getExercise } from '@/data/exercises'
import { MUSCLES } from '@/data/muscles'
import { formatInterval, type Translations } from '@/i18n/translations'
import { getMasteryLevel, type CardMap } from '@/lib/fsrs'
import { cn } from '@/lib/utils'
import type {
  Locale,
  MasteryLevel,
  MuscleDefinition,
  MuscleRegion,
} from '@/types/anatomy'

interface AtlasPanelProps {
  selectedMuscle: MuscleDefinition | null
  cards: CardMap
  locale: Locale
  t: Translations
  onSelectMuscle: (muscleId: string | null) => void
}

const REGIONS: MuscleRegion[] = [
  'chest',
  'back',
  'shoulders',
  'arms',
  'forearms',
  'core',
  'glutes',
  'quads',
  'hamstrings',
  'adductors',
  'calves',
  'neck',
]

const MASTERY_DOT: Record<MasteryLevel, string> = {
  new: 'bg-muted-foreground/40',
  learning: 'bg-amber-400',
  review: 'bg-sky-400',
  mastered: 'bg-emerald-400',
}

function getReviewBadgeText(
  card: Card | undefined,
  locale: Locale,
  t: Translations,
): string {
  const level = getMasteryLevel(card)
  if (!card || level === 'new') return t.atlas.notStudiedYet
  const now = new Date()
  if (card.due.getTime() <= now.getTime()) return t.atlas.dueNow
  return `${t.atlas.nextReview}: ${formatInterval(card.due, now, locale)}`
}

export function AtlasPanel({
  selectedMuscle,
  cards,
  locale,
  t,
  onSelectMuscle,
}: AtlasPanelProps) {
  const [browseOpen, setBrowseOpen] = useState(false)
  const [query, setQuery] = useState('')
  const [regionFilter, setRegionFilter] = useState<MuscleRegion | 'all'>('all')
  const detailScrollRef = useRef<HTMLDivElement | null>(null)

  useEffect(() => {
    if (detailScrollRef.current) {
      detailScrollRef.current.scrollTop = 0
    }
  }, [selectedMuscle?.id])

  const filteredMuscles = useMemo(() => {
    const q = query.trim().toLowerCase()
    return MUSCLES.filter((m) => {
      if (regionFilter !== 'all' && m.region !== regionFilter) return false
      if (!q) return true
      const exerciseMatch = m.exercises.some((eid) => {
        const ex = getExercise(eid)
        return (
          ex?.name.en.toLowerCase().includes(q) ||
          ex?.name.pl.toLowerCase().includes(q)
        )
      })
      return (
        m.name.en.toLowerCase().includes(q) ||
        m.name.pl.toLowerCase().includes(q) ||
        m.latin.toLowerCase().includes(q) ||
        (m.nickname?.en.toLowerCase().includes(q) ?? false) ||
        (m.nickname?.pl.toLowerCase().includes(q) ?? false) ||
        exerciseMatch
      )
    })
  }, [query, regionFilter])

  const selectedCard = selectedMuscle ? cards[selectedMuscle.id] : undefined
  const selectedMastery = getMasteryLevel(selectedCard)

  return (
    <>
      <section
        data-testid="atlas-panel"
        className="z-20 shrink-0 border-t border-border/80 bg-card/95 backdrop-blur-xl safe-pb"
      >
        <div className="mx-auto w-full max-w-lg px-4 pt-3 pb-1">
          {!selectedMuscle ? (
            <div className="flex items-center justify-between gap-3">
              <div className="min-w-0">
                <p className="text-sm font-semibold text-foreground">
                  {t.atlas.tapPrompt}
                </p>
                <p className="text-xs text-muted-foreground">
                  {t.atlas.totalMuscles(MUSCLES.length)}
                </p>
              </div>
              <Button
                type="button"
                variant="secondary"
                onClick={() => setBrowseOpen(true)}
                data-testid="atlas-browse-btn"
                className="shrink-0 gap-1.5"
              >
                <ListFilter className="size-4" />
                <span>{t.atlas.browseAll}</span>
              </Button>
            </div>
          ) : (
            <div
              ref={detailScrollRef}
              className="max-h-[45dvh] overflow-y-auto overscroll-contain space-y-3 pb-1"
            >
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0 space-y-1">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <Badge variant="secondary" className="text-[11px]">
                      {t.regions[selectedMuscle.region]}
                    </Badge>
                    <Badge variant="outline" className="gap-1.5 text-[11px]">
                      <span
                        className={cn(
                          'size-1.5 rounded-full',
                          MASTERY_DOT[selectedMastery],
                        )}
                      />
                      {t.mastery[selectedMastery]}
                    </Badge>
                    <span className="text-[11px] text-muted-foreground">
                      {getReviewBadgeText(selectedCard, locale, t)}
                    </span>
                  </div>

                  <h2
                    data-testid="atlas-muscle-name"
                    className="text-base font-bold leading-snug tracking-tight"
                  >
                    {selectedMuscle.name[locale]}
                  </h2>
                  <p className="text-[11px] italic text-muted-foreground">
                    {selectedMuscle.latin}
                    {selectedMuscle.nickname
                      ? ` • ${selectedMuscle.nickname[locale]}`
                      : ''}
                  </p>
                </div>

                <div className="flex shrink-0 items-center gap-1">
                  <Button
                    type="button"
                    size="sm"
                    variant="secondary"
                    onClick={() => setBrowseOpen(true)}
                    data-testid="atlas-browse-btn"
                    className="h-8 gap-1 px-2.5 text-xs"
                  >
                    <ListFilter className="size-3.5" />
                    <span>{t.atlas.browseAll}</span>
                  </Button>
                  <Button
                    type="button"
                    size="icon"
                    variant="ghost"
                    onClick={() => onSelectMuscle(null)}
                    aria-label="Clear selection"
                    className="size-8"
                  >
                    <X className="size-4" />
                  </Button>
                </div>
              </div>

              <p className="text-xs leading-relaxed text-foreground/85">
                {selectedMuscle.role[locale]}
              </p>

              <ExerciseStrip
                exerciseIds={selectedMuscle.exercises}
                locale={locale}
                heading={t.atlas.selectedExercises}
              />
            </div>
          )}
        </div>
      </section>

      {/* Search & Browse Drawer */}
      <Sheet open={browseOpen} onOpenChange={setBrowseOpen}>
        <SheetContent
          side="bottom"
          className="h-[80dvh] max-h-[82dvh] gap-3 overflow-hidden"
        >
          <SheetHeader className="shrink-0">
            <SheetTitle>{t.atlas.totalMuscles(MUSCLES.length)}</SheetTitle>
            <SheetDescription>{t.atlas.tapPrompt}</SheetDescription>
          </SheetHeader>

          <div className="relative shrink-0">
            <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={t.atlas.searchPlaceholder}
              data-testid="atlas-search-input"
              className="pl-9 pr-8"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery('')}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground cursor-pointer"
                aria-label="Clear search"
              >
                <X className="size-4" />
              </button>
            )}
          </div>

          {/* Region filter chips */}
          <div className="flex shrink-0 gap-1.5 overflow-x-auto pb-1 no-scrollbar">
            <button
              type="button"
              onClick={() => setRegionFilter('all')}
              className={cn(
                'shrink-0 rounded-full px-3 py-1 text-xs font-medium transition-colors cursor-pointer',
                regionFilter === 'all'
                  ? 'bg-primary text-primary-foreground'
                  : 'bg-secondary text-secondary-foreground hover:bg-accent',
              )}
            >
              {t.atlas.allRegions}
            </button>
            {REGIONS.map((region) => (
              <button
                key={region}
                type="button"
                onClick={() => setRegionFilter(region)}
                className={cn(
                  'shrink-0 rounded-full px-3 py-1 text-xs font-medium transition-colors cursor-pointer',
                  regionFilter === region
                    ? 'bg-primary text-primary-foreground'
                    : 'bg-secondary text-secondary-foreground hover:bg-accent',
                )}
              >
                {t.regions[region]}
              </button>
            ))}
          </div>

          {/* Muscle list — flex-1 min-h-0 prevents clipping when mobile virtual keyboard opens */}
          <ScrollArea className="flex-1 min-h-0 pr-2">
            {filteredMuscles.length === 0 ? (
              <p className="py-10 text-center text-sm text-muted-foreground">
                {t.atlas.noResults}
              </p>
            ) : (
              <div className="space-y-1.5 pb-4">
                {filteredMuscles.map((muscle) => {
                  const mastery = getMasteryLevel(cards[muscle.id])
                  const isSelected = selectedMuscle?.id === muscle.id
                  return (
                    <button
                      key={muscle.id}
                      type="button"
                      data-testid={`atlas-list-item-${muscle.id}`}
                      onClick={() => {
                        onSelectMuscle(muscle.id)
                        setBrowseOpen(false)
                      }}
                      className={cn(
                        'flex w-full items-center justify-between gap-3 rounded-xl border px-3 py-2.5 text-left transition-colors cursor-pointer',
                        isSelected
                          ? 'border-primary bg-primary/10'
                          : 'border-border/70 bg-secondary/40 hover:bg-accent/70',
                      )}
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span
                            className={cn(
                              'size-2 shrink-0 rounded-full',
                              MASTERY_DOT[mastery],
                            )}
                          />
                          <span className="truncate text-sm font-semibold text-foreground">
                            {muscle.name[locale]}
                          </span>
                        </div>
                        <p className="mt-0.5 truncate pl-4 text-xs text-muted-foreground">
                          {t.regions[muscle.region]}
                          {muscle.nickname
                            ? ` • ${muscle.nickname[locale]}`
                            : ''}
                        </p>
                      </div>
                      <Badge variant="outline" className="shrink-0 text-[10px]">
                        {t.tiers[muscle.tier]}
                      </Badge>
                    </button>
                  )
                })}
              </div>
            )}
          </ScrollArea>
        </SheetContent>
      </Sheet>
    </>
  )
}
