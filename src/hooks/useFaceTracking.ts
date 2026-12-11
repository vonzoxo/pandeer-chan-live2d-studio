import { useCallback, useEffect, useRef, useState } from "react";
import { FaceTracker } from "../engine/FaceTracker";
import { UI_MESSAGES } from "../i18n/messages";
import type { Locale } from "../i18n/types";
import {
  createDefaultFaceRigInput,
  type FaceRigInput,
  type FaceTrackerStatus
} from "../types/live2d";

export interface UseFaceTrackingResult {
  faceInputRef: React.MutableRefObject<FaceRigInput>;
  videoRef: React.RefObject<HTMLVideoElement | null>;
  overlayCanvasRef: React.RefObject<HTMLCanvasElement | null>;
  status: FaceTrackerStatus;
  hasFace: boolean;
  error: string | null;
  mirror: boolean;
  sensitivity: number;
  showPreview: boolean;
  showLandmarks: boolean;
  start: () => Promise<boolean>;
  stop: () => void;
  toggle: () => Promise<void>;
  calibrate: () => void;
  setMirror: (v: boolean) => void;
  setSensitivity: (v: number) => void;
  setShowPreview: (v: boolean) => void;
  setShowLandmarks: (v: boolean) => void;
}

export function useFaceTracking(locale: Locale = "zh"): UseFaceTrackingResult {
  const localeRef = useRef<Locale>(locale);
  localeRef.current = locale;
  const faceInputRef = useRef<FaceRigInput>(createDefaultFaceRigInput());
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const overlayCanvasRef = useRef<HTMLCanvasElement | null>(null);

  const trackerRef = useRef<FaceTracker | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const rafRef = useRef<number | null>(null);
  const showPreviewRef = useRef<boolean>(true);
  const showLandmarksRef = useRef<boolean>(true);
  const lastHasFaceRef = useRef<boolean>(false);

  const [status, setStatus] = useState<FaceTrackerStatus>("idle");
  const [hasFace, setHasFace] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [mirror, setMirrorState] = useState(true);
  const [sensitivity, setSensitivityState] = useState(1.15);
  const [showPreview, setShowPreviewState] = useState(true);
  const [showLandmarks, setShowLandmarksState] = useState(true);

  const stop = useCallback(() => {
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    if (overlayCanvasRef.current) {
      const ctx = overlayCanvasRef.current.getContext("2d");
      ctx?.clearRect(
        0,
        0,
        overlayCanvasRef.current.width,
        overlayCanvasRef.current.height
      );
    }
    faceInputRef.current.active = false;
    faceInputRef.current.hasFace = false;
    lastHasFaceRef.current = false;
    setHasFace(false);
    setStatus("idle");
  }, []);

  const start = useCallback(async (): Promise<boolean> => {
    setError(null);
    setStatus("loading");

    try {
      const camMsg = UI_MESSAGES[localeRef.current].cameraCard;
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        throw new Error(camMsg.errUnsupported);
      }

      if (!trackerRef.current) {
        trackerRef.current = new FaceTracker();
      }
      trackerRef.current.mirror = mirror;
      trackerRef.current.sensitivity = sensitivity;
      trackerRef.current.resetCalibration();

      // Load MediaPipe model & request camera stream concurrently
      const [stream] = await Promise.all([
        navigator.mediaDevices.getUserMedia({
          video: {
            width: { ideal: 640 },
            height: { ideal: 480 },
            facingMode: "user"
          },
          audio: false
        }),
        trackerRef.current.init()
      ]);

      streamRef.current = stream;

      const video = videoRef.current;
      if (!video) {
        stream.getTracks().forEach((t) => t.stop());
        throw new Error(camMsg.errVideoNotReady);
      }

      video.srcObject = stream;
      await video.play();

      faceInputRef.current.active = true;
      setStatus("active");

      const detectLoop = (now: number) => {
        if (!faceInputRef.current.active || !videoRef.current || !trackerRef.current) {
          return;
        }
        const detected = trackerRef.current.processFrame(
          videoRef.current,
          now,
          faceInputRef.current,
          showPreviewRef.current ? overlayCanvasRef.current : null,
          showLandmarksRef.current
        );
        if (detected !== lastHasFaceRef.current) {
          lastHasFaceRef.current = detected;
          setHasFace(detected);
        }
        rafRef.current = requestAnimationFrame(detectLoop);
      };

      rafRef.current = requestAnimationFrame(detectLoop);
      return true;
    } catch (err) {
      stop();
      const camMsg = UI_MESSAGES[localeRef.current].cameraCard;
      const rawMsg = err instanceof Error ? err.message : String(err);
      let friendly = rawMsg;
      if (rawMsg.includes("Permission denied") || rawMsg.includes("NotAllowedError")) {
        friendly = camMsg.errPermission;
      } else if (
        rawMsg.includes("NotFoundError") ||
        rawMsg.includes("Requested device not found")
      ) {
        friendly = camMsg.errNotFound;
      }
      setError(friendly);
      setStatus("error");
      return false;
    }
  }, [mirror, sensitivity, stop]);

  const toggle = useCallback(async () => {
    if (status === "active" || status === "loading") {
      stop();
    } else {
      await start();
    }
  }, [status, start, stop]);

  const calibrate = useCallback(() => {
    trackerRef.current?.calibrate();
  }, []);

  const setMirror = useCallback((v: boolean) => {
    setMirrorState(v);
    if (trackerRef.current) trackerRef.current.mirror = v;
  }, []);

  const setSensitivity = useCallback((v: number) => {
    setSensitivityState(v);
    if (trackerRef.current) trackerRef.current.sensitivity = v;
  }, []);

  const setShowPreview = useCallback((v: boolean) => {
    setShowPreviewState(v);
    showPreviewRef.current = v;
  }, []);

  const setShowLandmarks = useCallback((v: boolean) => {
    setShowLandmarksState(v);
    showLandmarksRef.current = v;
  }, []);

  // StrictMode-safe unmount disposal
  useEffect(() => {
    return () => {
      stop();
      trackerRef.current?.dispose();
      trackerRef.current = null;
    };
  }, [stop]);

  return {
    faceInputRef,
    videoRef,
    overlayCanvasRef,
    status,
    hasFace,
    error,
    mirror,
    sensitivity,
    showPreview,
    showLandmarks,
    start,
    stop,
    toggle,
    calibrate,
    setMirror,
    setSensitivity,
    setShowPreview,
    setShowLandmarks
  };
}
