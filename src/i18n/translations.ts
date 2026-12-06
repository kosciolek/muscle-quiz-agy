import type { Locale, MasteryLevel, MuscleRegion, MuscleTier } from '@/types/anatomy'

export interface Translations {
  appName: string
  modes: {
    quiz: string
    atlas: string
  }
  topBar: {
    dueCount: (count: number) => string
    allCaughtUp: string
    settings: string
  }
  viewport: {
    loadingModel: string
    loadingFromCache: string
    downloadingModel: string
    refocus: string
    xrayOn: string
    xrayOff: string
    resetView: string
    deepMuscleHint: string
    rendererLabel: string
    dragHint: string
  }
  quiz: {
    promptTitle: string
    promptSubtitle: string
    showAnswer: string
    keyExercises: string
    rateRecall: string
    ratings: {
      again: string
      hard: string
      good: string
      easy: string
    }
    sessionDoneTitle: string
    sessionDoneSubtitle: string
    sessionSoonSubtitle: string
    reviewedToday: (count: number) => string
    practiceAhead: string
    practiceAheadBanner: string
    exitPractice: string
    openAtlas: string
    nextDueIn: (text: string) => string
    priorityBadge: (rank: number, total: number) => string
  }
  atlas: {
    tapPrompt: string
    browseAll: string
    searchPlaceholder: string
    allRegions: string
    noResults: string
    selectedExercises: string
    focusMuscle: string
    totalMuscles: (count: number) => string
    nextReview: string
    notStudiedYet: string
    dueNow: string
  }
  tiers: Record<MuscleTier, string>
  regions: Record<MuscleRegion, string>
  mastery: Record<MasteryLevel, string>
  settings: {
    title: string
    description: string
    appearance: string
    darkTheme: string
    language: string
    showRegionHint: string
    showRegionHintDesc: string
    progressSummary: string
    learned: string
    dueNow: string
    reviewedToday: string
    backup: string
    exportBackup: string
    importBackup: string
    importSuccess: string
    importError: string
    resetProgress: string
    resetConfirm: string
    confirmResetBtn: string
    cancel: string
    diagnostics: string
    renderer: string
    modelCache: string
    cachedOnDevice: string
    fetchedAndCached: string
    creditsTitle: string
    creditsBody: string
  }
}

function polishPlural(
  n: number,
  one: string,
  few: string,
  many: string,
): string {
  const abs = Math.abs(n)
  const mod10 = abs % 10
  const mod100 = abs % 100
  if (abs === 1) return one
  if (mod10 >= 2 && mod10 <= 4 && !(mod100 >= 12 && mod100 <= 14)) return few
  return many
}

