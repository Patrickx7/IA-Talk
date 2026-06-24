// Lightweight client-side handoff between the interview room and the feedback
// page, using sessionStorage. Keyed by a generated session id (also used in the
// URL). Persistence to Supabase is optional and handled separately.

import type { ChatMessage, InterviewConfig, Level, SessionType } from "./types";

export interface StoredInterview {
  id: string;
  type: SessionType;
  level: Level;
  config: InterviewConfig;
  transcript?: ChatMessage[];
  createdAt: number;
}

const key = (id: string) => `iatalk:session:${id}`;

export function newSessionId(): string {
  if (typeof crypto !== "undefined" && crypto.randomUUID) {
    return crypto.randomUUID();
  }
  return Math.random().toString(36).slice(2) + Date.now().toString(36);
}

export function saveInterview(s: StoredInterview): void {
  if (typeof window === "undefined") return;
  try {
    sessionStorage.setItem(key(s.id), JSON.stringify(s));
  } catch {
    /* storage full / disabled */
  }
}

export function loadInterview(id: string): StoredInterview | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = sessionStorage.getItem(key(id));
    return raw ? (JSON.parse(raw) as StoredInterview) : null;
  } catch {
    return null;
  }
}

/** Stable anonymous id so sessions can be grouped without login. */
export function anonClientId(): string {
  if (typeof window === "undefined") return "anon";
  const k = "iatalk:anon";
  let id = localStorage.getItem(k);
  if (!id) {
    id = newSessionId();
    localStorage.setItem(k, id);
  }
  return id;
}
