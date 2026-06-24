"use client";

import { useEffect, useRef, useState } from "react";
import { getClips } from "@/lib/audioStore";
import {
  analyzeClips,
  type PronProgress,
  type PronunciationResult,
} from "@/lib/pronunciation";

export type PronStatus =
  | "idle"
  | "none"
  | "loading-model"
  | "analyzing"
  | "done"
  | "error";

export interface UsePronunciation {
  status: PronStatus;
  modelPct: number;
  analyzeIndex: number;
  analyzeTotal: number;
  result: PronunciationResult | null;
}

/** Loads the session's audio clips and runs pronunciation analysis once. */
export function usePronunciation(sessionId: string): UsePronunciation {
  const [status, setStatus] = useState<PronStatus>("idle");
  const [modelPct, setModelPct] = useState(0);
  const [analyzeIndex, setAnalyzeIndex] = useState(0);
  const [analyzeTotal, setAnalyzeTotal] = useState(0);
  const [result, setResult] = useState<PronunciationResult | null>(null);
  const started = useRef(false);

  useEffect(() => {
    if (started.current) return;
    started.current = true;

    const clips = getClips(sessionId);
    if (!clips || clips.length === 0) {
      setStatus("none");
      return;
    }

    setStatus("loading-model");
    setAnalyzeTotal(clips.length);

    const onProgress = (p: PronProgress) => {
      if (p.type === "model") {
        setModelPct(p.pct);
      } else {
        setStatus("analyzing");
        setAnalyzeIndex(p.index);
        setAnalyzeTotal(p.total);
      }
    };

    analyzeClips(clips, onProgress)
      .then((r) => {
        setResult(r);
        setStatus("done");
      })
      .catch((e: unknown) => {
        const msg = e instanceof Error ? e.message : "";
        setStatus(msg === "no-analyzable-audio" ? "none" : "error");
      });
  }, [sessionId]);

  return { status, modelPct, analyzeIndex, analyzeTotal, result };
}
