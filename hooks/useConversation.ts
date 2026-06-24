"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useSpeechRecognition } from "./useSpeechRecognition";
import { useSpeechSynthesis } from "./useSpeechSynthesis";
import { useMicLevel } from "./useMicLevel";
import type { TurnClip } from "@/lib/audioStore";
import type {
  AvatarState,
  ChatMessage,
  InterviewConfig,
  Level,
  SessionType,
} from "@/lib/types";

export interface UseConversationOptions {
  type: SessionType;
  level: Level;
  config?: InterviewConfig;
  /** Record per-turn audio for the post-session pronunciation analysis. */
  recordAudio?: boolean;
}

export interface UseConversation {
  status: AvatarState;
  started: boolean;
  messages: ChatMessage[];
  /** Live caption text to display (user interim or AI speech). */
  caption: string;
  micLevel: number;
  sttSupported: boolean;
  ttsSupported: boolean;
  error: string | null;
  /** Whether the demo fallback (no API key) is in use. */
  mock: boolean;
  begin: () => Promise<void>;
  toggleMic: () => void;
  endSession: () => ChatMessage[];
  /** Per-turn audio clips recorded during the session (if recordAudio). */
  getClips: () => TurnClip[];
  speakRate: number;
}

const RATE_BY_LEVEL: Record<Level, number> = {
  basico: 0.9,
  intermediario: 1.0,
  avancado: 1.05,
};

export function useConversation(opts: UseConversationOptions): UseConversation {
  const { type, level, config, recordAudio = false } = opts;

  const recognition = useSpeechRecognition({ lang: "en-US" });
  const synth = useSpeechSynthesis();
  const mic = useMicLevel();
  const clipsRef = useRef<TurnClip[]>([]);

  const [status, setStatusState] = useState<AvatarState>("idle");
  const [started, setStarted] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [mock, setMock] = useState(false);

  const statusRef = useRef<AvatarState>("idle");
  const messagesRef = useRef<ChatMessage[]>([]);
  const startedRef = useRef(false);

  const speakRate = RATE_BY_LEVEL[level];

  const setStatus = useCallback((s: AvatarState) => {
    statusRef.current = s;
    setStatusState(s);
  }, []);

  const commitMessages = useCallback((next: ChatMessage[]) => {
    messagesRef.current = next;
    setMessages(next);
  }, []);

  // Send the current history to the AI and speak the reply.
  const respondTo = useCallback(
    async (history: ChatMessage[]) => {
      setStatus("thinking");
      try {
        const res = await fetch("/api/chat", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ type, level, config, messages: history }),
        });
        const data = await res.json();
        if (!res.ok || data.error) {
          throw new Error(data.error || `HTTP ${res.status}`);
        }
        if (data.mock) setMock(true);
        const reply: string = data.reply;
        commitMessages([...history, { role: "assistant", content: reply }]);

        setStatus("speaking");
        await synth.speak(reply, { rate: speakRate });
        setStatus("idle");
      } catch (err) {
        setError(err instanceof Error ? err.message : "Falha na IA");
        setStatus("idle");
      }
    },
    [type, level, config, synth, speakRate, setStatus, commitMessages],
  );

  const begin = useCallback(async () => {
    if (startedRef.current) return;
    startedRef.current = true;
    setStarted(true);
    setError(null);
    // Prime the mic (permission + amplitude) so the avatar reacts to the user.
    await mic.start();
    // AI speaks first.
    await respondTo([]);
  }, [mic, respondTo]);

  const startTurn = useCallback(() => {
    synth.cancel();
    recognition.reset();
    recognition.start();
    if (recordAudio) mic.startClip();
    setStatus("listening");
  }, [synth, recognition, setStatus, recordAudio, mic]);

  const endTurn = useCallback(() => {
    recognition.stop();
    const text = recognition.getCurrentText().trim();
    const clipPromise = recordAudio ? mic.stopClip() : Promise.resolve(null);
    if (!text) {
      void clipPromise; // discard audio with no transcript
      setStatus("idle");
      return;
    }
    if (recordAudio) {
      void clipPromise.then((clip) => {
        if (clip) {
          clipsRef.current.push({
            text,
            blob: clip.blob,
            durationMs: clip.durationMs,
          });
        }
      });
    }
    const history: ChatMessage[] = [
      ...messagesRef.current,
      { role: "user", content: text },
    ];
    commitMessages(history);
    void respondTo(history);
  }, [recognition, respondTo, setStatus, commitMessages, recordAudio, mic]);

  const toggleMic = useCallback(() => {
    const s = statusRef.current;
    if (s === "listening") {
      endTurn();
    } else if (s === "idle") {
      startTurn();
    } else if (s === "speaking") {
      // Barge-in: interrupt the AI and start listening.
      synth.cancel();
      startTurn();
    }
    // While "thinking", ignore taps.
  }, [endTurn, startTurn, synth]);

  const endSession = useCallback(() => {
    recognition.stop();
    synth.cancel();
    mic.stop();
    setStatus("idle");
    startedRef.current = false;
    return messagesRef.current;
  }, [recognition, synth, mic, setStatus]);

  const getClips = useCallback(() => clipsRef.current, []);

  // Surface recognition errors.
  useEffect(() => {
    if (recognition.error) setError(`Reconhecimento de voz: ${recognition.error}`);
  }, [recognition.error]);

  // Cleanup on unmount.
  useEffect(() => {
    return () => {
      try {
        recognition.stop();
        synth.cancel();
        mic.stop();
      } catch {
        /* ignore */
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const lastAssistant = [...messages].reverse().find((m) => m.role === "assistant");
  const caption =
    status === "listening"
      ? recognition.interim
      : status === "speaking"
        ? lastAssistant?.content ?? ""
        : "";

  return {
    status,
    started,
    messages,
    caption,
    micLevel: mic.level,
    sttSupported: recognition.supported,
    ttsSupported: synth.supported,
    error,
    mock,
    begin,
    toggleMic,
    endSession,
    getClips,
    speakRate,
  };
}
