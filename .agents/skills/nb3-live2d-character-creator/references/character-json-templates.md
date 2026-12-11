# `character.json` Templates

All character packs live at `public/characters/<ID>/character.json` and validate against `public/characters/character.schema.json`.

---

## 1. Minimal Character Pack Template (4 Layers, 2 Expressions, 1 Action)

Ideal when a character has fewer layers, no animal ears/tail/bag, and only basic interactions. Every omitted field (`avatarUrl`, `assetBasePath`, `layerFiles`, `canvas`, `expressionLabels`, `dialogues`, `defaultWind`, `defaultTheme`, `locales`) falls back automatically without errors.

```json
{
  "$schema": "../character.schema.json",
  "schemaVersion": 1,
  "id": "MinimalHero",
  "name": "MinimalHero",
  "subtitle": "简约角色 · 4 独立层",
  "assetVersion": "v=1",
  "canvas": {
    "width": 864,
    "height": 1152
  },
  "rig": {
    "neckPivot": { "x": 432, "y": 510 },
    "headSphere": { "cx": 432, "cy": 360, "rx": 175, "ry": 175 },
    "dynamicEyes": false,
    "parametricMouth": false,
    "proceduralBrows": false
  },
  "layers": [
    { "id": "back_hair", "label": "后发", "visible": true, "explode": [-140, -15] },
    { "id": "body_base", "label": "身体与服饰", "visible": true, "explode": [0, 80] },
    { "id": "head", "label": "头部与面容", "visible": true, "explode": [0, -50] },
    { "id": "hair_bangs", "label": "前刘海", "visible": true, "explode": [0, -110] }
  ],
  "hairMeshes": [
    {
      "id": "back_hair",
      "x": 160,
      "y": 150,
      "w": 544,
      "h": 620,
      "cols": 16,
      "rows": 20,
      "rootPin": 0.25,
      "windAmp": 28,
      "liftAmp": 0.22,
      "strandFreq": 4.5,
      "vertFreq": 3.0,
      "speed": 1.15,
      "phaseOffset": 0.0,
      "outerBoost": 0.5
    },
    {
      "id": "head_face",
      "x": 230,
      "y": 140,
      "w": 404,
      "h": 390,
      "cols": 20,
      "rows": 20,
      "rootPin": 0,
      "windAmp": 0,
      "liftAmp": 0,
      "strandFreq": 0,
      "vertFreq": 0,
      "speed": 0,
      "phaseOffset": 0,
      "sphereHead": true,
      "sphereZBias": 0.0
    },
    {
      "id": "hair_bangs",
      "x": 310,
      "y": 150,
      "w": 244,
      "h": 240,
      "cols": 12,
      "rows": 12,
      "rootPin": 0.34,
      "windAmp": 14,
      "liftAmp": 0.2,
      "strandFreq": 6.0,
      "vertFreq": 2.5,
      "speed": 1.5,
      "phaseOffset": 1.6,
      "sphereHead": true,
      "sphereZBias": 0.075
    }
  ],
  "hitZones": [
    { "zone": "head", "label": "摸头区", "rects": [{ "x0": 290, "y0": 170, "x1": 574, "y1": 380 }] },
    { "zone": "body", "label": "身体", "rects": [{ "x0": 300, "y0": 510, "x1": 564, "y1": 1080 }] }
  ],
  "expressions": [
    { "id": "default", "label": "😊 微笑" },
    { "id": "happy", "label": "😆 开心" }
  ],
  "actions": [
    { "id": "headpat", "label": "💕 摸摸头" },
    { "id": "jump", "label": "🌟 蹦一下" }
  ],
  "dialogues": {
    "welcome": {
      "tag": "初次见面",
      "lines": ["你好呀~ 我是 MinimalHero！"]
    },
    "head": {
      "tag": "摸摸头",
      "lines": ["嘿嘿，摸头好舒服~"]
    }
  }
}
```

---

## 2. Full Character Pack Reference

For a full-featured character (17 toggleable layers, dynamic tracking eyes, 12 expressions, 6 actions, bilingual `zh`/`en` locales, and custom `rig`), inspect the live reference pack directly at:

- `public/characters/Pandeer-chan-Q/character.json`
