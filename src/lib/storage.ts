import { State, type Card } from 'ts-fsrs'
import { createInitialCards, ensureAllCardsExist, type CardMap } from '@/lib/fsrs'
import type { Locale, ThemeMode } from '@/types/anatomy'

export const STORAGE_KEY = 'muscle-quiz:v1'

export interface UserPreferences {
  locale: Locale
  theme: ThemeMode
  showRegionHint: boolean
}

export interface PersistedState {
  version: 1
  cards: CardMap
  preferences: UserPreferences
  reviewsToday: {
    dateKey: string
    count: number
  }
}

interface SerializedCard extends Omit<Card, 'due' | 'last_review'> {
  due: string
  last_review?: string
}

interface SerializedState {
  version: 1
  cards: Record<string, SerializedCard>
  preferences: UserPreferences
  reviewsToday: {
    dateKey: string
    count: number
  }
}

const VALID_STATES = new Set<number>([
  State.New,
  State.Learning,
  State.Review,
  State.Relearning,
])

function isFiniteNonNeg(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value) && value >= 0
}

export function getTodayDateKey(now: Date = new Date()): string {
  const y = now.getFullYear()
  const m = String(now.getMonth() + 1).padStart(2, '0')
  const d = String(now.getDate()).padStart(2, '0')
  return `${y}-${m}-${d}`
}

function detectDefaultLocale(): Locale {
  if (typeof navigator !== 'undefined') {
    const lang = navigator.language?.toLowerCase() ?? ''
    if (lang.startsWith('pl')) return 'pl'
  }
  return 'en'
}

export function createDefaultState(now: Date = new Date()): PersistedState {
  return {
    version: 1,
    cards: createInitialCards(undefined, now),
    preferences: {
      locale: detectDefaultLocale(),
      theme: 'dark',
      showRegionHint: false,
    },
    reviewsToday: {
      dateKey: getTodayDateKey(now),
      count: 0,
    },
  }
}

export function serializeState(state: PersistedState): string {
  const serializedCards: Record<string, SerializedCard> = {}
  for (const [id, card] of Object.entries(state.cards)) {
    serializedCards[id] = {
      ...card,
      due: card.due.toISOString(),
      last_review: card.last_review ? card.last_review.toISOString() : undefined,
    }
  }
  const payload: SerializedState = {
    version: 1,
    cards: serializedCards,
    preferences: state.preferences,
    reviewsToday: state.reviewsToday,
  }
  return JSON.stringify(payload)
}

export function deserializeState(
  raw: string,
  now: Date = new Date(),
): PersistedState | null {
  try {
    const parsed = JSON.parse(raw) as Partial<SerializedState>
    if (
      !parsed ||
      parsed.version !== 1 ||
      !parsed.cards ||
      typeof parsed.cards !== 'object'
    ) {
      return null
    }

    const cards: CardMap = {}
    for (const [id, sCard] of Object.entries(parsed.cards)) {
      if (!sCard || typeof sCard.due !== 'string') continue
      const due = new Date(sCard.due)
      if (Number.isNaN(due.getTime())) continue
      if (
        !isFiniteNonNeg(sCard.stability) ||
        !isFiniteNonNeg(sCard.difficulty) ||
        !isFiniteNonNeg(sCard.elapsed_days) ||
        !isFiniteNonNeg(sCard.scheduled_days) ||
        !isFiniteNonNeg(sCard.reps) ||
        !isFiniteNonNeg(sCard.lapses) ||
        !VALID_STATES.has(sCard.state)
      ) {
        continue
      }

      const lastReview =
        typeof sCard.last_review === 'string'
          ? new Date(sCard.last_review)
          : undefined
      cards[id] = {
        due,
        stability: sCard.stability,
        difficulty: sCard.difficulty,
        elapsed_days: sCard.elapsed_days,
        scheduled_days: sCard.scheduled_days,
        learning_steps: isFiniteNonNeg(sCard.learning_steps)
          ? sCard.learning_steps
          : 0,
        reps: sCard.reps,
        lapses: sCard.lapses,
        state: sCard.state,
        last_review:
          lastReview && !Number.isNaN(lastReview.getTime())
            ? lastReview
            : undefined,
      }
    }

    const todayKey = getTodayDateKey(now)
    const reviewsToday =
      parsed.reviewsToday?.dateKey === todayKey
        ? {
            dateKey: todayKey,
            count: Math.max(0, Math.floor(Number(parsed.reviewsToday.count) || 0)),
          }
        : { dateKey: todayKey, count: 0 }

    const prefs = parsed.preferences
    const locale: Locale =
      prefs?.locale === 'pl'
        ? 'pl'
        : prefs?.locale === 'en'
          ? 'en'
          : detectDefaultLocale()
    const theme: ThemeMode = prefs?.theme === 'light' ? 'light' : 'dark'
    const showRegionHint = Boolean(prefs?.showRegionHint)

    return {
      version: 1,
      cards: ensureAllCardsExist(cards, undefined, now),
      preferences: { locale, theme, showRegionHint },
      reviewsToday,
    }
  } catch {
    return null
  }
}

export function loadState(now: Date = new Date()): PersistedState {
  if (typeof window === 'undefined') return createDefaultState(now)
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY)
    if (!raw) return createDefaultState(now)
    return deserializeState(raw, now) ?? createDefaultState(now)
  } catch {
    return createDefaultState(now)
  }
}

export function saveState(state: PersistedState): void {
  if (typeof window === 'undefined') return
  try {
    window.localStorage.setItem(STORAGE_KEY, serializeState(state))
  } catch {
    // Ignore storage quota errors gracefully
  }
}
