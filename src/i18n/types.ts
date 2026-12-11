import type { ActionId, ExpressionId, HitZoneId, Live2DTelemetry, ThemeId } from "../types/live2d";

export type Locale = "zh" | "en" | "ja" | "ko";

export interface LocaleOption {
  id: Locale;
  shortLabel: string;
  nativeLabel: string;
}

export interface UiMessages {
  langName: string;
  topBar: {
    switchCharPrefix: string;
    switchCharTitle: string;
    obsButton: string;
    obsTitle: string;
    cameraLoading: string;
    cameraOn: string;
    cameraOff: string;
    cameraTitle: string;
    soundOn: string;
    soundOff: string;
    soundTitle: string;
    mouseOn: string;
    mouseOff: string;
    mouseTitle: string;
    panels: string;
    panelsTitle: string;
    langTitle: string;
  };
  charSwitcher: {
    header: string;
    countBadge: (n: number) => string;
    tagDefault: string;
    tagActive: string;
    howToAdd: string;
    collapseGuide: string;
    expandGuide: string;
    guideIntro: string;
    step1Prefix: string;
    step1Mid: string;
    step2Prefix: string;
    step2Suffix: string;
    step3Prefix: string;
    step3Suffix: string;
  };
  obsMenu: {
    header: string;
    checking: string;
    online: string;
    offline: string;
    localOnlyBadge: string;
    onlineUnavailableNote: string;
    switchStart: string;
    switchStop: string;
    switchStarting: string;
    switchStopping: string;
    presetFull: string;
    presetBust: string;
    presetGreen: string;
    shadowToggle: string;
    copyBtn: string;
    copiedBtn: string;
    openPreview: string;
    tip: string;
  };
  cameraCard: {
    title: string;
    statusLoading: string;
    statusTracking: string;
    statusWaiting: string;
    statusError: string;
    statusOff: string;
    btnLoading: string;
    btnStop: string;
    btnStart: string;
    wireframeTracking: string;
    wireframeWaiting: string;
    wireframeStandby: string;
    privacyNote: string;
    recenter: string;
    mirrorOn: string;
    mirrorOff: string;
    toggleWireframe: string;
    toggleDots: string;
    sensitivity: string;
    errUnsupported: string;
    errPermission: string;
    errNotFound: string;
    errVideoNotReady: string;
  };
  expressionsCard: {
    title: (count: number) => string;
  };
  actionsCard: {
    title: string;
    badge: string;
  };
  windCard: {
    title: string;
    badge: string;
    strengthLabel: string;
    dirLeft: string;
    dirAuto: string;
    dirRight: string;
    note: string;
  };
  themeCard: {
    title: string;
    badge: (count: number) => string;
    themes: Record<ThemeId, { label: string; title: string }>;
  };
  telemetryCard: {
    title: string;
    sources: Record<Live2DTelemetry["trackingSource"], string>;
    angleX: string;
    angleY: string;
    eyeL: string;
    eyeR: string;
    mouth: string;
    breath: string;
  };
  layersCard: {
    title: string;
    badge: (count: number) => string;
    explodeLabel: string;
  };
  stage: {
    interactPrefix: string;
    loading: (loaded: number, total: number) => string;
    loadError: (err: string) => string;
    hintClick: string;
    hintPat: string;
    hintHair: string;
    hintCam: string;
  };
  footer: {
    prefix: string;
    suffix: string;
  };
}

export interface CharacterLocaleBundle {
  name?: string;
  subtitle?: string;
  description?: string;
  layerLabels?: Record<string, string>;
  hitZoneLabels?: Partial<Record<HitZoneId, string>>;
  expressionButtons?: Partial<Record<ExpressionId, string>>;
  expressionLabels?: Partial<Record<ExpressionId, string>>;
  expressionLines?: Partial<Record<ExpressionId, string>>;
  actionButtons?: Partial<Record<ActionId, string>>;
  dialogues?: Partial<
    Record<HitZoneId | "welcome" | "camera_on" | "camera_cal", { tag: string; lines: string[] }>
  >;
}
