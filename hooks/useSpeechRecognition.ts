"use client";

import { useCallback, useEffect, useRef, useState } from "react";

// ---- Minimal typings for the Web Speech API (absent from TS DOM lib) ----
interface SRAlternative {
  transcript: string;
  confidence: number;
}
interface SRResult {
  isFinal: boolean;
  length: number;
  [index: number]: SRAlternative;
}
interface SRResultList {
  length: number;
  [index: number]: SRResult;
}
interface SREvent extends Event {
  resultIndex: number;
  results: SRResultList;
}
interface SRErrorEvent extends Event {
  error: string;
  message: string;
}
interface SpeechRecognitionLike extends EventTarget {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  maxAlternatives: number;
  start(): void;
  stop(): void;
  abort(): void;
  onresult: ((e: SREvent) => void) | null;
  onerror: ((e: SRErrorEvent) => void) | null;
  onend: (() => void) | null;
  onstart: (() => void) | null;
}
type SRCtor = new () => SpeechRecognitionLike;

declare global {
  interface Window {
    SpeechRecognition?: SRCtor;
    webkitSpeechRecognition?: SRCtor;
  }
}

export interface UseSpeechRecognitionOptions {
  lang?: string;
}

export interface UseSpeechRecognition {
  /** Whether the browser supports the Web Speech API. */
  supported: boolean;
  /** Whether we are actively listening. */
  listening: boolean;
  /** Live (not-yet-final) transcription, for captions. */
  interim: string;
  /** Accumulated final transcription since the last start/reset. */
  finalText: string;
  /** Last recognition error code, if any. */
  error: string | null;
  start: () => void;
  stop: () => void;
  reset: () => void;
  /** Synchronously read the full text (final + interim) right now. */
  getCurrentText: () => string;
}

/**
 * Speech-to-text via the browser's Web Speech API. Handles auto-restart while
 * intended to be listening, accumulates final segments and exposes live interim
 * text for captions. Works best in Chrome/Edge.
 */
export function useSpeechRecognition(
  opts: UseSpeechRecognitionOptions = {},
): UseSpeechRecognition {
  const { lang = "en-US" } = opts;

  const [supported, setSupported] = useState(false);
  const [listening, setListening] = useState(false);
  const [interim, setInterim] = useState("");
  const [finalText, setFinalText] = useState("");
  const [error, setError] = useState<string | null>(null);

  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);
  const wantListeningRef = useRef(false);
  const finalRef = useRef("");
  const interimRef = useRef("");

  useEffect(() => {
    if (typeof window === "undefined") return;
    const Ctor = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!Ctor) {
      setSupported(false);
      return;
    }
    setSupported(true);

    const recognition = new Ctor();
    recognition.lang = lang;
    recognition.continuous = true;
    recognition.interimResults = true;
    recognition.maxAlternatives = 1;

    recognition.onresult = (e: SREvent) => {
      let interimChunk = "";
      for (let i = e.resultIndex; i < e.results.length; i++) {
        const result = e.results[i];
        const text = result[0]?.transcript ?? "";
        if (result.isFinal) {
          finalRef.current = (finalRef.current + " " + text).trim();
        } else {
          interimChunk += text;
        }
      }
      interimRef.current = interimChunk;
      setInterim(interimChunk);
      setFinalText(finalRef.current);
    };

    recognition.onerror = (e: SRErrorEvent) => {
      // "no-speech" and "aborted" are expected and harmless.
      if (e.error !== "no-speech" && e.error !== "aborted") {
        setError(e.error);
      }
    };

    recognition.onend = () => {
      // Auto-restart if we still intend to listen (Chrome stops on silence).
      if (wantListeningRef.current) {
        try {
          recognition.start();
        } catch {
          /* already started — ignore */
        }
      } else {
        setListening(false);
      }
    };

    recognitionRef.current = recognition;

    return () => {
      wantListeningRef.current = false;
      try {
        recognition.abort();
      } catch {
        /* ignore */
      }
      recognitionRef.current = null;
    };
  }, [lang]);

  const start = useCallback(() => {
    const recognition = recognitionRef.current;
    if (!recognition) return;
    finalRef.current = "";
    interimRef.current = "";
    setInterim("");
    setFinalText("");
    setError(null);
    wantListeningRef.current = true;
    setListening(true);
    try {
      recognition.start();
    } catch {
      /* already running */
    }
  }, []);

  const stop = useCallback(() => {
    const recognition = recognitionRef.current;
    wantListeningRef.current = false;
    setListening(false);
    if (!recognition) return;
    try {
      recognition.stop();
    } catch {
      /* ignore */
    }
  }, []);

  const reset = useCallback(() => {
    finalRef.current = "";
    interimRef.current = "";
    setInterim("");
    setFinalText("");
    setError(null);
  }, []);

  const getCurrentText = useCallback(
    () => `${finalRef.current} ${interimRef.current}`.trim(),
    [],
  );

  return {
    supported,
    listening,
    interim,
    finalText,
    error,
    start,
    stop,
    reset,
    getCurrentText,
  };
}
