import { useRef, useState } from 'react'
import { Download, Moon, RotateCcw, Sun, Upload } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Progress } from '@/components/ui/progress'
import { Separator } from '@/components/ui/separator'
import { Switch } from '@/components/ui/switch'
import type { Translations } from '@/i18n/translations'
import type { ProgressStats } from '@/lib/fsrs'
import type { SceneDiagnostics } from '@/lib/three/AnatomyScene'
import type { Locale, ThemeMode } from '@/types/anatomy'

interface SettingsDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  theme: ThemeMode
  onThemeChange: (theme: ThemeMode) => void
  locale: Locale
  onLocaleChange: (locale: Locale) => void
  showRegionHint: boolean
  onShowRegionHintChange: (value: boolean) => void
  stats: ProgressStats
  reviewedToday: number
  diagnostics: SceneDiagnostics | null
  t: Translations
  onExportJson: () => string
  onImportJson: (raw: string) => boolean
  onResetProgress: () => void
}

export function SettingsDialog({
  open,
  onOpenChange,
  theme,
  onThemeChange,
  locale,
  onLocaleChange,
  showRegionHint,
  onShowRegionHintChange,
  stats,
  reviewedToday,
  diagnostics,
  t,
  onExportJson,
  onImportJson,
  onResetProgress,
}: SettingsDialogProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null)
  const [confirmReset, setConfirmReset] = useState(false)
  const [importStatus, setImportStatus] = useState<'ok' | 'error' | null>(null)

  const handleExport = () => {
    const json = onExportJson()
    const blob = new Blob([json], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `muscle-quiz-backup-${new Date().toISOString().slice(0, 10)}.json`
    document.body.appendChild(a)
    a.click()
    a.remove()
    window.setTimeout(() => URL.revokeObjectURL(url), 1000)
  }

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    const text = await file.text()
    const ok = onImportJson(text)
    setImportStatus(ok ? 'ok' : 'error')
    e.target.value = ''
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (!next) {
          setConfirmReset(false)
          setImportStatus(null)
        }
        onOpenChange(next)
      }}
    >
      <DialogContent data-testid="settings-dialog">
        <DialogHeader>
          <DialogTitle>{t.settings.title}</DialogTitle>
          <DialogDescription>{t.settings.description}</DialogDescription>
        </DialogHeader>

        {/* Quick stats row */}
        <div className="grid grid-cols-3 gap-2">
          <div className="rounded-xl border border-border/80 bg-secondary/50 p-2.5 text-center">
            <p className="text-lg font-bold text-foreground">
              {stats.studied}/{stats.total}
            </p>
            <p className="text-[11px] text-muted-foreground">
              {t.settings.learned}
            </p>
          </div>
          <div className="rounded-xl border border-border/80 bg-secondary/50 p-2.5 text-center">
            <p className="text-lg font-bold text-primary">{stats.dueCount}</p>
            <p className="text-[11px] text-muted-foreground">
              {t.settings.dueNow}
            </p>
          </div>
          <div className="rounded-xl border border-border/80 bg-secondary/50 p-2.5 text-center">
            <p className="text-lg font-bold text-emerald-400">
              {reviewedToday}
            </p>
            <p className="text-[11px] text-muted-foreground">
              {t.settings.reviewedToday}
            </p>
          </div>
        </div>

        {/* Tier breakdown */}
        <div className="space-y-2.5">
          <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
            {t.settings.progressSummary}
          </p>
          {stats.byTier.map((tier) => {
            const pct =
              tier.total > 0 ? Math.round((tier.studied / tier.total) * 100) : 0
            return (
              <div key={tier.tier} className="space-y-1">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-medium">
                    Tier {tier.tier} — {t.tiers[tier.tier]}
                  </span>
                  <span className="font-mono text-muted-foreground">
                    {tier.studied}/{tier.total}
                  </span>
                </div>
                <Progress value={pct} className="h-1.5" />
              </div>
            )
          })}
        </div>

        <Separator />

        {/* Appearance & Quiz Preferences */}
        <div className="space-y-3">
          <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
            {t.settings.appearance}
          </p>

          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2 text-sm font-medium">
              {theme === 'dark' ? (
                <Moon className="size-4 text-muted-foreground" />
              ) : (
                <Sun className="size-4 text-amber-500" />
              )}
              <span>{t.settings.darkTheme}</span>
            </div>
            <Switch
              checked={theme === 'dark'}
              onCheckedChange={(checked) =>
                onThemeChange(checked ? 'dark' : 'light')
              }
              data-testid="theme-switch"
            />
          </div>

          <div className="flex items-center justify-between gap-3">
            <span className="text-sm font-medium">{t.settings.language}</span>
            <div className="flex gap-1 rounded-xl bg-secondary p-1">
              {(['en', 'pl'] as const).map((lang) => (
                <button
                  key={lang}
                  type="button"
                  onClick={() => onLocaleChange(lang)}
                  className={`rounded-lg px-3 py-1 text-xs font-bold uppercase transition-colors cursor-pointer ${
                    locale === lang
                      ? 'bg-card text-foreground shadow-xs'
                      : 'text-muted-foreground hover:text-foreground'
                  }`}
                >
                  {lang}
                </button>
              ))}
            </div>
          </div>

          <div className="flex items-center justify-between gap-3">
            <div>
              <p className="text-sm font-medium">{t.settings.showRegionHint}</p>
              <p className="text-xs text-muted-foreground">
                {t.settings.showRegionHintDesc}
              </p>
            </div>
            <Switch
              checked={showRegionHint}
              onCheckedChange={onShowRegionHintChange}
              data-testid="region-hint-switch"
            />
          </div>
        </div>

        <Separator />

        {/* Backup & Reset */}
        <div className="space-y-2.5">
          <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
            {t.settings.backup}
          </p>
          <div className="grid grid-cols-2 gap-2">
            <Button
              type="button"
              variant="secondary"
              size="sm"
              onClick={handleExport}
              className="gap-1.5"
            >
              <Download className="size-3.5" />
              <span>{t.settings.exportBackup}</span>
            </Button>
            <Button
              type="button"
              variant="secondary"
              size="sm"
              onClick={() => fileInputRef.current?.click()}
              className="gap-1.5"
            >
              <Upload className="size-3.5" />
              <span>{t.settings.importBackup}</span>
            </Button>
            <input
              ref={fileInputRef}
              type="file"
              accept="application/json,.json"
              className="hidden"
              onChange={handleFileChange}
            />
          </div>

          {importStatus && (
            <p
              className={`text-xs font-medium ${
                importStatus === 'ok' ? 'text-emerald-400' : 'text-destructive'
              }`}
            >
              {importStatus === 'ok'
                ? t.settings.importSuccess
                : t.settings.importError}
            </p>
          )}

          {!confirmReset ? (
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setConfirmReset(true)}
              className="w-full gap-1.5 text-destructive hover:text-destructive"
            >
              <RotateCcw className="size-3.5" />
              <span>{t.settings.resetProgress}</span>
            </Button>
          ) : (
            <div className="rounded-xl border border-destructive/40 bg-destructive/10 p-3 space-y-2">
              <p className="text-xs font-medium text-destructive">
                {t.settings.resetConfirm}
              </p>
              <div className="flex gap-2">
                <Button
                  type="button"
                  variant="destructive"
                  size="sm"
                  onClick={() => {
                    onResetProgress()
                    setConfirmReset(false)
                  }}
                  className="flex-1"
                >
                  {t.settings.confirmResetBtn}
                </Button>
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  onClick={() => setConfirmReset(false)}
                  className="flex-1"
                >
                  {t.settings.cancel}
                </Button>
              </div>
            </div>
          )}
        </div>

        <Separator />

        {/* Diagnostics & Attribution */}
        <div className="space-y-2 text-xs text-muted-foreground">
          {diagnostics && (
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant="outline" className="font-mono text-[11px]">
                {t.settings.renderer}: {diagnostics.backend}
              </Badge>
              <Badge variant="outline" className="text-[11px]">
                {t.settings.modelCache}:{' '}
                {diagnostics.fromCache
                  ? t.settings.cachedOnDevice
                  : t.settings.fetchedAndCached}
              </Badge>
            </div>
          )}
          <div>
            <p className="font-semibold text-foreground/80">
              {t.settings.creditsTitle}
            </p>
            <p className="mt-0.5 leading-relaxed">{t.settings.creditsBody}</p>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
}
