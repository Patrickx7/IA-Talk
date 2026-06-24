// Client-side pronunciation/intelligibility analysis.
//
// Approach (free, no API key, runs entirely in the browser):
//   1. Re-transcribe the user's recorded audio with an acoustic ASR model
//      (wav2vec2 CTC) that transcribes "literally", without a strong language
//      model smoothing over mispronunciations.
//   2. Compare what the model *heard* against what the user *intended* to say
//      (the live speech-recognition transcript). Words that don't match are the
//      ones that sounded unclear — good candidates for pronunciation work.
//   3. Derive a clarity score, a verdict, flagged words and speaking pace.
//
// This is an intelligibility + fluency estimate, not strict IPA phoneme scoring
// (no browser-ready phoneme model exists) — but it is based on the real audio.

import type { TurnClip } from "./audioStore";

const MODEL_ID = "Xenova/wav2vec2-base-960h";
const TRANSFORMERS_URL = "https://cdn.jsdelivr.net/npm/@huggingface/transformers@3";

export interface FlaggedWord {
  intended: string;
  heard: string;
}

export interface PronunciationResult {
  /** Clarity score 0..10. */
  score: number;
  clarityPct: number;
  paceWpm: number;
  verdict: string;
  flagged: FlaggedWord[];
  analyzedTurns: number;
  totalWords: number;
}

export type PronProgress =
  | { type: "model"; pct: number }
  | { type: "analyze"; index: number; total: number };

// ---- Lazy CDN load of transformers.js (hidden from the bundler) ----
// eslint-disable-next-line @typescript-eslint/no-explicit-any
let transformersPromise: Promise<any> | null = null;
// eslint-disable-next-line @typescript-eslint/no-explicit-any
function loadTransformers(): Promise<any> {
  if (!transformersPromise) {
    const dynamicImport = new Function("u", "return import(u)") as (
      u: string,
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
    ) => Promise<any>;
    transformersPromise = dynamicImport(TRANSFORMERS_URL);
  }
  return transformersPromise;
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
let asrPromise: Promise<any> | null = null;
function getAsr(onProgress?: (p: PronProgress) => void) {
  if (!asrPromise) {
    asrPromise = (async () => {
      const transformers = await loadTransformers();
      transformers.env.allowLocalModels = false;
      return transformers.pipeline(
        "automatic-speech-recognition",
        MODEL_ID,
        {
          dtype: "q8",
          // eslint-disable-next-line @typescript-eslint/no-explicit-any
          progress_callback: (e: any) => {
            if (typeof e?.progress === "number") {
              onProgress?.({ type: "model", pct: Math.round(e.progress) });
            }
          },
        },
      );
    })();
  }
  return asrPromise;
}

// ---- Audio decoding ----
function resample(input: Float32Array, inRate: number, outRate: number) {
  if (inRate === outRate) return Float32Array.from(input);
  const ratio = inRate / outRate;
  const outLen = Math.floor(input.length / ratio);
  const out = new Float32Array(outLen);
  for (let i = 0; i < outLen; i++) {
    const idx = i * ratio;
    const i0 = Math.floor(idx);
    const i1 = Math.min(i0 + 1, input.length - 1);
    const frac = idx - i0;
    out[i] = input[i0] * (1 - frac) + input[i1] * frac;
  }
  return out;
}

async function decodeBlobTo16k(blob: Blob): Promise<Float32Array> {
  const arrayBuf = await blob.arrayBuffer();
  const AudioCtx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext: typeof AudioContext })
      .webkitAudioContext;
  let ctx: AudioContext;
  try {
    ctx = new AudioCtx({ sampleRate: 16000 });
  } catch {
    ctx = new AudioCtx();
  }
  const decoded = await ctx.decodeAudioData(arrayBuf.slice(0));
  const channel = decoded.getChannelData(0);
  const samples =
    decoded.sampleRate === 16000
      ? Float32Array.from(channel)
      : resample(channel, decoded.sampleRate, 16000);
  ctx.close().catch(() => {});
  return samples;
}

