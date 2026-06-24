"use client";

import { useCallback, useEffect, useRef, useState } from "react";

export interface RecordedClip {
  blob: Blob;
  durationMs: number;
}

export interface UseMicLevel {
  /** Smoothed amplitude 0..1. */
  level: number;
  active: boolean;
  error: string | null;
  start: () => Promise<void>;
  stop: () => void;
  /** Start recording a clip from the live mic stream (no-op if not active). */
  startClip: () => void;
  /** Stop the current clip and resolve its audio (or null if none/unsupported). */
  stopClip: () => Promise<RecordedClip | null>;
}

/**
 * Measures microphone input amplitude (RMS) so the avatar can react to the
 * user's voice. Owns its own getUserMedia stream and updates `level` ~30fps.
 */
export function useMicLevel(): UseMicLevel {
  const [level, setLevel] = useState(0);
  const [active, setActive] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const streamRef = useRef<MediaStream | null>(null);
  const ctxRef = useRef<AudioContext | null>(null);
  const rafRef = useRef<number | null>(null);
  const lastUpdateRef = useRef(0);
  const smoothedRef = useRef(0);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const clipStartRef = useRef(0);

  const stop = useCallback(() => {
    if (rafRef.current != null) cancelAnimationFrame(rafRef.current);
    rafRef.current = null;
    if (recorderRef.current && recorderRef.current.state !== "inactive") {
      try {
        recorderRef.current.stop();
      } catch {
        /* ignore */
      }
    }
    recorderRef.current = null;
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
    if (ctxRef.current && ctxRef.current.state !== "closed") {
      ctxRef.current.close().catch(() => {});
    }
    ctxRef.current = null;
    smoothedRef.current = 0;
    setLevel(0);
    setActive(false);
  }, []);

  const start = useCallback(async () => {
    if (typeof window === "undefined" || !navigator.mediaDevices?.getUserMedia) {
      setError("unsupported");
      return;
    }
    if (streamRef.current) return; // already running
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext })
          .webkitAudioContext;
      const ctx = new AudioCtx();
      ctxRef.current = ctx;
      const source = ctx.createMediaStreamSource(stream);
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 512;
      analyser.smoothingTimeConstant = 0.6;
      source.connect(analyser);
      const data = new Uint8Array(analyser.fftSize);

      setActive(true);
      setError(null);

      const tick = () => {
        analyser.getByteTimeDomainData(data);
        let sum = 0;
        for (let i = 0; i < data.length; i++) {
          const v = (data[i] - 128) / 128;
          sum += v * v;
        }
        const rms = Math.sqrt(sum / data.length);
        // Boost and clamp; speech RMS is typically small.
        const next = Math.min(1, rms * 3.2);
        // Exponential smoothing for a less jittery orb.
        smoothedRef.current = smoothedRef.current * 0.7 + next * 0.3;

        const now = performance.now();
        if (now - lastUpdateRef.current > 33) {
          lastUpdateRef.current = now;
          setLevel(smoothedRef.current);
        }
        rafRef.current = requestAnimationFrame(tick);
      };
      rafRef.current = requestAnimationFrame(tick);
    } catch (err) {
      setError(err instanceof Error ? err.name : "error");
      setActive(false);
    }
  }, []);

  const startClip = useCallback(() => {
    const stream = streamRef.current;
    if (!stream || typeof MediaRecorder === "undefined") return;
    try {
      const recorder = new MediaRecorder(stream);
      chunksRef.current = [];
      recorder.ondataavailable = (e) => {
        if (e.data.size > 0) chunksRef.current.push(e.data);
      };
      recorderRef.current = recorder;
      clipStartRef.current = performance.now();
      recorder.start();
    } catch {
      recorderRef.current = null;
    }
  }, []);

  const stopClip = useCallback(
    () =>
      new Promise<RecordedClip | null>((resolve) => {
        const recorder = recorderRef.current;
        if (!recorder || recorder.state === "inactive") {
          resolve(null);
          return;
        }
        const durationMs = performance.now() - clipStartRef.current;
        recorder.onstop = () => {
          const blob = new Blob(chunksRef.current, {
            type: recorder.mimeType || "audio/webm",
          });
          recorderRef.current = null;
          resolve(blob.size > 0 ? { blob, durationMs } : null);
        };
        try {
          recorder.stop();
        } catch {
          resolve(null);
        }
      }),
    [],
  );

  useEffect(() => () => stop(), [stop]);

  return { level, active, error, start, stop, startClip, stopClip };
}
