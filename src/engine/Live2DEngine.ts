import type {
  CharacterProfile,
  HitZoneRule,
  ResolvedCharacterRig
} from "../characters/types";
import type {
  ActionId,
  ExpressionId,
  FaceRigInput,
  HitZoneId,
  HitZoneInfo,
  LayerConfig,
  Live2DTelemetry
} from "../types/live2d";
import {
  WebGLHairMesh,
  type BrushImpulse,
  type HairMeshConfig,
  type WindDirection
} from "./WebGLHairMesh";

class Spring {
  public v: number;
  public vel = 0;
  public target: number;
  private k: number;
  private d: number;

  constructor(stiffness = 180, damping = 16, value = 0) {
    this.k = stiffness;
    this.d = damping;
    this.v = value;
    this.target = value;
  }

  public impulse(dv: number): void {
    this.vel += dv;
  }

  public update(dt: number): number {
    const force = -this.k * (this.v - this.target) - this.d * this.vel;
    this.vel += force * dt;
    this.v += this.vel * dt;
    return this.v;
  }
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  rot: number;
  vrot: number;
  life: number;
  maxLife: number;
  type: "heart" | "sparkle" | "note" | "star";
  color: string;
}

export interface Live2DEngineOptions {
  character: CharacterProfile;
  faceInputRef: { current: FaceRigInput };
  showFloorShadow?: boolean;
  obsFraming?: boolean;
  cameraZoom?: number;
  cameraOffsetY?: number;
  onReady?: () => void;
  onProgress?: (loaded: number, total: number) => void;
  onHit?: (zone: HitZoneId, pos: { x: number; y: number }) => void;
  onHoverZone?: (hit: HitZoneInfo | null) => void;
  onTelemetry?: (data: Live2DTelemetry) => void;
}

export class Live2DEngine {
  public readonly character: CharacterProfile;
  public readonly rig: ResolvedCharacterRig;
  private readonly faceScale: number;
  public readonly W: number;
  public readonly H: number;
  public readonly layerList: LayerConfig[];
  private readonly hairMeshConfigs: HairMeshConfig[];
  private readonly allowedExpressions: Set<ExpressionId>;
  private hitZones: HitZoneRule[];

  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private options: Live2DEngineOptions;

  private layers: Record<string, HTMLImageElement> = {};
  private layerVisible: Record<string, boolean> = {};

  private headBuf: HTMLCanvasElement;
  private headCtx: CanvasRenderingContext2D;
  private eyeBuf: HTMLCanvasElement;
  private eyeCtx: CanvasRenderingContext2D;
  private hairMesh: WebGLHairMesh;

  public trackingEnabled = true;
  public explodeAmount = 0;
  public windStrength = 0.72; // 0..1.5 gentle natural breeze by default
  public windDir: WindDirection = "auto";
  private brush: BrushImpulse = { x: 432, y: 350, vx: 0, vy: 0, strength: 0 };
  private lastModelPointer: { x: number; y: number } | null = null;
  private physBangsX = new Spring(92, 7.2, 0);
  private physBangsY = new Spring(105, 8.5, 0);
  private expression: ExpressionId = "default";
  private tempExpression: ExpressionId | null = null;
  private tempExprTimer = 0;

  private time = 0;
  private lastTime = 0;
  private rafId: number | null = null;
  private disposed = false;

  private lastPointerMoveTime = -10;
  private pointerNorm = { x: 0, y: 0, active: false };
  private hoverZone: HitZoneId | null = null;
  private isPatting = false;
  private patAccumulator = 0;
  private patCooldown = 0;

  // Primary Live2D springs
  private angleX = new Spring(72, 12, 0);
  private angleY = new Spring(72, 12, 0);
  private angleZ = new Spring(60, 11, 0);
  private bodyX = new Spring(44, 9.5, 0);
  private eyeX = new Spring(150, 19, 0);
  private eyeY = new Spring(150, 19, 0);

  // Secondary physics chains
  private physTail = new Spring(55, 5.2, 0);
  private physHair = new Spring(40, 6.0, 0);
  private physEarL = new Spring(150, 9.5, 0);
  private physEarR = new Spring(150, 9.5, 0);
  private physArmL = new Spring(75, 8.5, 0);
  private physArmR = new Spring(75, 8.5, 0);
  private physBag = new Spring(52, 5.5, 0);
  private physAccL = new Spring(110, 6.8, 0);
  private physAccR = new Spring(110, 7.2, 0);
  private physBounceY = new Spring(190, 12, 0);
  private physSquash = new Spring(220, 13, 0);
  private physCheek = new Spring(180, 10, 0);
  private blushIntensity = new Spring(35, 9, 0);

  // Blinking & autonomous idle state
  private eyeOpenL = 1;
  private eyeOpenR = 1;
  private blinkTimer = 2.4;
  private blinkPhase = 0;
  private blinkDouble = false;
  private earTwitchTimer = 3.2;
  private gazeWanderTimer = 2.0;
  private idleGaze = { x: 0, y: 0 };

  // Mouth & expressions
  private mouthOpen = 0.85;
  private mouthForm = 0.75; // -1 ('o'/pucker) .. 0 (neutral) .. +1 (wide happy smile)
  private mouthFunnel = 0;
  private cameraStarEyes = false;
  private talkTimer = 0;
  private breathVal = 0.5;

  // Scripted motion timers
  private waveTimer = 0;
  private tailExcitedTimer = 0;
  private bellShakeTimer = 0;

  private particles: Particle[] = [];
  private viewTransform = { scale: 1, offsetX: 0, offsetY: 0 };
  private dpr = 1;

  // FPS & telemetry throttling (update React HUD at ~24Hz instead of 60Hz+)
  private fpsFrames = 0;
  private fpsLast = performance.now();
  private fps = 60;
  private telemetryAccum = 0;

  private ro: ResizeObserver | null = null;
  private cleanupListeners: (() => void)[] = [];

  constructor(canvas: HTMLCanvasElement, options: Live2DEngineOptions) {
    this.canvas = canvas;
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("Canvas 2D context unavailable");
    this.ctx = ctx;
    this.options = options;

    this.character = options.character;
    this.rig = this.character.rig;
    this.faceScale = Math.max(0.35, Math.min(1.5, this.rig.headSphere.rx / 182));
    this.W = this.character.canvas.width;
    this.H = this.character.canvas.height;
    this.layerList = this.character.layers.map((l) => ({ ...l }));
    this.hairMeshConfigs = this.character.hairMeshes;
    this.hitZones = this.character.hitZones;
    this.allowedExpressions = new Set(
      this.character.expressions.map((e) => e.id)
    );
    this.allowedExpressions.add("default");
    if (this.character.expressions.length > 1) {
      this.allowedExpressions.add("wink");
    }
    this.windStrength = this.character.defaultWind.strength;
    this.windDir = this.character.defaultWind.dir;

    for (const l of this.layerList) {
      this.layerVisible[l.id] = l.visible;
    }

    this.headBuf = document.createElement("canvas");
    this.headBuf.width = this.W;
    this.headBuf.height = this.H;
    this.headCtx = this.headBuf.getContext("2d")!;

    this.eyeBuf = document.createElement("canvas");
    this.eyeBuf.width = 128;
    this.eyeBuf.height = 104;
    this.eyeCtx = this.eyeBuf.getContext("2d")!;

    this.hairMesh = new WebGLHairMesh(this.W, this.H);

    this.bindEvents();
    this.resize();

    const onWinResize = () => this.resize();
    window.addEventListener("resize", onWinResize);
    this.cleanupListeners.push(() =>
      window.removeEventListener("resize", onWinResize)
    );

    if (typeof ResizeObserver !== "undefined" && this.canvas.parentElement) {
      this.ro = new ResizeObserver(() => this.resize());
      this.ro.observe(this.canvas.parentElement);
    }
  }

  public async load(): Promise<void> {
    const base = this.character.assetBasePath.replace(/\/+$/, "");
    const ver = this.character.assetVersion ? `?${this.character.assetVersion}` : "";
    const fallbackFiles = this.character.layerFiles;

    let entries: [string, { file: string }][];
    try {
      const res = await fetch(`${base}/manifest.json${ver}`);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const manifest = (await res.json()) as {
        layers: Record<string, { file: string }>;
      };
      entries = Object.entries(manifest.layers).map(([k, v]) => {
        const raw = v.file.startsWith("/") ? v.file : `${base}/${v.file.replace(/^assets\/layers\//, "")}`;
        return [k, { file: raw }];
      });
    } catch {
      entries = fallbackFiles.map((name) => [
        name,
        { file: `${base}/${name}.png` }
      ]);
    }

    let loaded = 0;
    await Promise.all(
      entries.map(
        ([name, meta]) =>
          new Promise<void>((resolve, reject) => {
            const img = new Image();
            img.onload = () => {
              this.layers[name] = img;
              loaded++;
              this.options.onProgress?.(loaded, entries.length);
              resolve();
            };
            img.onerror = () =>
              reject(new Error(`Failed to load layer: ${meta.file}`));
            img.src = `${meta.file}${ver}`;
          })
      )
    );

    if (this.disposed) return;

    // Register GPU triangle meshes for 2.5D spherical head turn, flowing hair layers & fluffy tail
    if (this.hairMesh.supported) {
      for (const cfg of this.hairMeshConfigs) {
        if (cfg.id === "head_face") {
          this.hairMesh.registerLayer(cfg, this.headBuf);
        } else {
          const img = this.layers[cfg.id];
          if (img) this.hairMesh.registerLayer(cfg, img);
        }
      }
    }

    this.options.onReady?.();
    this.lastTime = performance.now();
    this.rafId = requestAnimationFrame((t) => this.loop(t));
  }

  public dispose(): void {
    this.disposed = true;
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
    this.ro?.disconnect();
    this.ro = null;
    this.hairMesh.dispose();
    this.cleanupListeners.forEach((fn) => fn());
    this.cleanupListeners = [];
  }

  public resize(): void {
    const host = this.canvas.parentElement || this.canvas;
    const w = Math.max(1, host.clientWidth);
    const h = Math.max(1, host.clientHeight);
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const targetW = Math.round(w * dpr);
    const targetH = Math.round(h * dpr);
    if (this.canvas.width !== targetW || this.canvas.height !== targetH) {
      this.canvas.width = targetW;
      this.canvas.height = targetH;
    }
    this.dpr = dpr;
  }

  public setExpression(expr: ExpressionId, duration = 0): void {
    if (duration > 0) {
      const resolved = this.allowedExpressions.has(expr)
        ? expr
        : this.allowedExpressions.has("happy")
          ? "happy"
          : "default";
      this.tempExpression = resolved;
      this.tempExprTimer = duration;
    } else {
      this.expression = expr;
      this.tempExpression = null;
      this.tempExprTimer = 0;
    }
  }

  public getActiveExpression(): ExpressionId {
    if (this.isPatting) return "happy";
    return this.tempExpression || this.expression;
  }

  public setLayerVisible(id: string, visible: boolean): void {
    this.layerVisible[id] = visible;
  }

  public updateLocalizedLabels(layers: LayerConfig[], hitZones: HitZoneRule[]): void {
    const labelById = new Map(layers.map((l) => [l.id, l.label]));
    for (const item of this.layerList) {
      const next = labelById.get(item.id);
      if (next) item.label = next;
    }
    this.hitZones = hitZones;
  }

  private getLayerLabel(id: string, fallback: string): string {
    return this.layerList.find((l) => l.id === id)?.label ?? fallback;
  }

  public setExplodeAmount(val: number): void {
    this.explodeAmount = Math.max(0, Math.min(1, val));
  }

  public triggerAction(action: ActionId): void {
    switch (action) {
      case "wave":
        this.waveTimer = 2.0;
        this.setExpression("happy", 2.2);
        this.physBounceY.impulse(-190);
        this.physSquash.impulse(-0.18);
        this.physEarL.impulse(-2.2);
        this.physEarR.impulse(2.2);
        this.talkTimer = 1.6;
        this.spawnParticles(575, 620, "sparkle", 8);
        this.spawnParticles(432, 230, "heart", 4);
        break;
      case "jump":
        this.physBounceY.impulse(-420);
        this.physSquash.impulse(-0.32);
        this.physArmL.impulse(5.5);
        this.physArmR.impulse(-5.5);
        this.physTail.impulse(8.5);
        this.physBag.impulse(5.0);
        this.physHair.impulse(4.2);
        this.physAccL.impulse(-6.5);
        this.physAccR.impulse(6.5);
        this.setExpression("happy", 2.0);
        this.talkTimer = 1.4;
        this.spawnParticles(432, 320, "star", 10);
        break;
      case "tail":
        this.tailExcitedTimer = 2.4;
        this.physTail.impulse(12.0);
        this.physBounceY.impulse(-120);
        this.setExpression("happy", 2.2);
        this.talkTimer = 1.5;
        this.spawnParticles(620, 840, "star", 9);
        break;
      case "bell":
        this.bellShakeTimer = 1.8;
        this.physAccL.impulse(14.0);
        this.physAccR.impulse(-5.0);
        this.angleZ.impulse(-18);
        this.setExpression("wink", 2.0);
        this.talkTimer = 1.5;
        this.spawnParticles(248, 355, "note", 8);
        break;
      case "headpat":
        this.physSquash.impulse(0.28);
        this.physBounceY.impulse(140);
        this.angleZ.impulse(14);
        this.physEarL.impulse(2.8);
        this.physEarR.impulse(-2.8);
        this.setExpression("happy", 2.6);
        this.tailExcitedTimer = 2.0;
        this.talkTimer = 1.6;
        this.spawnParticles(432, 210, "heart", 9);
        break;
      case "ears":
        this.physEarL.impulse(-7.5);
        this.physEarR.impulse(7.5);
        this.angleZ.impulse(12);
        this.setExpression("surprised", 1.8);
        this.talkTimer = 1.2;
        this.spawnParticles(255, 225, "sparkle", 5);
        this.spawnParticles(605, 225, "sparkle", 5);
        break;
    }
  }

