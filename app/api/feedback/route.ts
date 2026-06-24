import { NextResponse } from "next/server";
import { geminiGenerate, llmConfigured } from "@/lib/llm";
import { buildFeedbackSystemPrompt, transcriptToText } from "@/lib/prompts";
import type {
  ChatMessage,
  Feedback,
  FeedbackScores,
  InterviewConfig,
} from "@/lib/types";

export const runtime = "nodejs";

interface FeedbackRequest {
  transcript: ChatMessage[];
  config?: InterviewConfig;
}

function num(v: unknown, fallback = 0): number {
  const n = typeof v === "number" ? v : Number(v);
  if (!Number.isFinite(n)) return fallback;
  return Math.max(0, Math.min(10, Math.round(n * 10) / 10));
}

function strArray(v: unknown): string[] {
  if (!Array.isArray(v)) return [];
  return v.filter((x): x is string => typeof x === "string").slice(0, 6);
}

/** Pull a JSON object out of a possibly fenced/wrapped model response. */
function extractJson(text: string): string {
  const fenced = text.match(/```(?:json)?\s*([\s\S]*?)```/i);
  if (fenced) return fenced[1].trim();
  const start = text.indexOf("{");
  const end = text.lastIndexOf("}");
  if (start !== -1 && end !== -1 && end > start) {
    return text.slice(start, end + 1);
  }
  return text;
}

function coerceFeedback(raw: unknown): Feedback {
  const obj = (raw ?? {}) as Record<string, unknown>;
  const s = (obj.scores ?? {}) as Record<string, unknown>;
  const scores: FeedbackScores = {
    nota_geral: num(s.nota_geral),
    pronuncia: num(s.pronuncia),
    gramatica: num(s.gramatica),
    fluencia: num(s.fluencia),
    vocabulario: num(s.vocabulario),
    confianca: num(s.confianca),
  };

  const frases = Array.isArray(obj.frases_corrigidas)
    ? (obj.frases_corrigidas as unknown[])
        .map((f) => {
          const o = (f ?? {}) as Record<string, unknown>;
          return {
            original: typeof o.original === "string" ? o.original : "",
            corrected: typeof o.corrected === "string" ? o.corrected : "",
            explanation:
              typeof o.explanation === "string" ? o.explanation : undefined,
          };
        })
        .filter((f) => f.original || f.corrected)
        .slice(0, 5)
    : [];

  return {
    scores,
    resumo: typeof obj.resumo === "string" ? obj.resumo : "",
    pontos_fortes: strArray(obj.pontos_fortes),
    pontos_a_melhorar: strArray(obj.pontos_a_melhorar),
    frases_corrigidas: frases,
    sugestoes: strArray(obj.sugestoes),
  };
}

// Demo feedback used when there is no API key or the model output can't be parsed.
function mockFeedback(transcript: ChatMessage[]): Feedback {
  const userTurns = transcript.filter((m) => m.role === "user");
  const words = userTurns.reduce(
    (acc, m) => acc + m.content.trim().split(/\s+/).filter(Boolean).length,
    0,
  );
  const spoke = words > 8;
  const base = spoke ? 7 : 3;
  const sample = userTurns[0]?.content?.slice(0, 80);

  return {
    scores: {
      nota_geral: base,
      pronuncia: base - 0.5,
      gramatica: base,
      fluencia: spoke ? 6.5 : 3,
      vocabulario: spoke ? 7 : 3,
      confianca: spoke ? 7 : 3.5,
    },
    resumo: spoke
      ? "Boa participação! Você manteve a conversa e se expressou em inglês. Este é um relatório de demonstração — configure a chave de IA (GEMINI_API_KEY) para receber uma análise detalhada e personalizada."
      : "Houve pouca fala para analisar. Tente responder com frases mais completas. Este é um relatório de demonstração — configure a GEMINI_API_KEY para uma análise real.",
    pontos_fortes: spoke
      ? ["Você conseguiu manter o diálogo em inglês.", "Demonstrou iniciativa ao responder."]
      : ["Você iniciou a prática — o primeiro passo é o mais importante."],
    pontos_a_melhorar: [
      "Use frases mais longas e completas.",
      "Pratique conectar ideias com 'because', 'however', 'so'.",
    ],
    frases_corrigidas: sample
      ? [
          {
            original: sample,
            corrected: sample,
            explanation:
              "Análise detalhada disponível com a chave de IA configurada.",
          },
        ]
      : [],
    sugestoes: [
      "Faça uma entrevista por dia para ganhar fluência.",
      "Releia suas frases corrigidas em voz alta.",
    ],
  };
}

export async function POST(req: Request) {
  let payload: FeedbackRequest;
  try {
    payload = (await req.json()) as FeedbackRequest;
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const transcript = Array.isArray(payload.transcript) ? payload.transcript : [];

  if (transcript.length === 0) {
    return NextResponse.json({ feedback: mockFeedback(transcript), mock: true });
  }

  if (!llmConfigured()) {
    return NextResponse.json({ feedback: mockFeedback(transcript), mock: true });
  }

  try {
    const system = buildFeedbackSystemPrompt(payload.config);
    const userText = transcriptToText(transcript);
    const text = await geminiGenerate({
      system,
      messages: [{ role: "user", content: userText }],
      temperature: 0.3,
      responseJson: true,
      maxOutputTokens: 1400,
    });
    const parsed = JSON.parse(extractJson(text));
    return NextResponse.json({ feedback: coerceFeedback(parsed) });
  } catch {
    // Graceful: never block the user on a parsing/model hiccup.
    return NextResponse.json({ feedback: mockFeedback(transcript), mock: true });
  }
}
