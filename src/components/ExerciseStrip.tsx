import { useEffect, useState } from 'react'
import { Activity, Cable, Cpu, Dumbbell, PersonStanding } from 'lucide-react'
import { AVAILABLE_EXERCISE_ICONS } from '@/data/availableIcons'
import { getExercise } from '@/data/exercises'
import type { ExerciseCategory, Locale } from '@/types/anatomy'

interface ExerciseStripProps {
  exerciseIds: string[]
  locale: Locale
  heading: string
}

function CategoryFallbackIcon({ category }: { category: ExerciseCategory }) {
  switch (category) {
    case 'barbell':
    case 'dumbbell':
      return <Dumbbell className="size-5 text-primary/85" />
    case 'cable':
      return <Cable className="size-5 text-primary/85" />
    case 'machine':
      return <Cpu className="size-5 text-primary/85" />
    case 'bodyweight':
      return <PersonStanding className="size-5 text-primary/85" />
    default:
      return <Activity className="size-5 text-primary/85" />
  }
}

function ExerciseTile({
  exerciseId,
  locale,
}: {
  exerciseId: string
  locale: Locale
}) {
  const exercise = getExercise(exerciseId)
  const [imgFailed, setImgFailed] = useState(false)

  useEffect(() => {
    setImgFailed(false)
  }, [exerciseId])

  if (!exercise) return null

  const hasBundledIcon = AVAILABLE_EXERCISE_ICONS.has(exercise.iconFile)

  return (
    <div
      data-testid={`exercise-item-${exercise.id}`}
      className="flex items-center gap-2.5 rounded-xl border border-border/80 bg-secondary/55 p-2 pr-2.5 transition-colors"
    >
      <div className="flex size-11 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-[#161b22] border border-white/10">
        {hasBundledIcon && !imgFailed ? (
          <img
            src={`./icons/exercises/${exercise.iconFile}`}
            alt={exercise.name[locale]}
            className="size-full object-cover"
            onError={() => setImgFailed(true)}
          />
        ) : (
          <CategoryFallbackIcon category={exercise.category} />
        )}
      </div>
      <span className="text-xs font-medium leading-snug text-foreground line-clamp-2">
        {exercise.name[locale]}
      </span>
    </div>
  )
}

export function ExerciseStrip({
  exerciseIds,
  locale,
  heading,
}: ExerciseStripProps) {
  return (
    <div className="space-y-2">
      <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
        {heading}
      </p>
      <div className="grid grid-cols-2 gap-2">
        {exerciseIds.map((id) => (
          <ExerciseTile key={id} exerciseId={id} locale={locale} />
        ))}
      </div>
    </div>
  )
}
