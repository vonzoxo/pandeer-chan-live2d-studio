import type { HairMeshConfig, WindDirection } from "../engine/WebGLHairMesh";
import type { CharacterLocaleBundle, Locale } from "../i18n/types";
import type {
  ActionId,
  ExpressionId,
  HitZoneId,
  LayerConfig,
  ThemeId
} from "../types/live2d";

export interface Point2D {
  x: number;
  y: number;
}

export interface SphereHeadRig {
  cx: number;
  cy: number;
  rx: number;
  ry: number;
}

export interface EyeRig {
  cx: number;
  cy: number;
  clipX?: number;
  clipY?: number;
  rx: number;
  ry: number;
}

export interface FloorShadowRig {
  x: number;
  y: number;
  rx: number;
  ry: number;
}

/**
 * Optional character-specific rig & anchor coordinates (in logical canvas pixels).
 * Any omitted field gracefully falls back to the standard 864x1152 chibi standing preset.
 */
export interface CharacterRigConfig {
  rootPivot?: Point2D;
  floorShadow?: FloorShadowRig;
  bodyPivot?: Point2D;
  neckPivot?: Point2D;
  headSphere?: SphereHeadRig;
  eyeLeft?: EyeRig;
  eyeRight?: EyeRig;
  browLeft?: Point2D;
  browRight?: Point2D;
  browColors?: [string, string, string];
  mouth?: Point2D;
  blushLeft?: Point2D;
  blushRight?: Point2D;
  armLeftPivot?: Point2D;
  armRightPivot?: Point2D;
  earLeftPivot?: Point2D;
  earRightPivot?: Point2D;
  antlerLeftPivot?: Point2D;
  antlerRightPivot?: Point2D;
  accLeftPivot?: Point2D;
  accRightPivot?: Point2D;
  bagPivot?: Point2D;
  tailPivot?: Point2D;
  /** Enable dynamic iris tracking & eyelids when eye layers exist (default: true) */
  dynamicEyes?: boolean;
  /** Enable procedural continuous lip-sync mouth (default: true) */
  parametricMouth?: boolean;
  /** Enable procedural dynamic eyebrows (default: true) */
  proceduralBrows?: boolean;
}

export interface ResolvedCharacterRig {
  rootPivot: Point2D;
  floorShadow: FloorShadowRig;
  bodyPivot: Point2D;
  neckPivot: Point2D;
  headSphere: SphereHeadRig;
  eyeLeft: Required<EyeRig>;
  eyeRight: Required<EyeRig>;
  browLeft: Point2D;
  browRight: Point2D;
  browColors: [string, string, string];
  mouth: Point2D;
  blushLeft: Point2D;
  blushRight: Point2D;
  armLeftPivot: Point2D;
  armRightPivot: Point2D;
  earLeftPivot: Point2D;
  earRightPivot: Point2D;
  antlerLeftPivot: Point2D;
  antlerRightPivot: Point2D;
  accLeftPivot: Point2D;
  accRightPivot: Point2D;
  bagPivot: Point2D;
  tailPivot: Point2D;
  dynamicEyes: boolean;
  parametricMouth: boolean;
  proceduralBrows: boolean;
}

