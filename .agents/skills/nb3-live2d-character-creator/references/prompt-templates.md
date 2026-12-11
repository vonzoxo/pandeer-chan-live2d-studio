# Image-Splitting Prompt Templates (Nano Banana 3 Required for Best Results)

> **⚠️ Model Requirement & Warning**: These prompts are specifically engineered for **Nano Banana 3 (`gemini-nano-banana-3`)** (Antigravity's built-in `image-generator` subagent). **Only Nano Banana 3 guarantees optimal pixel-locked alignment, style consistency, and clean flat chroma-key separation — other image models cannot guarantee the results.** If the runtime detects a non-Nano-Banana-3 model (or cannot confirm Nano Banana 3), **warn the user before running any prompt below** and ask whether to switch models or proceed at reduced quality.

Replace `<KEY_COLOR_DESC>` with:
- Default: `flat, uniform, solid pure chroma-key bright green (#00FF00)`
- If character has green hair/clothes/eyes: `flat, uniform, solid pure chroma-key magenta (#FF00FF)` (or pure blue `#0000FF`)

Replace `<ORIGINAL_PATH>` with `assets/characters/<ID>/original.jpg`.

---

## Shared Non-Negotiable Block (Include in Every Split Prompt)

```text
CRITICAL REQUIREMENTS:
- Maintain the EXACT same 3:4 framing, pixel position, scale, proportions, art style, lighting, shading, and line details as the reference image. Do NOT zoom, crop, shift, or rescale the character.
- Replace ALL removed areas and the entire background with a <KEY_COLOR_DESC> background with ZERO shadows, ZERO gradients, ZERO color bounce onto edges, and ZERO text.
```

---

## 1. Body Base (`raw/body_base.jpg`)

```text
Edit the reference image at <ORIGINAL_PATH> to create a Live2D body-base layer.
<SHARED BLOCK>
- KEEP ONLY the standing torso, outfit, and legs (WITHOUT arms/sleeves if splitting arms separately).
- Cleanly complete/inpaint a smooth skin-colored short neck stump extending slightly above the collar/choker, and cleanly complete the shoulder edges where the sleeves/arms were removed.
- COMPLETELY REMOVE: the entire head, face, front hair, long back hair, ears, horns/antlers, hair accessories, BOTH arms/sleeves/hands, any crossbody bag, and any tail behind the legs.
```

## 2. Back Hair (`raw/back_hair.jpg`)

```text
Edit the reference image at <ORIGINAL_PATH> to extract ONLY the back hair as a Live2D layer.
<SHARED BLOCK>
- KEEP ONLY the back hair mass flowing behind the head and shoulders on both left and right sides, preserving all delicate outer curls and wisps intact.
- Cleanly inpaint/fill the middle occluded area behind the head, neck, and upper torso with continuous dark-shaded back hair matching the character's hair color and brushwork so there is NO hole behind the head/body.
- COMPLETELY REMOVE: the face, eyes, mouth, front bangs, cheek locks, ears, horns/antlers, hair accessories, neck, entire body/clothes, arms, bag, legs, and tail.
```

## 3. Head Base (`raw/head_open.jpg` for Full 12-Expression Pack, or `raw/head.jpg` for Minimal Pack)

```text
Edit the reference image at <ORIGINAL_PATH> to extract ONLY the character's head as a Live2D head layer.
<SHARED BLOCK>
- KEEP ONLY the head: top hair crown, face, cheek markings/blush, nose, eyes with full colored irises and dark eyelashes, and clean rounded chin/jawline.
- (For Full 12-Expression Pack):
  * Cleanly remove the eyebrows into smooth matching forehead skin (so dynamic animated eyebrows for all 12 expressions render cleanly without double brows).
  * If splitting flowing bangs/side hair separately, keep clean forehead skin under removed bangs.
- COMPLETELY REMOVE: ears/horns/antlers (if split separately), hair ornaments/ribbons, all long back hair hanging below the chin/shoulders, neck/choker, entire body/clothes, arms, bag, legs, and tail.
```

## 4. Pixel-Locked Sclera Facial Base (Full 12-Expression Pack: `raw/head_sclera.jpg`)

> **CRITICAL**: Pass `assets/characters/<ID>/raw/head_open.jpg` as the reference input (not `original.jpg`) so the chroma-key outline and every pixel outside the eyes and mouth remain 100% identical for pixel-diff iris extraction!

```text
Edit the reference image at assets/characters/<ID>/raw/head_open.jpg to create a pixel-locked Live2D sclera-and-clean-mouth facial base.
<SHARED BLOCK>
- Everything outside the eyeballs and mouth MUST remain 100% pixel-identical to head_open.jpg!
- Make ONLY these two exact edits on the face:
  1. Inside both open eyes, completely remove the colored irises and pupils, replacing the inside of both eyes with clean, smooth, softly top-shaded pure white sclera while keeping the exact original upper/lower eyelashes and eyelid contours intact.
  2. Replace any open mouth with clean smooth skin (or a tiny subtle closed mouth curve) matching the character's exact face shading, so all 12 dynamic expression mouths and webcam lip-sync render cleanly on top.
```

## 5. Front Bangs & Side Hair Locks (`raw/front_hair_split.jpg`)

```text
Edit the reference image at <ORIGINAL_PATH> to extract ONLY the front bangs and cheek-framing side hair locks.
<SHARED BLOCK>
- KEEP ONLY the front forehead bangs and left/right side hair strands framing the cheeks, preserving soft wispy tips.
- COMPLETELY REMOVE: face, skin, eyes, eyebrows, mouth, back hair behind shoulders, ears, horns, hair accessories, and entire body.
```

## 6. Paired Non-Overlapping Parts: Ears & Arms (`raw/ears_arms.jpg`)

Only include pieces the character actually has, ensuring generous chroma-key space separates each piece so `--crop x,y,w,h` extracts them cleanly:

```text
Edit the reference image at <ORIGINAL_PATH> to extract ONLY the two ears and two arms as completely separated pieces in their exact original pixel positions.
<SHARED BLOCK>
- KEEP ONLY:
  1. Left ear (top-left) — cleanly complete its fluffy/anatomical root where hair overlapped it.
  2. Right ear (top-right) — cleanly complete its root where hair overlapped it.
  3. Left arm/sleeve & hand (middle-left) — cleanly complete its rounded upper shoulder cap.
  4. Right arm/sleeve & hand (middle-right) — cleanly complete its rounded upper shoulder cap.
- Ensure pure solid chroma-key space cleanly separates all four pieces.
- COMPLETELY REMOVE everything else.
```

## 7. Isolated Fluffy Tail (Anti-Occlusion-Distortion Template: `raw/tail.jpg`)

> **Important Lesson**: Do NOT ask the model to erase legs around a heavily occluded tail if the tail wraps behind legs — AI models often carve an unnatural C-shaped "shrimp hook" around the leg gap. Instead, generate a clean isolated tail matching the exact fur palette and brushwork, then align its tapered root behind the waist/hip:

```text
Generate a single clean Live2D sprite asset of ONLY the character's tail, strictly matching the exact art style, fur/scale colors, striping, lighting, and brush texture of the tail in <ORIGINAL_PATH>.
1. Subject: ONLY one isolated tail — NO body, NO legs, NO skirt, NO floor shadow, NO text.
2. Natural Anatomy:
   - Tail root tapers smoothly and naturally toward the attachment direction (NOT a blunt stub).
   - Tail body has natural full volume curving gracefully outward and downward (NOT a hollowed-out C-shaped crescent or cramped hook).
   - Tail tip finishes naturally (soft rounded/fluffy or sleek tapered tip matching the species).
3. Composition: Portrait 3:4 aspect ratio, centered with generous empty <KEY_COLOR_DESC> margin on all 4 sides so zero fur tips are cropped.
```

---

## 8. 12-Expression Reference Sheet (`assets/characters/<ID>/expressions_sheet.jpg`)

Use this prompt before facial rigging to generate a clean 16:9 **6×2 character expression sheet**. Pass **ONLY `<ORIGINAL_PATH>`** as the image reference (never attach another character's expression sheet!):

```text
Create a clean 16:9 anime character expression sheet titled "表情集合" featuring the EXACT character from <ORIGINAL_PATH> (preserving the exact hairstyle, hair color, eye color, skin, outfit collar, and art style of <ORIGINAL_PATH> — do NOT invent or add any cheek markings, face stripes, animal ears, horns, or accessories that are not present in <ORIGINAL_PATH>).
Arrange 12 matching bust-up head portraits in a crisp 6 columns × 2 rows grid on a clean light card background matching the character's palette, with clear Chinese labels under each portrait:

Top row (left to right):
1. 微笑（常态） — bright open eyes, natural arched brows, gentle closed smile
2. 开心大笑 — joyful curved upward crescent squinting eyes (^ ^), wide happy laughing mouth, yellow comic "!!" sparks
3. 惊讶 — wide shocked eyes with slightly smaller pupils, high raised brows, small round "o" mouth, yellow shock burst icon
4. 疑惑 — slightly tilted head, asymmetric curious brows (one raised), tiny "o" mouth, red "?" icon
5. 思考 — slightly knitted pondering brows, eyes looking up-side, small thoughtful closed mouth, "..." thought bubble
6. 得意 — confident closed/smug eyes, pleased smirk, golden sparkle and proud little white steam puff

Bottom row (left to right):
7. 害羞 — deep rosy pink blush across cheeks and nose bridge with bashful blush lines, shy raised inner brows, small shy mouth
8. 委屈 — sad inner-raised puppy brows, glistening watery eyes with streaming tears, trembling downward pout
9. 困倦 — drooping sleepy closed eyes, wide yawning mouth, floating blue "Zzz" icons
10. 认真 — focused determined inward-angled brows, steady gaze, firm straight closed mouth
11. 生气 — steep fierce inward-slanted brows, wide angry shouting mouth, pulsing red anime anger vein icon (💢)
12. 惊喜 — wide shining eyes with bright golden star-shaped highlights, ecstatic open smile, celebratory yellow sparks

Keep character identity, proportions, lighting, and rendering style 100% consistent across all 12 portraits.
```
