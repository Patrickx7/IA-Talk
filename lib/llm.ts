// Gemini adapter via the REST API (no SDK dependency).
// Swap this file to change the "brain" provider (Groq, OpenAI, Claude, ...).

import type { ChatMessage } from "./types";

const API_KEY = process.env.GEMINI_API_KEY;
const MODEL = process.env.GEMINI_MODEL || "gemini-2.5-flash";
const ENDPOINT = "https://generativelanguage.googleapis.com/v1beta/models";

export function llmConfigured(): boolean {
  return Boolean(API_KEY);
}

export interface GenerateOptions {
  system: string;
  messages: ChatMessage[];
  temperature?: number;
  /** Ask the model to return strict JSON. */
  responseJson?: boolean;
  maxOutputTokens?: number;
}

interface GeminiPart {
  text?: string;
}
interface GeminiCandidate {
  content?: { parts?: GeminiPart[] };
}
interface GeminiResponse {
  candidates?: GeminiCandidate[];
  error?: { message?: string };
}

/**
 * Calls Gemini's generateContent endpoint. Maps our chat messages to Gemini's
 * roles (assistant -> "model"). Throws on missing key or API error so callers
 * can decide how to degrade.
 */
export async function geminiGenerate(opts: GenerateOptions): Promise<string> {
  if (!API_KEY) {
    throw new Error("LLM_NOT_CONFIGURED");
  }

  const contents = opts.messages.map((m) => ({
    role: m.role === "assistant" ? "model" : "user",
    parts: [{ text: m.content }],
  }));

  const body = {
    systemInstruction: { parts: [{ text: opts.system }] },
    contents,
    generationConfig: {
      temperature: opts.temperature ?? 0.8,
      maxOutputTokens: opts.maxOutputTokens ?? 800,
      ...(opts.responseJson
        ? { responseMimeType: "application/json" }
        : {}),
    },
  };

  const res = await fetch(
    `${ENDPOINT}/${MODEL}:generateContent?key=${API_KEY}`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    },
  );

  const data = (await res.json()) as GeminiResponse;

  if (!res.ok) {
    throw new Error(data.error?.message || `Gemini error ${res.status}`);
  }

  const text = data.candidates?.[0]?.content?.parts
    ?.map((p) => p.text ?? "")
    .join("")
    .trim();

  if (!text) {
    throw new Error("Empty response from Gemini");
  }
  return text;
}