export const DEFAULT_CHARACTER_RIG: ResolvedCharacterRig = {
  rootPivot: { x: 432, y: 1110 },
  floorShadow: { x: 432, y: 1114, rx: 165, ry: 24 },
  bodyPivot: { x: 432, y: 830 },
  neckPivot: { x: 432, y: 526 },
  headSphere: { cx: 436, cy: 376, rx: 182, ry: 180 },
  eyeLeft: { cx: 369, cy: 422, clipX: 310, clipY: 376, rx: 46, ry: 34 },
  eyeRight: { cx: 510, cy: 422, clipX: 450, clipY: 376, rx: 46, ry: 34 },
  browLeft: { x: 366, y: 344 },
  browRight: { x: 512, y: 344 },
  browColors: ["#A94E33", "#8A3E27", "#6E2E1C"],
  mouth: { x: 439, y: 483 },
  blushLeft: { x: 356, y: 468 },
  blushRight: { x: 520, y: 468 },
  armLeftPivot: { x: 350, y: 588 },
  armRightPivot: { x: 525, y: 588 },
  earLeftPivot: { x: 316, y: 272 },
  earRightPivot: { x: 548, y: 272 },
  antlerLeftPivot: { x: 360, y: 178 },
  antlerRightPivot: { x: 504, y: 178 },
  accLeftPivot: { x: 265, y: 315 },
  accRightPivot: { x: 625, y: 325 },
  bagPivot: { x: 318, y: 725 },
  tailPivot: { x: 495, y: 765 },
  dynamicEyes: true,
  parametricMouth: true,
  proceduralBrows: true
};

export function resolveCharacterRig(
  rig?: CharacterRigConfig
): ResolvedCharacterRig {
  const eyeL = { ...DEFAULT_CHARACTER_RIG.eyeLeft, ...rig?.eyeLeft };
  const eyeR = { ...DEFAULT_CHARACTER_RIG.eyeRight, ...rig?.eyeRight };
  return {
    rootPivot: { ...DEFAULT_CHARACTER_RIG.rootPivot, ...rig?.rootPivot },
    floorShadow: { ...DEFAULT_CHARACTER_RIG.floorShadow, ...rig?.floorShadow },
    bodyPivot: { ...DEFAULT_CHARACTER_RIG.bodyPivot, ...rig?.bodyPivot },
    neckPivot: { ...DEFAULT_CHARACTER_RIG.neckPivot, ...rig?.neckPivot },
    headSphere: { ...DEFAULT_CHARACTER_RIG.headSphere, ...rig?.headSphere },
    eyeLeft: {
      cx: eyeL.cx,
      cy: eyeL.cy,
      clipX: rig?.eyeLeft?.clipX ?? Math.round(eyeL.cx - 59),
      clipY: rig?.eyeLeft?.clipY ?? Math.round(eyeL.cy - 46),
      rx: eyeL.rx,
      ry: eyeL.ry
    },
    eyeRight: {
      cx: eyeR.cx,
      cy: eyeR.cy,
      clipX: rig?.eyeRight?.clipX ?? Math.round(eyeR.cx - 60),
      clipY: rig?.eyeRight?.clipY ?? Math.round(eyeR.cy - 46),
      rx: eyeR.rx,
      ry: eyeR.ry
    },
    browLeft: { ...DEFAULT_CHARACTER_RIG.browLeft, ...rig?.browLeft },
    browRight: { ...DEFAULT_CHARACTER_RIG.browRight, ...rig?.browRight },
    browColors: rig?.browColors ?? DEFAULT_CHARACTER_RIG.browColors,
    mouth: { ...DEFAULT_CHARACTER_RIG.mouth, ...rig?.mouth },
    blushLeft: { ...DEFAULT_CHARACTER_RIG.blushLeft, ...rig?.blushLeft },
    blushRight: { ...DEFAULT_CHARACTER_RIG.blushRight, ...rig?.blushRight },
    armLeftPivot: { ...DEFAULT_CHARACTER_RIG.armLeftPivot, ...rig?.armLeftPivot },
    armRightPivot: {
      ...DEFAULT_CHARACTER_RIG.armRightPivot,
      ...rig?.armRightPivot
    },
    earLeftPivot: { ...DEFAULT_CHARACTER_RIG.earLeftPivot, ...rig?.earLeftPivot },
    earRightPivot: {
      ...DEFAULT_CHARACTER_RIG.earRightPivot,
      ...rig?.earRightPivot
    },
    antlerLeftPivot: {
      ...DEFAULT_CHARACTER_RIG.antlerLeftPivot,
      ...rig?.antlerLeftPivot
    },
    antlerRightPivot: {
      ...DEFAULT_CHARACTER_RIG.antlerRightPivot,
      ...rig?.antlerRightPivot
    },
    accLeftPivot: { ...DEFAULT_CHARACTER_RIG.accLeftPivot, ...rig?.accLeftPivot },
    accRightPivot: {
      ...DEFAULT_CHARACTER_RIG.accRightPivot,
      ...rig?.accRightPivot
    },
    bagPivot: { ...DEFAULT_CHARACTER_RIG.bagPivot, ...rig?.bagPivot },
    tailPivot: { ...DEFAULT_CHARACTER_RIG.tailPivot, ...rig?.tailPivot },
    dynamicEyes: rig?.dynamicEyes ?? true,
    parametricMouth: rig?.parametricMouth ?? true,
    proceduralBrows: rig?.proceduralBrows ?? true
  };
}

