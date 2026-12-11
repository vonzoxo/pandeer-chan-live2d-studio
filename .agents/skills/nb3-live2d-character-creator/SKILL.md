---
name: nb3-live2d-character-creator
description: >-
  Decompose a character illustration into Live2D-ready transparent RGBA layers
  and package it as a plug-and-play single-folder character pack under
  `public/characters/<ID>/` for Pandeer Live2D Studio. Requires Nano Banana 3
  for optimal pixel-locked results (must warn the user if a non-Nano-Banana-3
  model is detected). Use when the user provides a character image or asks to
  split, rig, create, or add a new virtual character / Live2D model pack.
---

# Live2D Character Pack Creator (Nano Banana 3)

Convert any 2D character illustration into a clean, transparent-RGBA, single-folder character pack at `public/characters/<ID>/` that loads automatically in both Studio (`5173`) and OBS (`5174`) with zero TypeScript code changes.

> **IMPORTANT — Nano Banana 3 Only for Best Results & Mandatory Non-NB3 Warning**
> - **Only Nano Banana 3 (`Nano Banana 3` / `gemini-nano-banana-3`)** can achieve the best pixel-locked layer alignment, style fidelity, clean chroma-key isolation, and 12-expression consistency. **Other image generation/editing models cannot guarantee the results** (they frequently cause scale/position drift, style shifts, chroma-key spill, broken hair wisps, or misaligned eyes/sclera).
> - **MANDATORY Model Detection & Warning**: Before running ANY image generation or layer splitting, detect the active image generation/editing backend/model:
>   - **If the detected model is NOT Nano Banana 3** (e.g., GPT Image, DALL-E, Flux, Seedream, Kling Image, Midjourney, Stable Diffusion, older Nano Banana 2 / legacy Gemini image models, or an unverified third-party image tool/MCP where Nano Banana 3 cannot be confirmed), you **MUST immediately warn the user** in plain sight before generating:
>     > `⚠️ 警告：当前监测到将要使用的图像模型不是 Nano Banana 3（当前模型/工具：<模型或工具名>）。本 Skill 仅在使用 Nano Banana 3 时才能获取最佳的像素锁定拆解、零溢色抠图与 12 表情一致效果，其他模型无法保证拆解质量，可能出现偏移、画风走样或绿幕/品红幕残留。请确认是否切换至 Nano Banana 3，或仍要继续使用当前模型？`
>   - Wait for the user's explicit confirmation before proceeding with any non-Nano-Banana-3 fallback model, and clearly note the non-NB3 caveat in the final summary if the user chooses to proceed anyway.
>   - **In Antigravity**: Always use the built-in `image-generator` subagent (powered by Nano Banana 3). Never silently route to third-party image plugins or other models.

## Workflow Overview

Follow these 6 phases in order. Keep raw AI outputs under `assets/characters/<ID>/raw/` and final runtime pack files strictly under `public/characters/<ID>/`.

### Phase 1: Collect Valid Character ID & Analyze Illustration

1. **Require a valid Character ID (`<ID>`) from the user FIRST (MANDATORY)**:
   - Check whether the user explicitly provided a **Character ID** (`角色 ID`).
   - Allowed pattern: **`^[A-Za-z_-]+$`** — **ONLY English letters (`A-Z`, `a-z`), hyphens (`-`), and underscores (`_`)** (NO Chinese characters, NO digits, NO spaces, NO other punctuation).
   - If the user did **not** provide a Character ID, or the provided ID does not match `^[A-Za-z_-]+$`, **stop and ask the user to input a valid Character ID** (e.g., `Sakura-Maid`, `Cyber_Fox`, `Pandeer-chan-Q`) before creating any folders or running image generation. Do **not** invent or auto-guess an ID without user confirmation.
   - If `public/characters/<ID>/` already exists, ask the user whether to overwrite it or choose a different ID.
2. Inspect the source image (aspect ratio, character proportions, palette, hair style, and accessories).
3. Decide **Chroma-Key Backdrop Color** before generating any split layers:
   - Default: **Pure Green `#00FF00`** (best for warm, red, orange, brown, white, black, or blue characters).
   - If the character has green hair, green eyes, or green clothing: use **Pure Magenta `#FF00FF`** (or **Pure Blue `#0000FF`** if pink/purple dominates).
