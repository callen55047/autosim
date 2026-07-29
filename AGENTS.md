# AUTOSIM — Agent Guide

## Project Overview

AUTOSIM is a WebGPU snow-rendering playground built on Babylon.js with hand-written WGSL shaders. It is forked from [Noniv/snowflow_demo](https://github.com/Noniv/snowflow_demo) and used to experiment with rendering variants and new assets.

**Requires WebGPU** — no WebGL fallback. If `navigator.gpu` is unavailable, the app stops at the boot screen.

## Technology Stack

- **Babylon.js** (`@babylonjs/core`, `@babylonjs/materials` v9.18+): scene graph, materials, render targets
- **WGSL**: all shading, deformation sim, bake passes, post-processing
- **Vite** (v8+): dev server, `?raw` WGSL imports, `esnext` build target

## Project Structure

```
autosim/
├── index.html              # boot screen, canvas (#view), WebGPU gate
├── package.json
├── vite.config.js          # port 5173, esnext, .hdr/.env assets
├── LICENSE                 # MIT (upstream)
├── public/                 # static assets (music, future variants)
├── src/
│   ├── main.js             # entry point, frame loop, globalThis.AUTOSIM
│   ├── core/               # settings (S), input, camera rig, perf, loading
│   ├── terrain/            # heightfield bake, clipmap mesh, deformation buffer
│   ├── render/             # sky/IBL, shadow cascades, depth prepass
│   ├── character/          # procedural skeleton, cloth, snow contact
│   ├── vfx/                # particles, surf wake
│   ├── spells/             # five spells, water body, spell lights
│   ├── post/               # TAA, bloom, DOF, SSR, tonemap chain
│   ├── ui/overlay.js       # F1 settings + perf overlay
│   └── shaders/            # WGSL sources; registry.js loads into ShaderStore
│       └── lib/            # shared #include fragments
```

## Architecture

### Frame loop (`src/main.js`)

1. Input + camera rig update
2. Character controller, cloth solve, snow contact
3. Spell system, terrain deformation scroll/splat
4. Wake + spray VFX
5. Babylon render (terrain, character, sky, shadows, spells, post chain)
6. Overlay perf readouts

`globalThis.AUTOSIM` is assigned after boot with live handles: `engine`, `scene`, `rig`, `character`, `terrain`, `spells`, `overlay`, `S` (settings), etc.

### Settings (`src/core/settings.js`)

`S` is a flat object read every frame — sun, wind, deformation, post, toggles. `SCHEMA` drives the overlay widgets. `onChange` hooks let systems rebuild targets or re-freeze materials when a slider needs more than a next-frame sample.

**Natural seam for variants**: preset objects or variant modules that patch `S` defaults and `SCHEMA` subsets.

### Shader registration (`src/shaders/registry.js`)

Import once before any material construction. Registers:
- `lib/*.wgsl` as `#include<...>` fragments in Babylon's ShaderStore
- Full vertex/fragment shaders as `<name>VertexShader` / `<name>PixelShader`

Vite loads `.wgsl` via `?raw`. Shared includes (e.g. `terrain.wgsl`, `deform.wgsl`) must stay identical between bake passes and runtime materials.

### Terrain

- **Clipmap**: single static mesh, vertex shader does CDLOD + displacement
- **Heightfield**: baked once to 4096² RG32F, mirrored to CPU for character grounding
- **Deformation**: toroidal 2048² RGBA16F ping-pong buffer; feet, wake, and spells write via shared `brush()` in WGSL

### Rendering notes

- Custom 3-cascade PCSS shadows (Babylon's cascade generator incompatible with procedural terrain)
- Depth prepass feeds TAA, bloom, shafts, DOF, SSR
- No runtime texture/mesh assets for core content — all procedural GPU generation

## Development

```bash
cd autosim
npm install
npm run dev      # http://localhost:5173 (opens browser)
npm run build
npm run preview
```

## Controls

| Input | Action |
|-------|--------|
| Click | pointer capture |
| WASD | move (camera-relative) |
| Mouse + wheel | look, zoom |
| Shift | sprint |
| RMB hold | snow-surf / wake |
| 1–5 | spells |
| F1 or `` ` `` | settings overlay |

## Adding assets

- Place static files under `public/` (served at `/`)
- autosim's `.gitignore` allows images/audio/video (unlike upstream snowflow_demo)
- Procedural content stays in WGSL/JS — do not add authored meshes/textures to core paths without a deliberate variant design

## Upstream reference

Pristine upstream copy lives at `/Users/eganc/repos/snowflow_demo` (not modified). Diff against it when porting upstream fixes or comparing variant behavior.

Previous autosim content (Three.js twin-stick shooter) is preserved in git history before the AUTOSIM migration commit.

## Common pitfalls

- **Shader drift**: height bake and snow material must share the same `terrain.wgsl` / `deform.wgsl` includes
- **Pipeline compile stalls**: new materials must be `isReady()`-gated during loading, not first use mid-frame
- **WebGPU only**: do not assume WebGL extensions or float texture filtering — main.js warns if `float32-filterable` is missing
- **Console handle**: use `AUTOSIM`, not upstream's `SNOWFLOW`