// ---- Text alignment ----
function normalizeWords(s: string): string[] {
  return s
    .toLowerCase()
    .replace(/[^a-z0-9'\s]/g, " ")
    .split(/\s+/)
    .filter(Boolean);
}

function align(
  intended: string[],
  heard: string[],
): { matched: number; flags: FlaggedWord[] } {
  const n = intended.length;
  const m = heard.length;
  const dp: number[][] = Array.from({ length: n + 1 }, () =>
    new Array(m + 1).fill(0),
  );
  for (let i = 0; i <= n; i++) dp[i][0] = i;
  for (let j = 0; j <= m; j++) dp[0][j] = j;
  for (let i = 1; i <= n; i++) {
    for (let j = 1; j <= m; j++) {
      const cost = intended[i - 1] === heard[j - 1] ? 0 : 1;
      dp[i][j] = Math.min(
        dp[i - 1][j] + 1,
        dp[i][j - 1] + 1,
        dp[i - 1][j - 1] + cost,
      );
    }
  }
  let i = n;
  let j = m;
  let matched = 0;
  const flags: FlaggedWord[] = [];
  while (i > 0 || j > 0) {
    if (
      i > 0 &&
      j > 0 &&
      intended[i - 1] === heard[j - 1] &&
      dp[i][j] === dp[i - 1][j - 1]
    ) {
      matched++;
      i--;
      j--;
    } else if (i > 0 && j > 0 && dp[i][j] === dp[i - 1][j - 1] + 1) {
      flags.push({ intended: intended[i - 1], heard: heard[j - 1] });
      i--;
      j--;
    } else if (i > 0 && dp[i][j] === dp[i - 1][j] + 1) {
      flags.push({ intended: intended[i - 1], heard: "—" });
      i--;
    } else {
      j--; // extra word the model heard; ignore
    }
  }
  return { matched, flags: flags.reverse() };
}

function dedupeFlags(flags: FlaggedWord[]): FlaggedWord[] {
  const seen = new Set<string>();
  const out: FlaggedWord[] = [];
  for (const f of flags) {
    if (f.intended.length < 3) continue; // skip tiny words (a, to, of…)
    if (seen.has(f.intended)) continue;
    seen.add(f.intended);
    out.push(f);
  }
  return out;
}

function verdictFor(score: number): string {
  if (score >= 8.5) return "Excelente — sua fala saiu bem clara!";
  if (score >= 7) return "Boa pronúncia — dá pra entender muito bem.";
  if (score >= 5) return "Razoável — alguns sons ficaram pouco claros.";
  return "Precisa de prática — várias palavras saíram difíceis de entender.";
}

/** Run the full analysis over the recorded clips. */
export async function analyzeClips(
  clips: TurnClip[],
  onProgress?: (p: PronProgress) => void,
): Promise<PronunciationResult> {
  let totalIntended = 0;
  let totalMatched = 0;
  let totalMs = 0;
  let analyzed = 0;
  const allFlags: FlaggedWord[] = [];

  for (let k = 0; k < clips.length; k++) {
    const clip = clips[k];
    const intendedWords = normalizeWords(clip.text || "");
    if (intendedWords.length === 0) continue;
    try {
      const samples = await decodeBlobTo16k(clip.blob);
      const asr = await getAsr(onProgress);
      const out = await asr(samples);
      const heardWords = normalizeWords(
        Array.isArray(out) ? out[0]?.text ?? "" : out?.text ?? "",
      );
      const { matched, flags } = align(intendedWords, heardWords);
      totalIntended += intendedWords.length;
      totalMatched += matched;
      totalMs += clip.durationMs;
      allFlags.push(...flags);
      analyzed++;
    } catch {
      // Skip clips that fail to decode/transcribe.
    }
    onProgress?.({ type: "analyze", index: k + 1, total: clips.length });
  }

  if (totalIntended === 0 || analyzed === 0) {
    throw new Error("no-analyzable-audio");
  }

  const ratio = totalMatched / totalIntended;
  const score = Math.round(ratio * 100) / 10;
  const clarityPct = Math.round(ratio * 100);
  const paceWpm =
    totalMs > 0 ? Math.round(totalIntended / (totalMs / 60000)) : 0;

  return {
    score,
    clarityPct,
    paceWpm,
    verdict: verdictFor(score),
    flagged: dedupeFlags(allFlags).slice(0, 12),
    analyzedTurns: analyzed,
    totalWords: totalIntended,
  };
}