4. Choose **Layer & Expression Scope** (only split parts the character actually has — never invent absent tails/ears/antlers/bags):
   - **Full 12-Expression Interactive Pack (Recommended, up to 25 PNGs)**: Generates a 6×2 12-expression reference sheet (`微笑常态 / 开心大笑 / 惊讶 / 疑惑 / 思考 / 得意 / 害羞 / 委屈 / 困倦 / 认真 / 生气 / 惊喜`), decomposes 10 pixel-locked facial layers (`head_sclera`, `iris_left/right`, `eye_mask_left/right`, `eyelash_left/right`, `eyelid_left/right`, `mouth_closed`) for dynamic 12-expression animation + gaze tracking + webcam lip-sync, plus any character-specific parts (`ear_left/right`, `antler_left/right`, `tail`, `acc_left/right`, `bag`).
   - **Minimal Pack (4–7 layers, 1–4 expressions)**: `body_base`, `head`, `back_hair`, `hair_bangs`, optional `arm_left`/`arm_right`, optional `hair_side_left`/`hair_side_right`. Set `rig.dynamicEyes: false`, `rig.parametricMouth: false`, `rig.proceduralBrows: false` if keeping eyes/mouth painted on `head`.
   - Read [references/layer-spec.md](./references/layer-spec.md) and [references/expressions-12-spec.md](./references/expressions-12-spec.md).

### Phase 2: Generate 12-Expression Sheet & Split Structural Layers (Nano Banana 3)

**Model Gate & Detection Check (MANDATORY before generating)**:
- **Best results require Nano Banana 3 (`gemini-nano-banana-3`)** for all reference-locked layer splits and 12-expression sheet generation. **Other image models cannot guarantee pixel-locked framing, style consistency, clean chroma-key isolation, or sclera-to-open-eye alignment.**
- **Detection & Warning**: Inspect the image tool / model name available in your runtime before the first generation call:
  - **In Antigravity**: Directly invoke the built-in `image-generator` subagent (powered by Nano Banana 3). Do **not** switch to other image plugins/models unless the user explicitly asks — and if they do, emit the non-Nano-Banana-3 warning first.
  - **In any other Agent / CLI / MCP environment**: Verify that the configured image model is explicitly **Nano Banana 3**. If it is any other model or cannot be verified as Nano Banana 3, **emit the explicit `⚠️ 警告` message from the top of this skill and ask the user whether to proceed** before running any generation job.
- **Concurrency hygiene**: Launch at most 3–4 image-edit jobs in parallel. If any job returns a transient capacity error (HTTP 503), wait for in-flight jobs to finish and retry failed layers one by one.

1. Copy the source illustration to `assets/characters/<ID>/original.jpg` (or `.png`).
2. *(For Full 12-Expression Packs)* Generate the **6×2 12-Expression Reference Sheet** (`assets/characters/<ID>/expressions_sheet.jpg`) using Prompt #8 in [references/prompt-templates.md](./references/prompt-templates.md) and visually verify it matches the character's identity, eye style, brow colors, and mood.
3. Generate each required split group against the chosen flat uniform chroma-key backdrop using Prompts #1–#7 in [references/prompt-templates.md](./references/prompt-templates.md).
   - For Full 12-Expression Packs, generate **both pixel-locked head pairs**: `raw/head_open.jpg` (open eyes with colored irises, clean browless forehead) and `raw/head_sclera.jpg` (edited directly from `head_open.jpg` so irises become clean white sclera and mouth is clean/closed while every outside pixel stays 100% locked!).
4. Enforce these non-negotiable quality rules on every split prompt:
   - **Pixel-locked framing**: Same aspect ratio (recommended `864x1152`, 3:4), exact position, scale, and art style as `original`. Never zoom, crop, or shift.
   - **Occlusion completion**: Cleanly inpaint occluded neck stump, shoulder caps, ear/antler/tail roots, and continuous dark-shaded back hair behind the head/torso so nothing tears when moving or exploding layers.
   - **Natural anatomy on occluded parts**: Never let a tail or hair lock wrap unnaturally around a hidden leg/skirt gap (no "shrimp/croissant hook" tails — roots taper smoothly, tips stay plump and natural).
   - **Batch non-overlapping parts**: Pair distant non-overlapping parts on one canvas (e.g., `ears_arms`, `tail_antlers`, `accessories_bag`) only when wide chroma-key space separates them cleanly.
5. Visually inspect every generated raw image before proceeding. Regenerate any layer that drifts in scale, color palette, or anatomy.

### Phase 3: Extract Transparent RGBA Layers (Cross-Platform Physical Matting)

Do **not** use naive color-threshold cutouts that leave green fringes or chew through 1–3px hair wisps.

1. Run the cross-platform Node.js script [scripts/vlahos_matting.mjs](./scripts/vlahos_matting.mjs) (works identically on Windows, macOS, and Linux with zero npm dependencies) on each raw chroma-key image to extract full-canvas (`864x1152` or chosen `canvas`) RGBA PNGs into `public/characters/<ID>/layers/`:
   ```bash
   node .agents/skills/nb3-live2d-character-creator/scripts/vlahos_matting.mjs \
     --input assets/characters/<ID>/raw/back_hair.jpg \
     --output public/characters/<ID>/layers/back_hair.png \
     --key green --width 864 --height 1152
   ```
   - For paired raw sheets (e.g. left/right arms or ears), pass `--crop x,y,w,h` (in target canvas coordinates) so each piece writes to its own full-canvas aligned PNG (`arm_left.png`, `arm_right.png`, etc.).
   - Keep `--alpha-gamma 0.85` for wispy hair/fur (`back_hair`, `tail`, `hair_bangs`) so delicate 1–3px strands stay unbroken.
   - Use `--shift-x` / `--shift-y` for integer pixel alignment without blur.
