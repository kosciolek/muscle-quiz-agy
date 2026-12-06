import {
  createEmptyCard,
  fsrs,
  generatorParameters,
  Rating,
  State,
  type Card,
  type Grade,
  type RecordLogItem,
} from 'ts-fsrs'
import { MUSCLE_PRIORITY, MUSCLES } from '@/data/muscles'
import type { MasteryLevel, MuscleDefinition, MuscleTier } from '@/types/anatomy'

export type RatingChoice = 'again' | 'hard' | 'good' | 'easy'

export const RATING_MAP: Record<RatingChoice, Grade> = {
  again: Rating.Again,
  hard: Rating.Hard,
  good: Rating.Good,
  easy: Rating.Easy,
}

const scheduler = fsrs(
  generatorParameters({
    request_retention: 0.9,
    enable_fuzz: true,
    enable_short_term: true,
    maximum_interval: 3650,
  }),
)

/** Anki-style learn-ahead window: surface short-term Learning cards due within 15m when queue is empty */
const LEARN_AHEAD_WINDOW_MS = 15 * 60_000

export type CardMap = Record<string, Card>

export function createInitialCards(
  muscles: MuscleDefinition[] = MUSCLES,
  now: Date = new Date(),
): CardMap {
  const map: CardMap = {}
  for (const muscle of muscles) {
    map[muscle.id] = createEmptyCard(now)
  }
  return map
}

export function ensureAllCardsExist(
  existing: CardMap,
  muscles: MuscleDefinition[] = MUSCLES,
  now: Date = new Date(),
): CardMap {
  const next: CardMap = { ...existing }
  for (const muscle of muscles) {
    if (!next[muscle.id]) {
      next[muscle.id] = createEmptyCard(now)
    }
  }
  return next
}

export function previewRatings(
  card: Card,
  now: Date = new Date(),
): Record<RatingChoice, RecordLogItem> {
  const record = scheduler.repeat(card, now)
  return {
    again: record[Rating.Again],
    hard: record[Rating.Hard],
    good: record[Rating.Good],
    easy: record[Rating.Easy],
  }
}

export function applyRating(
  card: Card,
  choice: RatingChoice,
  now: Date = new Date(),
): Card {
  const grade = RATING_MAP[choice]
  return scheduler.next(card, now, grade).card
}

export function getMasteryLevel(card: Card | undefined): MasteryLevel {
  if (!card || card.state === State.New) return 'new'
  if (card.state === State.Learning || card.state === State.Relearning) {
    return 'learning'
  }
  if (card.stability >= 14 && card.reps >= 3) {
    return 'mastered'
  }
  return 'review'
}

export function isCardDue(card: Card, now: Date = new Date()): boolean {
  if (card.state === State.New) return true
  return card.due.getTime() <= now.getTime()
}

/**
 * Returns the continuous priority-sorted quiz queue:
 * 1. Due Learning / Relearning cards (sorted by muscle priority asc)
 * 2. Due Review cards (sorted by muscle priority asc)
 * 3. New cards (sorted strictly by muscle priority asc: Tier 1 -> Tier 2 -> Tier 3)
 *
 * If all three buckets are empty, falls back to Anki-style learn-ahead for
 * Learning / Relearning cards due within 15 minutes so a user who just rated
 * the final card "Again" can finish it right away instead of being locked out.
 */
export function buildQuizQueue(
  cards: CardMap,
  muscles: MuscleDefinition[] = MUSCLES,
  now: Date = new Date(),
): MuscleDefinition[] {
  const dueLearning: MuscleDefinition[] = []
  const dueReview: MuscleDefinition[] = []
  const newCards: MuscleDefinition[] = []
  const soonLearning: MuscleDefinition[] = []

  const nowMs = now.getTime()

  for (const muscle of muscles) {
    const card = cards[muscle.id]
    if (!card || card.state === State.New) {
      newCards.push(muscle)
      continue
    }
    const isLearning =
      card.state === State.Learning || card.state === State.Relearning
    if (card.due.getTime() <= nowMs) {
      if (isLearning) {
        dueLearning.push(muscle)
      } else {
        dueReview.push(muscle)
      }
    } else if (
      isLearning &&
      card.due.getTime() - nowMs <= LEARN_AHEAD_WINDOW_MS
    ) {
      soonLearning.push(muscle)
    }
  }

  const byPriority = (a: MuscleDefinition, b: MuscleDefinition) =>
    (MUSCLE_PRIORITY[a.id] ?? 999) - (MUSCLE_PRIORITY[b.id] ?? 999)

  dueLearning.sort(byPriority)
  dueReview.sort(byPriority)
  newCards.sort(byPriority)

  const primary = [...dueLearning, ...dueReview, ...newCards]
  if (primary.length > 0) return primary

  soonLearning.sort(byPriority)
  return soonLearning
}

export interface TierProgress {
  tier: MuscleTier
  total: number
  studied: number
  mastered: number
}

export interface ProgressStats {
  total: number
  studied: number
  mastered: number
  dueCount: number
  nextDueDate: Date | null
  byTier: TierProgress[]
}

export function getProgressStats(
  cards: CardMap,
  muscles: MuscleDefinition[] = MUSCLES,
  now: Date = new Date(),
): ProgressStats {
  const nowMs = now.getTime()
  let studied = 0
  let mastered = 0
  let dueCount = 0
  let earliestFutureDue: number | null = null

  const tiers: Record<MuscleTier, TierProgress> = {
    1: { tier: 1, total: 0, studied: 0, mastered: 0 },
    2: { tier: 2, total: 0, studied: 0, mastered: 0 },
    3: { tier: 3, total: 0, studied: 0, mastered: 0 },
  }

  for (const muscle of muscles) {
    const card = cards[muscle.id]
    const level = getMasteryLevel(card)
    const bucket = tiers[muscle.tier]
    bucket.total += 1

    if (level !== 'new') {
      studied += 1
      bucket.studied += 1
    }
    if (level === 'mastered') {
      mastered += 1
      bucket.mastered += 1
    }

    if (!card || card.state === State.New || card.due.getTime() <= nowMs) {
      dueCount += 1
    } else if (
      earliestFutureDue === null ||
      card.due.getTime() < earliestFutureDue
    ) {
      earliestFutureDue = card.due.getTime()
    }
  }

  return {
    total: muscles.length,
    studied,
    mastered,
    dueCount,
    nextDueDate: earliestFutureDue ? new Date(earliestFutureDue) : null,
    byTier: [tiers[1], tiers[2], tiers[3]],
  }
}
