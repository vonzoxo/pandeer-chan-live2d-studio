import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  findCharacterById,
  loadCharacterRegistry,
  type CharacterRegistryState
} from "./characters/registry";
import {
  pickCharacterDialogue,
  resolveCharacterForLocale
} from "./characters/types";
import { CharacterSwitcher } from "./components/CharacterSwitcher";
import { ControlPanel } from "./components/ControlPanel";
import { LanguageSwitcher } from "./components/LanguageSwitcher";
import { Live2DStage } from "./components/Live2DStage";
import { ObsOverlayView, type ObsSyncPayload } from "./components/ObsOverlayView";
import { Live2DEngine } from "./engine/Live2DEngine";
import { SoundFX } from "./engine/SoundFX";
import type { WindDirection } from "./engine/WebGLHairMesh";
import { useFaceTracking } from "./hooks/useFaceTracking";
import {
  LOCALE_STORAGE_KEY,
  UI_MESSAGES,
  loadInitialLocale
} from "./i18n/messages";
import type { Locale } from "./i18n/types";
import type {
  ActionId,
  ExpressionId,
  HitZoneId,
  HitZoneInfo,
  Live2DTelemetry,
  ThemeId
} from "./types/live2d";

const DEFAULT_TELEMETRY: Live2DTelemetry = {
  angleX: 0,
  angleY: 0,
  angleZ: 0,
  breath: 0.5,
  eyeOpenL: 1,
  eyeOpenR: 1,
  mouthOpen: 0.85,
  tail: 0,
  expr: "default",
  fps: 60,
  trackingSource: "idle"
};

declare global {
  interface Window {
    __OBS_MODE__?: boolean;
  }
}

const OBS_SYNC_ENDPOINT = "http://127.0.0.1:5174/api/obs/sync";

function isLocalHostname(): boolean {
  if (typeof window === "undefined") return true;
  const h = window.location.hostname;
  return h === "localhost" || h === "127.0.0.1" || h === "::1" || h === "[::1]";
}

function isObsDisplayMode(): boolean {
  if (typeof window === "undefined") return false;
  if (window.__OBS_MODE__ === true) return true;
  const params = new URLSearchParams(window.location.search);
  return params.get("obs") === "1" || params.get("mode") === "obs";
}

export const App: React.FC = () => {
  if (isObsDisplayMode()) {
    return <ObsOverlayView />;
  }
  return <StudioLoader />;
};

const StudioLoader: React.FC = () => {
  const [registry, setRegistry] = useState<CharacterRegistryState | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    loadCharacterRegistry()
      .then((reg) => {
        if (!cancelled) setRegistry(reg);
      })
      .catch((err) => {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : String(err));
        }
      });
    return () => {
      cancelled = true;
    };
  }, []);

  if (error) {
    return (
      <div className="loading-overlay">
        <p style={{ color: "#b91c1c" }}>角色包加载失败：{error}</p>
      </div>
    );
  }

  if (!registry) {
    return (
      <div className="loading-overlay">
        <div className="spinner" />
        <p>正在加载角色包...</p>
      </div>
    );
  }

  return <StudioApp registry={registry} />;
};