export interface DialogueGroup {
  tag: string;
  lines: string[];
}

export type DialogueKey = HitZoneId | "welcome" | "camera_on" | "camera_cal";

export interface CharacterExpressionOption {
  id: ExpressionId;
  label: string;
}

export interface CharacterActionOption {
  id: ActionId;
  label: string;
}

export interface HitZoneRect {
  x0: number;
  y0: number;
  x1: number;
  y1: number;
}

export interface HitZoneRule {
  zone: HitZoneId;
  label: string;
  rects: HitZoneRect[];
}

export interface CharacterCopyright {
  ownerUrl?: string;
  ownerLabel?: string;
  noticeSuffix?: string;
}

/**
 * Raw JSON format stored in `public/characters/<ID>/character.json`.
 * Minimal characters only need `id`, `name`, and `layers` — everything else has safe defaults.
 */
export interface CharacterPackJson {
  $schema?: string;
  schemaVersion?: number;
  id: string;
  name: string;
  subtitle?: string;
  description?: string;
  avatarUrl?: string;
  assetBasePath?: string;
  assetVersion?: string;
  layerFiles?: string[];
  canvas?: {
    width: number;
    height: number;
  };
  rig?: CharacterRigConfig;
  layers: LayerConfig[];
  hairMeshes?: HairMeshConfig[];
  hitZones?: HitZoneRule[];
  expressions?: CharacterExpressionOption[];
  expressionLabels?: Partial<Record<ExpressionId, string>>;
  expressionLines?: Partial<Record<ExpressionId, string>>;
  actions?: CharacterActionOption[];
  dialogues?: Partial<Record<DialogueKey, DialogueGroup>>;
  defaultWind?: {
    strength: number;
    dir: WindDirection;
  };
  defaultTheme?: ThemeId;
  copyright?: CharacterCopyright;
  locales?: Partial<Record<Locale, Partial<CharacterLocaleBundle>>>;
}

/**
 * Normalized runtime CharacterProfile consumed by Studio, OBS, and Live2DEngine.
 */
export interface CharacterProfile {
  id: string;
  name: string;
  subtitle: string;
  description: string;
  avatarUrl: string;
  assetBasePath: string;
  assetVersion: string;
  layerFiles: string[];
  canvas: {
    width: number;
    height: number;
  };
  rig: ResolvedCharacterRig;
  layers: LayerConfig[];
  hairMeshes: HairMeshConfig[];
  hitZones: HitZoneRule[];
  expressions: CharacterExpressionOption[];
  expressionLabels: Record<ExpressionId, string>;
  expressionLines: Partial<Record<ExpressionId, string>>;
  actions: CharacterActionOption[];
  dialogues: Partial<Record<DialogueKey, DialogueGroup>>;
  defaultWind: {
    strength: number;
    dir: WindDirection;
  };
  defaultTheme: ThemeId;
  copyright?: CharacterCopyright;
  locales?: Partial<Record<Locale, Partial<CharacterLocaleBundle>>>;
}

