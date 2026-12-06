/**
 * Manifest of exercise icon files currently bundled under `public/icons/exercises/`.
 * Keeps UI free of 404 requests while icons are optional / added incrementally.
 * See `docs/ICON_PROMPT.md` to generate additional matching icons.
 */
export const AVAILABLE_EXERCISE_ICONS = new Set<string>([
  'bench-press.webp',
  'pull-up.webp',
  'chin-up.webp',
  'hip-thrust.webp',
  'hip-abduction.webp',
  'standing-calf-raise.webp',
  'side-plank.webp',
  'wrist-curl.webp',
])