const StudioApp: React.FC<{ registry: CharacterRegistryState }> = ({ registry }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const engineRef = useRef<Live2DEngine | null>(null);
  const sfx = useMemo(() => new SoundFX(), []);
  const speechTimerRef = useRef<number | null>(null);
  const lastRubSpeechRef = useRef<number>(0);
  const actionSeqRef = useRef<number>(0);
  const obsChannelRef = useRef<BroadcastChannel | null>(null);
  const obsSyncFailUntilRef = useRef<number>(0);

  const [locale, setLocale] = useState<Locale>(() => loadInitialLocale());
  const messages = UI_MESSAGES[locale];

  const face = useFaceTracking(locale);

  const [activeCharacterId, setActiveCharacterId] = useState<string>(() => {
    const params = new URLSearchParams(window.location.search);
    const fromUrl = params.get("character");
    const found = findCharacterById(
      registry.characters,
      fromUrl,
      registry.defaultId
    );
    return found?.id ?? registry.defaultId;
  });

  const baseCharacter = useMemo(
    () =>
      findCharacterById(
        registry.characters,
        activeCharacterId,
        registry.defaultId
      ) ?? registry.characters[0],
    [registry, activeCharacterId]
  );

  const activeCharacter = useMemo(
    () => resolveCharacterForLocale(baseCharacter, locale),
    [baseCharacter, locale]
  );

  const localizedRegistry = useMemo(
    () => registry.characters.map((c) => resolveCharacterForLocale(c, locale)),
    [registry.characters, locale]
  );

  const activeCharRef = useRef(activeCharacter);
  activeCharRef.current = activeCharacter;

  useEffect(() => {
    const htmlLangMap: Record<Locale, string> = {
      zh: "zh-CN",
      en: "en",
      ja: "ja",
      ko: "ko"
    };
    document.documentElement.lang = htmlLangMap[locale];
    try {
      window.localStorage.setItem(LOCALE_STORAGE_KEY, locale);
    } catch {
      // ignore storage errors
    }
    engineRef.current?.updateLocalizedLabels(
      activeCharacter.layers,
      activeCharacter.hitZones
    );
  }, [locale, activeCharacter.layers, activeCharacter.hitZones]);

  const [soundEnabled, setSoundEnabled] = useState(true);
  const [trackingEnabled, setTrackingEnabled] = useState(true);
  const [panelCollapsed, setPanelCollapsed] = useState(false);
  const isLocalEnv = useMemo(() => isLocalHostname(), []);
  const [obsOnline, setObsOnline] = useState(false);
  const [obsBusy, setObsBusy] = useState<"starting" | "stopping" | null>(null);
  const [obsError, setObsError] = useState<string | null>(null);
  const obsOnlineRef = useRef(false);
  obsOnlineRef.current = obsOnline;
  const [theme, setTheme] = useState<ThemeId>(activeCharacter.defaultTheme);
  const [currentExpr, setCurrentExpr] = useState<ExpressionId>("default");
  const [explodePercent, setExplodePercent] = useState(0);
  const [windStrength, setWindStrength] = useState(
    activeCharacter.defaultWind.strength
  );
  const [windDir, setWindDir] = useState<WindDirection>(
    activeCharacter.defaultWind.dir
  );
  const [layerVisible, setLayerVisible] = useState<Record<string, boolean>>(() => {
    const init: Record<string, boolean> = {};
    activeCharacter.layers.forEach((l) => {
      init[l.id] = l.visible;
    });
    return init;
  });

  const [loadingProgress, setLoadingProgress] = useState({
    loaded: 0,
    total: activeCharacter.layerFiles.length,
    ready: false,
    error: null as string | null
  });
  const [speech, setSpeech] = useState({
    visible: false,
    tag: "互动反馈",
    text: ""
  });
  const [hoverZone, setHoverZone] = useState<HitZoneInfo | null>(null);
  const [telemetry, setTelemetry] = useState<Live2DTelemetry>(DEFAULT_TELEMETRY);

  const showSpeech = useCallback((tag: string, text: string, duration = 3600) => {
    setSpeech({ visible: true, tag, text });
    if (speechTimerRef.current !== null) {
      window.clearTimeout(speechTimerRef.current);
    }
    speechTimerRef.current = window.setTimeout(() => {
      setSpeech((prev) => ({ ...prev, visible: false }));
    }, duration);
  }, []);

  const refreshObsStatus = useCallback(async () => {
    if (!isLocalEnv) {
      setObsOnline(false);
      setObsError(null);
      return false;
    }
    try {
      const res = await fetch("/api/obs-control/status", { cache: "no-store" });
      if (res.ok) {
        const data = (await res.json()) as { online?: boolean };
        setObsOnline(Boolean(data.online));
        setObsError(null);
        return Boolean(data.online);
      }
    } catch {
      // fall back to direct probe below
    }
    try {
      const res = await fetch("http://127.0.0.1:5174/api/obs/state", {
        cache: "no-store"
      });
      setObsOnline(res.ok);
      return res.ok;
    } catch {
      setObsOnline(false);
      return false;
    }
  }, [isLocalEnv]);

  useEffect(() => {
    void refreshObsStatus();
  }, [refreshObsStatus]);

  // Broadcast live control state & webcam mocap frames to the OBS transparent display service (port 5174)
  const pushObsSync = useCallback((payload: ObsSyncPayload) => {
    try {
      obsChannelRef.current?.postMessage(payload);
    } catch {
      // ignore
    }
    if (!obsOnlineRef.current) return;
    const now = performance.now();
    if (now < obsSyncFailUntilRef.current) return;
    fetch(OBS_SYNC_ENDPOINT, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
      keepalive: true
    }).catch(() => {
      // Back off quietly for 4s if OBS server isn't started yet (0 console spam!)
      obsSyncFailUntilRef.current = performance.now() + 4000;
    });
  }, []);

  useEffect(() => {
    if (typeof BroadcastChannel !== "undefined") {
      try {
        obsChannelRef.current = new BroadcastChannel("pandeer-obs-sync");
      } catch {
        obsChannelRef.current = null;
      }
    }
    return () => {
      obsChannelRef.current?.close();
      obsChannelRef.current = null;
    };
  }, []);

  // Sync character, expression, wind, explode, and layer toggles immediately to OBS
  useEffect(() => {
    if (!obsOnline) return;
    pushObsSync({
      characterId: activeCharacter.id,
      expression: currentExpr,
      windStrength,
      windDir,
      explodePercent,
      layerVisible
    });
  }, [
    obsOnline,
    activeCharacter.id,
    currentExpr,
    windStrength,
    windDir,
    explodePercent,
    layerVisible,
    pushObsSync
  ]);

  // Stream live webcam face tracking frames (~33Hz) to OBS when camera is active
  useEffect(() => {
    if (face.status !== "active") {
      pushObsSync({ face: { ...face.faceInputRef.current, active: false, hasFace: false } });
      return;
    }
    const timer = window.setInterval(() => {
      pushObsSync({ face: { ...face.faceInputRef.current } });
    }, 30);
    return () => window.clearInterval(timer);
  }, [face.status, face.faceInputRef, pushObsSync]);

  // Sync body theme class
  useEffect(() => {
    document.body.className = theme;
  }, [theme]);

  // Mount / remount Live2DEngine cleanly ONLY when baseCharacter changes (language switches update labels in-place!)
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const initChar = activeCharRef.current;

    setLoadingProgress({
      loaded: 0,
      total: initChar.layerFiles.length,
      ready: false,
      error: null
    });
    setCurrentExpr("default");
    setExplodePercent(0);
    setWindStrength(initChar.defaultWind.strength);
    setWindDir(initChar.defaultWind.dir);
    setTheme(initChar.defaultTheme);
    setLayerVisible(() => {
      const next: Record<string, boolean> = {};
      initChar.layers.forEach((l) => {
        next[l.id] = l.visible;
      });
      return next;
    });

    const engine = new Live2DEngine(canvas, {
      character: initChar,
      faceInputRef: face.faceInputRef,
      onProgress(loaded, total) {
        setLoadingProgress((prev) => ({ ...prev, loaded, total }));
      },
      onReady() {
        setLoadingProgress((prev) => ({ ...prev, ready: true }));
        window.setTimeout(() => {
          const w = pickCharacterDialogue(activeCharRef.current, "welcome");
          showSpeech(w.tag, w.text, 5200);
        }, 420);
      },
      onHoverZone(hit) {
        setHoverZone(hit);
      },
      onHit(zone: HitZoneId) {
        if (zone === "headpat_rub") {
          sfx.playPatTick();
          const now = performance.now();
          if (now - lastRubSpeechRef.current > 1500) {
            lastRubSpeechRef.current = now;
            const d = pickCharacterDialogue(activeCharRef.current, "headpat_rub");
            showSpeech(d.tag, d.text, 2800);
          }
          return;
        }
        if (zone === "acc_left") sfx.playBell();
        else if (zone === "head" || zone === "body" || zone === "arms")
          sfx.playHappy();
        else if (zone === "ear_left" || zone === "ear_right" || zone === "cheek")
          sfx.playPop(zone === "cheek" ? 540 : 720);
        else sfx.playSparkle();

        const d = pickCharacterDialogue(activeCharRef.current, zone);
        showSpeech(d.tag, d.text, 3600);
      },
      onTelemetry(data) {
        setTelemetry(data);
      }
    });

    engineRef.current = engine;

    engine.load().catch((err) => {
      const msg = err instanceof Error ? err.message : String(err);
      setLoadingProgress((prev) => ({ ...prev, error: msg }));
    });

    return () => {
      engine.dispose();
      engineRef.current = null;
      if (speechTimerRef.current !== null) {
        window.clearTimeout(speechTimerRef.current);
      }
    };
  }, [baseCharacter, face.faceInputRef, sfx, showSpeech]);

  const handleChangeLocale = (next: Locale) => {
    if (next === locale) return;
    sfx.playPop(760);
    setLocale(next);
    const nextChar = resolveCharacterForLocale(baseCharacter, next);
    const w = pickCharacterDialogue(nextChar, "welcome");
    showSpeech(w.tag, w.text, 3600);
  };

  const handleSelectCharacter = (id: string) => {
    if (id === activeCharacterId) return;
    sfx.playSparkle();
    setActiveCharacterId(id);
  };

  const handleToggleObs = useCallback(async () => {
    if (obsBusy) return;
    const turningOff = obsOnlineRef.current;
    setObsBusy(turningOff ? "stopping" : "starting");
    setObsError(null);
    try {
      const endpoint = turningOff
        ? "/api/obs-control/stop"
        : "/api/obs-control/start";
      const res = await fetch(endpoint, { method: "POST" });
      const data = (await res.json().catch(() => ({}))) as {
        ok?: boolean;
        online?: boolean;
        error?: string;
      };
      if (typeof data.online === "boolean") {
        obsOnlineRef.current = data.online;
        setObsOnline(data.online);
      } else {
        await refreshObsStatus();
      }
      if (!res.ok || data.ok === false) {
        setObsError(data.error || `HTTP ${res.status}`);
      } else {
        obsSyncFailUntilRef.current = 0;
        if (!turningOff) {
          sfx.playSparkle();
          pushObsSync({
            characterId: activeCharRef.current.id,
            expression: currentExpr,
            windStrength,
            windDir,
            explodePercent,
            layerVisible
          });
        } else {
          sfx.playPop(520);
        }
      }
    } catch (err) {
      setObsError(err instanceof Error ? err.message : String(err));
      await refreshObsStatus();
    } finally {
      setObsBusy(null);
    }
  }, [
    obsBusy,
    refreshObsStatus,
    sfx,
    pushObsSync,
    currentExpr,
    windStrength,
    windDir,
    explodePercent,
    layerVisible
  ]);

  const handleToggleSound = () => {
    const next = !soundEnabled;
    setSoundEnabled(next);
    sfx.enabled = next;
    if (next) sfx.playPop(760);
  };

  const handleToggleTracking = () => {
    const next = !trackingEnabled;
    setTrackingEnabled(next);
    if (engineRef.current) engineRef.current.trackingEnabled = next;
  };

  const handleTogglePanel = () => {
    setPanelCollapsed((prev) => !prev);
    window.setTimeout(() => engineRef.current?.resize(), 270);
  };

  const handleToggleCamera = async () => {
    if (face.status === "active" || face.status === "loading") {
      face.stop();
      sfx.playPop(520);
    } else {
      const ok = await face.start();
      if (ok) {
        sfx.playHappy();
        const d = pickCharacterDialogue(activeCharacter, "camera_on");
        showSpeech(d.tag, d.text, 4400);
      }
    }
  };

  const handleCalibrate = () => {
    face.calibrate();
    sfx.playPop(740);
    const d = pickCharacterDialogue(activeCharacter, "camera_cal");
    showSpeech(d.tag, d.text, 2800);
  };

  const handleSelectExpr = (expr: ExpressionId) => {
    setCurrentExpr(expr);
    engineRef.current?.setExpression(expr, 0);
    if (expr === "happy" || expr === "delighted") sfx.playHappy();
    else if (expr === "smug" || expr === "surprised") sfx.playSparkle();
    else if (expr === "angry") sfx.playPop(420);
    else if (expr === "aggrieved" || expr === "sleepy") sfx.playPop(480);
    else sfx.playPop(680);

    const line = activeCharacter.expressionLines[expr];
    if (line) {
      showSpeech(activeCharacter.expressionLabels[expr] ?? expr, line, 3200);
    }
  };

  const handleTriggerAction = (action: ActionId) => {
    engineRef.current?.triggerAction(action);
    actionSeqRef.current += 1;
    pushObsSync({ action: { seq: actionSeqRef.current, id: action } });
    const map: Record<ActionId, { zone: HitZoneId; sound: () => void }> = {
      wave: { zone: "arms", sound: () => sfx.playHappy() },
      jump: { zone: "body", sound: () => sfx.playHappy() },
      tail: { zone: "tail", sound: () => sfx.playSparkle() },
      bell: { zone: "acc_left", sound: () => sfx.playBell() },
      headpat: { zone: "head", sound: () => sfx.playHappy() },
      ears: { zone: "ear_left", sound: () => sfx.playPop(740) }
    };
    const info = map[action];
    info.sound();
    const d = pickCharacterDialogue(activeCharacter, info.zone);
    showSpeech(d.tag, d.text, 3400);
  };

  const handleToggleLayer = (id: string, visible: boolean) => {
    setLayerVisible((prev) => ({ ...prev, [id]: visible }));
    engineRef.current?.setLayerVisible(id, visible);
  };

  const handleChangeExplode = (percent: number) => {
    setExplodePercent(percent);
    engineRef.current?.setExplodeAmount(percent / 100);
  };

  const handleChangeWindStrength = (v: number) => {
    setWindStrength(v);
    if (engineRef.current) engineRef.current.windStrength = v;
  };

  const handleChangeWindDir = (d: WindDirection) => {
    setWindDir(d);
    if (engineRef.current) engineRef.current.windDir = d;
    sfx.playPop(720);
  };

  return (
    <>
      <div className="bg-ambient" aria-hidden="true">
        <div className="orb orb-1" />
        <div className="orb orb-2" />
        <div className="orb orb-3" />
      </div>

      <div className="app-shell">
        <header className="top-bar">
          <div className="brand">
            <img
              className="brand-avatar"
              src={activeCharacter.avatarUrl}
              alt={activeCharacter.name}
              width={38}
              height={38}
            />
            <div className="brand-text">
              <h1>Pandeer-chan Live 2D Studio</h1>
              <p>{activeCharacter.subtitle}</p>
            </div>
          </div>

          <div className="top-actions">
            <CharacterSwitcher
              characters={localizedRegistry}
              defaultCharacterId={registry.defaultId}
              activeCharacter={activeCharacter}
              messages={messages}
              onSelectCharacter={handleSelectCharacter}
            />

            <LanguageSwitcher
              locale={locale}
              title={messages.topBar.langTitle}
              onChangeLocale={handleChangeLocale}
            />

            <button
              type="button"
              id="btn-sound"
              className={`icon-pill ${soundEnabled ? "active" : ""}`}
              onClick={handleToggleSound}
              title={messages.topBar.soundTitle}
            >
              <span className="pill-dot" />
              <span className="pill-label">
                {soundEnabled ? messages.topBar.soundOn : messages.topBar.soundOff}
              </span>
            </button>

            <button
              type="button"
              id="btn-tracking"
              className={`icon-pill ${trackingEnabled ? "active" : ""}`}
              onClick={handleToggleTracking}
              title={messages.topBar.mouseTitle}
            >
              <span className="pill-dot" />
              <span className="pill-label">
                {trackingEnabled ? messages.topBar.mouseOn : messages.topBar.mouseOff}
              </span>
            </button>

            <button
              type="button"
              id="btn-toggle-panel"
              className="icon-pill"
              onClick={handleTogglePanel}
              title={messages.topBar.panelsTitle}
            >
              <span className="pill-label">{messages.topBar.panels}</span>
            </button>

            <div className="top-social-group" aria-label="Social Links">
              <a
                href="https://x.com/vonzoxo"
                target="_blank"
                rel="noopener noreferrer"
                id="btn-social-x"
                className="social-circle-btn"
                title="X (Twitter) · @vonzoxo"
                aria-label="X (Twitter) @vonzoxo"
              >
                <svg viewBox="0 0 24 24" width="12.5" height="12.5" fill="currentColor" aria-hidden="true">
                  <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
                </svg>
              </a>
              <a
                href="https://github.com/vonzoxo/pandeer-chan-live2d-studio"
                target="_blank"
                rel="noopener noreferrer"
                id="btn-social-github"
                className="social-circle-btn"
                title="GitHub · pandeer-chan-live2d-studio"
                aria-label="GitHub Repository"
              >
                <svg viewBox="0 0 24 24" width="14" height="14" fill="currentColor" aria-hidden="true">
                  <path d="M12 .297c-6.63 0-12 5.373-12 12 0 5.303 3.438 9.8 8.205 11.385.6.113.82-.258.82-.577 0-.285-.01-1.04-.015-2.04-3.338.724-4.042-1.61-4.042-1.61C4.422 18.07 3.633 17.7 3.633 17.7c-1.087-.744.084-.729.084-.729 1.205.084 1.838 1.236 1.838 1.236 1.07 1.835 2.809 1.305 3.495.998.108-.776.417-1.305.76-1.605-2.665-.3-5.466-1.332-5.466-5.93 0-1.31.465-2.38 1.235-3.22-.135-.303-.54-1.523.105-3.176 0 0 1.005-.322 3.3 1.23.96-.267 1.98-.399 3-.405 1.02.006 2.04.138 3 .405 2.28-1.552 3.285-1.23 3.285-1.23.645 1.653.24 2.873.12 3.176.765.84 1.23 1.91 1.23 3.22 0 4.61-2.805 5.625-5.475 5.92.42.36.81 1.096.81 2.22 0 1.606-.015 2.896-.015 3.286 0 .315.21.69.825.57C20.565 22.092 24 17.592 24 12.297c0-6.627-5.373-12-12-12" />
                </svg>
              </a>
            </div>
          </div>
        </header>

        <main className="main-layout">
          {/* Always-mounted invisible webcam video feed for local MediaPipe inference (zero raw video exposure) */}
          <video
            ref={face.videoRef}
            playsInline
            muted
            className="hidden-camera-feed"
            aria-hidden="true"
          />

          <ControlPanel
            side="left"
            collapsed={panelCollapsed}
            characterId={activeCharacter.id}
            messages={messages}
            obsLocalOnly={!isLocalEnv}
            obsOnline={obsOnline}
            obsBusy={obsBusy}
            obsError={obsError}
            onToggleObs={() => void handleToggleObs()}
            onRefreshObs={() => void refreshObsStatus()}
            expressions={activeCharacter.expressions}
            expressionLabels={activeCharacter.expressionLabels}
            actions={activeCharacter.actions}
            currentExpr={currentExpr}
            activeExprLabel={activeCharacter.expressionLabels[telemetry.expr]}
            onSelectExpr={handleSelectExpr}
            onTriggerAction={handleTriggerAction}
            layers={activeCharacter.layers}
            layerVisible={layerVisible}
            onToggleLayer={handleToggleLayer}
            explodePercent={explodePercent}
            onChangeExplode={handleChangeExplode}
            telemetry={telemetry}
            theme={theme}
            onSelectTheme={setTheme}
            windStrength={windStrength}
            windDir={windDir}
            onChangeWindStrength={handleChangeWindStrength}
            onChangeWindDir={handleChangeWindDir}
            overlayCanvasRef={face.overlayCanvasRef}
            cameraStatus={face.status}
            hasFace={face.hasFace}
            cameraError={face.error}
            mirror={face.mirror}
            sensitivity={face.sensitivity}
            showPreview={face.showPreview}
            showLandmarks={face.showLandmarks}
            onToggleCamera={handleToggleCamera}
            onCalibrate={handleCalibrate}
            onSetMirror={face.setMirror}
            onSetSensitivity={face.setSensitivity}
            onSetShowPreview={face.setShowPreview}
            onSetShowLandmarks={face.setShowLandmarks}
          />

          <Live2DStage
            canvasRef={canvasRef}
            loadingProgress={loadingProgress}
            speech={speech}
            hoverZone={hoverZone}
            messages={messages}
          />

          <ControlPanel
            side="right"
            collapsed={panelCollapsed}
            characterId={activeCharacter.id}
            messages={messages}
            expressions={activeCharacter.expressions}
            expressionLabels={activeCharacter.expressionLabels}
            actions={activeCharacter.actions}
            currentExpr={currentExpr}
            activeExprLabel={activeCharacter.expressionLabels[telemetry.expr]}
            onSelectExpr={handleSelectExpr}
            onTriggerAction={handleTriggerAction}
            layers={activeCharacter.layers}
            layerVisible={layerVisible}
            onToggleLayer={handleToggleLayer}
            explodePercent={explodePercent}
            onChangeExplode={handleChangeExplode}
            telemetry={telemetry}
            theme={theme}
            onSelectTheme={setTheme}
            windStrength={windStrength}
            windDir={windDir}
            onChangeWindStrength={handleChangeWindStrength}
            onChangeWindDir={handleChangeWindDir}
            cameraStatus={face.status}
            hasFace={face.hasFace}
            cameraError={face.error}
            mirror={face.mirror}
            sensitivity={face.sensitivity}
            showPreview={face.showPreview}
            showLandmarks={face.showLandmarks}
            onToggleCamera={handleToggleCamera}
            onCalibrate={handleCalibrate}
            onSetMirror={face.setMirror}
            onSetSensitivity={face.setSensitivity}
            onSetShowPreview={face.setShowPreview}
            onSetShowLandmarks={face.setShowLandmarks}
          />
        </main>

        {activeCharacter.copyright?.ownerUrl && (
          <footer className="copyright-bar">
            <span>{messages.footer.prefix}</span>
            <a
              href={activeCharacter.copyright.ownerUrl}
              target="_blank"
              rel="noopener noreferrer"
            >
              {activeCharacter.copyright.ownerLabel ?? activeCharacter.copyright.ownerUrl}
            </a>
            <span>{messages.footer.suffix}</span>
          </footer>
        )}
      </div>
    </>
  );
};

export default App;