export const DEFAULT_EXPRESSION_LABELS_ZH: Record<ExpressionId, string> = {
  default: "微笑（常态）",
  happy: "开心大笑",
  surprised: "惊讶",
  confused: "疑惑",
  thinking: "思考",
  smug: "得意",
  shy: "害羞",
  aggrieved: "委屈",
  sleepy: "困倦",
  serious: "认真",
  angry: "生气",
  delighted: "惊喜",
  wink: "俏皮眨眼"
};

export const DEFAULT_EXPRESSION_LABELS_EN: Record<ExpressionId, string> = {
  default: "Smile (Default)",
  happy: "Happy",
  surprised: "Surprised",
  confused: "Confused",
  thinking: "Thinking",
  smug: "Smug",
  shy: "Shy",
  aggrieved: "Pouty",
  sleepy: "Sleepy",
  serious: "Serious",
  angry: "Angry",
  delighted: "Delighted",
  wink: "Wink"
};

export const DEFAULT_EXPRESSION_LABELS_JA: Record<ExpressionId, string> = {
  default: "微笑み（標準）",
  happy: "大笑い",
  surprised: "驚き",
  confused: "疑問",
  thinking: "考え中",
  smug: "ドヤ顔",
  shy: "照れ",
  aggrieved: "しょんぼり",
  sleepy: "眠い",
  serious: "真剣",
  angry: "おこ",
  delighted: "大喜び",
  wink: "ウインク"
};

export const DEFAULT_EXPRESSION_LABELS_KO: Record<ExpressionId, string> = {
  default: "미소 (기본)",
  happy: "활짝 웃음",
  surprised: "놀람",
  confused: "의아함",
  thinking: "생각 중",
  smug: "으쓱",
  shy: "부끄럼",
  aggrieved: "시무룩",
  sleepy: "졸림",
  serious: "진지함",
  angry: "화남",
  delighted: "감격",
  wink: "윙크"
};

const DEFAULT_EXPRESSION_LABELS_BY_LOCALE: Record<
  Locale,
  Record<ExpressionId, string>
> = {
  zh: DEFAULT_EXPRESSION_LABELS_ZH,
  en: DEFAULT_EXPRESSION_LABELS_EN,
  ja: DEFAULT_EXPRESSION_LABELS_JA,
  ko: DEFAULT_EXPRESSION_LABELS_KO
};

function deriveFallbackLayerFiles(layers: LayerConfig[]): string[] {
  const stems = new Set<string>();
  for (const l of layers) {
    if (l.id === "head") {
      stems.add("head_sclera");
    } else if (l.id === "eyes") {
      stems.add("eyelash_left");
      stems.add("eyelash_right");
      stems.add("eyelid_left");
      stems.add("eyelid_right");
      stems.add("iris_left");
      stems.add("iris_right");
      stems.add("eye_mask_left");
      stems.add("eye_mask_right");
    } else {
      stems.add(l.id);
    }
  }
  return Array.from(stems);
}

/**
 * Normalizes a potentially minimal `character.json` pack into a complete, safe CharacterProfile.
 */
