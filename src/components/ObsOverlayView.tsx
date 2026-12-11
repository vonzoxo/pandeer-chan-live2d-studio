import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  findCharacterById,
  loadCharacterRegistry,
  type CharacterRegistryState
} from "../characters/registry";
import { Live2DEngine } from "../engine/Live2DEngine";
import type { WindDirection } from "../engine/WebGLHairMesh";
import {
  createDefaultFaceRigInput,
  type ActionId,
  type ExpressionId,
  type FaceRigInput
} from "../types/live2d";

export interface ObsSyncPayload {
  characterId?: string;
  expression?: ExpressionId;
  windStrength?: number;
  windDir?: WindDirection;
  explodePercent?: number;
  layerVisible?: Record<string, boolean>;
  action?: { seq: number; id: ActionId };
  face?: FaceRigInput;
}

export const ObsOverlayView: React.FC = () => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const engineRef = useRef<Live2DEngine | null>(null);
  const faceInputRef = useRef<FaceRigInput>(createDefaultFaceRigInput());
  const lastActionSeqRef = useRef<number>(0);

  const query = useMemo(() => {
    const p = new URLSearchParams(window.location.search);
    const bg = (p.get("bg") || "transparent").toLowerCase();
    const zoom = Number(p.get("zoom") || "1");
    const offsetY = Number(p.get("offsetY") || "0");
    const shadow = p.get("shadow") === "1";
    const requestedChar = p.get("character");
    return {
      bg,
      zoom: Number.isFinite(zoom) && zoom > 0 ? zoom : 1,
      offsetY: Number.isFinite(offsetY) ? offsetY : 0,
      shadow,
      requestedChar
    };
  }, []);

  const [registry, setRegistry] = useState<CharacterRegistryState | null>(null);
  const [characterId, setCharacterId] = useState<string>(
    query.requestedChar || ""
  );

  // Dynamically load character packs from public/characters/
  useEffect(() => {
    let cancelled = false;
    loadCharacterRegistry()
      .then((reg) => {
        if (cancelled) return;
        setRegistry(reg);
        const initial = findCharacterById(
          reg.characters,
          query.requestedChar,
          reg.defaultId
        );
        if (initial) setCharacterId(initial.id);
      })
      .catch((err) => {
        console.error("OBS character registry load error:", err);
      });
    return () => {
      cancelled = true;
    };
  }, [query.requestedChar]);

  const activeCharacter = useMemo(() => {
    if (!registry) return null;
    return findCharacterById(registry.characters, characterId, registry.defaultId);
  }, [registry, characterId]);

  // Enforce 100% pure transparent (or optional chroma-key) page background for OBS Browser Source
  useEffect(() => {
    const html = document.documentElement;
    const body = document.body;
    const root = document.getElementById("root");
    html.classList.add("obs-mode-root");
    body.className = "obs-mode-body";
    const bgColor =
      query.bg === "green"
        ? "#00FF00"
        : query.bg === "blue"
          ? "#0000FF"
          : "transparent";
    html.style.setProperty("background", bgColor, "important");
    body.style.setProperty("background", bgColor, "important");
    root?.style.setProperty("background", bgColor, "important");
    return () => {
      html.classList.remove("obs-mode-root");
      html.style.removeProperty("background");
      body.style.removeProperty("background");
      root?.style.removeProperty("background");
    };
  }, [query.bg]);

  // Mount pure character-only Live2D engine once character pack is loaded
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !activeCharacter) return;

    const engine = new Live2DEngine(canvas, {
      character: activeCharacter,
      faceInputRef,
      showFloorShadow: query.shadow,
      obsFraming: true,
      cameraZoom: query.zoom,
      cameraOffsetY: query.offsetY
    });
    engine.trackingEnabled = false; // Pure autonomous idle or Studio-synced webcam mocap (never chases stray cursor in OBS)
    engineRef.current = engine;

    engine.load().catch((err) => {
      console.error("OBS Live2D load error:", err);
    });

    return () => {
      engine.dispose();
      engineRef.current = null;
    };
  }, [activeCharacter, query.shadow, query.zoom, query.offsetY]);

  // Receive real-time state & webcam mocap frames from Studio via SSE (/api/obs/stream) + BroadcastChannel
  useEffect(() => {
    const applyPayload = (data: ObsSyncPayload) => {
      if (data.characterId && data.characterId !== characterId) {
        const targetId = data.characterId;
        if (registry?.characters.some((c) => c.id === targetId)) {
          setCharacterId(targetId);
        } else {
          // Newly added pack: reload registry on demand without restarting OBS!
          loadCharacterRegistry()
            .then((reg) => {
              setRegistry(reg);
              const found = findCharacterById(reg.characters, targetId, reg.defaultId);
              if (found) setCharacterId(found.id);
            })
            .catch(() => {});
        }
      }
      const engine = engineRef.current;
      if (!engine) return;

      if (data.expression) {
        engine.setExpression(data.expression, 0);
      }
      if (typeof data.windStrength === "number") {
        engine.windStrength = data.windStrength;
      }
      if (data.windDir) {
        engine.windDir = data.windDir;
      }
      if (typeof data.explodePercent === "number") {
        engine.setExplodeAmount(data.explodePercent / 100);
      }
      if (data.layerVisible) {
        for (const [k, v] of Object.entries(data.layerVisible)) {
          engine.setLayerVisible(k, v);
        }
      }
      if (data.action && data.action.seq > lastActionSeqRef.current) {
        lastActionSeqRef.current = data.action.seq;
        engine.triggerAction(data.action.id);
      }
      if (data.face) {
        Object.assign(faceInputRef.current, data.face);
      }
    };

    // 1. Cross-browser / OBS CEF Server-Sent Events stream (from obs-server on port 5174)
    let es: EventSource | null = null;
    try {
      const streamUrl =
        window.location.port === "5174"
          ? "/api/obs/stream"
          : "http://127.0.0.1:5174/api/obs/stream";
      es = new EventSource(streamUrl);
      es.onmessage = (ev) => {
        try {
          applyPayload(JSON.parse(ev.data) as ObsSyncPayload);
        } catch {
          // ignore malformed sync packets
        }
      };
    } catch {
      // Standalone mode without sync server is still fully supported
    }

    // 2. Same-browser BroadcastChannel fallback
    let bc: BroadcastChannel | null = null;
    if (typeof BroadcastChannel !== "undefined") {
      try {
        bc = new BroadcastChannel("pandeer-obs-sync");
        bc.onmessage = (ev) => {
          if (ev.data && typeof ev.data === "object") {
            applyPayload(ev.data as ObsSyncPayload);
          }
        };
      } catch {
        // ignore
      }
    }

    return () => {
      es?.close();
      bc?.close();
    };
  }, [characterId, registry]);

  return (
    <div className="obs-stage-root">
      <canvas
        ref={canvasRef}
        id="obs-live2d-canvas"
        aria-label="OBS 透明虚拟形象画布"
      />
    </div>
  );
};
