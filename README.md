# ELTV

ELTV is an offline-first CS2 Major Swiss-stage and playoff simulator packaged as an Android app. It includes historical Major archives, a rule-aware simulation engine, result overlays, and optional automatic tournament-result synchronization.

## Project layout

- `app/` — web UI, event catalogue, simulation and provider modules, logos, and event covers.
- `android/` — minimal Android shell and launcher resources.
- `data/` — bundled tournament datasets.
- `docs/` — provider and architecture research.
- `tests/` — Node.js tests for simulation, data validation, and synchronization.
- `tools/` — Android build and data update scripts.
- `.github/workflows/` — optional authorized data import workflow.

## Build

Requirements: Node.js 20+, Android SDK platform 35, Android Build Tools 35.0.0, and `ANDROID_SDK_ROOT` set. Optional `esbuild` can be on `PATH` for bundling.

```sh
node --test tests/*.test.cjs
ANDROID_SDK_ROOT=/path/to/android-sdk tools/build-android.sh out/ELTV.apk
```

The build writes generated files under `build/` and the selected output path. Signing configuration is local and is not included in source control. Never commit API tokens or signing keys. The app remains usable offline; network providers are optional.

## Data providers

The app has built-in historical data and optional public result providers. Provider secrets, where required for a developer-managed workflow, must be configured in GitHub Actions Secrets and never placed in the APK or source files. See `docs/bo3-sync.md`, `docs/sync-architecture.md`, and `docs/score-providers.md`.

## License and assets

Review source and third-party asset terms before redistribution. Provider integrations are subject to their respective terms and attribution requirements.
