import { Brain, Compass, SlidersHorizontal } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs'
import type { Translations } from '@/i18n/translations'
import type { AppMode, Locale } from '@/types/anatomy'

interface TopBarProps {
  mode: AppMode
  onModeChange: (mode: AppMode) => void
  locale: Locale
  onToggleLocale: () => void
  dueCount: number
  onOpenSettings: () => void
  t: Translations
}

export function TopBar({
  mode,
  onModeChange,
  locale,
  onToggleLocale,
  dueCount,
  onOpenSettings,
  t,
}: TopBarProps) {
  return (
    <header className="z-30 flex shrink-0 items-center justify-between gap-2 border-b border-border/70 bg-card/90 px-3 py-2 backdrop-blur-md safe-pt">
      {/* Mode Switch */}
      <Tabs
        value={mode}
        onValueChange={(v) => onModeChange(v as AppMode)}
        className="shrink-0"
      >
        <TabsList>
          <TabsTrigger
            value="quiz"
            data-testid="mode-quiz-tab"
            className="gap-1.5"
          >
            <Brain className="size-3.5" />
            <span>{t.modes.quiz}</span>
            {dueCount > 0 && (
              <span className="ml-0.5 rounded-full bg-primary/15 px-1.5 py-0.2 text-[10px] font-bold text-primary">
                {dueCount}
              </span>
            )}
          </TabsTrigger>
          <TabsTrigger
            value="atlas"
            data-testid="mode-atlas-tab"
            className="gap-1.5"
          >
            <Compass className="size-3.5" />
            <span>{t.modes.atlas}</span>
          </TabsTrigger>
        </TabsList>
      </Tabs>

      {/* Right actions: Language + Settings */}
      <div className="flex items-center gap-1.5">
        <Button
          type="button"
          variant="secondary"
          size="sm"
          onClick={onToggleLocale}
          data-testid="lang-toggle-btn"
          aria-label="Toggle language"
          className="h-9 min-w-12 rounded-xl px-2.5 font-mono text-xs font-bold tracking-wide"
        >
          {locale.toUpperCase()}
        </Button>

        <Button
          type="button"
          variant="outline"
          size="icon"
          onClick={onOpenSettings}
          data-testid="settings-btn"
          aria-label={t.topBar.settings}
        >
          <SlidersHorizontal className="size-4" />
        </Button>
      </div>
    </header>
  )
}
