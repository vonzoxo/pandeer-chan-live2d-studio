import React from "react";
import type {
  CharacterActionOption,
  CharacterExpressionOption
} from "../characters/types";
import type { WindDirection } from "../engine/WebGLHairMesh";
import type { UiMessages } from "../i18n/types";
import { ObsMenuButton } from "./ObsMenuButton";
import type {
  ActionId,
  ExpressionId,
  FaceTrackerStatus,
  LayerConfig,
  Live2DTelemetry,
  ThemeId
} from "../types/live2d";

interface ControlPanelProps {
  side: "left" | "right";
  collapsed: boolean;
  characterId: string;
  messages: UiMessages;
  obsLocalOnly?: boolean;
  obsOnline?: boolean;
  obsBusy?: "starting" | "stopping" | null;
  obsError?: string | null;
  onToggleObs?: () => void;
  onRefreshObs?: () => void;
  expressions: CharacterExpressionOption[];
  expressionLabels: Record<ExpressionId, string>;
  actions: CharacterActionOption[];
  currentExpr: ExpressionId;
  activeExprLabel: string;
  onSelectExpr: (expr: ExpressionId) => void;
  onTriggerAction: (action: ActionId) => void;
  layers: LayerConfig[];
  layerVisible: Record<string, boolean>;
  onToggleLayer: (id: string, visible: boolean) => void;
  explodePercent: number;
  onChangeExplode: (percent: number) => void;
  telemetry: Live2DTelemetry;
  theme: ThemeId;
  onSelectTheme: (theme: ThemeId) => void;
  // Wind & Hair Physics controls
  windStrength: number;
  windDir: WindDirection;
  onChangeWindStrength: (v: number) => void;
  onChangeWindDir: (d: WindDirection) => void;
  // Face tracking controls
  overlayCanvasRef?: React.RefObject<HTMLCanvasElement | null>;
  cameraStatus: FaceTrackerStatus;
  hasFace: boolean;
  cameraError: string | null;
  mirror: boolean;
  sensitivity: number;
  showPreview: boolean;
  showLandmarks: boolean;
  onToggleCamera: () => void;
  onCalibrate: () => void;
  onSetMirror: (v: boolean) => void;
  onSetSensitivity: (v: number) => void;
  onSetShowPreview: (v: boolean) => void;
  onSetShowLandmarks: (v: boolean) => void;
}

const THEME_IDS: ThemeId[] = [
  "theme-studio",
  "theme-sakura",
  "theme-night",
  "theme-grid"
];

function pct(val: number, min: number, max: number): string {
  const n = ((val - min) / (max - min)) * 100;
  return `${Math.max(4, Math.min(100, n)).toFixed(1)}%`;
}

