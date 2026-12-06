import { describe, expect, it } from 'vitest'
import { MUSCLES } from '@/data/muscles'
import {
  applyRating,
  buildQuizQueue,
  createInitialCards,
  getMasteryLevel,
  getProgressStats,
  previewRatings,
} from '@/lib/fsrs'
import {
  createDefaultState,
  deserializeState,
  serializeState,
} from '@/lib/storage'

describe('FSRS scheduler & priority-first queue', () => {
  it('orders brand-new cards strictly by gym muscle priority (Tier 1 -> Tier 2 -> Tier 3)', () => {
    const now = new Date('2026-06-01T08:00:00Z')
    const cards = createInitialCards(MUSCLES, now)
    const queue = buildQuizQueue(cards, MUSCLES, now)

    expect(queue.length).toBe(MUSCLES.length)
    expect(queue[0].id).toBe('pectoralis_major_sternal')
    expect(queue[1].id).toBe('latissimus_dorsi')
    expect(queue[queue.length - 1].tier).toBe(3)

    // Verify monotonic tier order across new cards
    for (let i = 1; i < queue.length; i++) {
      expect(queue[i].tier).toBeGreaterThanOrEqual(queue[i - 1].tier)
    }
  })

  it('schedules rated muscles in the future and advances to the next priority muscle', () => {
    const now = new Date('2026-06-01T08:00:00Z')
    const cards = createInitialCards(MUSCLES, now)
    const first = MUSCLES[0]

    const previews = previewRatings(cards[first.id], now)
    expect(previews.easy.card.due.getTime()).toBeGreaterThan(
      previews.good.card.due.getTime(),
    )
    expect(previews.good.card.due.getTime()).toBeGreaterThan(
      previews.again.card.due.getTime(),
    )

    const updated = applyRating(cards[first.id], 'good', now)
    expect(updated.due.getTime()).toBeGreaterThan(now.getTime())
    expect(updated.reps).toBe(1)

    const nextQueue = buildQuizQueue(
      { ...cards, [first.id]: updated },
      MUSCLES,
      now,
    )
    expect(nextQueue[0].id).toBe(MUSCLES[1].id)
    expect(nextQueue.some((m) => m.id === first.id)).toBe(false)
  })

  it('always puts due higher-priority reviews before due lower-priority reviews and new cards', () => {
    const day1 = new Date('2026-06-01T08:00:00Z')
    const cards = createInitialCards(MUSCLES, day1)

    // Study a Tier 3 muscle and a Tier 1 muscle on day 1
    const tier1 = MUSCLES[0]
    const tier3 = MUSCLES[MUSCLES.length - 1]
    cards[tier3.id] = applyRating(cards[tier3.id], 'good', day1)
    cards[tier1.id] = applyRating(cards[tier1.id], 'good', day1)

    // Jump 10 days later when both are due
    const day11 = new Date('2026-06-11T08:00:00Z')
    const queue = buildQuizQueue(cards, MUSCLES, day11)

    const idxTier1 = queue.findIndex((m) => m.id === tier1.id)
    const idxTier3 = queue.findIndex((m) => m.id === tier3.id)
    const idxFirstNew = queue.findIndex((m) => m.id === MUSCLES[1].id)

    expect(idxTier1).toBe(0)
    expect(idxTier3).toBe(1)
    expect(idxFirstNew).toBe(2)
  })

  it('tracks progress stats accurately across tiers', () => {
    const now = new Date('2026-06-01T08:00:00Z')
    const cards = createInitialCards(MUSCLES, now)
    cards[MUSCLES[0].id] = applyRating(cards[MUSCLES[0].id], 'easy', now)

    expect(getMasteryLevel(cards[MUSCLES[0].id])).not.toBe('new')

    const stats = getProgressStats(cards, MUSCLES, now)
    expect(stats.total).toBe(MUSCLES.length)
    expect(stats.studied).toBe(1)
    expect(stats.dueCount).toBe(MUSCLES.length - 1)
    expect(stats.byTier[0].studied).toBe(1)
    expect(stats.nextDueDate).not.toBeNull()
  })

  it('serializes and deserializes localStorage state losslessly', () => {
    const now = new Date('2026-06-01T08:00:00Z')
    const state = createDefaultState(now)
    state.preferences.locale = 'pl'
    state.preferences.theme = 'light'
    state.cards[MUSCLES[0].id] = applyRating(
      state.cards[MUSCLES[0].id],
      'good',
      now,
    )
    state.reviewsToday = { dateKey: '2026-06-01', count: 5 }

    const raw = serializeState(state)
    const restored = deserializeState(raw, now)

    expect(restored).not.toBeNull()
    expect(restored?.preferences.locale).toBe('pl')
    expect(restored?.preferences.theme).toBe('light')
    expect(restored?.reviewsToday.count).toBe(5)
    expect(restored?.cards[MUSCLES[0].id].due.toISOString()).toBe(
      state.cards[MUSCLES[0].id].due.toISOString(),
    )
  })
})
