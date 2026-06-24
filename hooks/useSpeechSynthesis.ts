"use client";

import { useCallback, useEffect, useRef, useState } from "react";

export interface SpeakOptions {
  rate?: number;
  pitch?: number;
  voice?: SpeechSynthesisVoice | null;
}

export interface UseSpeechSynthesis {
  supported: boolean;
  speaking: boolean;
  voices: SpeechSynthesisVoice[];
  /** The English voice we picked as default. */
  voice: SpeechSynthesisVoice | null;
  setVoice: (v: SpeechSynthesisVoice | null) => void;
  /** Speak text; resolves when finished (or cancelled). */
  speak: (text: string, opts?: SpeakOptions) => Promise<void>;
  cancel: () => void;
}

/** Rank English voices so we pick a natural-sounding one when available. */
function scoreVoice(v: SpeechSynthesisVoice): number {
  if (!v.lang?.toLowerCase().startsWith("en")) return -1;
  let score = 0;
  const name = v.name.toLowerCase();
  if (v.lang.toLowerCase() === "en-us") score += 3;
  if (name.includes("google")) score += 4;
  if (name.includes("natural")) score += 4;
  if (name.includes("microsoft")) score += 2;
  if (/(jenny|aria|emma|sonia|libby|ava|samantha)/.test(name)) score += 2;
  if (v.localService) score += 1;
  return score;
}

/**
 * Text-to-speech via the browser's Web Speech API. Picks a good English voice,
 * exposes a promise-based `speak`, and works around Chrome's long-utterance
 * pause bug with a keep-alive resume.
 */
export function useSpeechSynthesis(): UseSpeechSynthesis {
  const [supported, setSupported] = useState(false);
  const [speaking, setSpeaking] = useState(false);
  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>([]);
  const [voice, setVoice] = useState<SpeechSynthesisVoice | null>(null);
  const keepAliveRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) {
      setSupported(false);
      return;
    }
    setSupported(true);

    const loadVoices = () => {
      const list = window.speechSynthesis.getVoices();
      if (!list.length) return;
      setVoices(list);
      setVoice((current) => {
        if (current) return current;
        const best = [...list]
          .map((v) => ({ v, s: scoreVoice(v) }))
          .filter((x) => x.s >= 0)
          .sort((a, b) => b.s - a.s)[0];
        return best?.v ?? list[0];
      });
    };

    loadVoices();
    window.speechSynthesis.onvoiceschanged = loadVoices;
    return () => {
      window.speechSynthesis.onvoiceschanged = null;
    };
  }, []);

  const clearKeepAlive = useCallback(() => {
    if (keepAliveRef.current) {
      clearInterval(keepAliveRef.current);
      keepAliveRef.current = null;
    }
  }, []);

  const cancel = useCallback(() => {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
    clearKeepAlive();
    window.speechSynthesis.cancel();
    setSpeaking(false);
  }, [clearKeepAlive]);

  const speak = useCallback(
    (text: string, opts: SpeakOptions = {}) =>
      new Promise<void>((resolve) => {
        if (
          typeof window === "undefined" ||
          !("speechSynthesis" in window) ||
          !text.trim()
        ) {
          resolve();
          return;
        }
        const synth = window.speechSynthesis;
        synth.cancel(); // stop anything in flight

        const utter = new SpeechSynthesisUtterance(text);
        const chosen = opts.voice ?? voice;
        if (chosen) utter.voice = chosen;
        utter.lang = chosen?.lang ?? "en-US";
        utter.rate = opts.rate ?? 1;
        utter.pitch = opts.pitch ?? 1;

        const done = () => {
          clearKeepAlive();
          setSpeaking(false);
          resolve();
        };
        utter.onend = done;
        utter.onerror = done;

        setSpeaking(true);
        synth.speak(utter);

        // Chrome pauses long utterances (~15s); nudge it to keep going.
        clearKeepAlive();
        keepAliveRef.current = setInterval(() => {
          if (synth.speaking) {
            synth.pause();
            synth.resume();
          }
        }, 10000);
      }),
    [voice, clearKeepAlive],
  );

  useEffect(() => () => clearKeepAlive(), [clearKeepAlive]);

  return { supported, speaking, voices, voice, setVoice, speak, cancel };
}
