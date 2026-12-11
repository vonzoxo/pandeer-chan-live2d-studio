import React, { useEffect, useRef, useState } from "react";
import type { CharacterProfile } from "../characters/types";
import type { UiMessages } from "../i18n/types";

interface CharacterSwitcherProps {
  characters: CharacterProfile[];
  defaultCharacterId: string;
  activeCharacter: CharacterProfile;
  messages: UiMessages;
  onSelectCharacter: (id: string) => void;
}

export const CharacterSwitcher: React.FC<CharacterSwitcherProps> = ({
  characters,
  defaultCharacterId,
  activeCharacter,
  messages,
  onSelectCharacter
}) => {
  const [open, setOpen] = useState(false);
  const [showAddTip, setShowAddTip] = useState(false);
  const wrapRef = useRef<HTMLDivElement | null>(null);
  const m = messages.charSwitcher;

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
    <div className="char-switcher" ref={wrapRef}>
      <button
        type="button"
        id="btn-switch-character"
        className={`icon-pill char-switch-btn ${open ? "open" : ""}`}
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-haspopup="listbox"
        title={messages.topBar.switchCharTitle}
      >
        <img
          src={activeCharacter.avatarUrl}
          alt={activeCharacter.name}
          className="char-switch-thumb"
          width={18}
          height={18}
        />
        <span className="pill-label">
          {messages.topBar.switchCharPrefix}
          {activeCharacter.name}
        </span>
        <span className="char-switch-caret" aria-hidden="true">
          ▾
        </span>
      </button>

      {open && (
        <div
          className="char-popover"
          role="listbox"
          aria-label={messages.topBar.switchCharTitle}
        >
          <div className="char-popover-header">
            <span>{m.header}</span>
            <span className="badge-mini">{m.countBadge(characters.length)}</span>
          </div>

          <div className="char-list">
            {characters.map((ch) => {
              const isCurrent = ch.id === activeCharacter.id;
              const isDefault = ch.id === defaultCharacterId;
              return (
                <button
                  key={ch.id}
                  type="button"
                  role="option"
                  aria-selected={isCurrent}
                  className={`char-option ${isCurrent ? "active" : ""}`}
                  onClick={() => {
                    onSelectCharacter(ch.id);
                    setOpen(false);
                  }}
                >
                  <img
                    src={ch.avatarUrl}
                    alt={ch.name}
                    className="char-option-avatar"
                    width={42}
                    height={42}
                  />
                  <div className="char-option-info">
                    <div className="char-option-title">
                      <strong>{ch.name}</strong>
                      {isDefault && (
                        <span className="char-tag-default">{m.tagDefault}</span>
                      )}
                      {isCurrent && (
                        <span className="char-tag-active">{m.tagActive}</span>
                      )}
                    </div>
                    <p>{ch.subtitle}</p>
                  </div>
                </button>
              );
            })}
          </div>

          <div className="char-add-section">
            <button
              type="button"
              className="char-add-btn"
              onClick={() => setShowAddTip((v) => !v)}
            >
              <span>{m.howToAdd}</span>
              <span>{showAddTip ? m.collapseGuide : m.expandGuide}</span>
            </button>

            {showAddTip && (
              <div className="char-add-guide">
                <p>{m.guideIntro}</p>
                <ol>
                  <li>
                    {m.step1Prefix}
                    <code>public/characters/&lt;ID&gt;/</code>
                    {m.step1Mid}
                    <code>character.json</code>、<code>avatar.png</code>、<code>layers/</code>
                  </li>
                  <li>
                    {m.step2Prefix}
                    <code>public/characters/index.json</code>
                    {m.step2Suffix}
                  </li>
                  <li>
                    {m.step3Prefix}
                    <code>nb3-live2d-character-creator</code>
                    {m.step3Suffix}
                  </li>
                </ol>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
