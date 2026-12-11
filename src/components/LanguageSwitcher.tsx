import React, { useEffect, useRef, useState } from "react";
import { SUPPORTED_LOCALES } from "../i18n/messages";
import type { Locale } from "../i18n/types";

interface LanguageSwitcherProps {
  locale: Locale;
  title: string;
  onChangeLocale: (next: Locale) => void;
}

export const LanguageSwitcher: React.FC<LanguageSwitcherProps> = ({
  locale,
  title,
  onChangeLocale
}) => {
  const [open, setOpen] = useState(false);
  const wrapRef = useRef<HTMLDivElement | null>(null);
  const activeOption =
    SUPPORTED_LOCALES.find((l) => l.id === locale) ?? SUPPORTED_LOCALES[0];

  useEffect(() => {
    if (!open) return;
    const onDocClick = (e: MouseEvent) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", onDocClick);
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("mousedown", onDocClick);
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  return (
    <div className="lang-switcher" ref={wrapRef}>
      <button
        type="button"
        id="btn-lang-switch"
        className={`icon-pill lang-trigger-btn ${open ? "open" : ""}`}
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-haspopup="listbox"
        title={title}
      >
        <span className="pill-label">🌐 {activeOption.shortLabel}</span>
        <span className="char-switch-caret" aria-hidden="true">
          ▾
        </span>
      </button>

      {open && (
        <div className="lang-popover" role="listbox" aria-label={title}>
          {SUPPORTED_LOCALES.map((opt) => {
            const active = opt.id === locale;
            return (
              <button
                key={opt.id}
                type="button"
                role="option"
                aria-selected={active}
                data-locale={opt.id}
                className={`lang-option ${active ? "active" : ""}`}
                onClick={() => {
                  onChangeLocale(opt.id);
                  setOpen(false);
                }}
              >
                <span>{opt.nativeLabel}</span>
                {active && <span className="lang-check">✓</span>}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
};
