export type Locale = 'en' | 'pl'

export type ThemeMode = 'dark' | 'light'

export type AppMode = 'quiz' | 'atlas'

export type MuscleRegion =
  | 'chest'
  | 'back'
  | 'shoulders'
  | 'arms'
  | 'forearms'
  | 'core'
  | 'glutes'
  | 'quads'
  | 'hamstrings'
  | 'adductors'
  | 'calves'
  | 'neck'

export type MuscleTier = 1 | 2 | 3

export type ExerciseCategory =
  | 'barbell'
  | 'dumbbell'
  | 'cable'
  | 'machine'
  | 'bodyweight'

export interface LocalizedText {
  en: string
  pl: string
}

export interface ExerciseDefinition {
  id: string
  name: LocalizedText
  category: ExerciseCategory
  /** Relative path served from public/icons/exercises/<id>.webp */
  iconFile: string
}

export interface CameraViewPreset {
  /** 0 = front (+Z), 180 = back (-Z), 90 = +X side, -90 = -X side */
  azimuthDeg: number
  /** Elevation angle in degrees above/below horizontal */
  elevationDeg: number
  /** Multiplier applied to auto-computed framing distance (default 1.0) */
  distanceScale?: number
}

export interface MuscleDefinition {
  id: string
  tier: MuscleTier
  region: MuscleRegion
  latin: string
  name: LocalizedText
  /** Short everyday gym nickname shown alongside anatomical name */
  nickname?: LocalizedText
  /** Concise 1-line gym movement description */
  role: LocalizedText
  /** Whether this muscle lies beneath superficial muscles and benefits from auto-ghosting */
  deep?: boolean
  /** Exact base prefixes of node names inside public/models/body.glb */
  meshPrefixes: string[]
  /** Muscle IDs whose meshes should be ghosted when focusing this muscle */
  overlyingMuscleIds?: string[]
  /** Preferred 3D camera viewing angle for this muscle */
  cameraView: CameraViewPreset
  /** Ordered list of 2–4 most common gym exercise IDs */
  exercises: string[]
}

export type MasteryLevel = 'new' | 'learning' | 'review' | 'mastered'
