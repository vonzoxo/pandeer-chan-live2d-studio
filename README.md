<div align="center">

# Pandeer-chan Live2D Studio

**A lightweight, zero-Cubism-SDK Live2D virtual character studio & transparent OBS broadcast overlay powered by React 19, TypeScript, native WebGL2 mesh deformation, and 100% local MediaPipe webcam face tracking — complete with plug-and-play single-folder character packs and a built-in Nano Banana 3 AI layer-splitting Agent Skill.**

[![Live Demo](https://img.shields.io/badge/Live%20Demo-Try%20Online-FF6B35?logo=cloudflare&logoColor=white)](https://pandeer-chan-live2d-studio.123vx.workers.dev)
[![X: @vonzoxo](https://img.shields.io/badge/Follow%20on%20X-@vonzoxo-000000?logo=x&logoColor=white)](https://x.com/vonzoxo)
[![License: AGPL v3](https://img.shields.io/badge/Code%20License-AGPL--3.0-blue.svg)](./LICENSE)
[![Assets: All Rights Reserved](https://img.shields.io/badge/Original%20Art-All%20Rights%20Reserved-red.svg)](./ASSETS_LICENSE.md)
[![React 19](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=white)](https://react.dev/)
[![TypeScript 5.7](https://img.shields.io/badge/TypeScript-5.7-3178C6?logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![WebGL2](https://img.shields.io/badge/Renderer-WebGL2%20%2B%20Canvas2D-FF6B35)](https://developer.mozilla.org/en-US/docs/Web/API/WebGL2RenderingContext)
[![MediaPipe](https://img.shields.io/badge/Face%20Tracking-MediaPipe%20Local%20WASM-00A86B)](https://developers.google.com/mediapipe)

**English** | [简体中文](./README.zh-CN.md) | [日本語](./README.ja.md) | [한국어](./README.ko.md)

</div>

---

## 🖼️ Preview Gallery

![Pandeer-chan Live2D Studio Preview](./docs/preview.png)

| 17-Layer 2.5D Explode Inspector & Star Eyes (`Pandeer-chan-Q`)<br/><sub>Original Character © [@vonzoxo](https://x.com/vonzoxo) · Commercial Use Prohibited Without Authorization</sub> | Starry Night Dark Theme & Japanese UI (`DeepSeek-Maid`) |
| :---: | :---: |
| ![17-Layer Explode View](./docs/preview-explode.png) | ![DeepSeek-Maid Starry Night Japanese UI](./docs/preview-deepseek.png) |

| Sakura Pink Theme, English UI & One-Click OBS Switch (`Claude-Ojou-sama`) |
| :---: |
| ![Claude-Ojou-sama English UI and OBS Switch](./docs/preview-claude-obs.png) |

> **⚠️ Dual-Track License & Character Rights Notice**
> - **Source Code, WebGL2 Engine, Scripts & Agent Skill**: Open-sourced under **[GNU AGPL-3.0](./LICENSE)**. If you modify the code and offer it over a network/web service, you must disclose the complete modified source code under AGPL-3.0.
> - **Original Character `Pandeer-chan-Q` Artwork & Layer Assets**: **All Rights Reserved** © **[vonzoxo](https://x.com/vonzoxo)** (see [ASSETS_LICENSE.md](./ASSETS_LICENSE.md)). **Excluded from AGPL-3.0.** Commercial use, standalone layer extraction, VTuber re-skinning/streaming, AI training, or redistribution is strictly prohibited. Please replace with your own original or licensed character pack before streaming or publishing.

---

## ✨ Highlights

| Feature | Description |
| --- | --- |
| 🎨 **Zero-Dependency Native WebGL2 Rigging** | No heavy Live2D Cubism SDK or Three.js runtime. Pure HTML5 Canvas2D + WebGL2 GPU triangle meshes delivering smooth 60–120 FPS rendering. |
| 🌀 **2.5D Spherical Head Turn & Hair Physics** | 20×20 spherical projection mesh (`head_face`) with front/back Z-parallax for bangs, ears, antlers, and flowing multi-frequency wind-driven back hair & tail. |
| 😆 **12 Dynamic Expressions + Interactive Touch** | Modular 10-layer facial system (iris clip masks, sclera, eyelids, parametric mouth, procedural brows) with 12 expressions, hit zones, continuous headpatting, hair brushing, and Web Audio SFX. |
| 📷 **100% Local MediaPipe Webcam Face Tracking** | Runs entirely in-browser via WebAssembly — zero video frames leave your device. Tracks 3-axis head pose, independent left/right blink & wink, mouth lip-sync, eyebrow raise, and gaze. |
| 📺 **OBS Studio Transparent Source (`5174`)** | Dedicated zero-background overlay synced in real time with Studio (`5173`) via SSE + `BroadcastChannel`, supporting custom framing (`zoom`, `offsetY`) and chroma-key fallback. |
| 🎭 **Single-Folder Plug-and-Play Character Packs** | Drop a folder into `public/characters/<ID>/` and it works immediately in both Studio & OBS — **zero TypeScript edits, zero rebuilds**. Supports minimal (4 layers) to full (25 PNGs) models. |
| 🤖 **Built-in Nano Banana 3 AI Layer-Splitting Skill** | Cross-platform (Windows / macOS / Linux) Agent Skill under `.agents/skills/nb3-live2d-character-creator/` to turn a single illustration into a 4-language, 12-expression Live2D character pack. |
| 🌐 **4-Language Native Localization** | Seamless real-time switching across **English (`en`)**, **Simplified Chinese (`zh`)**, **Japanese (`ja`)**, and **Korean (`ko`)** for both UI controls and character dialogues. |

---

## 🏗️ Technical Architecture

```mermaid
flowchart LR
  subgraph Input["Real-Time Inputs"]
    Mouse["Mouse Gaze / Click / Drag<br/>Hit Zones & Hair Brushing"]
    Cam["Local Webcam<br/>MediaPipe FaceLandmarker WASM"]
    UI["Studio Control Panel<br/>Expressions / Actions / Wind / Explode"]
  end

  subgraph Data["Plug-and-Play Character Pack (public/characters/<ID>/)"]
    JSON["character.json<br/>rig · layers · hairMeshes · 12 expr · 4 locales"]
    PNGs["Aligned RGBA Layer PNGs<br/>(4 to 25 transparent parts)"]
  end

  subgraph Engine["Core Render & Physics Engine (src/engine/)"]
    Rig["Live2DEngine.ts<br/>Spring-Damper Kinematics · 2.5D Parallax<br/>Proportional faceScale · 10-Layer Face Compositor"]
    GPU["WebGLHairMesh.ts<br/>GPU Triangle Grid · Spherical Head Projection<br/>Multi-Frequency Gusts & Strand Inertia"]
    SFX["SoundFX.ts<br/>Procedural Web Audio Synthesizer"]
  end

  subgraph Output["Dual Output Targets"]
    Studio["Studio Canvas (Port 5173)<br/>4 Themes + Explode Inspector"]
    OBS["OBS Transparent Overlay (Port 5174)<br/>SSE + BroadcastChannel Live Sync"]
  end

  Mouse --> Rig
  Cam -->|"FaceTracker.ts"| Rig
  UI --> Rig
  JSON --> Rig
  PNGs --> Rig
  PNGs --> GPU
  Rig <--> GPU
  Rig --> SFX
  Rig --> Studio
  UI -->|"POST /api/obs/sync"| OBS
  Cam -->|"Live FaceRigInput"| OBS
```

### Core Engine Design

1. **Hybrid WebGL2 + Canvas2D Compositor (`src/engine/Live2DEngine.ts` & `WebGLHairMesh.ts`)**
   - **Spherical 2.5D Head Projection**: `head_face`, `hair_bangs`, `hair_side_left`, and `hair_side_right` are mapped onto curved 3D spherical surfaces (`sphereHead: true` with per-layer `sphereZBias`). As the head turns (`yaw`, `pitch`, `roll`), front hair glides naturally ahead of the face while ears, antlers, accessories, and back hair shift with depth-accurate parallax.
   - **GPU Flowing Hair & Tail Meshes**: Each deformable hair/tail layer is tessellated into a configurable triangle grid (e.g., `18×22` for `back_hair`) with pinned roots (`rootPin`), outer-strand amplitude boost (`outerBoost`), multi-frequency wind gusts, and interactive cursor-brush displacement.
   - **Proportional Face Scaling (`faceScale`)**: All facial features (eye blink sweep, dynamic eyelid pivot `cy - 10 * faceScale`, procedural eyebrows, blush ovals, tear streams, star-eyes, sweat drops, and parametric mouths) scale proportionally from `headSphere.rx / 182`, allowing both **2.5-head Q-chibi** and **7-head tall anime** characters to share the exact same engine seamlessly.
   - **10-Layer Dynamic Facial Stack**: Composites `head_sclera` → clipped `iris_left/right` (inside `eye_mask_left/right` for smooth gaze tracking) → `eyelid_left/right` → `eyelash_left/right` → procedural multi-tone eyebrows → `mouth_closed` / parametric open mouth shapes → expression VFX overlays.

2. **Project Structure**
   ```text
   pandeer-chan-live2d-studio/
   ├── public/characters/                 # Plug-and-play single-folder character packs
   │   ├── index.json                     # Character registry (auto-discovered in dev & OBS)
   │   ├── character.schema.json          # JSON Schema for validation & IDE autocomplete
   │   ├── Pandeer-chan-Q/                # Q-chibi 17-layer showcase (25 PNGs)
   │   ├── DeepSeek-Maid/                 # Tall anime maid 15-layer showcase (23 PNGs)
   │   └── Claude-Ojou-sama/              # Pure-human noble lady 10-layer showcase (18 PNGs)
   ├── src/
   │   ├── engine/
   │   │   ├── Live2DEngine.ts            # Main physics, kinematics, 12-expression renderer
   │   │   ├── WebGLHairMesh.ts           # WebGL2 mesh deformer & spherical head shader
   │   │   ├── FaceTracker.ts             # MediaPipe FaceLandmarker WASM wrapper
   │   │   └── SoundFX.ts                 # Zero-asset Web Audio interaction synth
   │   ├── characters/
   │   │   ├── types.ts                   # CharacterConfig, RigConfig, Locale types
   │   │   └── registry.ts                # Runtime loader & multi-language merger
   │   ├── components/                    # Studio stage, control panel, OBS overlay, switchers
   │   ├── hooks/useFaceTracking.ts       # Webcam lifecycle, calibration & telemetry
   │   └── i18n/                          # zh / en / ja / ko UI message bundles
   ├── scripts/obs-server.mjs             # Standalone HTTP + SSE server for OBS (port 5174)
   ├── public/_headers                    # Cloudflare Workers edge caching & WASM MIME headers
   ├── wrangler.jsonc                     # Zero-config Cloudflare Workers Git deployment config
   └── .agents/skills/nb3-live2d-character-creator/
       ├── SKILL.md                       # 6-phase Nano Banana 3 Live2D splitting workflow
       ├── references/                    # Layer spec, 12-expr spec, prompts, JSON templates
       └── scripts/                       # Cross-platform zero-dep Node.js matting & validator
   ```

---

## 🚀 Quick Start

### Prerequisites
- **Node.js >= 18** (with `npm`)
- A modern Chromium / Firefox / Safari browser with WebGL2 enabled (and a webcam if using face tracking)

### 1. Clone & Install
```bash
git clone https://github.com/vonzoxo/pandeer-chan-live2d-studio.git
cd pandeer-chan-live2d-studio
npm install
```

### 2. Launch Studio Control Workbench (`http://127.0.0.1:5173/`)
```bash
npm run dev
```
- Optional URL parameters:
  - `?character=Pandeer-chan-Q` (or `DeepSeek-Maid`, `Claude-Ojou-sama`)
  - `?lang=en` (`zh` | `en` | `ja` | `ko`)

### 3. Enable OBS Transparent Source (`http://127.0.0.1:5174/`) — One Click in Studio!
- No extra terminal required! Simply click **`📺 OBS`** on the left panel of Studio (`5173`) and flip the **Start OBS Server (5174)** switch ON.
- Studio automatically builds `dist/` if needed, starts the `5174` transparent server, copies your chosen preset URL (`Full Alpha` / `Bust Close-up` / `Green Screen`), and cleanly shuts down `5174` when you toggle it OFF or close Studio.
- *(Optional standalone CLI mode without Studio dev server: run `npm run build && npm run obs`.)*

> **Hot Character Loading**: Both Studio (`5173`) and OBS (`5174`) read `public/characters/` live on disk. Adding or updating a character pack requires **no rebuild**.

### 4. Deploy to Cloudflare Workers (From Git Repository)
This repository ships pre-configured with [`wrangler.jsonc`](./wrangler.jsonc), [`public/_headers`](./public/_headers), and self-hosted offline MediaPipe WASM models (`public/mediapipe/`):
1. Push the repository to GitHub / GitLab.
2. In Cloudflare Dashboard, click **Workers & Pages → Create application → Import from Git repository**.
3. Use:
   - **Build command**: `npm run build`
   - **Deploy command**: `npx wrangler deploy`
4. Studio, all 3 showcase characters, 4 languages, and local webcam face tracking work out of the box over HTTPS *(the local `5174` OBS switch automatically displays a "Local Only" notice when hosted online)*.

---

## 🎭 Built-in Showcase Characters

Switch between 3 ready-to-play packs directly from the top bar — demonstrating chibi-to-tall proportions and hybrid-to-human anatomy:

| Character ID | Display Name | Proportions & Style | Layers / PNGs | Notes |
| --- | --- | --- | :-: | --- |
| `Pandeer-chan-Q` | Q版-潘迪酱 | 2.5-head Q-chibi red-panda deer girl | 17 layers / 25 PNGs | Original IP © [vonzoxo](https://x.com/vonzoxo) (All Rights Reserved) |
| `DeepSeek-Maid` | DeepSeek女仆 | 6.5-head anime whale-ear maid | 15 layers / 23 PNGs | Unofficial fan-made open-source demo |
| `Claude-Ojou-sama` | claude大小姐 | 7-head pure-human noble lady | 10 layers / 18 PNGs | Unofficial fan-made open-source demo |

---

## 😆 12 Dynamic Expressions & Interactive Features

Every full character pack supports **12 expressive states** (plus live single-eye **Wink** during webcam tracking), smooth spring-interpolated transitions, and localized personality dialogue lines:

| # | Expression ID | Visual & Animation Details |
| :-: | --- | --- |
| 1 | `default` | Warm neutral smile, natural auto-blink, breathing & smooth gaze tracking |
| 2 | `happy` | Joyful curved smiling eyes (`^ ^`), wide open laugh mouth, warm cheek blush |
| 3 | `surprised` | Widened pupils, raised brows, crisp O-shaped mouth, comic exclamation pop |
| 4 | `confused` | Asymmetric tilted brows, slight head tilt, curious small mouth, `?` badge |
| 5 | `thinking` | Upward-sideways thoughtful gaze, pensive brows, floating `...` thought bubble |
| 6 | `smug` | Relaxed half-lidded eyes, confident smirk, sparkle + puff steam FX |
| 7 | `shy` | Deep rosy cheek blush with diagonal shy hatch lines, bashful narrowed eyes |
| 8 | `aggrieved` | Droopy worried brows, quivering pout, animated shimmering tears |
| 9 | `sleepy` | Heavy drooping eyelids, soft open yawn, floating animated `Zzz` icons |
| 10 | `serious` | Focused furrowed brows, sharp gaze lock, resolute closed mouth |
| 11 | `angry` | Sharp angled brows, intense mouth shout, pulsing comic anger vein (`💢`) |
| 12 | `delighted` | Sparkling golden **star-shaped eye highlights**, radiant smile, bounce cheer |

### Interactive Stage Controls
- **Click Hit Zones**: Tap head, cheeks, ears, antlers, hairpin/bells, sleeves/arms, tail, or outfit for part-specific bounce physics, SFX, and character dialogue.
- **Continuous Headpatting**: Press and rub back-and-forth on the character's head to trigger happy squinted eyes, floating heart particles, and affectionate reactions.
- **Interactive Hair Brushing**: Sweep your cursor across the hair or tail to physically part and sway individual WebGL2 strands.
- **Layer Explode Inspector (`0%–100%`)**: Smoothly separate all character layers in 2.5D space and toggle individual layer checkboxes to inspect alpha cleanliness and rigging structure.
- **4 Stage Themes**: Warm Studio, Sakura Pink, Starry Night, and Transparent Checkerboard Grid.

---

## 📷 Local MediaPipe Webcam Face Tracking

1. Click **"Start Webcam"** in the top-left panel of Studio (`5173`).
2. Grant browser camera permission — MediaPipe's `FaceLandmarker` model executes **100% locally in WebAssembly** (no cloud upload, privacy-first).
3. Click **"Calibrate"** while looking straight at your monitor to zero out your neutral head posture.
4. **Live Tracked Channels**:
   - 3-axis head rotation (`Head Angle X / Y / Z`)
   - Independent left & right eye blink + single-eye **Wink** detection
   - Continuous mouth openness & lip-sync driven by jaw/mouth blendshapes
   - Eyebrow lift & subtle gaze alignment
   - Real-time minimalist wireframe preview monitor + live parameter telemetry bars

---

## 📺 OBS Studio Transparent Broadcast Setup

> **⚠️ Local Only**: The OBS transparent source (`5174`) and one-click server toggle are **unavailable in online/cloud deployments** (such as Cloudflare Pages / Workers) and are **supported only when running locally (`npm run dev`)**.

`scripts/obs-server.mjs` serves a clean, UI-free transparent character viewport on port **`5174`** and maintains a real-time **SSE (`/api/obs/stream`) + `BroadcastChannel`** bridge with Studio (`5173`).

### Step-by-Step Setup
1. Start Studio (`npm run dev`), open **`📺 OBS`** in the left panel, and turn ON **"Start OBS Server (5174)"** (automatically launches port `5174` — no second terminal needed!).
2. Choose a preset (`Full Alpha` / `Bust Close-up` / `Green Screen`) and click **Copy OBS URL**.
3. In **OBS Studio**, add a new **Browser** source (`+` → `Browser`):
   - **URL**: paste the copied URL (e.g. `http://127.0.0.1:5174/`)
   - **Width / Height**: `864 × 1152` (full body) or `900 × 900` (bust-up close-up)
   - **FPS**: `60`
   - Leave Custom CSS blank (the page enforces `background: transparent` natively).
4. Control expressions, actions, wind, character switches, and webcam face tracking from Studio (`5173`) — **OBS mirrors every frame instantaneously!** *(Need headless OBS without `npm run dev`? You can still run `npm run build && npm run obs` standalone.)*

### OBS URL Query Parameters

| Parameter | Default | Example | Purpose |
| --- | --- | --- | --- |
| `character` | `index.json` default | `?character=Claude-Ojou-sama` | Lock a specific character pack on startup |
| `zoom` | `1` | `?zoom=1.35` | Scale up for bust-up / half-body framing |
| `offsetY` | `0` | `?offsetY=120` | Vertical framing offset (px) when zoomed in |
| `bg` | `transparent` | `?bg=green` / `?bg=blue` | Switch to `#00FF00` / `#0000FF` chroma-key backdrop |
| `shadow` | `0` | `?shadow=1` | Enable subtle ground contact shadow under boots |

> **Example — Bust-up transparent overlay**: `http://127.0.0.1:5174/?character=DeepSeek-Maid&zoom=1.45&offsetY=180`

---

## 🎭 Adding Custom Characters (Single-Folder Pack)

Every character lives in a single self-contained folder under `public/characters/<ID>/`:

```text
public/characters/
├── index.json                  # Registered character list (also auto-scanned at runtime)
├── character.schema.json       # Full JSON Schema for validation & IDE hints
└── <Character-ID>/             # Letters, hyphens, underscores only: ^[A-Za-z_-]+$
    ├── character.json          # Metadata, rig anchors, hairMeshes, hitZones, expressions, 4 locales
    ├── avatar.png              # 256×256 square portrait icon
    └── layers/
        ├── manifest.json       # Auto-generated layer manifest
        └── *.png               # Full-canvas pixel-aligned transparent RGBA layers
```

- **Anatomy-Adaptive**: Pure human characters simply omit `tail`, `ear_left/right`, `antler_left/right`, `bag`, and `acc_left`. Minimal packs with just 4–7 layers and 1–4 expressions work out of the box with zero warnings.
- **Custom Proportions**: Configure `rig` anchors (`headSphere`, `eyeLeft/Right`, `browLeft/Right`, `browColors`, `mouth`, `blushLeft/Right`, `neckPivot`, `armLeft/RightPivot`) in `character.json` to match any head-to-body ratio.

---

## 🤖 Built-in AI Layer-Splitting Agent Skill (`nb3-live2d-character-creator`)

This repository ships with a dedicated, **Windows / macOS / Linux cross-platform** Agent Skill at [`.agents/skills/nb3-live2d-character-creator/`](./.agents/skills/nb3-live2d-character-creator/SKILL.md) that automates converting any 2D character illustration into a validated, 4-language, 12-expression Live2D character pack!

> **⚠️ Nano Banana 3 Model Requirement**
> **Only Nano Banana 3 (`gemini-nano-banana-3`) achieves optimal pixel-locked layer alignment, zero-fringe chroma-key isolation, art-style fidelity, and 12-expression consistency.** Other image models cannot guarantee alignment or color fidelity; the skill automatically inspects the active image model and **warns the user before proceeding** if a non-Nano-Banana-3 model is detected.

### 6-Phase Automated Pipeline
1. **ID Validation & Anatomy Analysis**: Enforces strict `^[A-Za-z_-]+$` Character ID, selects optimal chroma-key backdrop (`#00FF00` green or `#FF00FF` magenta / `#0000FF` blue), and splits only parts the character actually has.
2. **Nano Banana 3 Layer Splitting & 12-Expression Sheet**: Generates pixel-locked raw sheets (`body_base`, `back_hair`, `front_hair`, `arms/accessories`, `head_open`, `head_sclera`) plus a 6×2 12-expression reference sheet with occluded neck/shoulder/back-hair completion.
3. **Physical Linear Chroma-Key Matting (`vlahos_matting.mjs`)**: Zero-dependency Node.js physical Vlahos matting & edge despill preserving delicate 1–3 px hair wisps with zero green/magenta fringe.
4. **10-Layer Facial Auto-Decomposition (`extract_face_parts.mjs`)**: Pixel-diffs `head_open` and `head_sclera` to extract `head_sclera`, `iris_left/right`, `eye_mask_left/right`, `eyelash_left/right`, `eyelid_left/right`, and `mouth_closed`, while measuring exact `rig` eye & mouth coordinates.
5. **4-Language `character.json` Authoring**: Generates complete `zh`, `en`, `ja`, and `ko` labels, hit zones, expressions, actions, and character persona dialogues.
6. **Automated Validation & Registration (`validate_pack.mjs`)**: Verifies JSON schema, PNG dimensions, alpha transparency, generates `manifest.json`, and registers the pack into `public/characters/index.json`:
   ```bash
   node .agents/skills/nb3-live2d-character-creator/scripts/validate_pack.mjs <ID> --generate-manifest --register
   ```

### How to Invoke the Skill
Open this project in Antigravity (or any Agent tool supporting `.agents/skills/`), attach a character illustration, and prompt:

> Use `/nb3-live2d-character-creator` to decompose and package this illustration into a complete Live2D character pack. Character ID: `Sakura-Maid`, Name: `Sakura Maid`.

---

## 📜 License & Copyright

This repository follows a clear **dual-track license**:

| Scope | License | Permitted | Restrictions |
| --- | --- | --- | --- |
| **Source Code, WebGL2 Engine, Scripts & Agent Skill** | **[GNU AGPL-3.0](./LICENSE)** | Study, modify, distribute, and contribute | If you modify the code and offer it as a network/web service, you **must release the complete modified source under AGPL-3.0** and retain copyright notices |
| **Original `Pandeer-chan-Q` Character Artwork & Layer PNGs** | **All Rights Reserved** © [vonzoxo](https://x.com/vonzoxo) ([ASSETS_LICENSE.md](./ASSETS_LICENSE.md)) | Local non-commercial viewing & testing bundled with this repository only | **No commercial use**, no standalone layer extraction, no VTuber streaming/re-skinning, no AI training, and no redistribution |
| **Demo Packs (`DeepSeek-Maid`, `Claude-Ojou-sama`)** | **Unofficial Fan-Made Open-Source Demos** ([ASSETS_LICENSE.md](./ASSETS_LICENSE.md)) | Open-source learning, testing & multi-proportion engine showcase | Unofficial fan-made characters **not affiliated with or endorsed by DeepSeek or Anthropic**; trademarks belong to their respective owners; do not use commercially or impersonate official brands |

---

<div align="center">

Made with ❤️ by **[vonzoxo](https://x.com/vonzoxo)**

</div>
