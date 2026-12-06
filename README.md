# CHROMA-ATELIER — Color Systems Studio

A perceptual color workspace for palette creation, color accessibility review, image sampling, generative sketching, and design-token handoff.

## Stack

- SvelteKit + Svelte 5 + pure JavaScript (no TypeScript)
- JavaScript color-science engine and Python 3.12 reference API
- Capacitor 6 Android shell with Kotlin gyro and haptics plugins
- WebGL2 shader sources
- Browser-local palette persistence and service-worker shell cache

## Run locally

```bash
npm install
npm run dev
```

## Verify

```bash
npm run check
npm test
python3 -m unittest discover -s tests -p 'python_*.py'
npm run build
```

The stack guard rejects tracked `.ts`, `.tsx`, `tsconfig.json`, and Svelte TypeScript scripts. No TypeScript package is intentionally declared.

## Vercel

Import `kennedy-blip/chroma-atelier` into Vercel and use the SvelteKit framework preset. The Vercel adapter is selected automatically for the web build. No environment variables are required for the local-first studio.

## Android

GitHub Actions builds a debug-signed APK with Capacitor and uploads it as the `chroma-atelier-android-apk` workflow artifact. Main-branch builds publish a rolling prerelease at the `latest` release tag; version tags (`v*`) publish versioned releases. The app's Android APK link redirects to the rolling release.

Debug signing is for testing and sideloading, not Play Store distribution. Configure a private release keystore before publishing to an app store.

## Current implementation scope

Working in this build: OKLCh/OKLab and sRGB conversions, gamut mapping, CIE76/CIEDE2000, WCAG 2.1 contrast ratio, an explicitly labelled APCA estimate, harmony generation, palette controls and local save, browser image sampling, basic drawing canvas, CSS/JSON exports, Python API, and native gyro/haptic plugin bridge.

Still required for full specification parity: full APCA SAPC-99G lookup and validation, Brettel–Vienot–Mollon vision simulation and Ishihara plate generator, full Kubelka–Munk pigment bank, GPU flow-field/reaction-diffusion renderer, true median-cut extraction worker, complete IndexedDB vault/sync, moodboard editor, ASE/GPL/Figma/Tailwind/SCSS exporters, native sensor QA, and performance-budget verification. These are not represented as completed features.

## CI

The `Chroma Atelier Web and Android Build` workflow runs the zero-TypeScript guard, JavaScript and Python tests, SvelteKit production build, and Android APK packaging.