2. *(For Full 12-Expression Packs)* Run the cross-platform facial decomposer [scripts/extract_face_parts.mjs](./scripts/extract_face_parts.mjs) on the matted `head_open_rgba.png` + `head_sclera_rgba.png` pair to auto-extract all **10 modular facial PNGs** (`head_sclera`, `iris_left/right`, `eye_mask_left/right`, `eyelash_left/right`, `eyelid_left/right`, `mouth_closed`) and measure exact `rig` eye/brow/mouth/blush coordinates:
   ```bash
   node .agents/skills/nb3-live2d-character-creator/scripts/extract_face_parts.mjs \
     --head-open assets/characters/<ID>/raw/head_open_rgba.png \
     --head-sclera assets/characters/<ID>/raw/head_sclera_rgba.png \
     --eye-left 315,375,110,92 \
     --eye-right 455,375,110,92 \
     --mouth 405,462,68,44 \
     --out-dir public/characters/<ID>/layers
   ```
3. Check color parity if any part was freshly generated (like a remade tail): compare HSV/RGB against `original` and color-match if hue differs by > 2°.
4. Create a clean square `public/characters/<ID>/avatar.png` (`256x256`, centered on the character's face) using `vlahos_matting.mjs` in `--no-matte` mode:
   ```bash
   node .agents/skills/nb3-live2d-character-creator/scripts/vlahos_matting.mjs \
     --input assets/characters/<ID>/original.jpg \
     --output public/characters/<ID>/avatar.png \
     --no-matte --src-crop 160,110,480,480 --width 256 --height 256
   ```

### Phase 4: Author `character.json` & Measure `rig` Anchors

1. Read [references/character-json-templates.md](./references/character-json-templates.md) and `public/characters/character.schema.json`.
2. Create `public/characters/<ID>/character.json` with `"$schema": "../character.schema.json"`:
   - Include only the `layers`, `hairMeshes`, `hitZones`, `expressions`, `actions`, and `dialogues` that make sense for this character. Fewer expressions/actions/layers are 100% supported.
   - **Action selection by anatomy**: always include `headpat` and `jump`; include `wave` when `arm_left`/`arm_right` are split; include `tail` only when `tail` exists; include `bell` only when `acc_left`/`acc_right` exist; include `ears` only when `ear_left`/`ear_right` exist. Tailor button icons/labels to the character's persona.
   - **Mandatory 4-Language Localization (`zh` + `en` + `ja` + `ko`)**: Write Chinese (`zh`) in top-level fields and **always generate complete `locales.en`, `locales.ja`, and `locales.ko` bundles** (covering `name`, `subtitle`, `description`, `layerLabels`, `hitZoneLabels`, `expressionButtons`, `expressionLabels`, `expressionLines`, `actionButtons`, and `dialogues`) unless the user explicitly asks for single-language only.
   - Populate `rig` anchors (`neckPivot`, `headSphere`, `eyeLeft/Right`, `browLeft/Right`, `browColors`, `mouth`, `blushLeft/Right`, `armLeft/RightPivot`, etc.) measured in logical canvas coordinates (`canvas.width x canvas.height`). Omit `rig` sub-fields only if the character matches the default `864x1152` chibi standing layout.
   - Set `hairMeshes` bounding boxes (`x, y, w, h`) using the bounding boxes printed by `vlahos_matting.mjs` (add ~8–12px padding around the layer bbox so wind deformation never clips!).
   - Set `assetVersion: "v=1"` (bump whenever replacing PNGs to bust browser caches).

### Phase 5: Validate Pack & Register

Run the pack validator to verify JSON schema compliance, PNG dimensions, alpha transparency, manifest generation, and `public/characters/index.json` registration:

```bash
node .agents/skills/nb3-live2d-character-creator/scripts/validate_pack.mjs <ID> --generate-manifest --register
```

Fix every reported error before moving to visual verification.

### Phase 6: Visual Verification in Studio & OBS

1. Open Studio (`http://127.0.0.1:5173/?character=<ID>`) and verify:
   - `0` console errors, `0` failed layer requests (every PNG HTTP 200).
   - Idle breathing, head turn, and wind physics look cohesive with zero green/magenta fringe and zero broken hair wisps.
   - Slide `#explode-slider` to ~65% to inspect every individual layer in isolation (clean edges, completed occluded roots/neck/shoulders).
   - Click through the configured expression buttons (verify `default`, `happy`, `surprised`, `shy`, `aggrieved`, `sleepy`, `angry`, `delighted` if using the 12-expression set), quick actions, and hit zones.
2. Verify OBS transparent source (`http://127.0.0.1:5174/?character=<ID>`) loads the new pack directly without requiring a rebuild.
