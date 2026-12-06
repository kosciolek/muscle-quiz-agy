# Exercise Icon Style Guide & Generation Prompt

Use this prompt template to generate new exercise icons that match the existing icons in `public/icons/exercises/`.

## Visual Specification

- **Format**: Square 1:1 PNG/WebP, displayed at `48×48px` to `64×64px` on mobile phones (store resized to `256×256px` WebP for fast caching).
- **Background**: Solid flat dark slate `#161B22` (no gradients, no vignettes, no borders, no frames).
- **Palette (strictly 3 colors + background)**:
  1. Athlete silhouette: crisp warm off-white `#F2F5FA`
  2. Gym equipment (barbell, dumbbell, bench, cable, rack, pull-up bar): cool muted steel `#8B98AD`
  3. Accent (motion arrow / target muscle highlight): vivid coral-red `#FF5543`
- **Style**: Minimalist geometric athletic pictogram — bold simplified human figure (Apple Fitness / Olympic sports pictogram clarity), thick clean shapes, centered with ~15% padding on all sides.
- **Strict Exclusions**: NO text, NO labels, NO numbers, NO watermarks, NO photorealism, NO 3D shading, NO thin sketchy lines, NO cluttered gym background.

## Reusable Prompt Template

Replace `{EXERCISE_DESCRIPTION}` and `{MOTION_ARROW}` with the specific exercise:

```text
Minimalist flat athletic pictogram icon of {EXERCISE_DESCRIPTION}, centered on a completely solid flat dark slate background (#161B22) with generous 15% margins on all sides. Crisp geometric Olympic-style human silhouette in clean off-white (#F2F5FA), simple gym equipment in cool muted steel gray (#8B98AD), and a single clean coral-red (#FF5543) {MOTION_ARROW}. Bold simple vector shapes, instantly legible at 48x48 pixels on a phone screen. Flat 2D graphic design, no gradients, no drop shadows, no borders, no frames, no text, no letters, no numbers, no background objects.
```

## Example Filled Prompts

### Bench Press (`bench-press`)
> Minimalist flat athletic pictogram icon of an athlete lying flat on a weight bench pressing a barbell straight up from the chest (side profile view), centered on a completely solid flat dark slate background (#161B22) with generous 15% margins on all sides. Crisp geometric Olympic-style human silhouette in clean off-white (#F2F5FA), simple bench and barbell in cool muted steel gray (#8B98AD), and a single clean coral-red (#FF5543) upward motion arrow above the barbell and subtle highlight on the chest. Bold simple vector shapes, instantly legible at 48x48 pixels on a phone screen. Flat 2D graphic design, no gradients, no drop shadows, no borders, no frames, no text, no letters, no numbers, no background objects.

### Pull-Up (`pull-up`)
> Minimalist flat athletic pictogram icon of an athlete hanging from a horizontal overhead pull-up bar pulling their chin toward the bar (back/front view), centered on a completely solid flat dark slate background (#161B22) with generous 15% margins on all sides. Crisp geometric Olympic-style human silhouette in clean off-white (#F2F5FA), simple overhead pull-up bar in cool muted steel gray (#8B98AD), and a single clean coral-red (#FF5543) upward motion arrow and subtle highlight on the upper back lats. Bold simple vector shapes, instantly legible at 48x48 pixels on a phone screen. Flat 2D graphic design, no gradients, no drop shadows, no borders, no frames, no text, no letters, no numbers, no background objects.

## Adding a New Icon to the App

1. Generate the image using the template above.
2. Resize/convert to `256×256` WebP (e.g., `ffmpeg -i input.jpg -vf scale=256:256 -q:v 82 public/icons/exercises/<exercise-id>.webp`).
3. Add `'<exercise-id>.webp'` to `AVAILABLE_EXERCISE_ICONS` in `src/data/availableIcons.ts` (and reference it in `src/data/exercises.ts` if adding a brand-new exercise). Missing icons automatically fall back to a clean category icon without 404 requests.
