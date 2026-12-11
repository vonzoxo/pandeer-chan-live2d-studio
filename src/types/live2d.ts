export type ExpressionId =
  | "default"
  | "happy"
  | "surprised"
  | "confused"
  | "thinking"
  | "smug"
  | "shy"
  | "aggrieved"
  | "sleepy"
  | "serious"
  | "angry"
  | "delighted"
  | "wink";

export type ActionId = "wave" | "jump" | "tail" | "bell" | "headpat" | "ears";

export type ThemeId =
  | "theme-studio"
  | "theme-sakura"
  | "theme-night"
  | "theme-grid";

export type HitZoneId =
  | "acc_left"
  | "acc_right"
  | "antlers"
  | "ear_left"
  | "ear_right"
  | "cheek"
  | "head"
  | "headpat_rub"
  | "bag"
  | "tail"
  | "arms"
  | "body";

export interface HitZoneInfo {
  zone: HitZoneId;
  label: string;
}

export interface LayerConfig {
  id: string;
  label: string;
  visible: boolean;
  explode: [number, number];
}

export interface FaceRigInput {
  active: boolean;
  hasFace: boolean;
  angleX: number; // -30..30 deg (yaw)
  angleY: number; // -25..25 deg (pitch)
  angleZ: number; // -30..30 deg (roll)
  eyeOpenL: number; // 0..1
  eyeOpenR: number; // 0..1
  eyeX: number; // -1..1
  eyeY: number; // -1..1
  mouthOpen: number; // 0..1
  mouthFunnel: number; // 0..1 ('o' shape)
  mouthSmile: number; // 0..1
  browUp: number; // 0..1
}

export type FaceTrackerStatus = "idle" | "loading" | "active" | "error";

export interface Live2DTelemetry {
  angleX: number;
  angleY: number;
  angleZ: number;
  breath: number;
  eyeOpenL: number;
  eyeOpenR: number;
  mouthOpen: number;
  tail: number;
  expr: ExpressionId;
  fps: number;
  trackingSource: "camera" | "mouse" | "idle";
}

export function createDefaultFaceRigInput(): FaceRigInput {
  return {
    active: false,
    hasFace: false,
    angleX: 0,
    angleY: 0,
    angleZ: 0,
    eyeOpenL: 1,
    eyeOpenR: 1,
    eyeX: 0,
    eyeY: 0,
    mouthOpen: 0.15,
    mouthFunnel: 0,
    mouthSmile: 0,
    browUp: 0
  };
}