  public spawnParticles(
    modelX: number,
    modelY: number,
    type: Particle["type"] = "heart",
    count = 6
  ): void {
    const palette: Record<Particle["type"], string[]> = {
      heart: ["#ff6b8b", "#ff8da1", "#ff4d6d", "#ffb3c1"],
      sparkle: ["#ffd166", "#ff9f1c", "#fff3b0", "#ff6b4a"],
      note: ["#f59e0b", "#ef4444", "#fbbf24", "#fb7185"],
      star: ["#fcd34d", "#fb923c", "#f472b6", "#fde68a"]
    };
    const colors = palette[type];
    for (let i = 0; i < count; i++) {
      const ang = -Math.PI * 0.5 + (Math.random() - 0.5) * 1.9;
      const spd = 65 + Math.random() * 130;
      this.particles.push({
        x: modelX + (Math.random() - 0.5) * 55,
        y: modelY + (Math.random() - 0.5) * 35,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 35,
        size: 13 + Math.random() * 12,
        rot: (Math.random() - 0.5) * 0.8,
        vrot: (Math.random() - 0.5) * 2.4,
        life: 0,
        maxLife: 0.95 + Math.random() * 0.55,
        type,
        color: colors[i % colors.length]
      });
    }
  }

  private screenToModel(clientX: number, clientY: number) {
    const rect = this.canvas.getBoundingClientRect();
    const sx = (clientX - rect.left) * this.dpr;
    const sy = (clientY - rect.top) * this.dpr;
    const { scale, offsetX, offsetY } = this.viewTransform;
    return {
      x: (sx - offsetX) / scale,
      y: (sy - offsetY) / scale
    };
  }

  private hitTest(mx: number, my: number): HitZoneInfo | null {
    for (const rule of this.hitZones) {
      for (const r of rule.rects) {
        if (mx >= r.x0 && mx <= r.x1 && my >= r.y0 && my <= r.y1) {
          return { zone: rule.zone, label: rule.label };
        }
      }
    }
    return null;
  }

  private bindEvents(): void {
    let downPos: { x: number; y: number } | null = null;
    let lastX = 0;

    const onPointerMove = (e: PointerEvent) => {
      const rect = this.canvas.getBoundingClientRect();
      const nx = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      const ny = ((e.clientY - rect.top) / rect.height) * 2 - 1;
      this.pointerNorm = {
        x: Math.max(-1, Math.min(1, nx)),
        y: Math.max(-1, Math.min(1, ny)),
        active: true
      };
      this.lastPointerMoveTime = this.time;

      const m = this.screenToModel(e.clientX, e.clientY);

      // Localized mouse hair-brushing impulse when sweeping cursor across bangs or wavy hair!
      if (this.lastModelPointer) {
        const dvx = m.x - this.lastModelPointer.x;
        const dvy = m.y - this.lastModelPointer.y;
        const speed = Math.hypot(dvx, dvy);
        if (speed > 1.5 && m.x >= 130 && m.x <= 740 && m.y >= 145 && m.y <= 840) {
          this.brush.x = m.x;
          this.brush.y = m.y;
          this.brush.vx = Math.max(-36, Math.min(36, dvx * 2.1));
          this.brush.vy = Math.max(-22, Math.min(22, dvy * 1.4));
          this.brush.strength = Math.min(1, this.brush.strength + speed * 0.032);
        }
      }
      this.lastModelPointer = { x: m.x, y: m.y };

      const hit = this.hitTest(m.x, m.y);
      const zoneId = hit ? hit.zone : null;
      if (zoneId !== this.hoverZone) {
        this.hoverZone = zoneId;
        this.canvas.classList.toggle("clickable", !!zoneId && !this.isPatting);
        this.options.onHoverZone?.(hit);
      }

      if (this.isPatting) {
        const dx = e.clientX - lastX;
        lastX = e.clientX;
        this.patAccumulator += Math.abs(dx);
        this.angleZ.target = Math.max(-14, Math.min(14, dx * 0.55));
        this.physSquash.target = 0.065;
        if (this.patAccumulator > 36 && this.patCooldown <= 0) {
          this.patAccumulator = 0;
          this.patCooldown = 0.24;
          this.physEarL.impulse(2.2);
          this.physEarR.impulse(-2.2);
          this.physTail.impulse(3.5);
          this.spawnParticles(m.x, Math.min(m.y, 260), "heart", 2);
          this.options.onHit?.("headpat_rub", m);
        }
      }
    };

    const onPointerDown = (e: PointerEvent) => {
      const m = this.screenToModel(e.clientX, e.clientY);
      downPos = { x: e.clientX, y: e.clientY };
      lastX = e.clientX;
      const hit = this.hitTest(m.x, m.y);
      if (hit && (hit.zone === "head" || hit.zone === "antlers")) {
        this.isPatting = true;
        this.canvas.classList.add("grabbing");
      }
    };

    const onPointerUp = (e: PointerEvent) => {
      const wasPatting = this.isPatting;
      this.isPatting = false;
      this.canvas.classList.remove("grabbing");
      this.physSquash.target = 0;

      if (!downPos) return;
      const dist = Math.hypot(e.clientX - downPos.x, e.clientY - downPos.y);
      const m = this.screenToModel(e.clientX, e.clientY);

      // Localized mouse hair-brushing impulse when sweeping cursor across bangs or wavy hair!
      if (this.lastModelPointer) {
        const dvx = m.x - this.lastModelPointer.x;
        const dvy = m.y - this.lastModelPointer.y;
        const speed = Math.hypot(dvx, dvy);
        if (speed > 1.5 && m.x >= 130 && m.x <= 740 && m.y >= 145 && m.y <= 840) {
          this.brush.x = m.x;
          this.brush.y = m.y;
          this.brush.vx = Math.max(-36, Math.min(36, dvx * 2.1));
          this.brush.vy = Math.max(-22, Math.min(22, dvy * 1.4));
          this.brush.strength = Math.min(1, this.brush.strength + speed * 0.032);
        }
      }
      this.lastModelPointer = { x: m.x, y: m.y };

      const hit = this.hitTest(m.x, m.y);
      if (dist < 14 && hit) {
        this.handleZoneClick(hit.zone, m);
      } else if (wasPatting && dist >= 14) {
        this.setExpression("happy", 1.8);
        this.talkTimer = 1.2;
      }
      downPos = null;
    };

    const onPointerLeave = () => {
      this.pointerNorm.active = false;
      this.isPatting = false;
      this.canvas.classList.remove("grabbing");
      this.physSquash.target = 0;
      this.hoverZone = null;
      this.lastModelPointer = null;
      this.options.onHoverZone?.(null);
    };

    this.canvas.addEventListener("pointermove", onPointerMove);
    this.canvas.addEventListener("pointerdown", onPointerDown);
    window.addEventListener("pointerup", onPointerUp);
    this.canvas.addEventListener("pointerleave", onPointerLeave);

    this.cleanupListeners.push(() => {
      this.canvas.removeEventListener("pointermove", onPointerMove);
      this.canvas.removeEventListener("pointerdown", onPointerDown);
      window.removeEventListener("pointerup", onPointerUp);
      this.canvas.removeEventListener("pointerleave", onPointerLeave);
    });
  }

  private handleZoneClick(zone: HitZoneId, pos: { x: number; y: number }): void {
    this.talkTimer = 1.5;
    switch (zone) {
      case "antlers":
        this.physBounceY.impulse(-150);
        this.angleZ.impulse(pos.x < 432 ? 22 : -22);
        this.physEarL.impulse(-4.5);
        this.physEarR.impulse(4.5);
        this.setExpression("surprised", 2.0);
        this.spawnParticles(pos.x, pos.y, "sparkle", 9);
        break;
      case "head":
        this.triggerAction("headpat");
        break;
      case "ear_left":
        this.physEarL.impulse(-10.5);
        this.angleZ.impulse(16);
        this.setExpression("shy", 2.2);
        this.spawnParticles(245, 220, "sparkle", 7);
        break;
      case "ear_right":
        this.physEarR.impulse(10.5);
        this.angleZ.impulse(-16);
        this.setExpression("shy", 2.2);
        this.spawnParticles(615, 220, "sparkle", 7);
        break;
      case "acc_left":
        this.triggerAction("bell");
        break;
      case "acc_right":
        this.physAccR.impulse(-13.5);
        this.angleZ.impulse(-12);
        this.setExpression("happy", 1.9);
        this.spawnParticles(640, 340, "sparkle", 8);
        break;
      case "cheek":
        this.physCheek.impulse(1.6);
        this.physSquash.impulse(0.22);
        this.angleX.impulse(pos.x < 432 ? 26 : -26);
        this.setExpression("surprised", 2.1);
        this.spawnParticles(pos.x, pos.y, "heart", 6);
        break;
      case "tail":
        this.triggerAction("tail");
        break;
      case "bag":
        this.physBag.impulse(13.5);
        this.physBounceY.impulse(-110);
        this.setExpression("wink", 2.0);
        this.spawnParticles(275, 780, "sparkle", 7);
        break;
      case "arms":
        this.triggerAction("wave");
        break;
      case "body":
        this.triggerAction("jump");
        break;
      default:
        break;
    }
    this.options.onHit?.(zone, pos);
  }

