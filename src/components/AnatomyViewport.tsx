import { useEffect, useRef, useState } from 'react'
import { Layers, LocateFixed, RotateCcw } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Progress } from '@/components/ui/progress'
import type { Translations } from '@/i18n/translations'
import type { LoadProgress } from '@/lib/modelCache'
import {
  AnatomyScene,
  type SceneDiagnostics,
  type XrayMode,
} from '@/lib/three/AnatomyScene'
import { cn } from '@/lib/utils'
import type { AppMode, ThemeMode } from '@/types/anatomy'

interface AnatomyViewportProps {
  mode: AppMode
  theme: ThemeMode
  activeMuscleId: string | null
  isDeepMuscle: boolean
  xrayMode: XrayMode
  onToggleXray: () => void
  onMuscleTap: (muscleId: string) => void
  onReady: (diagnostics: SceneDiagnostics) => void
  t: Translations
}

export function AnatomyViewport({
  mode,
  theme,
  activeMuscleId,
  isDeepMuscle,
  xrayMode,
  onToggleXray,
  onMuscleTap,
  onReady,
  t,
}: AnatomyViewportProps) {
  const containerRef = useRef<HTMLDivElement | null>(null)
  const sceneRef = useRef<AnatomyScene | null>(null)
  const initialThemeRef = useRef(theme)
  const onMuscleTapRef = useRef(onMuscleTap)
  const onReadyRef = useRef(onReady)

  onMuscleTapRef.current = onMuscleTap
  onReadyRef.current = onReady

  const [isLoaded, setIsLoaded] = useState(false)
  const [loadProgress, setLoadProgress] = useState<LoadProgress>({
    loaded: 0,
    total: 0,
    percent: 0,
    fromCache: false,
  })
  const [errorMessage, setErrorMessage] = useState<string | null>(null)
  const [hasMovedCamera, setHasMovedCamera] = useState(false)

  // Mount Three.js scene once
  useEffect(() => {
    const el = containerRef.current
    if (!el) return

    const scene = new AnatomyScene(el, initialThemeRef.current, {
      onProgress: (p) => setLoadProgress(p),
      onReady: (diag) => {
        setIsLoaded(true)
        onReadyRef.current(diag)
      },
      onError: (err) => setErrorMessage(err.message),
      onMuscleTap: (id) => onMuscleTapRef.current(id),
      onUserOrbit: () => setHasMovedCamera(true),
    })

    sceneRef.current = scene
    void scene.init()

    return () => {
      scene.dispose()
      sceneRef.current = null
    }
  }, [])

  // Sync theme only on changes after initial mount
  useEffect(() => {
    if (theme === initialThemeRef.current) return
    initialThemeRef.current = theme
    sceneRef.current?.setTheme(theme)
  }, [theme])

  // Sync Atlas tap interactivity
  useEffect(() => {
    sceneRef.current?.setInteractive(mode === 'atlas')
  }, [mode])

  // Sync active muscle & focus camera whenever active muscle changes or model finishes loading
  useEffect(() => {
    if (!isLoaded || !sceneRef.current) return
    sceneRef.current.setHighlightedMuscle(activeMuscleId, {
      focusCamera: true,
      xrayMode,
    })
    setHasMovedCamera(false)
    // X-ray mode updates without refocusing camera are handled in the effect below
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeMuscleId, isLoaded])

  // Sync X-ray mode without disturbing camera position
  useEffect(() => {
    if (!isLoaded || !sceneRef.current) return
    sceneRef.current.setXrayMode(xrayMode)
  }, [xrayMode, isLoaded])

  const handleRefocus = () => {
    sceneRef.current?.refocus()
    setHasMovedCamera(false)
  }

  const handleResetView = () => {
    sceneRef.current?.resetCamera()
    setHasMovedCamera(false)
  }

  const xrayActive = xrayMode !== 'off'

  return (
    <div
      className={cn(
        'relative flex-1 min-h-0 w-full overflow-hidden select-none',
        theme === 'dark' ? 'studio-backdrop-dark' : 'studio-backdrop-light',
      )}
    >
      {/* 3D Canvas Container */}
      <div
        ref={containerRef}
        className="absolute inset-0 h-full w-full touch-none"
      />

      {/* Loading overlay */}
      {!isLoaded && !errorMessage && (
        <div className="pointer-events-none absolute inset-0 z-20 flex flex-col items-center justify-center gap-3 px-8 text-center">
          <div className="rounded-2xl border border-border/70 bg-card/85 px-5 py-4 shadow-xl backdrop-blur-md w-full max-w-xs">
            <p className="text-sm font-semibold text-foreground">
              {t.viewport.loadingModel}
            </p>
            <p className="mt-1 text-xs text-muted-foreground">
              {loadProgress.fromCache
                ? t.viewport.loadingFromCache
                : t.viewport.downloadingModel}
            </p>
            <Progress value={Math.max(loadProgress.percent, 8)} className="mt-3" />
          </div>
        </div>
      )}

      {/* Error state */}
      {errorMessage && (
        <div className="absolute inset-0 z-20 flex items-center justify-center p-6">
          <div className="rounded-2xl border border-destructive/40 bg-card p-5 text-center shadow-xl max-w-sm">
            <p className="text-sm font-semibold text-destructive">
              3D Renderer Error
            </p>
            <p className="mt-1 text-xs text-muted-foreground">{errorMessage}</p>
          </div>
        </div>
      )}

      {/* Deep muscle auto-ghosting indicator pill */}
      {isLoaded && isDeepMuscle && xrayActive && (
        <div className="pointer-events-none absolute inset-x-3 top-2 z-10 flex justify-center">
          <div className="max-w-full truncate rounded-full border border-border/60 bg-card/75 px-3 py-1 text-[11px] font-medium text-muted-foreground shadow-sm backdrop-blur-md">
            {t.viewport.deepMuscleHint}
          </div>
        </div>
      )}

      {/* Floating viewport controls (horizontal compact row on small phones, vertical on larger screens) */}
      {isLoaded && (
        <div className="absolute bottom-2.5 right-2.5 z-10 flex flex-row sm:flex-col items-center sm:items-end gap-1.5 sm:gap-2">
          {/* X-Ray / Layers toggle */}
          <Button
            type="button"
            size="sm"
            variant={xrayActive ? 'default' : 'outline'}
            onClick={onToggleXray}
            data-testid="xray-toggle-btn"
            className={cn(
              'h-8 sm:h-9 gap-1.5 rounded-full px-3 text-xs font-semibold shadow-md',
              !xrayActive && 'bg-card/85 backdrop-blur-md',
            )}
          >
            <Layers className="size-3.5" />
            <span>{xrayActive ? t.viewport.xrayOn : t.viewport.xrayOff}</span>
          </Button>

          {/* Refocus button (whenever a muscle is highlighted) */}
          {activeMuscleId && (
            <Button
              type="button"
              size="sm"
              variant={hasMovedCamera ? 'default' : 'outline'}
              onClick={handleRefocus}
              data-testid="refocus-btn"
              className={cn(
                'h-8 sm:h-9 gap-1.5 rounded-full px-3 text-xs font-semibold shadow-md transition-all',
                !hasMovedCamera && 'bg-card/85 backdrop-blur-md',
                hasMovedCamera && 'ring-2 ring-primary/40',
              )}
            >
              <LocateFixed className="size-3.5" />
              <span>{t.viewport.refocus}</span>
            </Button>
          )}

          {/* Full body reset in Atlas mode */}
          {mode === 'atlas' && (
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={handleResetView}
              data-testid="reset-view-btn"
              className="h-8 sm:h-9 gap-1.5 rounded-full bg-card/85 px-3 text-xs font-semibold shadow-md backdrop-blur-md"
            >
              <RotateCcw className="size-3.5" />
              <span className="hidden sm:inline">{t.viewport.resetView}</span>
            </Button>
          )}
        </div>
      )}

      {/* Subtle drag hint on desktop bottom-left */}
      {isLoaded && (
        <div className="pointer-events-none absolute bottom-3 left-3 z-10 hidden sm:block">
          <span className="rounded-full bg-card/65 px-2.5 py-1 text-[11px] text-muted-foreground backdrop-blur-sm">
            {t.viewport.dragHint}
          </span>
        </div>
      )}
    </div>
  )
}
