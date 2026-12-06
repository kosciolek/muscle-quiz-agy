import { describe, expect, it } from 'vitest'
import { EXERCISE_LIST, EXERCISES, getExercise } from '@/data/exercises'
import { MUSCLE_BY_ID, MUSCLES } from '@/data/muscles'
import { formatInterval, TRANSLATIONS } from '@/i18n/translations'

describe('Gym muscle & exercise catalog integrity', () => {
  it('has unique muscle IDs with complete EN, PL, Latin names and roles', () => {
    const seen = new Set<string>()
    for (const m of MUSCLES) {
      expect(seen.has(m.id)).toBe(false)
      seen.add(m.id)

      expect(m.name.en.trim().length).toBeGreaterThan(2)
      expect(m.name.pl.trim().length).toBeGreaterThan(2)
      expect(m.latin.trim().length).toBeGreaterThan(4)
      expect(m.role.en.trim().length).toBeGreaterThan(10)
      expect(m.role.pl.trim().length).toBeGreaterThan(10)
      expect(m.meshPrefixes.length).toBeGreaterThan(0)
      expect(m.exercises.length).toBeGreaterThanOrEqual(1)
    }
  })

  it('references only valid exercise IDs and valid overlying muscle IDs', () => {
    for (const m of MUSCLES) {
      for (const exId of m.exercises) {
        const ex = getExercise(exId)
        expect(ex, `Missing exercise "${exId}" on muscle "${m.id}"`).toBeDefined()
      }
      for (const overId of m.overlyingMuscleIds ?? []) {
        expect(
          MUSCLE_BY_ID[overId],
          `Missing overlying muscle "${overId}" on "${m.id}"`,
        ).toBeDefined()
        expect(overId).not.toBe(m.id)
      }
    }
  })

  it('has complete EN and PL names for every exercise', () => {
    expect(EXERCISE_LIST.length).toBe(Object.keys(EXERCISES).length)
    for (const ex of EXERCISE_LIST) {
      expect(ex.name.en.trim().length).toBeGreaterThan(2)
      expect(ex.name.pl.trim().length).toBeGreaterThan(2)
      expect(ex.iconFile.endsWith('.webp')).toBe(true)
    }
  })

  it('formats FSRS intervals and Polish plurals cleanly in both EN and PL', () => {
    const now = new Date('2026-06-01T10:00:00Z')
    expect(formatInterval(new Date(now.getTime() + 10 * 60_000), now, 'en')).toBe('10m')
    expect(formatInterval(new Date(now.getTime() + 10 * 60_000), now, 'pl')).toBe('10 min')
    expect(formatInterval(new Date(now.getTime() + 24 * 3_600_000), now, 'en')).toBe('1d')
    expect(formatInterval(new Date(now.getTime() + 24 * 3_600_000), now, 'pl')).toBe('1 dzień')
    expect(formatInterval(new Date(now.getTime() + 4 * 86_400_000), now, 'pl')).toBe('4 dni')
    expect(formatInterval(new Date(now.getTime() + 365 * 86_400_000), now, 'pl')).toBe('1 rok')
    expect(formatInterval(new Date(now.getTime() + 730 * 86_400_000), now, 'pl')).toBe('2 lata')
    expect(formatInterval(new Date(now.getTime() + 1825 * 86_400_000), now, 'pl')).toBe('5 lat')
    expect(formatInterval(new Date(now.getTime() + 548 * 86_400_000), now, 'pl')).toBe('1,5 roku')
    expect(TRANSLATIONS.en.modes.quiz).toBe('Quiz')
    expect(TRANSLATIONS.pl.modes.atlas).toBe('Mapa')
    expect(TRANSLATIONS.pl.atlas.totalMuscles(55)).toBe('55 kluczowych mięśni')
    expect(TRANSLATIONS.pl.atlas.totalMuscles(2)).toBe('2 kluczowe mięśnie')
    expect(TRANSLATIONS.pl.atlas.totalMuscles(1)).toBe('1 kluczowy mięsień')
  })
})
