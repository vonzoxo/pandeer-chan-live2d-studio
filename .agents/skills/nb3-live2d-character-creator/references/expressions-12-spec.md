# 12-Expression Generation & Facial Decomposition Spec

Pandeer Live2D Studio natively supports a complete **12-Expression Set** (plus playful `wink` for interactive actions & webcam mocap) arranged as a character-agnostic **6×2 grid**.

> **Strict Character Identity Rule (No Feature Leakage)**: Always generate the 12-expression sheet using **ONLY the target character's own `<ORIGINAL_PATH>`** as the image reference. **NEVER** add facial markings (such as cheek stripes/spots/fur marks), animal ears, horns, or accessories that do not exist on `<ORIGINAL_PATH>`.

```text
+---------------+---------------+---------------+---------------+---------------+---------------+
| 1. 微笑(常态) | 2. 开心大笑   | 3. 惊讶       | 4. 疑惑       | 5. 思考       | 6. 得意       |
+---------------+---------------+---------------+---------------+---------------+---------------+
| 7. 害羞       | 8. 委屈       | 9. 困倦       | 10. 认真      | 11. 生气      | 12. 惊喜      |
+---------------+---------------+---------------+---------------+---------------+---------------+
```

Rather than baking 12 rigid static head PNGs (which break gaze tracking, blinking, and webcam lip-sync), Studio drives **all 12 expressions dynamically** from **10 pixel-locked modular facial layers** + calibrated `rig` coordinates + `character.json` metadata.

---

## 1. The Standard 12 Expressions (6×2 Grid)

