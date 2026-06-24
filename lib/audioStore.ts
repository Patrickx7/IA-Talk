// In-memory store for per-turn audio clips, keyed by session id.
// Lives in the client JS context and survives client-side navigation (room ->
// report). It is intentionally NOT persisted: on a full page reload the audio is
// gone and the report simply skips the pronunciation analysis.

export interface TurnClip {
  /** What the speech-recognition heard the user say (the "intended" text). */
  text: string;
  /** Recorded audio of that turn. */
  blob: Blob;
  /** Clip length in milliseconds. */
  durationMs: number;
}

const store = new Map<string, TurnClip[]>();

export function setClips(sessionId: string, clips: TurnClip[]): void {
  if (clips.length) store.set(sessionId, clips);
}

export function getClips(sessionId: string): TurnClip[] | null {
  return store.get(sessionId) ?? null;
}

export function clearClips(sessionId: string): void {
  store.delete(sessionId);
}