export const ControlPanel: React.FC<ControlPanelProps> = ({
  side,
  collapsed,
  characterId,
  messages,
  obsLocalOnly = false,
  obsOnline = false,
  obsBusy = null,
  obsError = null,
  onToggleObs,
  onRefreshObs,
  expressions,
  expressionLabels,
  actions,
  currentExpr,
  activeExprLabel,
  onSelectExpr,
  onTriggerAction,
  layers,
  layerVisible,
  onToggleLayer,
  explodePercent,
  onChangeExplode,
  telemetry,
  theme,
  onSelectTheme,
  windStrength,
  windDir,
  onChangeWindStrength,
  onChangeWindDir,
  overlayCanvasRef,
  cameraStatus,
  hasFace,
  cameraError,
  mirror,
  sensitivity,
  showPreview,
  showLandmarks,
  onToggleCamera,
  onCalibrate,
  onSetMirror,
  onSetSensitivity,
  onSetShowPreview,
  onSetShowLandmarks
}) => {
  const isCamActive = cameraStatus === "active";
  const isCamLoading = cameraStatus === "loading";
  const cam = messages.cameraCard;

  const statusText =
    cameraStatus === "loading"
      ? cam.statusLoading
      : cameraStatus === "active"
        ? hasFace
          ? cam.statusTracking
          : cam.statusWaiting
        : cameraStatus === "error"
          ? cam.statusError
          : cam.statusOff;

  if (side === "left") {
    return (
      <aside
        className={`control-panel control-panel-left ${collapsed ? "collapsed" : ""}`}
        id="control-panel-left"
      >
        {/* Card 1: MediaPipe Face Landmarker Webcam Tracking */}
        <div className="panel-card camera-card">
          <div className="card-header">
            <h2>{cam.title}</h2>
            <span
              className={`badge-mini ${isCamActive && hasFace ? "badge-live" : ""}`}
            >
              {statusText}
            </span>
          </div>

          <div className="camera-primary-row">
            <button
              type="button"
              id="btn-camera-main"
              className={`camera-primary-btn ${isCamActive ? "active" : ""}`}
              disabled={isCamLoading}
              onClick={onToggleCamera}
              title={messages.topBar.cameraTitle}
            >
              {isCamLoading
                ? cam.btnLoading
                : isCamActive
                  ? cam.btnStop
                  : cam.btnStart}
            </button>

            <ObsMenuButton
              characterId={characterId}
              messages={messages}
              obsLocalOnly={obsLocalOnly}
              obsOnline={obsOnline}
              obsBusy={obsBusy}
              obsError={obsError}
              onToggleObs={onToggleObs}
              onRefreshObs={onRefreshObs}
            />
          </div>

          {/* Minimalist Wireframe Face & Emerald Mocap Dots Preview */}
          {showPreview && (
            <div
              className={`mocap-wireframe-box ${isCamActive ? "live" : "standby"}`}
              aria-label={cam.toggleWireframe}
            >
              <div className="mocap-wireframe-status">
                <span
                  className={`cam-dot ${isCamActive && hasFace ? "ok" : isCamActive ? "wait" : "idle"}`}
                />
                <span>
                  {isCamActive
                    ? hasFace
                      ? cam.wireframeTracking
                      : cam.wireframeWaiting
                    : cam.wireframeStandby}
                </span>
              </div>

              {/* Live 60fps Minimalist Wireframe + Green Mocap Dots Canvas */}
              <canvas
                ref={overlayCanvasRef}
                width={480}
                height={300}
                className={`mocap-wireframe-canvas ${isCamActive && hasFace ? "visible" : ""}`}
              />

              {/* Clean Minimalist Standby Face Wireframe SVG (shown when idle or awaiting face) */}
              {(!isCamActive || !hasFace) && (
                <svg
                  className="mocap-standby-svg"
                  viewBox="0 0 240 150"
                  fill="none"
                  aria-hidden="true"
                >
                  {/* Minimalist face oval */}
                  <path
                    d="M120 20 C148 20 165 44 163 76 C161 106 144 128 120 132 C96 128 79 106 77 76 C75 44 92 20 120 20 Z"
                    stroke="rgba(214,255,232,0.34)"
                    strokeWidth="1.4"
                    strokeDasharray={isCamActive ? "4 3" : undefined}
                  />
                  {/* Eyebrows */}
                  <path d="M92 56 Q102 51 111 55" stroke="rgba(226,255,238,0.5)" strokeWidth="1.4" strokeLinecap="round" />
                  <path d="M129 55 Q138 51 148 56" stroke="rgba(226,255,238,0.5)" strokeWidth="1.4" strokeLinecap="round" />
                  {/* Eyes */}
                  <path d="M93 68 Q102 62 111 68 Q102 74 93 68 Z" stroke="rgba(240,255,246,0.6)" strokeWidth="1.35" />
                  <path d="M129 68 Q138 62 147 68 Q138 74 129 68 Z" stroke="rgba(240,255,246,0.6)" strokeWidth="1.35" />
                  {/* Nose */}
                  <path d="M120 64 L120 86 M115 88 Q120 91 125 88" stroke="rgba(214,255,232,0.34)" strokeWidth="1.15" strokeLinecap="round" />
                  {/* Lips */}
                  <path d="M106 105 Q120 101 134 105 Q120 113 106 105 Z" stroke="rgba(232,255,241,0.55)" strokeWidth="1.3" />
                  {/* Glowing emerald mocap dots */}
                  {showLandmarks && (
                    <g fill="#4ADE80">
                      <circle cx="120" cy="20" r="2.1" />
                      <circle cx="77" cy="76" r="2.1" />
                      <circle cx="163" cy="76" r="2.1" />
                      <circle cx="120" cy="132" r="2.1" />
                      <circle cx="92" cy="56" r="1.9" />
                      <circle cx="111" cy="55" r="1.9" />
                      <circle cx="129" cy="55" r="1.9" />
                      <circle cx="148" cy="56" r="1.9" />
                      <circle cx="93" cy="68" r="1.9" />
                      <circle cx="111" cy="68" r="1.9" />
                      <circle cx="129" cy="68" r="1.9" />
                      <circle cx="147" cy="68" r="1.9" />
                      <circle cx="102" cy="68" r="2.6" fill="none" stroke="#22C55E" strokeWidth="1.3" />
                      <circle cx="138" cy="68" r="2.6" fill="none" stroke="#22C55E" strokeWidth="1.3" />
                      <circle cx="120" cy="86" r="1.9" />
                      <circle cx="106" cy="105" r="1.9" />
                      <circle cx="134" cy="105" r="1.9" />
                      <circle cx="120" cy="103" r="1.9" />
                      <circle cx="120" cy="110" r="1.9" />
                    </g>
                  )}
                </svg>
              )}
            </div>
          )}

          <p className="camera-note">{cam.privacyNote}</p>

          {cameraError && <div className="camera-error">{cameraError}</div>}

          {isCamActive && (
            <div className="camera-controls">
              <div className="camera-action-row">
                <button
                  type="button"
                  className="ctrl-btn"
                  onClick={onCalibrate}
                >
                  {cam.recenter}
                </button>
                <button
                  type="button"
                  className={`ctrl-btn ${mirror ? "active" : ""}`}
                  onClick={() => onSetMirror(!mirror)}
                >
                  {mirror ? cam.mirrorOn : cam.mirrorOff}
                </button>
              </div>

              <div className="camera-check-row">
                <label className="layer-chip">
                  <input
                    type="checkbox"
                    checked={showPreview}
                    onChange={(e) => onSetShowPreview(e.target.checked)}
                  />
                  <span>{cam.toggleWireframe}</span>
                </label>
                <label className="layer-chip">
                  <input
                    type="checkbox"
                    checked={showLandmarks}
                    onChange={(e) => onSetShowLandmarks(e.target.checked)}
                  />
                  <span>{cam.toggleDots}</span>
                </label>
              </div>

              <div className="slider-row compact">
                <div className="slider-label">
                  <span>{cam.sensitivity}</span>
                  <strong>{Math.round(sensitivity * 100)}%</strong>
                </div>
                <input
                  type="range"
                  min={60}
                  max={180}
                  value={Math.round(sensitivity * 100)}
                  onChange={(e) => onSetSensitivity(Number(e.target.value) / 100)}
                />
              </div>
            </div>
          )}
        </div>

        {/* Card 2: Expressions */}
        {expressions.length > 0 && (
          <div className="panel-card">
            <div className="card-header">
              <h2>{messages.expressionsCard.title(expressions.length)}</h2>
              <span className="badge-mini" id="current-expr-badge">
                {activeExprLabel || expressionLabels[currentExpr] || currentExpr}
              </span>
            </div>
            <div
              className={`btn-grid ${expressions.length <= 2 ? "cols-2" : "cols-3"}`}
              id="expr-buttons"
            >
              {expressions.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  className={`ctrl-btn expr-btn ${currentExpr === item.id ? "active" : ""}`}
                  data-expr={item.id}
                  onClick={() => onSelectExpr(item.id)}
                >
                  {item.label}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Card 3: Quick Actions */}
        {actions.length > 0 && (
          <div className="panel-card">
            <div className="card-header">
              <h2>{messages.actionsCard.title}</h2>
              <span className="badge-mini">{messages.actionsCard.badge}</span>
            </div>
            <div className="btn-grid cols-2">
              {actions.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  className="ctrl-btn action-btn"
                  data-action={item.id}
                  onClick={() => onTriggerAction(item.id)}
                >
                  {item.label}
                </button>
              ))}
            </div>
          </div>
        )}
      </aside>
    );
  }

  return (
    <aside
      className={`control-panel control-panel-right ${collapsed ? "collapsed" : ""}`}
      id="control-panel-right"
    >
      {/* Card 1: WebGL2 Wind & Hair Physics */}
      <div className="panel-card">
        <div className="card-header">
          <h2>{messages.windCard.title}</h2>
          <span className="badge-mini">{messages.windCard.badge}</span>
        </div>
        <div className="slider-row">
          <div className="slider-label">
            <span>{messages.windCard.strengthLabel}</span>
            <strong id="wind-val">{Math.round(windStrength * 100)}%</strong>
          </div>
          <input
            type="range"
            id="wind-slider"
            min={0}
            max={150}
            value={Math.round(windStrength * 100)}
            onChange={(e) => onChangeWindStrength(Number(e.target.value) / 100)}
          />
        </div>
        <div className="btn-grid cols-3">
          <button
            type="button"
            className={`ctrl-btn expr-btn ${windDir === "left" ? "active" : ""}`}
            onClick={() => onChangeWindDir("left")}
          >
            {messages.windCard.dirLeft}
          </button>
          <button
            type="button"
            className={`ctrl-btn expr-btn ${windDir === "auto" ? "active" : ""}`}
            onClick={() => onChangeWindDir("auto")}
          >
            {messages.windCard.dirAuto}
          </button>
          <button
            type="button"
            className={`ctrl-btn expr-btn ${windDir === "right" ? "active" : ""}`}
            onClick={() => onChangeWindDir("right")}
          >
            {messages.windCard.dirRight}
          </button>
        </div>
        <p className="camera-note">{messages.windCard.note}</p>
      </div>

      {/* Card 2: Theme Swatches */}
      <div className="panel-card">
        <div className="card-header">
          <h2>{messages.themeCard.title}</h2>
          <span className="badge-mini">
            {messages.themeCard.badge(THEME_IDS.length)}
          </span>
        </div>
        <div className="theme-swatches" id="theme-swatches">
          {THEME_IDS.map((id) => {
            const meta = messages.themeCard.themes[id];
            return (
              <button
                key={id}
                type="button"
                className={`swatch ${theme === id ? "active" : ""}`}
                title={meta.title}
                onClick={() => onSelectTheme(id)}
              >
                {meta.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Card 3: Live2D Physics Telemetry */}
      <div className="panel-card">
        <div className="card-header">
          <h2>{messages.telemetryCard.title}</h2>
          <span className="badge-mini" id="fps-badge">
            {messages.telemetryCard.sources[telemetry.trackingSource]} ·{" "}
            {telemetry.fps} FPS
          </span>
        </div>
        <div className="param-list">
          <div className="param-row">
            <span>{messages.telemetryCard.angleX}</span>
            <div className="param-bar">
              <div
                className="param-fill"
                style={{ width: pct(telemetry.angleX, -30, 30) }}
              />
            </div>
          </div>
          <div className="param-row">
            <span>{messages.telemetryCard.angleY}</span>
            <div className="param-bar">
              <div
                className="param-fill"
                style={{ width: pct(telemetry.angleY, -25, 25) }}
              />
            </div>
          </div>
          <div className="param-row">
            <span>{messages.telemetryCard.eyeL}</span>
            <div className="param-bar">
              <div
                className="param-fill amber"
                style={{ width: `${Math.max(4, telemetry.eyeOpenL * 100).toFixed(1)}%` }}
              />
            </div>
          </div>
          <div className="param-row">
            <span>{messages.telemetryCard.eyeR}</span>
            <div className="param-bar">
              <div
                className="param-fill amber"
                style={{ width: `${Math.max(4, telemetry.eyeOpenR * 100).toFixed(1)}%` }}
              />
            </div>
          </div>
          <div className="param-row">
            <span>{messages.telemetryCard.mouth}</span>
            <div className="param-bar">
              <div
                className="param-fill coral"
                style={{ width: `${Math.max(4, telemetry.mouthOpen * 100).toFixed(1)}%` }}
              />
            </div>
          </div>
          <div className="param-row">
            <span>{messages.telemetryCard.breath}</span>
            <div className="param-bar">
              <div
                className="param-fill warm"
                style={{ width: `${(telemetry.breath * 100).toFixed(1)}%` }}
              />
            </div>
          </div>
        </div>
      </div>

      {/* Card 4: Layer Breakdown & Exploded View */}
      <div className="panel-card">
        <div className="card-header">
          <h2>{messages.layersCard.title}</h2>
          <span className="badge-mini">
            {messages.layersCard.badge(layers.length)}
          </span>
        </div>
        <div className="slider-row">
          <div className="slider-label">
            <span>{messages.layersCard.explodeLabel}</span>
            <strong id="explode-val">{explodePercent}%</strong>
          </div>
          <input
            type="range"
            id="explode-slider"
            min={0}
            max={100}
            value={explodePercent}
            onChange={(e) => onChangeExplode(Number(e.target.value))}
          />
        </div>
        <div className="layer-toggles" id="layer-toggles">
          {layers.map((layer) => {
            const on = layerVisible[layer.id] ?? true;
            return (
              <label key={layer.id} className={`layer-chip ${on ? "" : "off"}`}>
                <input
                  type="checkbox"
                  checked={on}
                  onChange={(e) => onToggleLayer(layer.id, e.target.checked)}
                />
                <span>{layer.label}</span>
              </label>
            );
          })}
        </div>
      </div>
    </aside>
  );
};
