import {
  FaceLandmarker,
  FilesetResolver,
  type FaceLandmarkerResult
} from "@mediapipe/tasks-vision";
import type { FaceRigInput } from "../types/live2d";

const LOCAL_WASM_ROOT = "/mediapipe/wasm";
const LOCAL_MODEL_PATH = "/mediapipe/face_landmarker.task";
const CDN_WASM_ROOT =
  "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.18/wasm";
const CDN_MODEL_PATH =
  "https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task";

function clamp(v: number, lo: number, hi: number): number {
  return Math.max(lo, Math.min(hi, v));
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

/**
 * MediaPipe Face Landmarker wrapper for real-time local webcam tracking.
 * Uses direct 3D landmark geometry for guaranteed-sign Yaw/Pitch/Roll & Iris Gaze
 * combined with ARKit blendshapes for crisp blinks and continuous lip-sync.
 */
export class FaceTracker {
  private landmarker: FaceLandmarker | null = null;
  private lastVideoTime = -1;

  // Neutral calibration offset (degrees)
  private calYaw = 0;
  private calPitch = 0;
  private calRoll = 0;
  private rawYaw = 0;
  private rawPitch = 0;
  private rawRoll = 0;
  private autoCalibrated = false;

  public mirror = true;
  public sensitivity = 1.15;

  // Adaptive resting open-eye EAR baselines (auto-calibrates to user's natural eye shape)
  private earBaseRawL = 0.29;
  private earBaseRawR = 0.29;

  public async init(): Promise<void> {
    if (this.landmarker) return;

    let wasmRoot = LOCAL_WASM_ROOT;
    let modelPath = LOCAL_MODEL_PATH;

    try {
      const checkModel = await fetch(LOCAL_MODEL_PATH, { method: "HEAD" });
      if (!checkModel.ok) {
        modelPath = CDN_MODEL_PATH;
      }
    } catch {
      modelPath = CDN_MODEL_PATH;
    }

    let vision;
    try {
      vision = await FilesetResolver.forVisionTasks(wasmRoot);
    } catch {
      wasmRoot = CDN_WASM_ROOT;
      vision = await FilesetResolver.forVisionTasks(wasmRoot);
    }

    try {
      this.landmarker = await FaceLandmarker.createFromOptions(vision, {
        baseOptions: {
          modelAssetPath: modelPath,
          delegate: "GPU"
        },
        runningMode: "VIDEO",
        numFaces: 1,
        outputFaceBlendshapes: true,
        outputFacialTransformationMatrixes: true,
        minFaceDetectionConfidence: 0.45,
        minFacePresenceConfidence: 0.45,
        minTrackingConfidence: 0.45
      });
    } catch {
      this.landmarker = await FaceLandmarker.createFromOptions(vision, {
        baseOptions: {
          modelAssetPath: modelPath,
          delegate: "CPU"
        },
        runningMode: "VIDEO",
        numFaces: 1,
        outputFaceBlendshapes: true,
        outputFacialTransformationMatrixes: true
      });
    }
  }

  public calibrate(): void {
    this.calYaw = this.rawYaw;
    this.calPitch = this.rawPitch;
    this.calRoll = this.rawRoll;
    this.autoCalibrated = true;
  }

  public resetCalibration(): void {
    this.calYaw = 0;
    this.calPitch = 0;
    this.calRoll = 0;
    this.autoCalibrated = false;
  }

  public processFrame(
    video: HTMLVideoElement,
    timestampMs: number,
    out: FaceRigInput,
    overlayCanvas?: HTMLCanvasElement | null,
    showMocapDots = true
  ): boolean {
    if (!this.landmarker || video.readyState < 2) return false;
    if (video.currentTime === this.lastVideoTime) return out.hasFace;
    this.lastVideoTime = video.currentTime;

    const result = this.landmarker.detectForVideo(video, timestampMs);
    this.drawOverlay(result, overlayCanvas, video, showMocapDots);

    const hasFace =
      result.faceLandmarks &&
      result.faceLandmarks.length > 0 &&
      result.faceBlendshapes &&
      result.faceBlendshapes.length > 0;

    out.hasFace = Boolean(hasFace);
    if (!hasFace) {
      out.angleX = lerp(out.angleX, 0, 0.08);
      out.angleY = lerp(out.angleY, 0, 0.08);
      out.angleZ = lerp(out.angleZ, 0, 0.08);
      out.eyeOpenL = lerp(out.eyeOpenL, 1, 0.12);
      out.eyeOpenR = lerp(out.eyeOpenR, 1, 0.12);
      out.eyeX = lerp(out.eyeX, 0, 0.1);
      out.eyeY = lerp(out.eyeY, 0, 0.1);
      out.mouthOpen = lerp(out.mouthOpen, 0, 0.12);
      out.mouthFunnel = lerp(out.mouthFunnel, 0, 0.12);
      out.mouthSmile = lerp(out.mouthSmile, 0, 0.1);
      out.browUp = lerp(out.browUp, 0, 0.1);
      return false;
    }

    const lm = result.faceLandmarks[0];
    const rad2deg = 180 / Math.PI;

    // 1. Head 3D orientation computed directly from 3D face landmark vectors
    // Raw camera coords: x=0 left -> x=1 right, y=0 top -> y=1 bottom, z smaller = closer to camera.
    // Cheek landmarks: lm[234] = raw-left (subject's physical right), lm[454] = raw-right (subject's physical left).
    // Eye outer corners: lm[33] = raw-left eye, lm[263] = raw-right eye.
    // Vertical axis: lm[10] = forehead, lm[152] = chin.
    const cheekRawL = lm[234];
    const cheekRawR = lm[454];
    const eyeRawL = lm[33];
    const eyeRawR = lm[263];
    const forehead = lm[10];
    const chin = lm[152];
    const nose = lm[1];

    // YAW: When user turns toward their PHYSICAL RIGHT (= screen RIGHT in mirror mode):
    //   cheekRawL (physical right) moves BACK (z increases), cheekRawR (physical left) moves FORWARD (z decreases),
    //   and nose shifts toward cheekRawL (raw-left).
    //   So (cheekRawL.z - cheekRawR.z) > 0 => yawMirror > 0 (turns avatar toward screen RIGHT!).
    const faceWidth = Math.max(0.05, cheekRawR.x - cheekRawL.x);
    const yawFromZ = Math.atan2(cheekRawL.z - cheekRawR.z, faceWidth) * rad2deg;
    const midCheekX = (cheekRawL.x + cheekRawR.x) * 0.5;
    const yawFromNose = ((midCheekX - nose.x) / faceWidth) * 62;
    const yawMirrorDeg = yawFromZ * 0.65 + yawFromNose * 0.35;

    // PITCH: When user nods DOWN (looks toward bottom of screen):
    //   chin moves BACK (z increases), forehead moves FORWARD (z decreases) => (chin.z - forehead.z) > 0.
    const faceHeight = Math.max(0.05, chin.y - forehead.y);
    const pitchDeg = Math.atan2(chin.z - forehead.z, faceHeight) * rad2deg;

    // ROLL: When user tilts head toward their PHYSICAL RIGHT shoulder (= CLOCKWISE in mirror mode = +angleZ):
    //   eyeRawL (physical right) drops DOWN (y increases), eyeRawR (physical left) rises UP (y decreases)
    //   => (eyeRawR.y - eyeRawL.y) < 0 => -atan2(dy, dx) > 0 (CLOCKWISE!).
    const rollMirrorDeg =
      -Math.atan2(eyeRawR.y - eyeRawL.y, eyeRawR.x - eyeRawL.x) * rad2deg;

    this.rawYaw = yawMirrorDeg;
    this.rawPitch = pitchDeg;
    this.rawRoll = rollMirrorDeg;

    if (!this.autoCalibrated) {
      this.calYaw = yawMirrorDeg * 0.85;
      this.calPitch = pitchDeg * 0.85;
      this.calRoll = rollMirrorDeg * 0.7;
      this.autoCalibrated = true;
    }

    // Mirror mode (true): +1 matches bathroom-mirror direction; non-mirror (false): flip horizontal axes
    const hSign = this.mirror ? 1 : -1;
    const sens = this.sensitivity;
    const targetYaw = clamp(
      (yawMirrorDeg - this.calYaw) * sens * 1.42 * hSign,
      -30,
      30
    );
    const targetPitch = clamp(
      (pitchDeg - this.calPitch) * sens * 1.45,
      -24,
      24
    );
    const targetRoll = clamp(
      (rollMirrorDeg - this.calRoll) * sens * 1.05 * hSign,
      -28,
      28
    );

    out.angleX = lerp(out.angleX, targetYaw, 0.54);
    out.angleY = lerp(out.angleY, targetPitch, 0.54);
    out.angleZ = lerp(out.angleZ, targetRoll, 0.50);

    // 2. ARKit 52 Blendshapes
    const map = new Map<string, number>();
    for (const cat of result.faceBlendshapes[0].categories) {
      map.set(cat.categoryName, cat.score);
    }
    const bs = (name: string): number => map.get(name) ?? 0;

    // 3. Strictly Independent Left & Right Eye Blink Tracking
    // Raw camera coords:
    //   - Raw-left eye  (x < 0.5, lm 33/133, lids 160-144, 159-145, 158-153) = subject's anatomical RIGHT eye
    //     -> corresponds to ARKit `eyeBlinkRight` -> flips to SCREEN RIGHT (`eyeOpenR`) in mirror mode!
    //   - Raw-right eye (x > 0.5, lm 362/263, lids 385-380, 386-374, 387-373) = subject's anatomical LEFT eye
    //     -> corresponds to ARKit `eyeBlinkLeft`  -> flips to SCREEN LEFT (`eyeOpenL`) in mirror mode!
    const dist2 = (a: number, b: number) =>
      Math.hypot(lm[a].x - lm[b].x, lm[a].y - lm[b].y);

    const widthRawL = Math.max(0.01, dist2(33, 133));
    const earRawL =
      (dist2(160, 144) + dist2(159, 145) + dist2(158, 153)) / (3 * widthRawL);

    const widthRawR = Math.max(0.01, dist2(362, 263));
    const earRawR =
      (dist2(385, 380) + dist2(386, 374) + dist2(387, 373)) / (3 * widthRawR);

    // Gently adapt each eye's open baseline when clearly open (blendshape blink < 0.2)
    const bsBlinkRawL = bs("eyeBlinkRight"); // subject's right eye = raw-left
    const bsBlinkRawR = bs("eyeBlinkLeft");  // subject's left eye  = raw-right

    if (bsBlinkRawL < 0.18 && earRawL > 0.20 && earRawL < 0.45) {
      this.earBaseRawL = lerp(this.earBaseRawL, earRawL, 0.04);
    }
    if (bsBlinkRawR < 0.18 && earRawR > 0.20 && earRawR < 0.45) {
      this.earBaseRawR = lerp(this.earBaseRawR, earRawR, 0.04);
    }

    const earMinL = this.earBaseRawL * 0.44;
    const earMinR = this.earBaseRawR * 0.44;
    const openEarRawL = clamp(
      (earRawL - earMinL) / Math.max(0.04, this.earBaseRawL * 0.88 - earMinL),
      0,
      1
    );
    const openEarRawR = clamp(
      (earRawR - earMinR) / Math.max(0.04, this.earBaseRawR * 0.88 - earMinR),
      0,
      1
    );

    const normBlink = (v: number): number => clamp((v - 0.16) / 0.44, 0, 1);
    const openBsRawL = 1 - normBlink(bsBlinkRawL);
    const openBsRawR = 1 - normBlink(bsBlinkRawR);

    // Fuse each eye STRICTLY with its own matching blendshape + 6-point landmark EAR (zero cross-talk!)
    let openRawL = openBsRawL * 0.62 + openEarRawL * 0.38;
    let openRawR = openBsRawR * 0.62 + openEarRawR * 0.38;

    // Independent single-eye wink clarity:
    // Humans slightly squint the opposite eye when winking; keep the open eye crisp & wide during a wink!
    if (openRawL < 0.35 && openRawR > 0.52) {
      openRawL = clamp(openRawL * 0.65, 0, 1);
      openRawR = clamp((openRawR - 0.45) / 0.40, 0, 1);
    } else if (openRawR < 0.35 && openRawL > 0.52) {
      openRawR = clamp(openRawR * 0.65, 0, 1);
      openRawL = clamp((openRawL - 0.45) / 0.40, 0, 1);
    }

    // Mirror mode: raw-right eye (subject's physical left) -> screen-left (eyeOpenL);
    //              raw-left eye (subject's physical right) -> screen-right (eyeOpenR).
    const screenOpenL = this.mirror ? openRawR : openRawL;
    const screenOpenR = this.mirror ? openRawL : openRawR;
    out.eyeOpenL = lerp(out.eyeOpenL, screenOpenL, 0.78);
    out.eyeOpenR = lerp(out.eyeOpenR, screenOpenR, 0.78);

    // 4. Iris Gaze Tracking directly from iris center landmarks (468 & 473)
    // Raw-left eye: outer 33 -> inner 133, iris 468. Raw-right eye: inner 362 -> outer 263, iris 473.
    let targetEyeX = 0;
    if (lm[468] && lm[473]) {
      const tL = (lm[468].x - lm[33].x) / Math.max(0.008, lm[133].x - lm[33].x);
      const tR =
        (lm[473].x - lm[362].x) / Math.max(0.008, lm[263].x - lm[362].x);
      // In raw video, looking toward user's PHYSICAL RIGHT (= mirror SCREEN RIGHT) shifts iris toward x=0 (t < 0.5).
      // So -(t - 0.5) is POSITIVE when looking toward SCREEN RIGHT in mirror mode!
      const rawCentered = (tL - 0.5 + (tR - 0.5)) * 0.5;
      targetEyeX = clamp(-rawCentered * 4.4 * hSign, -1, 1);
    }
    const lookUp = (bs("eyeLookUpLeft") + bs("eyeLookUpRight")) * 0.5;
    const lookDown = (bs("eyeLookDownLeft") + bs("eyeLookDownRight")) * 0.5;
    const targetEyeY = clamp((lookDown - lookUp) * 2.0, -1, 1);

    out.eyeX = lerp(out.eyeX, targetEyeX, 0.5);
    out.eyeY = lerp(out.eyeY, targetEyeY, 0.5);

    // 5. Continuous Natural Lip-Sync calibrated for NORMAL CONVERSATIONAL SPEECH:
    // During normal speaking, MediaPipe jawOpen peaks around ~0.22-0.25 and innerLipGap around ~0.048-0.055.
    const innerLipGap =
      Math.max(0, lm[14].y - lm[13].y) / Math.max(0.05, faceHeight);
    const lipOpenFromGeo = clamp((innerLipGap - 0.010) / 0.042, 0, 1);
    const lipOpenFromBs = clamp((bs("jawOpen") - 0.032) / 0.21, 0, 1);
    const rawMouthOpen = Math.max(
      lipOpenFromBs * 0.62 + lipOpenFromGeo * 0.38,
      lipOpenFromGeo * 0.90,
      lipOpenFromBs * 0.90
    );
    // Clean closed-lip deadzone so resting closed lips stay steady, then smooth boost curve for lively speech
    const cleanMouthOpen =
      rawMouthOpen < 0.05
        ? 0
        : Math.pow(clamp((rawMouthOpen - 0.05) / 0.95, 0, 1), 0.78);

    const funnel = clamp(
      Math.max(bs("mouthFunnel") * 1.35, bs("mouthPucker") * 1.1) - 0.14,
      0,
      1
    );
    const smile = clamp(
      ((bs("mouthSmileLeft") + bs("mouthSmileRight")) * 0.5 - 0.16) * 1.65,
      0,
      1
    );
    const browUp = clamp(
      (bs("browInnerUp") +
        bs("browOuterUpLeft") * 0.5 +
        bs("browOuterUpRight") * 0.5 -
        0.22) *
        1.45,
      0,
      1
    );

    out.mouthOpen = lerp(out.mouthOpen, cleanMouthOpen, 0.78);
    out.mouthFunnel = lerp(out.mouthFunnel, funnel, 0.45);
    out.mouthSmile = lerp(out.mouthSmile, smile, 0.35);
    out.browUp = lerp(out.browUp, browUp, 0.35);

    return true;
  }

  private drawOverlay(
    result: FaceLandmarkerResult,
    canvas?: HTMLCanvasElement | null,
    video?: HTMLVideoElement,
    showMocapDots = true
  ): void {
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const w = canvas.width;
    const h = canvas.height;
    ctx.clearRect(0, 0, w, h);

    if (!result.faceLandmarks || result.faceLandmarks.length === 0) return;
    const lm = result.faceLandmarks[0];

    // Preserve natural video aspect ratio (contain-fit centered inside preview canvas, zero horizontal stretch!)
    const vidW = video && video.videoWidth > 0 ? video.videoWidth : 640;
    const vidH = video && video.videoHeight > 0 ? video.videoHeight : 480;
    const vidAspect = vidW / vidH;
    const cvsAspect = w / h;
    let drawW = w;
    let drawH = h;
    let offX = 0;
    let offY = 0;
    if (cvsAspect > vidAspect) {
      drawH = h;
      drawW = h * vidAspect;
      offX = (w - drawW) * 0.5;
    } else {
      drawW = w;
      drawH = w / vidAspect;
      offY = (h - drawH) * 0.5;
    }

    // Auto-frame face comfortably around center while preserving live head pan/tilt/roll feel
    let minX = 1, maxX = 0, minY = 1, maxY = 0;
    for (let i = 0; i < lm.length; i++) {
      const p = lm[i];
      if (p.x < minX) minX = p.x;
      if (p.x > maxX) maxX = p.x;
      if (p.y < minY) minY = p.y;
      if (p.y > maxY) maxY = p.y;
    }
    const faceSpan = Math.max(maxX - minX, maxY - minY, 0.22);
    const zoom = clamp(0.64 / faceSpan, 1.0, 1.85);
    const cx = (minX + maxX) * 0.5;
    const cy = (minY + maxY) * 0.5;

    const mapPt = (idx: number): { x: number; y: number } | null => {
      const pt = lm[idx];
      if (!pt) return null;
      const nx = 0.5 + (pt.x - cx) * zoom + (cx - 0.5) * 0.32;
      const ny = 0.5 + (pt.y - cy) * zoom + (cy - 0.5) * 0.32;
      return {
        x: offX + nx * drawW,
        y: offY + ny * drawH
      };
    };

    const drawPath = (
      indices: number[],
      strokeStyle: string,
      lineWidth: number,
      close = false
    ) => {
      ctx.beginPath();
      let started = false;
      for (const idx of indices) {
        const pt = mapPt(idx);
        if (!pt) continue;
        if (!started) {
          ctx.moveTo(pt.x, pt.y);
          started = true;
        } else {
          ctx.lineTo(pt.x, pt.y);
        }
      }
      if (close && started) ctx.closePath();
      ctx.strokeStyle = strokeStyle;
      ctx.lineWidth = lineWidth;
      ctx.lineCap = "round";
      ctx.lineJoin = "round";
      ctx.stroke();
    };

    ctx.save();
    if (this.mirror) {
      ctx.translate(w, 0);
      ctx.scale(-1, 1);
    }

    // 1. Minimalist Face Oval Contour
    const FACE_OVAL = [
      10, 338, 297, 332, 284, 251, 389, 356, 454, 323, 361, 288,
      397, 365, 379, 378, 400, 377, 152, 148, 176, 149, 150, 136,
      172, 58, 132, 93, 234, 127, 162, 21, 54, 103, 67, 109
    ];
    drawPath(FACE_OVAL, "rgba(214, 255, 232, 0.52)", 2.0, true);

    // 2. Minimalist Eyebrows
    drawPath([70, 63, 105, 66, 107], "rgba(232, 255, 241, 0.78)", 2.2);
    drawPath([336, 296, 334, 293, 300], "rgba(232, 255, 241, 0.78)", 2.2);

    // 3. Minimalist Left & Right Eyes
    const LEFT_EYE = [33, 246, 161, 160, 159, 158, 157, 173, 133, 155, 154, 153, 145, 144, 163, 7];
    const RIGHT_EYE = [362, 398, 384, 385, 386, 387, 388, 466, 263, 249, 390, 373, 374, 380, 381, 382];
    drawPath(LEFT_EYE, "rgba(240, 255, 246, 0.88)", 2.1, true);
    drawPath(RIGHT_EYE, "rgba(240, 255, 246, 0.88)", 2.1, true);

    // 4. Minimalist Nose Bridge & Subtle Wing Ticks
    drawPath([168, 6, 197, 195, 5, 4, 1], "rgba(214, 255, 232, 0.44)", 1.6);
    drawPath([98, 2, 327], "rgba(214, 255, 232, 0.36)", 1.4);

    // 5. Minimalist Outer & Inner Lips
    const LIPS_OUTER = [61, 185, 40, 39, 37, 0, 267, 269, 270, 409, 291, 375, 321, 405, 314, 17, 84, 181, 91, 146];
    const LIPS_INNER = [78, 191, 80, 81, 82, 13, 312, 311, 310, 415, 308, 324, 318, 402, 317, 14, 87, 178, 88, 95];
    drawPath(LIPS_OUTER, "rgba(232, 255, 241, 0.76)", 1.9, true);
    drawPath(LIPS_INNER, "rgba(134, 239, 172, 0.65)", 1.5, true);

    // 6. Glowing Emerald-Green Mocap Tracking Dots
    if (showMocapDots) {
      const mocapDots = [
        // Face contour anchor points
        10, 234, 454, 152, 172, 397, 54, 284,
        // Eyebrows
        70, 105, 107, 336, 334, 300,
        // Eyes
        33, 133, 159, 145, 362, 263, 386, 374,
        // Nose
        168, 1,
        // Mouth
        61, 291, 0, 17, 13, 14
      ];

      ctx.shadowColor = "rgba(34, 197, 94, 0.9)";
      ctx.shadowBlur = 7;
      ctx.fillStyle = "#4ADE80";
      for (const idx of mocapDots) {
        const pt = mapPt(idx);
        if (!pt) continue;
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, 2.9, 0, Math.PI * 2);
        ctx.fill();
      }

      // Highlighted Emerald Iris Tracking Rings (468 & 473)
      for (const irisIdx of [468, 473]) {
        const pt = mapPt(irisIdx);
        if (!pt) continue;
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, 4.6, 0, Math.PI * 2);
        ctx.strokeStyle = "#22C55E";
        ctx.lineWidth = 1.9;
        ctx.stroke();

        ctx.beginPath();
        ctx.arc(pt.x, pt.y, 2.3, 0, Math.PI * 2);
        ctx.fillStyle = "#86EFAC";
        ctx.fill();
      }
    }

    ctx.restore();
  }

  public dispose(): void {
    if (this.landmarker) {
      this.landmarker.close();
      this.landmarker = null;
    }
    this.lastVideoTime = -1;
  }
}
