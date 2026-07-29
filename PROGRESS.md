# AUTOSIM Development Progress

## Current Status: Initial migration complete

**Last Updated:** 2026-07-29

## Migration from snowflow_demo

- [x] Copied Babylon.js / WebGPU snow renderer from upstream `Noniv/snowflow_demo`
- [x] Rebranded to AUTOSIM (package, UI, console handle)
- [x] Replaced Three.js twin-stick shooter (recoverable from git history)
- [x] Updated dependencies: `@babylonjs/core`, `@babylonjs/materials`, Vite 8
- [x] Rewrote AGENTS.md and README.md for new architecture
- [x] Kept `public/` for static assets

## Playground / variants (planned)

- [ ] Define first variant preset(s) via `src/core/settings.js` or variant modules
- [ ] Add project-specific assets under `public/`
- [ ] Document variant workflow once second variant exists

## Notes

- Upstream reference repo: `/Users/eganc/repos/snowflow_demo` (unchanged)
- Console debug handle: `globalThis.AUTOSIM`
- WebGPU required — test in Chrome 113+ on desktop GPU
