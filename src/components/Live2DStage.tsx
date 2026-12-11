import React from "react";
import type { UiMessages } from "../i18n/types";
import type { HitZoneInfo } from "../types/live2d";

interface Live2DStageProps {
  canvasRef: React.RefObject<HTMLCanvasElement | null>;
  loadingProgress: { loaded: number; total: number; ready: boolean; error: string | null };
  speech: { visible: boolean; tag: string; text: string };
  hoverZone: HitZoneInfo | null;
  messages: UiMessages;
}

export const Live2DStage: React.FC<Live2DStageProps> = ({
  canvasRef,
  loadingProgress,
  speech,
  hoverZone,
  messages
}) => {
  const s = messages.stage;
  return (
    <section className="stage-section" id="stage-section">
      <div className="stage-card">
        <div className="stage-canvas-wrap">
          {/* Top-left Speech Bubble */}
          <div
            className={`speech-bubble ${speech.visible ? "" : "hidden"}`}
            role="status"
            aria-live="polite"
          >
            <span className="speech-tag">{speech.tag}</span>
            <p>{speech.text}</p>
          </div>

          {/* Top-right Hover Zone Badge */}
          <div className={`hover-zone-badge ${hoverZone ? "" : "hidden"}`}>
            {hoverZone ? `${s.interactPrefix}${hoverZone.label}` : ""}
          </div>

          {/* Live2D High-DPI Canvas */}
          <canvas
            ref={canvasRef}
            id="live2d-canvas"
            aria-label="Live2D Interactive Stage"
          />

          {/* Loading Overlay */}
          <div
            className={`loading-overlay ${loadingProgress.ready ? "done" : ""}`}
          >
            <div className="loader-ring" />
            <p>
              {loadingProgress.error
                ? s.loadError(loadingProgress.error)
                : s.loading(loadingProgress.loaded, loadingProgress.total)}
            </p>
          </div>
        </div>

        {/* Dedicated Bottom Quick Hint Strip (strictly below canvas — NEVER overlaps character!) */}
        <div className="stage-hints">
          <span>{s.hintClick}</span>
          <span>{s.hintPat}</span>
          <span>{s.hintHair}</span>
          <span>{s.hintCam}</span>
        </div>
      </div>
    </section>
  );
};