| # | `id` | Chinese Label | English Label | Visual Specification (Eyes / Brows / Mouth / VFX) |
| --- | --- | --- | --- | --- |
| 1 | `default` | 微笑（常态） | Smile (Default) | Bright open eyes, natural gently arched brows, sweet closed cat-smile |
| 2 | `happy` | 开心大笑 | Big Laugh | Joyful curved upward crescent squinting eyes (`^ ^`), lifted brows, wide happy open mouth, warm blush, comic `!!` sparks |
| 3 | `surprised` | 惊讶 | Surprised | Wide open eyes with slightly shrunken shocked pupils, high arched brows, small round `'o'` mouth, yellow shock burst |
| 4 | `confused` | 疑惑 | Confused | Tilted head, asymmetric curious brows (left lower, right raised), small `'o'` mouth, red `?` badge |
| 5 | `thinking` | 思考 | Thinking | Slightly knitted pondering brows, gaze upward-side, small tilted closed mouth, `•••` speech cloud |
| 6 | `smug` | 得意 | Smug | Confident closed/half-lidded pleased eyes, raised smug brows, playful smirk, golden `✦` sparkle + proud puff |
| 7 | `shy` | 害羞 | Shy | Deep rosy pink blush with diagonal blush lines across cheeks & nose bridge, bashful inner-raised brows, shy closed mouth |
| 8 | `aggrieved` | 委屈 | Pouty | Sad inner-raised puppy brows (`/ \`), glistening watery eyes with animated streaming tears, trembling downward pout (`︵`) |
| 9 | `sleepy` | 困倦 | Sleepy | Relaxed drooping half-closed/closed eyes, low brows, slow rhythmic yawning mouth, floating blue `Zzz` |
| 10 | `serious` | 认真 | Serious | Focused inward-angled brows, steady gaze, firm straight closed mouth |
| 11 | `angry` | 生气 | Angry | Steep fierce inward-slanted brows (`\ /`), wide shouting mouth, pulsing red anger vein (`💢`) |
| 12 | `delighted` | 惊喜 | Delighted | Wide shining eyes with glowing star highlights (`★`), high joyful brows, wide delighted smile, celebratory sparks |

*(Extra bonus ID `wink`: used automatically during playful actions like ringing bells or tapping bags; label configured in `expressionLabels.wink`.)*

---

## 2. Step-by-Step 12-Expression Workflow

### Step A: Generate a 12-Expression Reference Sheet (`assets/characters/<ID>/expressions_sheet.jpg`)

Generate a clean 16:9 `6×2` character expression sheet from `original.jpg` (see Prompt #8 in [prompt-templates.md](./prompt-templates.md)). This serves three purposes:
1. Confirms character identity, eye/brow style, blush tone, and expression personality before rigging.
2. Lets you sample the character's exact eyebrow colors (`rig.browColors: [highlight, mid, shadow]`) matching their hair/brow palette.
3. Inspires tailored `expressionLines` (in-character voice lines) for each of the 12 expressions.

### Step B: Generate the Two Paired Head Inputs (Pixel-Locked!)

To unlock all 12 dynamic expressions + eye tracking + continuous lip-sync, generate **two pixel-locked head images** on the exact same `864x1152` canvas (from `original.jpg` using Prompts #3 and #4 in [prompt-templates.md](./prompt-templates.md)):

1. **`raw/head_open.jpg`** (on chroma-key backdrop):
   - Head + face + **open eyes with full colored irises & dark lashes** + **NO front bangs/side hair** (if splitting bangs separately) + **NO eyebrows** (if using dynamic `proceduralBrows: true`, clean forehead skin so brows never double-render!).
2. **`raw/head_sclera.jpg`** (strictly edited from `raw/head_open.jpg` so EVERY pixel outside eyes/mouth stays 100% locked!):
   - Same framing and chroma-key backdrop;
   - Inside both open eyes: remove colored irises/pupils and fill with smooth softly top-shaded **pure white sclera**, keeping original dark eyelashes intact;
   - Remove eyebrows cleanly into smooth forehead skin;
   - Replace mouth with smooth clean skin (if using `parametricMouth: true`) or subtle closed mouth.

### Step C: Matte Both Heads & Auto-Decompose the 10 Facial Layers

1. Matte both raw head images with `vlahos_matting.mjs`:
   ```bash
   node .agents/skills/nb3-live2d-character-creator/scripts/vlahos_matting.mjs \
     --input assets/characters/<ID>/raw/head_open.jpg \
     --output assets/characters/<ID>/raw/head_open_rgba.png \
     --key green --width 864 --height 1152

   node .agents/skills/nb3-live2d-character-creator/scripts/vlahos_matting.mjs \
     --input assets/characters/<ID>/raw/head_sclera.jpg \
     --output assets/characters/<ID>/raw/head_sclera_rgba.png \
     --key green --width 864 --height 1152
   ```
2. Run the cross-platform facial splitter (`scripts/extract_face_parts.mjs`) passing the left/right eye boxes (`x,y,w,h` in target canvas coordinates):
   ```bash
   node .agents/skills/nb3-live2d-character-creator/scripts/extract_face_parts.mjs \
     --head-open assets/characters/<ID>/raw/head_open_rgba.png \
     --head-sclera assets/characters/<ID>/raw/head_sclera_rgba.png \
     --eye-left 315,375,110,92 \
     --eye-right 455,375,110,92 \
     --mouth 405,462,68,44 \
     --out-dir public/characters/<ID>/layers
   ```
3. This single cross-platform command automatically outputs all **10 modular facial PNGs**:
   - `head_sclera.png`
   - `iris_left.png`, `iris_right.png`
   - `eye_mask_left.png`, `eye_mask_right.png`
   - `eyelash_left.png`, `eyelash_right.png`
   - `eyelid_left.png`, `eyelid_right.png`
   - `mouth_closed.png` *(when `--mouth` is provided)*
   AND prints a ready-to-paste `rig` JSON snippet (`eyeLeft`, `eyeRight`, `browLeft`, `browRight`, `mouth`, `blushLeft`, `blushRight`) measured directly from the extracted eye masks!

### Step D: Configure All 12 Expressions in `character.json`

Add the full 12-item `expressions` array, `expressionLabels` (all 12 + `wink`), `expressionLines` (personality-matched lines), `rig` anchors (with `dynamicEyes: true`, `parametricMouth: true`, `proceduralBrows: true`, and character-matched `browColors`), and complete multi-language bundles under `locales` for **English (`en`), Japanese (`ja`), and Korean (`ko`)** (required by default unless the user explicitly asks for single-language).

```json
"expressions": [
  { "id": "default", "label": "😊 微笑常态" },
  { "id": "happy", "label": "😆 开心大笑" },
  { "id": "surprised", "label": "😮 惊讶" },
  { "id": "confused", "label": "❓ 疑惑" },
  { "id": "thinking", "label": "💭 思考" },
  { "id": "smug", "label": "😏 得意" },
  { "id": "shy", "label": "😳 害羞" },
  { "id": "aggrieved", "label": "🥺 委屈" },
  { "id": "sleepy", "label": "😴 困倦" },
  { "id": "serious", "label": "😤 认真" },
  { "id": "angry", "label": "💢 生气" },
  { "id": "delighted", "label": "🤩 惊喜" }
]
```

---

## 3. Quality Checklist for 12-Expression Packs

Before finishing, inspect the character in Studio (`http://127.0.0.1:5173/?character=<ID>`) across key states:
1. **`default`**: Irises sit centered inside sclera with zero clipping; eyelashes crisp; no double eyebrows; closed smile sits cleanly on the face.
2. **`happy` & `smug` & `sleepy`**: Eyelids cover the entire sclera cleanly with skin color matching the character's face (zero skin seam or peeking iris!).
3. **`surprised` & `delighted`**: Pupil shock shrink and glowing star-eye highlights align cleanly over the iris center.
4. **`shy` & `aggrieved` & `angry`**: Blush sits strictly below eyes; tears originate from lower eyelids; brows never overlap eyelashes awkwardly.
5. **Mouse / Gaze Tracking**: Moving the cursor left/right/up/down shifts both irises smoothly inside `eye_mask_left/right` without ever spilling past the sclera contour.