  private updatePhysics(dt: number): "camera" | "mouse" | "idle" {
    this.time += dt;
    if (this.patCooldown > 0) this.patCooldown -= dt;
    if (this.tempExprTimer > 0) {
      this.tempExprTimer -= dt;
      if (this.tempExprTimer <= 0) this.tempExpression = null;
    }
    if (this.waveTimer > 0) this.waveTimer -= dt;
    if (this.tailExcitedTimer > 0) this.tailExcitedTimer -= dt;
    if (this.bellShakeTimer > 0) this.bellShakeTimer -= dt;
    if (this.talkTimer > 0) this.talkTimer -= dt;

    const breath = 0.5 + 0.5 * Math.sin(this.time * 1.85);
    const slowSway = Math.sin(this.time * 0.78);
    const gentleBreeze =
      Math.sin(this.time * 1.25) * 0.6 + Math.sin(this.time * 2.1) * 0.35;

    // Autonomous ear micro-twitch in idle
    this.earTwitchTimer -= dt;
    if (this.earTwitchTimer <= 0) {
      this.earTwitchTimer = 3.2 + Math.random() * 3.8;
      if (Math.random() < 0.5) {
        this.physEarL.impulse(-3.8 - Math.random() * 2.2);
      } else {
        this.physEarR.impulse(3.8 + Math.random() * 2.2);
      }
    }

    // Autonomous gentle gaze wander when idle
    const pointerIdle =
      !this.pointerNorm.active || this.time - this.lastPointerMoveTime > 3.0;
    this.gazeWanderTimer -= dt;
    if (this.gazeWanderTimer <= 0) {
      this.gazeWanderTimer = 2.4 + Math.random() * 3.0;
      this.idleGaze.x = (Math.random() - 0.5) * 0.55;
      this.idleGaze.y = (Math.random() - 0.5) * 0.35;
    }

    const face = this.options.faceInputRef.current;
    const useCamera = face.active && face.hasFace;
    const activeExpr = this.getActiveExpression();
    let trackingSource: "camera" | "mouse" | "idle" = "idle";

    // Expression-specific subtle head tilt / pitch / gaze offsets (when not overridden by webcam)
    let exprRoll = 0;
    let exprPitch = 0;
    let exprGazeX: number | null = null;
    let exprGazeY: number | null = null;
    if (!useCamera) {
      if (activeExpr === "confused") {
        exprRoll = 8.5;
        exprGazeX = -0.32;
        exprGazeY = -0.25;
      } else if (activeExpr === "thinking") {
        exprRoll = -5.5;
        exprPitch = -4.0;
        exprGazeX = 0.56;
        exprGazeY = -0.52;
      } else if (activeExpr === "smug") {
        exprPitch = -5.5;
        exprRoll = -3.0;
      } else if (activeExpr === "shy") {
        exprPitch = 3.5;
        exprGazeX = -0.32;
        exprGazeY = 0.30;
      } else if (activeExpr === "aggrieved") {
        exprPitch = 6.0;
        exprGazeY = 0.22;
      } else if (activeExpr === "sleepy") {
        exprPitch = 4.5 + Math.sin(this.time * 1.15) * 4.0;
        exprRoll = Math.sin(this.time * 0.85) * 5.0;
      } else if (activeExpr === "serious") {
        exprPitch = 1.5;
        exprGazeX = 0;
        exprGazeY = 0;
      } else if (activeExpr === "angry") {
        exprPitch = 3.5;
        exprRoll = Math.sin(this.time * 14) * 0.8;
      }
    }

    if (useCamera) {
      trackingSource = "camera";
      this.angleX.target = face.angleX + slowSway * 0.8;
      this.angleY.target = face.angleY + (breath - 0.5) * 1.8;
      if (!this.isPatting) {
        this.angleZ.target = face.angleZ;
      }
      this.bodyX.target = face.angleX * 0.28 + slowSway * 0.8;
      this.eyeX.target = face.eyeX;
      this.eyeY.target = face.eyeY;
    } else if (this.trackingEnabled && !pointerIdle) {
      trackingSource = "mouse";
      this.angleX.target = this.pointerNorm.x * 24 + slowSway * 2.2;
      this.angleY.target = this.pointerNorm.y * 16 + (breath - 0.5) * 3.0 + exprPitch;
      if (!this.isPatting) {
        this.angleZ.target = this.pointerNorm.x * 7.5 + slowSway * 2.4 + exprRoll;
      }
      this.bodyX.target = this.pointerNorm.x * 7.0 + slowSway * 1.8;
      this.eyeX.target = exprGazeX !== null ? exprGazeX : this.pointerNorm.x * 0.95;
      this.eyeY.target = exprGazeY !== null ? exprGazeY : this.pointerNorm.y * 0.85;
    } else {
      trackingSource = "idle";
      this.angleX.target = slowSway * 5.2 + this.idleGaze.x * 8.0;
      this.angleY.target = (breath - 0.5) * 4.5 + this.idleGaze.y * 6.0 + exprPitch;
      if (!this.isPatting) {
        this.angleZ.target = Math.sin(this.time * 0.62) * 3.2 + exprRoll;
      }
      this.bodyX.target = slowSway * 2.6;
      this.eyeX.target = exprGazeX !== null ? exprGazeX : this.idleGaze.x;
      this.eyeY.target = exprGazeY !== null ? exprGazeY : this.idleGaze.y;
    }

    const ax = this.angleX.update(dt);
    this.angleY.update(dt);
    const az = this.angleZ.update(dt);
    const bx = this.bodyX.update(dt);
    this.eyeX.update(dt);
    this.eyeY.update(dt);

    // Eyes open/blink (Camera direct independent L/R tracking vs 12-expression target + organic blink)
    if (useCamera && !this.isPatting && !this.tempExpression) {
      this.eyeOpenL += (face.eyeOpenL - this.eyeOpenL) * Math.min(1, dt * 34);
      this.eyeOpenR += (face.eyeOpenR - this.eyeOpenR) * Math.min(1, dt * 34);
      this.cameraStarEyes = face.browUp > 0.55 && face.mouthOpen > 0.38;
    } else {
      this.cameraStarEyes = false;
      if (
        activeExpr === "happy" ||
        activeExpr === "sleepy" ||
        activeExpr === "smug"
      ) {
        this.eyeOpenL += (0 - this.eyeOpenL) * Math.min(1, dt * 18);
        this.eyeOpenR += (0 - this.eyeOpenR) * Math.min(1, dt * 18);
      } else if (activeExpr === "wink") {
        this.eyeOpenL += (0 - this.eyeOpenL) * Math.min(1, dt * 18);
        this.eyeOpenR += (1 - this.eyeOpenR) * Math.min(1, dt * 18);
      } else {
        const restOpen =
          activeExpr === "serious" || activeExpr === "angry" ? 0.84 : 1.0;
        this.blinkTimer -= dt;
        if (this.blinkTimer <= 0 && this.blinkPhase === 0) {
          this.blinkPhase = 0.001;
          this.blinkDouble = Math.random() < 0.24;
        }
        if (this.blinkPhase > 0) {
          this.blinkPhase += dt * 6.2;
          const openVal =
            Math.abs(Math.cos(Math.min(Math.PI, this.blinkPhase * Math.PI))) *
            restOpen;
          this.eyeOpenL = openVal;
          this.eyeOpenR = openVal;
          if (this.blinkPhase >= 1.0) {
            this.blinkPhase = 0;
            this.eyeOpenL = restOpen;
            this.eyeOpenR = restOpen;
            this.blinkTimer = this.blinkDouble
              ? 0.16
              : 2.6 + Math.random() * 3.4;
            this.blinkDouble = false;
          }
        } else {
          this.eyeOpenL += (restOpen - this.eyeOpenL) * Math.min(1, dt * 18);
          this.eyeOpenR += (restOpen - this.eyeOpenR) * Math.min(1, dt * 18);
        }
      }
    }

    // Secondary physics chains (tail & ears reflect active expression emotion!)
    const exprTailJoy =
      activeExpr === "happy" || activeExpr === "delighted" || activeExpr === "smug"
        ? 0.65
        : activeExpr === "aggrieved" || activeExpr === "sleepy"
          ? -0.22
          : 0;
    const smileBoost = useCamera ? face.mouthSmile * 0.45 : Math.max(0, exprTailJoy);
    const tailFreq =
      this.tailExcitedTimer > 0
        ? 11.5
        : Math.max(1.2, 2.35 + smileBoost * 5.2 + exprTailJoy * 2.0);
    const tailAmp =
      this.tailExcitedTimer > 0
        ? 1.05
        : Math.max(0.14, 0.34 + smileBoost * 0.42 + exprTailJoy * 0.15);
    this.physTail.target = Math.sin(this.time * tailFreq) * tailAmp - bx * 0.03;
    this.physTail.update(dt);

    this.physHair.target = -ax * 0.025 - bx * 0.04 + gentleBreeze * 0.22;
    this.physHair.update(dt);

    // Head inertia whip for front bangs & side locks + smooth decay of mouse hair-brushing ripple
    this.physBangsX.target =
      -this.angleX.vel * 0.14 - this.angleZ.vel * 0.16 - ax * 0.14;
    this.physBangsY.target = -this.angleY.vel * 0.09 - this.physBounceY.vel * 0.02;
    this.physBangsX.update(dt);
    this.physBangsY.update(dt);
    this.brush.strength *= Math.exp(-dt * 4.2);
    if (this.brush.strength < 0.005) this.brush.strength = 0;

    let earDroopL = 0;
    let earDroopR = 0;
    if (this.isPatting || activeExpr === "shy") {
      earDroopL = 0.20; earDroopR = 0.20;
    } else if (activeExpr === "aggrieved") {
      earDroopL = 0.30; earDroopR = 0.30;
    } else if (activeExpr === "sleepy") {
      earDroopL = 0.24; earDroopR = 0.24;
    } else if (activeExpr === "angry") {
      earDroopL = -0.18; earDroopR = -0.18;
    } else if (activeExpr === "surprised" || activeExpr === "delighted") {
      earDroopL = -0.15; earDroopR = -0.15;
    } else if (activeExpr === "confused") {
      earDroopL = 0.14; earDroopR = -0.12;
    } else if (useCamera) {
      earDroopL = -face.browUp * 0.12;
      earDroopR = -face.browUp * 0.12;
    }
    this.physEarL.target = Math.sin(this.time * 1.45) * 0.045 + earDroopL;
    this.physEarR.target = -Math.sin(this.time * 1.45 + 0.5) * 0.045 - earDroopR;
    this.physEarL.update(dt);
    this.physEarR.update(dt);

    const waveOffset =
      this.waveTimer > 0 ? Math.sin(this.time * 14.0) * 0.38 - 0.52 : 0;
    this.physArmL.target =
      (breath - 0.5) * 0.055 + Math.sin(this.time * 1.1) * 0.028;
    this.physArmR.target =
      -(breath - 0.5) * 0.055 - Math.sin(this.time * 1.1) * 0.028 + waveOffset;
    this.physArmL.update(dt);
    this.physArmR.update(dt);

    this.physBag.target =
      -bx * 0.025 + Math.sin(this.time * 1.18 + 0.8) * 0.055;
    this.physBag.update(dt);

    const bellBoost =
      this.bellShakeTimer > 0 ? Math.sin(this.time * 20) * 0.32 : 0;
    const windBiasRad =
      this.windDir === "right"
        ? 0.105
        : this.windDir === "left"
          ? -0.105
          : Math.sin(this.time * 0.58) * 0.055;
    const ribbonWind = (gentleBreeze * 0.095 + windBiasRad) * Math.max(0.2, this.windStrength);
    this.physAccL.target = -az * 0.015 + ribbonWind + bellBoost;
    this.physAccR.target = -az * 0.015 + ribbonWind * 0.9;
    this.physAccL.update(dt);
    this.physAccR.update(dt);

    this.physBounceY.update(dt);
    this.physSquash.update(dt);
    this.physCheek.update(dt);

    let targetBlush = 0.14;
    if (activeExpr === "shy") targetBlush = 1.35;
    else if (activeExpr === "happy" || activeExpr === "delighted" || this.isPatting) targetBlush = 0.95;
    else if (activeExpr === "angry" || activeExpr === "aggrieved") targetBlush = 0.72;
    else if (activeExpr === "smug" || activeExpr === "surprised") targetBlush = 0.55;
    else if (useCamera) targetBlush = Math.max(0.14, face.mouthSmile * 0.95);
    this.blushIntensity.target = targetBlush;
    this.blushIntensity.update(dt);

    // Mouth animation (continuous lip-sync in camera mode vs 12-expression target shapes)
    if (useCamera && this.talkTimer <= 0 && !this.tempExpression) {
      this.mouthOpen += (face.mouthOpen - this.mouthOpen) * Math.min(1, dt * 34);
      this.mouthFunnel +=
        (face.mouthFunnel - this.mouthFunnel) * Math.min(1, dt * 24);
      const targetForm = Math.max(
        -1,
        Math.min(1, face.mouthSmile * 1.15 - face.mouthFunnel * 1.35 + 0.15)
      );
      this.mouthForm += (targetForm - this.mouthForm) * Math.min(1, dt * 18);
    } else {
      this.mouthFunnel += (0 - this.mouthFunnel) * Math.min(1, dt * 16);
      let targetMouth = 0.0; // default: sweet closed gentle smile matching reference sheet
      let targetForm = 0.75;
      switch (activeExpr) {
        case "default":
          targetMouth = 0.0;
          targetForm = 0.85;
          break;
        case "happy":
        case "delighted":
          targetMouth = 1.0;
          targetForm = 1.0;
          break;
        case "surprised":
          targetMouth = 0.78 + Math.sin(this.time * 8) * 0.04;
          targetForm = -0.95;
          break;
        case "confused":
          targetMouth = 0.34;
          targetForm = -0.95;
          break;
        case "thinking":
        case "serious":
        case "shy":
        case "aggrieved":
        case "smug":
          targetMouth = 0.0;
          targetForm = 0.4;
          break;
        case "sleepy":
          // Gentle slow rhythmic yawn opening/closing
          targetMouth = 0.35 + 0.50 * (0.5 + 0.5 * Math.sin(this.time * 1.65));
          targetForm = -0.82;
          break;
        case "angry":
          targetMouth = 0.92 + Math.sin(this.time * 12) * 0.04;
          targetForm = 0.6;
          break;
        case "wink":
          targetMouth = 0.35;
          targetForm = 0.9;
          break;
      }
      if (
        this.talkTimer > 0 &&
        activeExpr !== "surprised" &&
        activeExpr !== "angry" &&
        activeExpr !== "sleepy"
      ) {
        targetMouth = 0.18 + 0.78 * Math.abs(Math.sin(this.time * 13.5));
        targetForm = 0.55 + 0.3 * Math.sin(this.time * 7.2);
      }
      this.mouthOpen += (targetMouth - this.mouthOpen) * Math.min(1, dt * 18);
      this.mouthForm += (targetForm - this.mouthForm) * Math.min(1, dt * 16);
    }

    // Particles
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life += dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += 85 * dt;
      p.vx *= 0.985;
      p.rot += p.vrot * dt;
      if (p.life >= p.maxLife) this.particles.splice(i, 1);
    }

