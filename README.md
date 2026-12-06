# MuscleQuiz — 3D Gym Anatomy & Spaced Repetition

Mobile-first interactive 3D web app for learning gym-relevant human muscles with spaced repetition (`ts-fsrs`) and an explorable 3D anatomical map in **English** and **Polish**.

## Features

- **3D WebGPU Engine** (`three/webgpu` `WebGPURenderer`) with automatic **WebGL 2** fallback on mobile browsers.
- **Layered Z-Anatomy 3D Model** (~8 MB Draco-compressed GLB) with bilateral muscle highlighting and **automatic X-Ray ghosting** of overlying muscles when studying deep gym muscles (rhomboids, rotator cuff, soleus, brachialis, gluteus medius, iliopsoas, etc.).
- **Priority-First Spaced Repetition (`ts-fsrs`)**: Essential gym muscles (Tier 1) are always quizzed before secondary (Tier 2) and detailed (Tier 3) muscles, persisted locally in `localStorage` with JSON export/import backup.
- **Smooth Camera Refocus**: Camera glides to frame each muscle from its ideal angle; drag/pinch freely anytime and tap **Refocus** to snap back.
- **Interactive 3D Map Mode**: Tap any muscle on the 3D body or search by English/Polish/Latin muscle name or gym exercise.
- **On-Device Caching & PWA**: `body.glb`, local Draco WASM decoders, and exercise icons are cached via Workbox (`CacheFirst`) and browser `Cache Storage` so refreshing does not re-download the model.
- **Exercise Icon System**: Consistent visual style guide saved in [`docs/ICON_PROMPT.md`](docs/ICON_PROMPT.md) so you can generate matching exercise icons anytime.

## Development

```bash
npm install
npm run dev
```

## Testing & Verification

```bash
npm test                  # Unit tests (FSRS, priority queue, catalog, i18n)
npm run verify-mapping    # Validates all 55 muscles against public/models/body.glb
npm run build             # TypeScript check + production PWA build
```

## Deployment (GitHub Pages)

Push to `main` — [`.github/workflows/deploy.yml`](.github/workflows/deploy.yml) automatically runs tests, builds `./dist`, and deploys to GitHub Pages. Enable **Settings → Pages → Source: GitHub Actions** in your repository.

## Attribution

See [`ATTRIBUTIONS.md`](ATTRIBUTIONS.md) for the CC BY-SA 4.0 Z-Anatomy / BodyParts3D attribution.