export function normalizeCharacterPack(
  raw: CharacterPackJson,
  folderId?: string
): CharacterProfile {
  const id = (raw.id || folderId || "character").trim();
  const name = (raw.name || id).trim();
  const baseFolder = `/characters/${encodeURIComponent(id)}`;
  const layers = Array.isArray(raw.layers) ? raw.layers : [];
  const layerFiles =
    Array.isArray(raw.layerFiles) && raw.layerFiles.length > 0
      ? raw.layerFiles
      : deriveFallbackLayerFiles(layers);

  const expressions: CharacterExpressionOption[] =
    Array.isArray(raw.expressions) && raw.expressions.length > 0
      ? raw.expressions
      : [{ id: "default", label: "😊 默认常态" }];

  const expressionLabels: Record<ExpressionId, string> = {
    ...DEFAULT_EXPRESSION_LABELS_ZH,
    ...(raw.expressionLabels ?? {})
  };

  const defaultWelcome: DialogueGroup = {
    tag: name,
    lines: [`你好呀~ 我是 ${name}！`]
  };

  const dialogues: Partial<Record<DialogueKey, DialogueGroup>> = {
    welcome: defaultWelcome,
    ...(raw.dialogues ?? {})
  };

  return {
    id,
    name,
    subtitle: raw.subtitle || `${name} · ${layers.length} 独立层`,
    description:
      raw.description || `${name} · ${layers.length} 独立层 Live2D 虚拟形象`,
    avatarUrl: raw.avatarUrl || `${baseFolder}/avatar.png`,
    assetBasePath: (raw.assetBasePath || `${baseFolder}/layers`).replace(
      /\/+$/,
      ""
    ),
    assetVersion: raw.assetVersion ?? "",
    layerFiles,
    canvas: {
      width: raw.canvas?.width ?? 864,
      height: raw.canvas?.height ?? 1152
    },
    rig: resolveCharacterRig(raw.rig),
    layers,
    hairMeshes: Array.isArray(raw.hairMeshes) ? raw.hairMeshes : [],
    hitZones: Array.isArray(raw.hitZones) ? raw.hitZones : [],
    expressions,
    expressionLabels,
    expressionLines: raw.expressionLines ?? {},
    actions: Array.isArray(raw.actions) ? raw.actions : [],
    dialogues,
    defaultWind: {
      strength: raw.defaultWind?.strength ?? 0.72,
      dir: raw.defaultWind?.dir ?? "auto"
    },
    defaultTheme: raw.defaultTheme ?? "theme-studio",
    copyright: raw.copyright,
    locales: raw.locales
  };
}

export function resolveCharacterForLocale(
  profile: CharacterProfile,
  locale: Locale
): CharacterProfile {
  const bundle = profile.locales?.[locale];
  const fallbackExprLabels = DEFAULT_EXPRESSION_LABELS_BY_LOCALE[locale];

  if (!bundle) {
    if (locale !== "zh") {
      return {
        ...profile,
        expressionLabels: {
          ...fallbackExprLabels,
          ...profile.expressionLabels
        }
      };
    }
    return profile;
  }

  return {
    ...profile,
    name: bundle.name || profile.name,
    subtitle: bundle.subtitle || profile.subtitle,
    description: bundle.description || profile.description,
    layers: profile.layers.map((l) => ({
      ...l,
      label: bundle.layerLabels?.[l.id] ?? l.label
    })),
    hitZones: profile.hitZones.map((hz) => ({
      ...hz,
      label: bundle.hitZoneLabels?.[hz.zone] ?? hz.label
    })),
    expressions: profile.expressions.map((e) => ({
      ...e,
      label: bundle.expressionButtons?.[e.id] ?? e.label
    })),
    expressionLabels: {
      ...fallbackExprLabels,
      ...profile.expressionLabels,
      ...(bundle.expressionLabels ?? {})
    },
    expressionLines: {
      ...profile.expressionLines,
      ...(bundle.expressionLines ?? {})
    },
    actions: profile.actions.map((a) => ({
      ...a,
      label: bundle.actionButtons?.[a.id] ?? a.label
    })),
    dialogues: {
      ...profile.dialogues,
      ...(bundle.dialogues ?? {})
    }
  };
}

export function pickCharacterDialogue(
  profile: CharacterProfile,
  key: DialogueKey
): { tag: string; text: string } {
  const group = profile.dialogues[key] ?? profile.dialogues.welcome;
  if (!group || !group.lines || group.lines.length === 0) {
    return {
      tag: profile.name,
      text: `你好呀~ 我是 ${profile.name}！`
    };
  }
  const text = group.lines[Math.floor(Math.random() * group.lines.length)];
  return { tag: group.tag, text };
}