    this.breathVal = breath;
    return trackingSource;
  }

  private drawWaveMesh(
    ctx: CanvasRenderingContext2D,
    img: HTMLImageElement,
    anchorY: number,
    startY: number,
    endY: number,
    bendAmp: number,
    phase: number,
    strips = 18
  ): void {
    const h = endY - startY;
    const sh = h / strips;
    for (let i = 0; i < strips; i++) {
      const sy = startY + i * sh;
      const midY = sy + sh * 0.5;
      const dist = Math.max(0, (midY - anchorY) / Math.max(1, endY - anchorY));
      const offsetX =
        Math.pow(dist, 1.55) *
        bendAmp *
        (0.75 + 0.25 * Math.sin(phase - dist * 2.2));
      const overlap = 1.5;
      ctx.drawImage(
        img,
        0,
        Math.max(0, sy - overlap),
        this.W,
        Math.min(this.H - sy + overlap, sh + overlap * 2),
        offsetX,
        sy - overlap,
        this.W,
        sh + overlap * 2
      );
    }
  }

  private renderHeadBuffer(): void {
    const hctx = this.headCtx;
    hctx.clearRect(0, 0, this.W, this.H);

    const activeExpr = this.getActiveExpression();
    const face = this.options.faceInputRef.current;
    const useCamera = face.active && face.hasFace;
    const headImg = this.layers.head_sclera ?? this.layers.head;
    if (!headImg) return;

    hctx.drawImage(headImg, 0, 0);

    const hasEyeAssets = Boolean(
      this.layers.iris_left ||
        this.layers.iris_right ||
        this.layers.eyelash_left ||
        this.layers.eyelash_right
    );
    const eyeL = this.rig.eyeLeft;
    const eyeR = this.rig.eyeRight;

    // 1. Dynamic Eye Tracking + Independent L/R Eyelids + Expression Eye Effects
    if (this.rig.dynamicEyes && hasEyeAssets && this.layerVisible.eyes !== false) {
      const ex = this.eyeX.v;
      const ey = this.eyeY.v;
      const maxShiftX = 10.5 * this.faceScale;
      const maxShiftY = 6.5 * this.faceScale;
      const starEyes =
        activeExpr === "delighted" || this.cameraStarEyes;
      const irisScaleMode: "normal" | "shock" | "delight" =
        activeExpr === "surprised"
          ? "shock"
          : activeExpr === "delighted"
            ? "delight"
            : "normal";

      if (this.eyeOpenL > 0.04) {
        this.drawClippedEye(
          hctx,
          this.layers.iris_left,
          this.layers.eye_mask_left,
          eyeL.clipX,
          eyeL.clipY,
          eyeL.cx,
          eyeL.cy,
          ex * maxShiftX,
          ey * maxShiftY,
          starEyes,
          irisScaleMode
        );
      }
      if (this.eyeOpenR > 0.04) {
        this.drawClippedEye(
          hctx,
          this.layers.iris_right,
          this.layers.eye_mask_right,
          eyeR.clipX,
          eyeR.clipY,
          eyeR.cx,
          eyeR.cy,
          ex * maxShiftX,
          ey * maxShiftY,
          starEyes,
          irisScaleMode
        );
      }

      // Strictly independent per-eye eyelid curtain + real movable eyelash closing!
      const cameraDrivingEyes = useCamera && !this.isPatting && !this.tempExpression;
      const leftCrescent = cameraDrivingEyes
        ? face.mouthSmile > 0.35 && this.eyeOpenL < 0.35
        : activeExpr === "happy" || activeExpr === "wink";
      const rightCrescent = cameraDrivingEyes
        ? face.mouthSmile > 0.35 && this.eyeOpenR < 0.35
        : activeExpr === "happy";

      this.drawEyelid(
        hctx,
        eyeL.cx - 1,
        eyeL.cy,
        eyeL.rx,
        eyeL.ry,
        this.eyeOpenL,
        leftCrescent,
        true,
        this.layers.eyelash_left,
        this.layers.eyelid_left
      );
      this.drawEyelid(
        hctx,
        eyeR.cx,
        eyeR.cy,
        eyeR.rx,
        eyeR.ry,
        this.eyeOpenR,
        rightCrescent,
        false,
        this.layers.eyelash_right,
        this.layers.eyelid_right
      );

      // Delicate 100% symmetric double-eyelid creases that gently lower & fade out when eyes close!
      this.drawEyelidCrease(hctx, eyeL.cx, eyeL.cy, true, this.eyeOpenL);
      this.drawEyelidCrease(hctx, eyeR.cx, eyeR.cy, false, this.eyeOpenR);

      // Glistening tears & animated streaming tear drops for 'aggrieved' (委屈)
      if (activeExpr === "aggrieved") {
        this.drawTearsFX(hctx, eyeL.cx - 1, eyeL.cy, true);
        this.drawTearsFX(hctx, eyeR.cx, eyeR.cy, false);
      }

      // Complete, unbroken tapered dynamic anime eyebrows for ALL 13 expressions + live webcam browUp!
      if (this.rig.proceduralBrows) {
        const camBrowLift =
          useCamera && !this.isPatting && !this.tempExpression
            ? -face.browUp * 11
            : 0;
        this.drawDynamicEyebrows(hctx, activeExpr, camBrowLift);
      }
    } else if (hasEyeAssets) {
      if (this.layers.eyelash_left) hctx.drawImage(this.layers.eyelash_left, 0, 0);
      if (this.layers.eyelash_right) hctx.drawImage(this.layers.eyelash_right, 0, 0);
    }

    // 2. Rosy Cheek Blush (true elliptical multiply glow — zero hard clipping edges, never washes over eyes!)
    const blush = Math.max(0, Math.min(1.35, this.blushIntensity.v));
    if (blush > 0.05) {
      const lines = activeExpr === "shy";
      const bl = this.rig.blushLeft;
      const br = this.rig.blushRight;
      this.drawCheekBlush(hctx, bl.x, bl.y, blush * 0.85, lines);
      this.drawCheekBlush(hctx, br.x, br.y, blush * 0.85, lines);
      if (activeExpr === "shy") {
        // Ultra-soft true elliptical rosy tint across mid-cheeks & nose (strictly below eyes, fading smoothly to 0)
        hctx.save();
        hctx.globalCompositeOperation = "multiply";
        hctx.translate((bl.x + br.x) * 0.5, (bl.y + br.y) * 0.5 - 2 * this.faceScale);
        hctx.scale(3.1 * this.faceScale, 1.0 * this.faceScale); // scale radial gradient itself into a true ellipse!
        const bridge = hctx.createRadialGradient(0, 0, 2, 0, 0, 34);
        bridge.addColorStop(0, "rgba(255, 168, 178, 0.52)");
        bridge.addColorStop(0.55, "rgba(255, 188, 196, 0.28)");
        bridge.addColorStop(1, "rgba(255, 255, 255, 0)");
        hctx.fillStyle = bridge;
        hctx.beginPath();
        hctx.arc(0, 0, 34, 0, Math.PI * 2);
        hctx.fill();
        hctx.restore();
      }
    }

    // 3. Continuous Parametric Live2D Mouth (supports all 12 expression mouth shapes + smooth webcam lip-sync)
    if (this.rig.parametricMouth) {
      hctx.save();
      hctx.translate(this.rig.mouth.x, this.rig.mouth.y);
      hctx.scale(this.faceScale, this.faceScale);
      hctx.translate(-this.rig.mouth.x, -this.rig.mouth.y);
      this.drawParametricMouth(
        hctx,
        this.mouthOpen,
        this.mouthForm,
        useCamera && this.talkTimer <= 0 && !this.tempExpression
          ? "default"
          : activeExpr
      );
      hctx.restore();
    }
  }

  /**
   * True Live2D-style continuously deformable anime mouth:
   * - open (0..1): smoothly parts lips from closed cat-smile curve to full open cavity
   * - form (-1..+1): continuously morphs width/corners from cute 'o' (-1) to neutral (0) to happy fang smile (+1)
   * Zero ghost crossfading and zero abrupt snapping between shapes!
   */
  private drawParametricMouth(
    ctx: CanvasRenderingContext2D,
    rawOpen: number,
    rawForm: number,
    expr: ExpressionId = "default"
  ): void {
    const open = Math.max(0, Math.min(1, rawOpen));
    const form = Math.max(-1, Math.min(1, rawForm));
    const cx = this.rig.mouth.x;
    const cy = this.rig.mouth.y;

    // Expression-specific iconic anime mouths from the 12-expression sheet
    if (expr === "aggrieved" && open < 0.12) {
      // Cute trembling sad downward pout (︵)
      const wobble = Math.sin(this.time * 11) * 0.7;
      ctx.save();
      ctx.strokeStyle = "#7D372B";
      ctx.lineWidth = 2.6;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(cx - 14, cy + 5 + wobble);
      ctx.quadraticCurveTo(cx, cy - 4 + wobble, cx + 14, cy + 5 + wobble);
      ctx.stroke();
      ctx.restore();
      return;
    }

    if (expr === "serious" && open < 0.12) {
      // Firm neat determined closed line
      ctx.save();
      ctx.strokeStyle = "#733026";
      ctx.lineWidth = 2.7;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(cx - 13, cy + 2);
      ctx.quadraticCurveTo(cx, cy + 3.2, cx + 13, cy + 2);
      ctx.stroke();
      ctx.restore();
      return;
    }

    if (expr === "thinking" && open < 0.12) {
      // Small slightly tilted thoughtful line
      ctx.save();
      ctx.strokeStyle = "#7B3429";
      ctx.lineWidth = 2.5;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(cx - 11, cy + 3.2);
      ctx.quadraticCurveTo(cx + 1, cy + 1.0, cx + 12, cy + 0.5);
      ctx.stroke();
      ctx.restore();
      return;
    }

    if (expr === "shy" && open < 0.12) {
      // Tiny bashful wavy cute line
      ctx.save();
      ctx.strokeStyle = "#8C4035";
      ctx.lineWidth = 2.3;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(cx - 12, cy + 2.5);
      ctx.quadraticCurveTo(cx - 5, cy + 5.2, cx, cy + 2.0);
      ctx.quadraticCurveTo(cx + 5, cy + 5.2, cx + 12, cy + 2.5);
      ctx.stroke();
      ctx.restore();
      return;
    }

    if (expr === "smug" && open < 0.12) {
      // Confident upturned smug cat smile
      ctx.save();
      ctx.strokeStyle = "#763026";
      ctx.lineWidth = 2.7;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(cx - 18, cy - 1.5);
      ctx.quadraticCurveTo(cx - 8, cy + 5.5, cx, cy + 1.0);
      ctx.quadraticCurveTo(cx + 8, cy + 5.5, cx + 18, cy - 2.2);
      ctx.stroke();
      ctx.restore();
      return;
    }

    if (expr === "angry") {
      // Wide anime shouting/pouting inverted-arch mouth with white upper teeth bar (matching reference sheet!)
      const pulse = 1 + Math.sin(this.time * 13) * 0.035;
      ctx.save();
      ctx.translate(cx, cy + 2);
      ctx.scale(pulse, pulse);

      const hw = 25;
      const topY = -12;
      const botY = 14;
      const buildAngryPath = () => {
        ctx.beginPath();
        ctx.moveTo(-hw + 4, topY + 2);
        ctx.quadraticCurveTo(0, topY - 4, hw - 4, topY + 2);
        ctx.quadraticCurveTo(hw + 2, topY + 6, hw, botY - 4);
        ctx.quadraticCurveTo(hw - 3, botY + 3, 0, botY + 1);
        ctx.quadraticCurveTo(-hw + 3, botY + 3, -hw, botY - 4);
        ctx.quadraticCurveTo(-hw - 2, topY + 6, -hw + 4, topY + 2);
        ctx.closePath();
      };

      buildAngryPath();
      const g = ctx.createLinearGradient(0, topY, 0, botY);
      g.addColorStop(0, "#9E3128");
      g.addColorStop(0.55, "#D95645");
      g.addColorStop(1, "#F28A7A");
      ctx.fillStyle = g;
      ctx.fill();

      ctx.save();
      buildAngryPath();
      ctx.clip();
      // Crisp white upper teeth band + cute small lower tongue highlight
      ctx.fillStyle = "#FFFDFB";
      ctx.beginPath();
      ctx.moveTo(-hw, topY - 3);
      ctx.lineTo(hw, topY - 3);
      ctx.lineTo(hw, topY + 7);
      ctx.quadraticCurveTo(0, topY + 5, -hw, topY + 7);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = "#FFA99B";
      ctx.beginPath();
      ctx.ellipse(0, botY + 2, 17, 9, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      buildAngryPath();
      ctx.strokeStyle = "#6B261E";
      ctx.lineWidth = 2.4;
      ctx.stroke();
      ctx.restore();
      return;
    }

    if (expr === "confused") {
      // Cute tiny small questioning 'o' dot mouth
      ctx.save();
      ctx.translate(cx + 1, cy + 2);
      ctx.fillStyle = "#C94E40";
      ctx.strokeStyle = "#6F2B21";
      ctx.lineWidth = 2.0;
      ctx.beginPath();
      ctx.ellipse(0, 0, 6.2, 7.2, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = "#FA9C8E";
      ctx.beginPath();
      ctx.ellipse(0, 2.5, 3.6, 2.8, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      return;
    }

    // When fully closed and not puckering, keep the original crisp Nano Banana :3 closed cat-smile untouched!
    if (open < 0.025 && form > -0.35) {
      if (this.layers.mouth_closed) {
        ctx.drawImage(this.layers.mouth_closed, 0, 0);
      }
      return;
    }

    // Note: head_sclera.png is already cleanly inpainted mouth-free porcelain skin,
    // so we draw directly onto the pristine skin with ZERO cover patch or shadow halo!

    // 1. Smooth geometric parameters driven by (open, form)
    const smileAmt = Math.max(0, form); // 0..1
    const oAmt = Math.max(0, -form); // 0..1

    // Effective vertical opening: gently lifts slightly even when pursing lips ('o')
    const effOpen = Math.max(open, oAmt * 0.32);

    // Half-width smoothly narrows from 28.5px (happy smile) -> 22px (neutral) -> 12px ('o')
    const hw = 22 + smileAmt * 6.5 - oAmt * 10.0;
    // Vertical depth smoothly expands from 0px -> 31px for expressive, lively speech & smiles
    const openDepth = effOpen * (26.5 + smileAmt * 5.0 - oAmt * 3.0);

    const topY = cy - 4 - effOpen * 2.2 + oAmt * 1.5;
    const cornerY = topY + 2.5 - smileAmt * 3.8 + effOpen * 2.2 + oAmt * 3.0;
    const midDip = topY + (1 - effOpen) * 2.0 + smileAmt * 1.2 - oAmt * 3.8;
    const botY = topY + Math.max(1.5, openDepth);

    // 3. Draw smooth closed-to-open mouth path
    ctx.save();

    if (effOpen < 0.08) {
      // Nearly closed lips: crisp soft curved cat-smile line seamlessly bridging from :3
      ctx.strokeStyle = "#7D372B";
      ctx.lineWidth = 2.6;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(cx - hw * 0.85, cornerY);
      ctx.quadraticCurveTo(cx - hw * 0.35, cornerY + 3.5, cx, midDip);
      ctx.quadraticCurveTo(cx + hw * 0.35, cornerY + 3.5, cx + hw * 0.85, cornerY);
      ctx.stroke();
      ctx.restore();
      return;
    }

    // Build closed anime mouth cavity silhouette
    const buildMouthPath = () => {
      ctx.beginPath();
      // Left corner -> upper lip arch -> right corner
      ctx.moveTo(cx - hw, cornerY);
      ctx.bezierCurveTo(
        cx - hw * 0.55,
        midDip - 1.5,
        cx + hw * 0.55,
        midDip - 1.5,
        cx + hw,
        cornerY
      );
      // Right corner -> rounded lower lip -> left corner
      const botCtrlX = hw * (0.82 - oAmt * 0.14);
      const botCtrlY = botY + effOpen * 2.2;
      ctx.bezierCurveTo(
        cx + botCtrlX,
        botCtrlY,
        cx - botCtrlX,
        botCtrlY,
        cx - hw,
        cornerY
      );
      ctx.closePath();
    };

    // Fill mouth interior with exact sampled warm coral-rose gradient
    buildMouthPath();
    const cavityGrad = ctx.createLinearGradient(cx, topY, cx, botY);
    cavityGrad.addColorStop(0, "#A93B2F");
    cavityGrad.addColorStop(0.45, "#DA5E4C");
    cavityGrad.addColorStop(1, "#EA7E6A");
    ctx.fillStyle = cavityGrad;
    ctx.fill();

    // Clip interior details (tongue + twin cute fangs) strictly inside the cavity
    ctx.save();
    buildMouthPath();
    ctx.clip();

    // Soft peach-pink tongue rising gently at the lower cavity
    if (effOpen > 0.16) {
      const tongueGrad = ctx.createRadialGradient(
        cx,
        botY - openDepth * 0.12,
        2,
        cx,
        botY,
        hw * 1.05
      );
      tongueGrad.addColorStop(0, "#FFBDB2");
      tongueGrad.addColorStop(0.65, "#FA9D8A");
      tongueGrad.addColorStop(1, "#E47563");
      ctx.fillStyle = tongueGrad;
      ctx.beginPath();
      ctx.ellipse(
        cx,
        botY + openDepth * 0.12,
        hw * 0.9,
        Math.max(4, openDepth * 0.66),
        0,
        0,
        Math.PI * 2
      );
      ctx.fill();
    }

    // Subtle upper teeth highlight strip + signature twin cute little fangs!
    const fangVis =
      Math.max(0, Math.min(1, (effOpen - 0.18) / 0.25)) *
      Math.max(0, Math.min(1, (form + 0.35) / 0.65));
    if (fangVis > 0.03) {
      ctx.globalAlpha = fangVis;
      // Soft upper teeth rim
      ctx.fillStyle = "#FFF8F4";
      ctx.fillRect(cx - hw * 0.85, topY - 4, hw * 1.7, 4.5 + effOpen * 1.5);

      // Left & right cute little chibi fangs
      const fangX = hw * 0.56;
      const fangW = 4.2;
      const fangH = 5.2 + smileAmt * 2.0;
      const fangBaseY = midDip - 1.0;

      ctx.fillStyle = "#FFFDFB";
      // Left fang
      ctx.beginPath();
      ctx.moveTo(cx - fangX - fangW, fangBaseY);
      ctx.lineTo(cx - fangX + fangW * 0.7, fangBaseY);
      ctx.lineTo(cx - fangX - 0.6, fangBaseY + fangH);
      ctx.closePath();
      ctx.fill();

      // Right fang
      ctx.beginPath();
      ctx.moveTo(cx + fangX + fangW, fangBaseY);
      ctx.lineTo(cx + fangX - fangW * 0.7, fangBaseY);
      ctx.lineTo(cx + fangX + 0.6, fangBaseY + fangH);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore(); // end interior clip

    // Crisp anime outline: deeper warm brown upper lip + softer lower edge
    buildMouthPath();
    ctx.strokeStyle = "rgba(138, 52, 40, 0.55)";
    ctx.lineWidth = 1.5;
    ctx.stroke();

    // Emphasized upper lip curve
    ctx.strokeStyle = "#6F2B21";
    ctx.lineWidth = 2.4;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(cx - hw, cornerY);
    ctx.bezierCurveTo(
      cx - hw * 0.55,
      midDip - 1.5,
      cx + hw * 0.55,
      midDip - 1.5,
      cx + hw,
      cornerY
    );
    ctx.stroke();

    // Subtle soft lower-lip / chin shadow that lowers smoothly with jaw opening
    ctx.strokeStyle = "rgba(205, 130, 108, 0.28)";
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(cx - hw * 0.36, botY + 3.2);
    ctx.quadraticCurveTo(cx, botY + 5.0, cx + hw * 0.36, botY + 3.2);
    ctx.stroke();

    ctx.restore();
  }

  private drawClippedEye(
    targetCtx: CanvasRenderingContext2D,
    irisImg: HTMLImageElement | undefined,
    maskImg: HTMLImageElement | undefined,
    cropX: number,
    cropY: number,
    cx: number,
    cy: number,
    shiftX: number,
    shiftY: number,
    addStar: boolean,
    scaleMode: "normal" | "shock" | "delight" = "normal"
  ): void {
    if (!irisImg || !maskImg) return;
    const ectx = this.eyeCtx;
    ectx.clearRect(0, 0, this.eyeBuf.width, this.eyeBuf.height);
    ectx.globalCompositeOperation = "source-over";

    const irisScale =
      scaleMode === "shock"
        ? 0.86
        : scaleMode === "delight" || addStar
          ? 1.09
          : 1.0;
    const lx = cx - cropX;
    const ly = cy - cropY;

    ectx.save();
    ectx.translate(lx + shiftX, ly + shiftY);
    ectx.scale(irisScale, irisScale);
    ectx.translate(-lx, -ly);
    ectx.drawImage(
      irisImg,
      cropX,
      cropY,
      this.eyeBuf.width,
      this.eyeBuf.height,
      0,
      0,
      this.eyeBuf.width,
      this.eyeBuf.height
    );

    if (addStar) {
      const starPulse = (0.85 + Math.sin(this.time * 12) * 0.22) * this.faceScale;
      const fs = this.faceScale;
      this.drawFourPointStar(ectx, lx + 8 * fs, ly - 8 * fs, 10.5 * starPulse, "#fffef0");
      this.drawFourPointStar(
        ectx,
        lx - 10 * fs,
        ly + 8 * fs,
        6.5 * starPulse,
        "#ffe082"
      );
      this.drawFourPointStar(
        ectx,
        lx + 11 * fs,
        ly + 9 * fs,
        4.5 * starPulse,
        "#ffffff"
      );
    }
    ectx.restore();

    ectx.globalCompositeOperation = "destination-in";
    ectx.drawImage(
      maskImg,
      cropX,
      cropY,
      this.eyeBuf.width,
      this.eyeBuf.height,
      0,
      0,
      this.eyeBuf.width,
      this.eyeBuf.height
    );
    ectx.globalCompositeOperation = "source-over";

    targetCtx.drawImage(this.eyeBuf, cropX, cropY);
  }

  /**
   * Complete, unbroken, tapered anime eyebrows rendered for ALL expressions (underneath fluttering bangs!).
   * Exact warm chestnut-brown palette (#8E422B) matching the original illustration + live webcam browUp lift.
   */
  private drawDynamicEyebrows(
    ctx: CanvasRenderingContext2D,
    expr: ExpressionId,
    camBrowLift = 0
  ): void {
    const [cTop, cMid, cBot] = this.rig.browColors;

    const drawTaperedBrow = (
      cx: number,
      cy: number,
      angleDeg: number,
      arch: number,
      width: number,
      thickness = 5.4
    ) => {
      const isLeft = cx < 440;
      const fs = this.faceScale;
      const baseX = isLeft ? this.rig.browLeft.x : this.rig.browRight.x;
      const baseY = isLeft ? this.rig.browLeft.y : this.rig.browRight.y;
      const dx = (cx - (isLeft ? 366 : 512)) * fs;
      const dy = (cy - 344) * fs;
      const hw = width * 0.5;
      ctx.save();
      ctx.translate(baseX + dx, baseY + dy + camBrowLift * fs);
      ctx.scale(fs, fs);
      ctx.rotate((angleDeg * Math.PI) / 180);

      // Tapered curved crescent shape (plump warm center, delicate pointed tips like hand-drawn anime brows!)
      ctx.beginPath();
      ctx.moveTo(-hw, 2.5);
      ctx.quadraticCurveTo(0, -arch - thickness * 0.55, hw, 2.5);
      ctx.quadraticCurveTo(0, -arch + thickness * 0.55, -hw, 2.5);
      ctx.closePath();

      const grad = ctx.createLinearGradient(0, -arch - thickness, 0, 4);
      grad.addColorStop(0, cTop);
      grad.addColorStop(0.55, cMid);
      grad.addColorStop(1, cBot);
      ctx.fillStyle = grad;
      ctx.fill();
      ctx.restore();
    };

    switch (expr) {
      case "default":
      case "wink":
        // Natural gentle arched eyebrows matching original character placement (y ≈ 343)
        drawTaperedBrow(366, 344, -3, 7.5, 56, 5.2);
        drawTaperedBrow(512, 344, 3, 7.5, 56, 5.2);
        break;
      case "happy":
        // Joyful softly lifted arched brows
        drawTaperedBrow(366, 339, -5, 9.5, 56, 5.2);
        drawTaperedBrow(512, 339, 5, 9.5, 56, 5.2);
        break;
      case "sleepy":
        // Relaxed low drooping sleepy brows
        drawTaperedBrow(366, 350, -7, 4.5, 54, 4.8);
        drawTaperedBrow(512, 350, 7, 4.5, 54, 4.8);
        break;
      case "angry":
        // Steep fierce cute inward-slanted brows (\ /)
        drawTaperedBrow(370, 352, 16, 4.0, 56, 5.8);
        drawTaperedBrow(508, 352, -16, 4.0, 56, 5.8);
        break;
      case "serious":
        // Determined focused slight inward angle
        drawTaperedBrow(368, 349, 8.5, 4.5, 56, 5.5);
        drawTaperedBrow(510, 349, -8.5, 4.5, 56, 5.5);
        break;
      case "aggrieved":
        // Sad inner-raised puppy brows (/ \)
        drawTaperedBrow(366, 347, -14, 5.5, 54, 5.0);
        drawTaperedBrow(512, 347, 14, 5.5, 54, 5.0);
        break;
      case "shy":
        // Soft slightly worried/bashful inner-raised brows
        drawTaperedBrow(366, 345, -9, 6.5, 54, 4.8);
        drawTaperedBrow(512, 345, 9, 6.5, 54, 4.8);
        break;
      case "surprised":
      case "delighted":
        // High joyful/shocked arched brows
        drawTaperedBrow(366, 334, -5, 11.0, 56, 5.2);
        drawTaperedBrow(512, 334, 5, 11.0, 56, 5.2);
        break;
      case "confused":
        // Asymmetric curious brows (left slightly tilted, right raised!)
        drawTaperedBrow(366, 347, 7, 5.0, 54, 5.2);
        drawTaperedBrow(512, 336, -8, 10.5, 56, 5.2);
        break;
      case "thinking":
        // Slightly knitted pondering brows
        drawTaperedBrow(368, 347, 6, 4.5, 54, 5.2);
        drawTaperedBrow(510, 343, -4, 7.0, 55, 5.2);
        break;
      case "smug":
        // Confident raised smug brows
        drawTaperedBrow(366, 338, -6, 9.0, 56, 5.2);
        drawTaperedBrow(512, 338, 6, 9.0, 56, 5.2);
        break;
    }
  }

  /** Delicate symmetric anime double-eyelid crease above each eye that softens naturally on blink */
  private drawEyelidCrease(
    ctx: CanvasRenderingContext2D,
    cx: number,
    cy: number,
    isLeft: boolean,
    eyeOpen: number
  ): void {
    const vis = Math.max(0, Math.min(1, (eyeOpen - 0.25) / 0.65));
    if (vis <= 0.02) return;
    const dropY = (1 - eyeOpen) * 7.5;
    const dir = isLeft ? 1 : -1;
    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(this.faceScale, this.faceScale);
    ctx.translate(-cx, -cy);
    ctx.globalAlpha = 0.56 * vis;
    ctx.strokeStyle = "#A95238";
    ctx.lineWidth = 2.0;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(cx - 26 * dir, cy - 42 + dropY);
    ctx.quadraticCurveTo(cx + 2 * dir, cy - 53 + dropY, cx + 27 * dir, cy - 39 + dropY);
    ctx.stroke();
    ctx.restore();
  }

  /** Glistening tear pools & animated falling tear droplets for 'aggrieved' (委屈) */
  private drawTearsFX(
    ctx: CanvasRenderingContext2D,
    cx: number,
    cy: number,
    isLeft: boolean
  ): void {
    const shimmer = 0.78 + 0.22 * Math.sin(this.time * 8 + (isLeft ? 0 : 1.4));
    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(this.faceScale, this.faceScale);
    ctx.translate(-cx, -cy);

    // Shimmering translucent water pool hugging the lower rim of the eye
    const poolGrad = ctx.createLinearGradient(cx, cy + 12, cx, cy + 25);
    poolGrad.addColorStop(0, `rgba(215, 244, 255, ${(0.88 * shimmer).toFixed(3)})`);
    poolGrad.addColorStop(1, `rgba(145, 212, 248, ${(0.68 * shimmer).toFixed(3)})`);
    ctx.fillStyle = poolGrad;
    ctx.beginPath();
    ctx.ellipse(cx, cy + 18, 26, 7.5, isLeft ? 0.08 : -0.08, 0, Math.PI * 2);
    ctx.fill();

    // Crisp specular white wet highlights inside tear pool
    ctx.fillStyle = "rgba(255, 255, 255, 0.92)";
    ctx.beginPath();
    ctx.ellipse(cx - 10, cy + 17, 6.5, 2.5, 0, 0, Math.PI * 2);
    ctx.ellipse(cx + 9, cy + 18.5, 4.2, 2.0, 0, 0, Math.PI * 2);
    ctx.fill();

    // Animated glistening tear stream + droplet rolling gently down outer cheek
    const dropCycle = (this.time * 0.55 + (isLeft ? 0 : 0.48)) % 1;
    const dropX = cx + (isLeft ? -20 : 20);
    const dropStartY = cy + 21;
    const dropY = dropStartY + dropCycle * 44;
    const dropAlpha = dropCycle < 0.15 ? dropCycle / 0.15 : 1 - (dropCycle - 0.15) / 0.85;

    // Wet glossy tear trail
    const trailGrad = ctx.createLinearGradient(dropX, dropStartY, dropX, dropStartY + 34);
    trailGrad.addColorStop(0, "rgba(180, 232, 255, 0.65)");
    trailGrad.addColorStop(1, "rgba(180, 232, 255, 0)");
    ctx.strokeStyle = trailGrad;
    ctx.lineWidth = 4.2;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(dropX, dropStartY);
    ctx.quadraticCurveTo(dropX + (isLeft ? -2 : 2), dropStartY + 18, dropX, dropStartY + 34);
    ctx.stroke();

    // Rolling tear droplet
    ctx.globalAlpha = Math.max(0, dropAlpha);
    ctx.fillStyle = "rgba(195, 238, 255, 0.92)";
    ctx.beginPath();
    ctx.moveTo(dropX, dropY - 7);
    ctx.quadraticCurveTo(dropX + 5.5, dropY + 1, dropX, dropY + 6.5);
    ctx.quadraticCurveTo(dropX - 5.5, dropY + 1, dropX, dropY - 7);
    ctx.fill();
    ctx.fillStyle = "#ffffff";
    ctx.beginPath();
    ctx.arc(dropX - 1.5, dropY + 1, 1.8, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }

  private drawEyelid(
    ctx: CanvasRenderingContext2D,
    cx: number,
    cy: number,
    rx: number,
    ry: number,
    openAmount: number,
    isCrescent: boolean,
    isLeft: boolean,
    lashImg?: HTMLImageElement,
    lidImg?: HTMLImageElement
  ): void {
    const open = Math.max(0, Math.min(1, openAmount));
    const closed = 1 - open;
    const fs = this.faceScale;

    // 1. Harmonic-diffused real skin eyelid curtain (100% seamless gradient matching forehead, nose & cheek blush!)
    if (closed > 0.015 && lidImg) {
      const lidTop = cy - ry - 12 * fs;
      const lidBottom = cy - 26 * fs + closed * 56 * fs; // sweeps cleanly from upper sclera down to lower rim

      ctx.save();
      ctx.beginPath();
      ctx.rect(cx - rx - 8 * fs, lidTop, (rx + 8 * fs) * 2, Math.max(0, lidBottom - lidTop));
      // Gentle lower lid rise near full close so eye seals seamlessly with zero white sliver
      if (closed > 0.45) {
        const rise = (closed - 0.45) / 0.55;
        ctx.rect(cx - rx - 8 * fs, cy + 28 * fs - rise * 14 * fs, (rx + 8 * fs) * 2, 24 * fs);
      }
      ctx.clip();
      ctx.drawImage(lidImg, 0, 0);
      ctx.restore();
    }

    // 2. Real movable feathery upper eyelash (eyelash_left.png / eyelash_right.png)
    // Lowers and flattens smoothly WITH the closing eyelid — ZERO double eyelashes!
    if (lashImg) {
      ctx.save();
      const pivotX = cx;
      const pivotY = cy - 10 * fs;

      if (isCrescent) {
        const dy = closed * 13.5 * fs;
        const scaleY = 1.0 - closed * 0.34;
        const scaleX = 1.0 + closed * 0.03;
        ctx.translate(pivotX, pivotY + dy);
        ctx.scale(scaleX, scaleY);
        ctx.translate(-pivotX, -pivotY);
        ctx.drawImage(lashImg, 0, 0);
      } else {
        const dy = closed * 21.5 * fs;
        const scaleY = 1.0 - closed * 0.72;
        const scaleX = 1.0 + closed * 0.02;
        const wingTilt = (isLeft ? -1 : 1) * closed * 0.065;
        ctx.translate(pivotX, pivotY + dy);
        ctx.rotate(wingTilt);
        ctx.scale(scaleX, scaleY);
        ctx.translate(-pivotX, -pivotY);
        ctx.drawImage(lashImg, 0, 0);
      }
      ctx.restore();
    }
  }

  private drawCheekBlush(
    ctx: CanvasRenderingContext2D,
    cx: number,
    cy: number,
    intensity: number,
    withLines: boolean
  ): void {
    const k = Math.max(0, Math.min(1.2, intensity));
    const fs = this.faceScale;
    // True elliptical radial gradient using multiply blend so skin flushes warmly without washing out cheek fur!
    ctx.save();
    ctx.globalCompositeOperation = "multiply";
    ctx.translate(cx, cy);
    ctx.scale(1.65 * fs, 1.0 * fs);
    const grad = ctx.createRadialGradient(0, 0, 2, 0, 0, 24);
    grad.addColorStop(0, `rgba(255, 150, 162, ${(0.58 * k).toFixed(3)})`);
    grad.addColorStop(0.55, `rgba(255, 182, 190, ${(0.28 * k).toFixed(3)})`);
    grad.addColorStop(1, "rgba(255, 255, 255, 0)");
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(0, 0, 24, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    if (withLines) {
      ctx.save();
      ctx.translate(cx, cy);
      ctx.scale(fs, fs);
      ctx.translate(-cx, -cy);
      ctx.strokeStyle = `rgba(232, 96, 114, ${(0.42 * Math.min(1, k)).toFixed(3)})`;
      ctx.lineWidth = 2.0;
      ctx.lineCap = "round";
      for (let i = -1; i <= 1; i++) {
        ctx.beginPath();
        ctx.moveTo(cx + i * 8 - 2.5, cy + 4);
        ctx.lineTo(cx + i * 8 + 2.5, cy - 4);
        ctx.stroke();
      }
      ctx.restore();
    }
  }

  private drawFourPointStar(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    r: number,
    color: string
  ): void {
    ctx.save();
    ctx.translate(x, y);
    ctx.fillStyle = color;
    ctx.beginPath();
    for (let i = 0; i < 8; i++) {
      const ang = (i * Math.PI) / 4;
      const rad = i % 2 === 0 ? r : r * 0.3;
      const px = Math.cos(ang) * rad;
      const py = Math.sin(ang) * rad;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  private getExplodeOffset(layerId: string): [number, number] {
    if (this.explodeAmount <= 0.001) return [0, 0];
    const meta = this.layerList.find((l) => l.id === layerId);
    if (!meta) return [0, 0];
    const e =
      this.explodeAmount * this.explodeAmount * (3 - 2 * this.explodeAmount);
    return [meta.explode[0] * e, meta.explode[1] * e];
  }

  private drawExplodeTag(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    label: string
  ): void {
    if (this.explodeAmount < 0.25) return;
    ctx.save();
    ctx.globalAlpha = Math.min(1, (this.explodeAmount - 0.25) / 0.35);
    ctx.font = 'bold 20px "PingFang SC", "Microsoft YaHei", sans-serif';
    const w = ctx.measureText(label).width + 20;
    ctx.fillStyle = "rgba(38, 22, 16, 0.78)";
    ctx.beginPath();
    ctx.roundRect(x - w / 2, y - 15, w, 30, 15);
    ctx.fill();
    ctx.fillStyle = "#fff6ee";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(label, x, y);
    ctx.restore();
  }

  private render(): void {
    const ctx = this.ctx;
    const cw = this.canvas.width;
    const ch = this.canvas.height;
    ctx.clearRect(0, 0, cw, ch);

    const basePad = this.options.obsFraming ? 0.94 : 0.87;
    const zoom = Math.max(0.5, Math.min(2.5, this.options.cameraZoom ?? 1));
    const padScale = (basePad - this.explodeAmount * 0.17) * zoom;
    const scale = Math.min((cw * padScale) / this.W, (ch * padScale) / this.H);
    const offsetX = (cw - this.W * scale) * 0.5;
    const offsetY =
      (ch - this.H * scale) * (this.options.obsFraming ? 0.52 : 0.48) +
      (this.options.cameraOffsetY ?? 0) * this.dpr;
    this.viewTransform = { scale, offsetX, offsetY };

    this.renderHeadBuffer();

    const ax = this.angleX.v;
    const ay = this.angleY.v;
    const az = this.angleZ.v;
    const bx = this.bodyX.v;
    const breath = this.breathVal;
    const bounceY = this.physBounceY.v * 0.35;
    const squash = this.physSquash.v;
    const sxRoot = 1 + squash * 0.14;
    const syRoot = 1 - squash * 0.12;

    ctx.save();
    ctx.translate(offsetX, offsetY);
    ctx.scale(scale, scale);

    const rig = this.rig;

    // 0. Floor shadow (hidden in transparent OBS mode by default for clean alpha cutout!)
    if (this.options.showFloorShadow !== false) {
      const shadowScale = Math.max(0.75, 1 + bounceY * 0.0025);
      const fs = rig.floorShadow;
      ctx.save();
      ctx.translate(fs.x + bx * 1.1, fs.y);
      ctx.scale(shadowScale, 1);
      const shGrad = ctx.createRadialGradient(0, 0, 12, 0, 0, fs.rx);
      shGrad.addColorStop(0, "rgba(72, 34, 18, 0.24)");
      shGrad.addColorStop(0.6, "rgba(72, 34, 18, 0.09)");
      shGrad.addColorStop(1, "rgba(72, 34, 18, 0)");
      ctx.fillStyle = shGrad;
      ctx.beginPath();
      ctx.ellipse(0, 0, fs.rx, fs.ry, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // ROOT CHARACTER TRANSFORM
    ctx.save();
    ctx.translate(rig.rootPivot.x, rig.rootPivot.y + bounceY);
    ctx.rotate((bx * 0.28 * Math.PI) / 180);
    ctx.scale(sxRoot, syRoot);
    ctx.translate(-rig.rootPivot.x, -rig.rootPivot.y);

    const breathLift = (breath - 0.5) * -4.2;

    // Precompute shared Head Bone transform so back_hair stays locked to crown
    // while 2.5D spherical projection rotates face/hair/ears/antlers smoothly on top of the neck pivot!
    const headShiftX = ax * 0.16;
    const headShiftY = ay * 0.16 + breathLift * 1.15;
    const headRotRad = (az * 0.78 * Math.PI) / 180;
    const headSx = 1 + this.physCheek.v * 0.04;
    const headSy = 1 - this.physCheek.v * 0.035;

    // Shared WebGL2 wind/inertia/brush deformation parameters for this frame
    const hairBaseParams = {
      time: this.time,
      windStrength: this.windStrength,
      windDir: this.windDir,
      inertiaX: this.physHair.v * 16 + this.physBangsX.v * 0.45,
      inertiaY: this.physBangsY.v * 0.35,
      headSphere: rig.headSphere,
      brush: this.brush
    };

    // 1. TAIL (WebGL2 2D curved mesh wagging + soft breeze)
    if (this.layerVisible.tail && this.layers.tail) {
      const [ex, ey] = this.getExplodeOffset("tail");
      const tp = rig.tailPivot;
      ctx.save();
      ctx.translate(tp.x + ex - bx * 0.7, tp.y + ey + breathLift * 0.5);
      ctx.rotate(this.physTail.v * 0.22);
      ctx.translate(-tp.x, -tp.y);
      if (
        this.hairMesh.supported &&
        this.hairMesh.renderLayer("tail", {
          ...hairBaseParams,
          inertiaX: 0,
          inertiaY: 0,
          tailAngle: this.physTail.v
        })
      ) {
        ctx.drawImage(this.hairMesh.canvas, 0, 0);
      } else {
        this.drawWaveMesh(
          ctx,
          this.layers.tail,
          730,
          715,
          1005,
          this.physTail.v * 26,
          this.time * 4.2,
          16
        );
      }
      ctx.restore();
      this.drawExplodeTag(ctx, tp.x + 100 + ex, tp.y + 100 + ey, this.getLayerLabel("tail", "尾巴"));
    }

    // 2. BACK HAIR (Locked to Head Bone crown with true behind-head 3D depth parallax!)
    if (this.layerVisible.back_hair && this.layers.back_hair) {
      const [ex, ey] = this.getExplodeOffset("back_hair");
      const np = rig.neckPivot;
      ctx.save();
      ctx.translate(
        np.x + ex + headShiftX - ax * 0.28,
        np.y + ey + headShiftY - ay * 0.22
      );
      ctx.rotate(headRotRad + (this.physHair.v * 1.8 * Math.PI) / 180);
      ctx.scale(headSx, headSy);
      ctx.translate(-np.x, -np.y);
      if (
        this.hairMesh.supported &&
        this.hairMesh.renderLayer("back_hair", hairBaseParams)
      ) {
        ctx.drawImage(this.hairMesh.canvas, 0, 0);
      } else {
        this.drawWaveMesh(
          ctx,
          this.layers.back_hair,
          340,
          145,
          822,
          this.physHair.v * 18,
          this.time * 2.2,
          18
        );
      }
      ctx.restore();
      this.drawExplodeTag(ctx, np.x - 162 + ex, np.y + 124 + ey, this.getLayerLabel("back_hair", "大波浪后发"));
    }

    // 3. BODY BASE
    if (this.layerVisible.body_base && this.layers.body_base) {
      const [ex, ey] = this.getExplodeOffset("body_base");
      const bp = rig.bodyPivot;
      ctx.save();
      ctx.translate(bp.x + ex, bp.y + ey);
      ctx.scale(1 + (breath - 0.5) * 0.014, 1 + (breath - 0.5) * 0.016);
      ctx.translate(-bp.x, -bp.y);
      ctx.drawImage(this.layers.body_base, 0, 0);
      ctx.restore();
      this.drawExplodeTag(ctx, bp.x + ex, bp.y + 130 + ey, this.getLayerLabel("body_base", "身体与服饰"));
    }

    // 4. BAG
    if (this.layerVisible.bag && this.layers.bag) {
      const [ex, ey] = this.getExplodeOffset("bag");
      const bg = rig.bagPivot;
      ctx.save();
      ctx.translate(bg.x + ex, bg.y + ey + breathLift * 0.8);
      ctx.rotate(this.physBag.v * 0.22);
      ctx.translate(-bg.x, -bg.y);
      ctx.drawImage(this.layers.bag, 0, 0);
      ctx.restore();
      this.drawExplodeTag(ctx, bg.x - 53 + ex, bg.y + 95 + ey, this.getLayerLabel("bag", "斜挎小包"));
    }

    // 5. ARMS
    if (this.layerVisible.arm_left && this.layers.arm_left) {
      const [ex, ey] = this.getExplodeOffset("arm_left");
      const al = rig.armLeftPivot;
      ctx.save();
      ctx.translate(al.x + ex, al.y + ey + breathLift);
      ctx.rotate(this.physArmL.v);
      ctx.translate(-al.x, -al.y);
      ctx.drawImage(this.layers.arm_left, 0, 0);
      ctx.restore();
      this.drawExplodeTag(ctx, al.x - 50 + ex, al.y + 127 + ey, this.getLayerLabel("arm_left", "左臂"));
    }
    if (this.layerVisible.arm_right && this.layers.arm_right) {
      const [ex, ey] = this.getExplodeOffset("arm_right");
      const ar = rig.armRightPivot;
      ctx.save();
      ctx.translate(ar.x + ex, ar.y + ey + breathLift);
      ctx.rotate(this.physArmR.v);
      ctx.translate(-ar.x, -ar.y);
      ctx.drawImage(this.layers.arm_right, 0, 0);
      ctx.restore();
      this.drawExplodeTag(ctx, ar.x + 50 + ex, ar.y + 127 + ey, this.getLayerLabel("arm_right", "右臂"));
    }

    // HEAD BONE HIERARCHY (exact shared transform with back_hair crown!)
    ctx.save();
    ctx.translate(rig.neckPivot.x + headShiftX, rig.neckPivot.y + headShiftY);
    ctx.rotate(headRotRad);
    ctx.scale(headSx, headSy);
    ctx.translate(-rig.neckPivot.x, -rig.neckPivot.y);

    // 6. EARS (True 3D behind-head parallax + near/far perspective foreshortening!)
    if (this.layerVisible.ear_left && this.layers.ear_left) {
      const [ex, ey] = this.getExplodeOffset("ear_left");
      const el = rig.earLeftPivot;
      const earSxL = Math.max(0.76, Math.min(1.16, 1 + ax * 0.0045));
      ctx.save();
      ctx.translate(el.x + ex - ax * 0.68, el.y + ey - ay * 0.52);
      ctx.rotate(this.physEarL.v);
      ctx.scale(earSxL, 1 + ax * 0.0012);
      ctx.translate(-el.x, -el.y);
      ctx.drawImage(this.layers.ear_left, 0, 0);
      ctx.restore();
      this.drawExplodeTag(ctx, el.x - 61 + ex, el.y - 62 + ey, this.getLayerLabel("ear_left", "左耳"));
    }
    if (this.layerVisible.ear_right && this.layers.ear_right) {
      const [ex, ey] = this.getExplodeOffset("ear_right");
      const er = rig.earRightPivot;
      const earSxR = Math.max(0.76, Math.min(1.16, 1 - ax * 0.0045));
      ctx.save();
      ctx.translate(er.x + ex - ax * 0.68, er.y + ey - ay * 0.52);
      ctx.rotate(this.physEarR.v);
      ctx.scale(earSxR, 1 - ax * 0.0012);
      ctx.translate(-er.x, -er.y);
      ctx.drawImage(this.layers.ear_right, 0, 0);
      ctx.restore();
      this.drawExplodeTag(ctx, er.x + 62 + ex, er.y - 62 + ey, this.getLayerLabel("ear_right", "右耳"));
    }

    // 7. ANTLERS (True 3D upper-back crown parallax + subtle perspective foreshortening)
    if (this.layerVisible.antler_left && this.layers.antler_left) {
      const [ex, ey] = this.getExplodeOffset("antler_left");
      const anL = rig.antlerLeftPivot;
      const antSxL = Math.max(0.80, Math.min(1.14, 1 + ax * 0.0036));
      ctx.save();
      ctx.translate(anL.x + ex - ax * 0.56, anL.y + ey - ay * 0.64);
      ctx.rotate((-az * 0.08 * Math.PI) / 180);
      ctx.scale(antSxL, 1);
      ctx.translate(-anL.x, -anL.y);
      ctx.drawImage(this.layers.antler_left, 0, 0);
      ctx.restore();
      this.drawExplodeTag(ctx, anL.x - 45 + ex, anL.y - 106 + ey, this.getLayerLabel("antler_left", "左鹿角"));
    }
    if (this.layerVisible.antler_right && this.layers.antler_right) {
      const [ex, ey] = this.getExplodeOffset("antler_right");
      const anR = rig.antlerRightPivot;
      const antSxR = Math.max(0.80, Math.min(1.14, 1 - ax * 0.0036));
      ctx.save();
      ctx.translate(anR.x + ex - ax * 0.56, anR.y + ey - ay * 0.64);
      ctx.rotate((-az * 0.08 * Math.PI) / 180);
      ctx.scale(antSxR, 1);
      ctx.translate(-anR.x, -anR.y);
      ctx.drawImage(this.layers.antler_right, 0, 0);
      ctx.restore();
      this.drawExplodeTag(ctx, anR.x + 46 + ex, anR.y - 106 + ey, this.getLayerLabel("antler_right", "右鹿角"));
    }

    // 8. HEAD + DYNAMIC FACE (True WebGL2 20x20 2.5D Spherical Perspective Head Turn!)
    const frontHairParams = {
      time: this.time,
      windStrength: this.windStrength,
      windDir: this.windDir,
      inertiaX: this.physBangsX.v * 0.9,
      inertiaY: this.physBangsY.v * 0.6,
      headYaw: ax,
      headPitch: ay,
      headSphere: rig.headSphere,
      brush: this.brush
    };

    if (this.layerVisible.head !== false && (this.layers.head_sclera || this.layers.head)) {
      const [ex, ey] = this.getExplodeOffset("head");
      ctx.save();
      ctx.translate(ex, ey);
      if (this.hairMesh.supported) {
        this.hairMesh.updateTexture("head_face", this.headBuf);
        if (this.hairMesh.renderLayer("head_face", frontHairParams)) {
          ctx.drawImage(this.hairMesh.canvas, 0, 0);
        } else {
          ctx.drawImage(this.headBuf, 0, 0);
        }
      } else {
        ctx.translate(rig.headSphere.cx + ax * 0.22, rig.headSphere.cy - 21 + ay * 0.2);
        const turnScaleX = 1 - Math.abs(ax) * 0.002;
        ctx.transform(turnScaleX, ax * 0.001, -ay * 0.0006, 1, 0, 0);
        ctx.translate(-rig.headSphere.cx, -(rig.headSphere.cy - 21));
        ctx.drawImage(this.headBuf, 0, 0);
      }
      ctx.restore();
      this.drawExplodeTag(ctx, rig.headSphere.cx + ex, rig.headSphere.cy - 56 + ey, this.getLayerLabel("head", "头部与表情"));
    }

    // 8.5 INDEPENDENT FLOWING FRONT HAIR LAYERS (Shared 2.5D Spherical Projection + WebGL2 GPU Breeze!)
    const drawFrontHair = (
      id: "hair_side_left" | "hair_side_right" | "hair_bangs",
      tagX: number,
      tagY: number,
      label: string
    ) => {
      const img = this.layers[id];
      if (!this.layerVisible[id] || !img) return;
      const [ex, ey] = this.getExplodeOffset(id);
      ctx.save();
      ctx.translate(ex, ey);
      if (
        this.hairMesh.supported &&
        this.hairMesh.renderLayer(id, frontHairParams)
      ) {
        ctx.drawImage(this.hairMesh.canvas, 0, 0);
      } else {
        ctx.drawImage(img, 0, 0);
      }
      ctx.restore();
      this.drawExplodeTag(ctx, tagX + ex, tagY + ey, label);
    };

    drawFrontHair("hair_side_left", rig.headSphere.cx - 141, rig.headSphere.cy - 11, this.getLayerLabel("hair_side_left", "左鬓发"));
    drawFrontHair("hair_side_right", rig.headSphere.cx + 139, rig.headSphere.cy - 11, this.getLayerLabel("hair_side_right", "右鬓发"));
    drawFrontHair("hair_bangs", rig.headSphere.cx, rig.headSphere.cy - 126, this.getLayerLabel("hair_bangs", "前额刘海"));

    // 9. HAIR ACCESSORIES (Spherical temple lock + near/far perspective foreshortening + secondary jiggle!)
    if (this.layerVisible.acc_left && this.layers.acc_left) {
      const [ex, ey] = this.getExplodeOffset("acc_left");
      const acL = rig.accLeftPivot;
      const pL = WebGLHairMesh.projectHeadSphere(acL.x, acL.y, ax, ay, 0.06, rig.headSphere);
      const accSxL = Math.max(0.72, Math.min(1.18, 1 + ax * 0.0055));
      ctx.save();
      ctx.translate(pL.x + ex, pL.y + ey);
      ctx.rotate(this.physAccL.v);
      ctx.scale(accSxL * pL.persp, pL.persp);
      ctx.translate(-acL.x, -acL.y);
      ctx.drawImage(this.layers.acc_left, 0, 0);
      ctx.restore();
      this.drawExplodeTag(ctx, acL.x - 25 + ex, acL.y + 55 + ey, this.getLayerLabel("acc_left", "左侧发饰"));
    }
    if (this.layerVisible.acc_right && this.layers.acc_right) {
      const [ex, ey] = this.getExplodeOffset("acc_right");
      const acR = rig.accRightPivot;
      const pR = WebGLHairMesh.projectHeadSphere(acR.x, acR.y, ax, ay, 0.06, rig.headSphere);
      const accSxR = Math.max(0.72, Math.min(1.18, 1 - ax * 0.0055));
      ctx.save();
      ctx.translate(pR.x + ex, pR.y + ey);
      ctx.rotate(this.physAccR.v);
      ctx.scale(accSxR * pR.persp, pR.persp);
      ctx.translate(-acR.x, -acR.y);
      ctx.drawImage(this.layers.acc_right, 0, 0);
      ctx.restore();
      this.drawExplodeTag(ctx, acR.x + 20 + ex, acR.y + 50 + ey, this.getLayerLabel("acc_right", "右侧发饰"));
    }

    // 9.5 ANIME COMIC EMOTION VFX BADGES (floating naturally in Head Bone space!)
    if (this.explodeAmount < 0.2) {
      this.drawEmotionBadgeFX(ctx, this.getActiveExpression());
    }

    ctx.restore(); // HEAD BONE
    ctx.restore(); // ROOT CHARACTER

    // 10. PARTICLES
    this.renderParticles(ctx);

    ctx.restore(); // VIEWPORT
  }

  /** Floating animated anime comic emotion icons matching the 12-expression sheet */
  private drawEmotionBadgeFX(
    ctx: CanvasRenderingContext2D,
    expr: ExpressionId
  ): void {
    const t = this.time;
    const bob = Math.sin(t * 3.4) * 5;
    const hs = this.rig.headSphere;
    const badgeScale = Math.max(0.56, this.faceScale);

    ctx.save();
    ctx.translate(hs.cx, hs.cy);
    ctx.scale(badgeScale, badgeScale);
    ctx.translate(-436, -376);
    switch (expr) {
      case "happy": {
        // Three golden comic exclamation flashes bursting at upper-right
        ctx.translate(650, 145 + bob * 0.6);
        const pulse = 0.92 + Math.sin(t * 7) * 0.1;
        ctx.scale(pulse, pulse);
        const rays = [
          { ang: -0.58, len: 52, w: 12 },
          { ang: -0.25, len: 62, w: 13 },
          { ang: 0.08, len: 48, w: 11 }
        ];
        for (const r of rays) {
          ctx.save();
          ctx.rotate(r.ang);
          ctx.fillStyle = "#FFD54F";
          ctx.strokeStyle = "#D96B16";
          ctx.lineWidth = 3.5;
          ctx.beginPath();
          ctx.moveTo(-r.w * 0.35, 0);
          ctx.lineTo(-r.w * 0.65, -r.len);
          ctx.lineTo(r.w * 0.65, -r.len);
          ctx.lineTo(r.w * 0.35, 0);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
          ctx.restore();
        }
        break;
      }

      case "surprised": {
        // Spiky yellow comic shock burst at upper-right
        ctx.translate(665, 175 + bob * 0.5);
        const pop = 0.94 + Math.sin(t * 10) * 0.08;
        ctx.scale(pop, pop);
        ctx.fillStyle = "#FFDF4D";
        ctx.strokeStyle = "#D96614";
        ctx.lineWidth = 4;
        ctx.lineJoin = "round";
        ctx.beginPath();
        const pts = [
          [0, -48], [14, -18], [46, -34], [24, -2],
          [52, 18], [18, 22], [22, 46], [-4, 24],
          [-34, 34], [-18, 4], [-42, -16], [-12, -16]
        ];
        pts.forEach(([x, y], i) => (i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y)));
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        break;
      }

      case "confused": {
        // Bobbing crimson anime question mark '?' with crisp white outline
        ctx.translate(668, 165 + bob);
        ctx.rotate(Math.sin(t * 2.8) * 0.1);
        ctx.font = '900 108px "Segoe UI", "PingFang SC", sans-serif';
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.lineWidth = 12;
        ctx.strokeStyle = "#FFFDF9";
        ctx.strokeText("?", 0, 0);
        ctx.fillStyle = "#A32222";
        ctx.fillText("?", 0, 0);
        break;
      }

      case "thinking": {
        // Floating white speech/thought bubble with animated pulsing '...' dots
        ctx.translate(675, 148 + bob);
        ctx.fillStyle = "#FFFFFF";
        ctx.strokeStyle = "#2E2420";
        ctx.lineWidth = 4.5;
        ctx.beginPath();
        ctx.ellipse(0, 0, 56, 38, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        // Little thought bubble tail dots
        ctx.beginPath();
        ctx.arc(-44, 38, 8.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(-58, 52, 5, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        // Sequential pulsing dots inside bubble
        for (let i = 0; i < 3; i++) {
          const active = 0.35 + 0.65 * Math.max(0, Math.sin(t * 4.5 - i * 1.1));
          ctx.fillStyle = `rgba(46, 36, 32, ${active.toFixed(2)})`;
          ctx.beginPath();
          ctx.arc((i - 1) * 24, 0, 6.2, 0, Math.PI * 2);
          ctx.fill();
        }
        break;
      }

      case "smug": {
        // 1. Twinkling golden 4-point sparkle at top-right
        const sp = 0.85 + Math.sin(t * 6) * 0.2;
        ctx.save();
        ctx.translate(672, 195 + bob * 0.6);
        ctx.scale(sp, sp);
        ctx.strokeStyle = "#E08E1B";
        ctx.lineWidth = 4;
        this.drawFourPointStar(ctx, 0, 0, 34, "#FFE45E");
        ctx.restore();

        // 2. Proud white cartoon steam puff drifting gently from cheek
        const puffT = (t * 0.55) % 1;
        const puffAlpha = puffT < 0.2 ? puffT / 0.2 : 1 - (puffT - 0.2) / 0.8;
        ctx.save();
        ctx.globalAlpha = Math.max(0, puffAlpha * 0.92);
        ctx.translate(585 + puffT * 52, 468 + puffT * 10);
        const pScale = 0.55 + puffT * 0.65;
        ctx.scale(pScale, pScale);
        ctx.fillStyle = "#FFFFFF";
        ctx.strokeStyle = "rgba(160, 175, 195, 0.7)";
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(0, 0, 14, 0, Math.PI * 2);
        ctx.arc(16, -8, 17, 0, Math.PI * 2);
        ctx.arc(32, 0, 18, 0, Math.PI * 2);
        ctx.arc(16, 10, 15, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.restore();
        break;
      }

      case "sleepy": {
        // Three drifting blue comic Zzz letters floating lazily up-right
        const letters = [
          { ch: "Z", delay: 0.0, size: 50 },
          { ch: "z", delay: 0.33, size: 38 },
          { ch: "z", delay: 0.66, size: 28 }
        ];
        for (const item of letters) {
          const p = (t * 0.42 + item.delay) % 1;
          const a = p < 0.2 ? p / 0.2 : 1 - (p - 0.2) / 0.8;
          ctx.save();
          ctx.globalAlpha = Math.max(0, a);
          const x = 605 + p * 75 + Math.sin(p * 6) * 8;
          const y = 240 - p * 125;
          ctx.translate(x, y);
          ctx.rotate(-0.15 + p * 0.2);
          ctx.font = `900 ${item.size}px "Segoe UI", sans-serif`;
          ctx.textAlign = "center";
          ctx.textBaseline = "middle";
          ctx.lineWidth = 7;
          ctx.strokeStyle = "#FFFFFF";
          ctx.strokeText(item.ch, 0, 0);
          ctx.fillStyle = "#3B82F6";
          ctx.fillText(item.ch, 0, 0);
          ctx.restore();
        }
        break;
      }

      case "angry": {
        // Throbbing crimson anime anger vein mark (💢) with crisp white outline
        ctx.translate(646, 210);
        const throb = 0.92 + Math.abs(Math.sin(t * 7.5)) * 0.2;
        ctx.scale(throb, throb);
        const drawVeinCross = (color: string, width: number) => {
          ctx.strokeStyle = color;
          ctx.lineWidth = width;
          ctx.lineCap = "round";
          ctx.lineJoin = "round";
          for (let q = 0; q < 4; q++) {
            ctx.save();
            ctx.rotate((q * Math.PI) / 2);
            ctx.beginPath();
            ctx.moveTo(8, -28);
            ctx.quadraticCurveTo(10, -10, 28, -8);
            ctx.stroke();
            ctx.restore();
          }
        };
        drawVeinCross("#FFFFFF", 16);
        drawVeinCross("#DC2626", 8.5);
        break;
      }

      case "delighted": {
        // Bursting golden joy sparkles & comic lines at upper-right
        ctx.translate(658, 165 + bob * 0.6);
        const s1 = 0.85 + Math.sin(t * 8) * 0.22;
        const s2 = 0.85 + Math.cos(t * 8) * 0.22;
        this.drawFourPointStar(ctx, 0, 0, 26 * s1, "#FFD54F");
        this.drawFourPointStar(ctx, 36, -26, 16 * s2, "#FFF176");
        this.drawFourPointStar(ctx, -28, -32, 13 * s2, "#FFAB40");
        break;
      }

      default:
        break;
    }
    ctx.restore();
  }

  private renderParticles(ctx: CanvasRenderingContext2D): void {
    for (const p of this.particles) {
      const t = p.life / p.maxLife;
      const alpha = t < 0.2 ? t / 0.2 : 1 - (t - 0.2) / 0.8;
      const sc = t < 0.25 ? 0.5 + (t / 0.25) * 0.6 : 1.1 - t * 0.3;

      ctx.save();
      ctx.globalAlpha = Math.max(0, alpha);
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot);
      ctx.scale(sc, sc);
      ctx.fillStyle = p.color;

      if (p.type === "heart") {
        const s = p.size * 0.55;
        ctx.beginPath();
        ctx.moveTo(0, s * 0.4);
        ctx.bezierCurveTo(-s, -s * 0.4, -s * 1.2, s * 0.8, 0, s * 1.45);
        ctx.bezierCurveTo(s * 1.2, s * 0.8, s, -s * 0.4, 0, s * 0.4);
        ctx.fill();
      } else if (p.type === "note") {
        ctx.font = `bold ${Math.round(p.size * 1.45)}px "Segoe UI Symbol", sans-serif`;
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(Math.random() > 0.5 ? "♪" : "♫", 0, 0);
      } else {
        this.drawFourPointStar(
          ctx,
          0,
          0,
          p.size * (p.type === "star" ? 0.72 : 0.62),
          p.color
        );
      }
      ctx.restore();
    }
  }

  private loop(now: number): void {
    if (this.disposed) return;
    const rawDt = (now - this.lastTime) / 1000;
    this.lastTime = now;
    const dt = Math.min(0.05, Math.max(0.001, rawDt));

    const trackingSource = this.updatePhysics(dt);
    this.render();

    this.fpsFrames++;
    if (now - this.fpsLast >= 450) {
      this.fps = Math.round((this.fpsFrames * 1000) / (now - this.fpsLast));
      this.fpsFrames = 0;
      this.fpsLast = now;
    }

    // Push telemetry at ~20Hz to keep React UI snappy with zero overhead
    this.telemetryAccum += dt;
    if (this.telemetryAccum >= 0.05) {
      this.telemetryAccum = 0;
      this.options.onTelemetry?.({
        angleX: this.angleX.v,
        angleY: this.angleY.v,
        angleZ: this.angleZ.v,
        breath: this.breathVal,
        eyeOpenL: this.eyeOpenL,
        eyeOpenR: this.eyeOpenR,
        mouthOpen: this.mouthOpen,
        tail: this.physTail.v,
        expr: this.getActiveExpression(),
        fps: this.fps,
        trackingSource
      });
    }

    this.rafId = requestAnimationFrame((t) => this.loop(t));
  }
}
