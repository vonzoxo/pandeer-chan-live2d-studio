import React, { useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { FALLBACK_DEFAULT_CHARACTER_ID } from "../characters/registry";
import type { UiMessages } from "../i18n/types";

interface ObsMenuButtonProps {
  characterId: string;
  messages: UiMessages;
  obsLocalOnly?: boolean;
  obsOnline: boolean;
  obsBusy: "starting" | "stopping" | null;
  obsError: string | null;
  onToggleObs?: () => void;
  onRefreshObs?: () => void;
}

type ObsPreset = "full" | "bust" | "green";

const OBS_BASE_URL = "http://127.0.0.1:5174/";

export const ObsMenuButton: React.FC<ObsMenuButtonProps> = ({
  characterId,
  messages,
  obsLocalOnly = false,
  obsOnline,
  obsBusy,
  obsError,
  onToggleObs,
  onRefreshObs
}) => {
  const [open, setOpen] = useState(false);
  const [preset, setPreset] = useState<ObsPreset>("full");
  const [withShadow, setWithShadow] = useState(false);
  const [copied, setCopied] = useState(false);
  const [popPos, setPopPos] = useState<{ top: number; left: number }>({
    top: 120,
    left: 20
  });
  const btnRef = useRef<HTMLButtonElement | null>(null);
  const popRef = useRef<HTMLDivElement | null>(null);
  const m = messages.obsMenu;

  const obsUrl = useMemo(() => {
    const params = new URLSearchParams();
    if (characterId && characterId !== FALLBACK_DEFAULT_CHARACTER_ID) {
      params.set("character", characterId);
    }
    if (preset === "bust") {
      params.set("zoom", "1.35");
      params.set("offsetY", "120");
    } else if (preset === "green") {
      params.set("bg", "green");
    }
    if (withShadow) {
      params.set("shadow", "1");
    }
    const qs = params.toString();
    return qs ? `${OBS_BASE_URL}?${qs}` : OBS_BASE_URL;
  }, [characterId, preset, withShadow]);

  useEffect(() => {
    if (!open) return;

    const syncPos = () => {
      const btn = btnRef.current;
      if (!btn) return;
      const rect = btn.getBoundingClientRect();
      const popW = 342;
      const maxLeft = Math.max(12, window.innerWidth - popW - 12);
      const cardLeft = Math.max(12, rect.right - 256);
      setPopPos({
        top: Math.min(window.innerHeight - 330, rect.bottom + 8),
        left: Math.min(maxLeft, cardLeft)
      });
    };
    syncPos();
    onRefreshObs?.();

    const onDocClick = (e: MouseEvent) => {
      const target = e.target as Node;
      if (
        btnRef.current &&
        !btnRef.current.contains(target) &&
        popRef.current &&
        !popRef.current.contains(target)
      ) {
        setOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", onDocClick);
    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("resize", syncPos);
    return () => {
      document.removeEventListener("mousedown", onDocClick);
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("resize", syncPos);
    };
  }, [open, onRefreshObs]);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(obsUrl);
    } catch {
      const ta = document.createElement("textarea");
      ta.value = obsUrl;
      ta.style.position = "fixed";
      ta.style.opacity = "0";
      document.body.appendChild(ta);
      ta.select();
      document.execCommand("copy");
      document.body.removeChild(ta);
    }
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1800);
  };

  const switchLabel =
    obsBusy === "starting"
      ? m.switchStarting
      : obsBusy === "stopping"
        ? m.switchStopping
        : obsOnline
          ? m.switchStop
          : m.switchStart;

  const badgeText = obsLocalOnly
    ? m.localOnlyBadge
    : obsBusy === "starting" || obsBusy === "stopping"
      ? m.checking
      : obsOnline
        ? m.online
        : m.offline;

  const popover = open
    ? createPortal(
        <div
          ref={popRef}
          className="obs-popover obs-popover-portal"
          style={{ top: `${popPos.top}px`, left: `${popPos.left}px` }}
          role="dialog"
          aria-label={m.header}
        >
          <div className="char-popover-header">
            <span>{m.header}</span>
            <span className={`badge-mini ${obsOnline && !obsLocalOnly ? "badge-live" : ""}`}>
              {badgeText}
            </span>
          </div>

          {obsLocalOnly ? (
            <div className="obs-local-only-notice">
              <p>{m.onlineUnavailableNote}</p>
            </div>
          ) : (
            <>
              {onToggleObs && (
                <button
                  type="button"
                  id="btn-obs-popover-toggle"
                  className={`obs-power-row ${obsOnline ? "on" : "off"} ${obsBusy ? "busy" : ""}`}
                  disabled={obsBusy !== null}
                  onClick={onToggleObs}
                  aria-pressed={obsOnline}
                >
                  <span className="obs-power-text">{switchLabel}</span>
                  <span className={`obs-switch-track ${obsOnline ? "on" : ""}`} aria-hidden="true">
                    <span className="obs-switch-thumb" />
                  </span>
                </button>
              )}

              {obsError && <p className="obs-error-note">{obsError}</p>}

              <div className="obs-preset-row">
                <button
                  type="button"
                  className={`ctrl-btn expr-btn ${preset === "full" ? "active" : ""}`}
                  onClick={() => setPreset("full")}
                >
                  {m.presetFull}
                </button>
                <button
                  type="button"
                  className={`ctrl-btn expr-btn ${preset === "bust" ? "active" : ""}`}
                  onClick={() => setPreset("bust")}
                >
                  {m.presetBust}
                </button>
                <button
                  type="button"
                  className={`ctrl-btn expr-btn ${preset === "green" ? "active" : ""}`}
                  onClick={() => setPreset("green")}
                >
                  {m.presetGreen}
                </button>
              </div>

              <label className="layer-chip obs-shadow-check">
                <input
                  type="checkbox"
                  checked={withShadow}
                  onChange={(e) => setWithShadow(e.target.checked)}
                />
                <span>{m.shadowToggle}</span>
              </label>

              <div className="obs-url-box">
                <input
                  type="text"
                  readOnly
                  value={obsUrl}
                  aria-label="OBS Browser Source URL"
                  onFocus={(e) => e.currentTarget.select()}
                />
              </div>

              <div className="obs-action-row">
                <button
                  type="button"
                  id="btn-copy-obs-url"
                  className="camera-primary-btn obs-copy-btn"
                  onClick={handleCopy}
                >
                  {copied ? m.copiedBtn : m.copyBtn}
                </button>
                <a
                  href={obsUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={`ctrl-btn obs-open-link ${!obsOnline ? "disabled" : ""}`}
                  aria-disabled={!obsOnline}
                  onClick={(e) => {
                    if (!obsOnline) e.preventDefault();
                  }}
                >
                  {m.openPreview}
                </a>
              </div>

              <p className="camera-note">{m.tip}</p>
            </>
          )}
        </div>,
        document.body
      )
    : null;

  return (
    <>
      <button
        ref={btnRef}
        type="button"
        id="btn-obs-source"
        className={`obs-inline-btn ${open ? "open" : ""} ${obsOnline ? "live" : ""}`}
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        title={messages.topBar.obsTitle}
      >
        <span className={`obs-btn-dot ${obsOnline ? "on" : obsBusy ? "busy" : ""}`} />
        <span>{messages.topBar.obsButton}</span>
      </button>
      {popover}
    </>
  );
};