export const TRANSLATIONS: Record<Locale, Translations> = {
  en: {
    appName: 'MuscleQuiz',
    modes: {
      quiz: 'Quiz',
      atlas: 'Map',
    },
    topBar: {
      dueCount: (n) => `${n} left`,
      allCaughtUp: 'All done',
      settings: 'Settings & stats',
    },
    viewport: {
      loadingModel: 'Loading 3D anatomy...',
      loadingFromCache: 'Loading from device cache...',
      downloadingModel: 'Downloading 3D model (cached once)...',
      refocus: 'Refocus',
      xrayOn: 'X-Ray',
      xrayOff: 'Layers',
      resetView: 'Full body',
      deepMuscleHint: 'Deep muscle — overlying layer ghosted',
      rendererLabel: 'Renderer',
      dragHint: 'Drag to rotate • Pinch to zoom',
    },
    quiz: {
      promptTitle: 'Which muscle is highlighted?',
      promptSubtitle: 'Rotate freely to inspect, then reveal the answer.',
      showAnswer: 'Show Answer',
      keyExercises: 'Main Gym Exercises',
      rateRecall: 'How well did you remember it?',
      ratings: {
        again: 'Again',
        hard: 'Hard',
        good: 'Good',
        easy: 'Easy',
      },
      sessionDoneTitle: 'Daily session complete!',
      sessionDoneSubtitle:
        'You reviewed every due and new gym muscle. Come back tomorrow for your next spaced-repetition session.',
      sessionSoonSubtitle:
        'All current cards are done for now — your next learning review will be ready shortly.',
      reviewedToday: (n) => `${n} reviewed today`,
      practiceAhead: 'Practice top muscles',
      practiceAheadBanner: 'Extra practice',
      exitPractice: 'Exit',
      openAtlas: 'Explore 3D Map',
      nextDueIn: (t) => `Next review in ${t}`,
      priorityBadge: (rank, total) => `#${rank} / ${total}`,
    },
    atlas: {
      tapPrompt: 'Tap any muscle on the 3D body to inspect it',
      browseAll: 'Browse',
      searchPlaceholder: 'Search muscle or exercise...',
      allRegions: 'All',
      noResults: 'No muscles match your search.',
      selectedExercises: 'Most Popular Exercises',
      focusMuscle: 'Focus',
      totalMuscles: (n) => (n === 1 ? '1 gym muscle' : `${n} gym muscles`),
      nextReview: 'Next review',
      notStudiedYet: 'Not studied yet',
      dueNow: 'Due now',
    },
    tiers: {
      1: 'Core',
      2: 'Important',
      3: 'Detailed',
    },
    regions: {
      chest: 'Chest',
      back: 'Back',
      shoulders: 'Shoulders',
      arms: 'Arms',
      forearms: 'Forearms',
      core: 'Core',
      glutes: 'Glutes',
      quads: 'Quads & Front Thigh',
      hamstrings: 'Hamstrings',
      adductors: 'Adductors',
      calves: 'Calves & Shin',
      neck: 'Neck',
    },
    mastery: {
      new: 'New',
      learning: 'Learning',
      review: 'Reviewing',
      mastered: 'Mastered',
    },
    settings: {
      title: 'Settings & Progress',
      description: 'Personal spaced-repetition settings stored on this device.',
      appearance: 'Appearance & Quiz',
      darkTheme: 'Dark studio theme',
      language: 'Language',
      showRegionHint: 'Show body region hint',
      showRegionHintDesc: 'Display region badge before revealing the answer.',
      progressSummary: 'Mastery by Priority Tier',
      learned: 'Studied',
      dueNow: 'Due now',
      reviewedToday: 'Today',
      backup: 'Data & Backup',
      exportBackup: 'Export JSON',
      importBackup: 'Import JSON',
      importSuccess: 'Progress restored!',
      importError: 'Invalid backup file.',
      resetProgress: 'Reset progress',
      resetConfirm: 'Erase all spaced-repetition progress?',
      confirmResetBtn: 'Yes, reset',
      cancel: 'Cancel',
      diagnostics: 'Engine & Cache',
      renderer: '3D Engine',
      modelCache: '3D Model Cache',
      cachedOnDevice: 'Loaded from cache',
      fetchedAndCached: 'Downloaded & cached',
      creditsTitle: '3D Anatomy Attribution',
      creditsBody:
        'High-detail 3D model derived from Z-Anatomy (LluisV/Z-Anatomy) & BodyParts3D (DBCLS) under CC BY-SA 4.0.',
    },
  },
  pl: {
    appName: 'MuscleQuiz',
    modes: {
      quiz: 'Quiz',
      atlas: 'Mapa',
    },
    topBar: {
      dueCount: (n) => `Zostało: ${n}`,
      allCaughtUp: 'Gotowe',
      settings: 'Ustawienia i postęp',
    },
    viewport: {
      loadingModel: 'Ładowanie modelu 3D...',
      loadingFromCache: 'Ładowanie z pamięci urządzenia...',
      downloadingModel: 'Pobieranie modelu 3D (zapisze się lokalnie)...',
      refocus: 'Wycentruj',
      xrayOn: 'RTG',
      xrayOff: 'Warstwy',
      resetView: 'Całe ciało',
      deepMuscleHint: 'Mięsień głęboki — warstwa powierzchowna przezroczysta',
      rendererLabel: 'Silnik',
      dragHint: 'Przeciągnij, aby obrócić • Zbliż dwoma palcami',
    },
    quiz: {
      promptTitle: 'Jaki to mięsień?',
      promptSubtitle: 'Obróć model, aby się przyjrzeć, i pokaż odpowiedź.',
      showAnswer: 'Pokaż odpowiedź',
      keyExercises: 'Najważniejsze ćwiczenia',
      rateRecall: 'Jak dobrze pamiętasz ten mięsień?',
      ratings: {
        again: 'Powtórz',
        hard: 'Trudno',
        good: 'Dobrze',
        easy: 'Łatwo',
      },
      sessionDoneTitle: 'Dzisiejsza sesja zakończona!',
      sessionDoneSubtitle:
        'Wszystkie zaplanowane mięśnie zostały przerobione. Wróć jutro na kolejną sesję powtórek.',
      sessionSoonSubtitle:
        'Bieżące karty gotowe — kolejna powtórka w nauce pojawi się już za chwilę.',
      reviewedToday: (n) => `Powtórki dziś: ${n}`,
      practiceAhead: 'Ćwicz główne',
      practiceAheadBanner: 'Dodatkowa powtórka',
      exitPractice: 'Zakończ',
      openAtlas: 'Mapa 3D',
      nextDueIn: (t) => `Kolejna powtórka za ${t}`,
      priorityBadge: (rank, total) => `#${rank} / ${total}`,
    },
    atlas: {
      tapPrompt: 'Dotknij dowolnego mięśnia na modelu 3D',
      browseAll: 'Lista',
      searchPlaceholder: 'Szukaj mięśnia lub ćwiczenia...',
      allRegions: 'Wszystkie',
      noResults: 'Brak mięśni pasujących do wyszukiwania.',
      selectedExercises: 'Najpopularniejsze ćwiczenia',
      focusMuscle: 'Zbliż',
      totalMuscles: (n) =>
        `${n} ${polishPlural(n, 'kluczowy mięsień', 'kluczowe mięśnie', 'kluczowych mięśni')}`,
      nextReview: 'Następna powtórka',
      notStudiedYet: 'Jeszcze niepoznany',
      dueNow: 'Do powtórki teraz',
    },
    tiers: {
      1: 'Podstawowe',
      2: 'Ważne',
      3: 'Szczegółowe',
    },
    regions: {
      chest: 'Klatka',
      back: 'Plecy',
      shoulders: 'Barki',
      arms: 'Ramiona',
      forearms: 'Przedramiona',
      core: 'Brzuch i core',
      glutes: 'Pośladki',
      quads: 'Przód uda',
      hamstrings: 'Tył uda',
      adductors: 'Przywodziciele',
      calves: 'Łydki i piszczel',
      neck: 'Szyja',
    },
    mastery: {
      new: 'Nowy',
      learning: 'W nauce',
      review: 'Powtarzany',
      mastered: 'Opanowany',
    },
    settings: {
      title: 'Ustawienia i postęp',
      description: 'Dane powtórek są zapisywane lokalnie na tym urządzeniu.',
      appearance: 'Wygląd i Quiz',
      darkTheme: 'Ciemny motyw',
      language: 'Język',
      showRegionHint: 'Podpowiedź partii ciała',
      showRegionHintDesc: 'Pokazuj partię ciała przed odkryciem odpowiedzi.',
      progressSummary: 'Opanowanie wg priorytetu',
      learned: 'Poznane',
      dueNow: 'Do powtórki',
      reviewedToday: 'Dziś',
      backup: 'Dane i kopia zapasowa',
      exportBackup: 'Eksportuj JSON',
      importBackup: 'Importuj JSON',
      importSuccess: 'Przywrócono postęp!',
      importError: 'Nieprawidłowy plik kopii.',
      resetProgress: 'Resetuj postęp',
      resetConfirm: 'Czy na pewno wyczyścić cały postęp nauki?',
      confirmResetBtn: 'Tak, wyczyść',
      cancel: 'Anuluj',
      diagnostics: 'Silnik i pamięć podręczna',
      renderer: 'Silnik 3D',
      modelCache: 'Pamięć podręczna modelu 3D',
      cachedOnDevice: 'Z pamięci urządzenia',
      fetchedAndCached: 'Pobrany i zapisany',
      creditsTitle: 'Licencja modelu 3D',
      creditsBody:
        'Szczegółowy model 3D pochodzi z Z-Anatomy (LluisV/Z-Anatomy) i BodyParts3D (DBCLS) na licencji CC BY-SA 4.0.',
    },
  },
}

export function formatInterval(
  targetDate: Date,
  now: Date,
  locale: Locale,
): string {
  const diffMs = Math.max(0, targetDate.getTime() - now.getTime())
  const mins = Math.round(diffMs / 60_000)
  if (mins < 1) return locale === 'pl' ? '<1 min' : '<1m'
  if (mins < 60) return locale === 'pl' ? `${mins} min` : `${mins}m`

  const hours = Math.round(diffMs / 3_600_000)
  if (hours < 24) return locale === 'pl' ? `${hours} godz.` : `${hours}h`

  const days = Math.round(diffMs / 86_400_000)
  if (days < 30) {
    if (locale === 'pl') return days === 1 ? '1 dzień' : `${days} dni`
    return `${days}d`
  }

  const months = Math.round(days / 30)
  if (months < 12) {
    return locale === 'pl' ? `${months} mies.` : `${months}mo`
  }

  const years = +(days / 365).toFixed(1)
  if (locale === 'pl') {
    if (!Number.isInteger(years)) {
      return `${String(years).replace('.', ',')} roku`
    }
    return `${years} ${polishPlural(years, 'rok', 'lata', 'lat')}`
  }
  return `${years}y`
}
