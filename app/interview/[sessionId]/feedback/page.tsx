"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import PronunciationPanel from "@/components/PronunciationPanel";
import { loadInterview } from "@/lib/clientSession";
import type {
  ChatMessage,
  Feedback,
  FeedbackScores,
  InterviewConfig,
} from "@/lib/types";

type Phase = "loading" | "ready" | "empty";

const SUB_SCORES: { key: keyof FeedbackScores; label: string }[] = [
  { key: "pronuncia", label: "Pronúncia (estimada)" },
  { key: "gramatica", label: "Gramática" },
  { key: "fluencia", label: "Fluência" },
  { key: "vocabulario", label: "Vocabulário" },
  { key: "confianca", label: "Confiança" },
];

function scoreColor(v: number): string {
  if (v >= 8) return "#34d399";
  if (v >= 6) return "#6d5efc";
  if (v >= 4) return "#fbbf24";
  return "#f43f5e";
}

export default function FeedbackPage() {
  const params = useParams<{ sessionId: string }>();
  const sessionId = params.sessionId;
  const [phase, setPhase] = useState<Phase>("loading");
  const [feedback, setFeedback] = useState<Feedback | null>(null);
  const [mock, setMock] = useState(false);
  const requested = useRef(false);

  useEffect(() => {
    if (requested.current) return;
    requested.current = true;

    async function run() {
      // 1) Try the local handoff (sessionStorage).
      let transcript: ChatMessage[] | undefined;
      let config: InterviewConfig | undefined;
      const stored = loadInterview(sessionId);
      if (stored?.transcript?.length) {
        transcript = stored.transcript;
        // Only pass interview config to the grader; free talk is conversational.
        config = stored.type === "interview" ? stored.config : undefined;
      } else {
        // 2) Fall back to Supabase (if configured).
        try {
          const res = await fetch(`/api/sessions/${sessionId}`);
          if (res.ok) {
            const data = await res.json();
            if (data?.session?.transcript?.length) {
              transcript = data.session.transcript;
              config = {
                mode: data.session.mode ?? "geral",
                level: data.session.level ?? "intermediario",
              };
            }
          }
        } catch {
          /* ignore */
        }
      }

      if (!transcript || transcript.length === 0) {
        setPhase("empty");
        return;
      }

      try {
        const res = await fetch("/api/feedback", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ transcript, config }),
        });
        const data = await res.json();
        setFeedback(data.feedback);
        setMock(Boolean(data.mock));
        setPhase("ready");
      } catch {
        setPhase("empty");
      }
    }

    void run();
  }, [sessionId]);

  if (phase === "loading") {
    return (
      <main className="aurora-bg grid min-h-screen place-items-center px-6">
        <div className="text-center">
          <div className="mx-auto mb-5 h-16 w-16 animate-spin rounded-full border-4 border-line border-t-brand" />
          <p className="text-lg font-medium text-white">
            Gerando seu relatório…
          </p>
          <p className="mt-1 text-sm text-white/50">
            Analisando suas respostas em inglês.
          </p>
        </div>
      </main>
    );
  }

  if (phase === "empty" || !feedback) {
    return (
      <main className="aurora-bg grid min-h-screen place-items-center px-6">
        <div className="max-w-sm rounded-2xl border border-line bg-bg-elevated p-7 text-center">
          <p className="text-lg font-semibold text-white">Sem dados suficientes</p>
          <p className="mt-2 text-sm text-white/55">
            Não encontramos uma conversa para analisar. Faça uma entrevista
            completa para ver o relatório.
          </p>
          <Link
            href="/interview"
            className="mt-5 inline-block rounded-xl bg-brand px-5 py-2.5 font-semibold text-white transition hover:bg-brand-soft"
          >
            Fazer uma entrevista
          </Link>
        </div>
      </main>
    );
  }

  const overall = feedback.scores.nota_geral;

  return (
    <main className="aurora-bg min-h-screen pb-16">
      {/* Header */}
      <header className="mx-auto flex max-w-4xl items-center justify-between px-6 py-5 print:hidden">
        <Link href="/" className="text-sm text-white/60 transition hover:text-white">
          ← Início
        </Link>
        <div className="flex gap-2">
          <button
            onClick={() => window.print()}
            className="rounded-lg border border-line px-3 py-2 text-sm text-white/80 transition hover:border-white/30"
          >
            🖨️ Salvar PDF
          </button>
          <Link
            href="/interview"
            className="rounded-lg bg-brand px-3 py-2 text-sm font-semibold text-white transition hover:bg-brand-soft"
          >
            Nova entrevista
          </Link>
        </div>
      </header>

      <div className="mx-auto max-w-4xl px-6">
        <h1 className="text-3xl font-bold tracking-tight">Seu relatório</h1>
        <p className="mt-1 text-white/55">
          Avaliação da sua prática de inglês.
        </p>

        {mock && (
          <div className="mt-4 rounded-xl border border-warn/40 bg-warn/10 px-4 py-3 text-sm text-warn">
            Relatório de demonstração. Configure a <b>GEMINI_API_KEY</b> para uma
            análise real e personalizada.
          </div>
        )}

        {/* Pronunciation (real, from the user's audio) */}
        <div className="mt-6">
          <PronunciationPanel sessionId={sessionId} />
        </div>

        {/* Overall + sub scores */}
        <section className="mt-8 grid gap-6 rounded-2xl border border-line bg-white/[0.03] p-6 md:grid-cols-[auto_1fr] md:gap-10">
          <div className="flex flex-col items-center justify-center">
            <ScoreGauge value={overall} />
            <p className="mt-2 text-sm text-white/55">Nota geral</p>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            {SUB_SCORES.map((s) => (
              <ScoreBar
                key={s.key}
                label={s.label}
                value={feedback.scores[s.key]}
              />
            ))}
          </div>
        </section>

        {/* Resumo */}
        {feedback.resumo && (
          <section className="mt-6 rounded-2xl border border-line bg-white/[0.03] p-6">
            <h2 className="text-sm font-semibold uppercase tracking-wide text-white/50">
              Resumo
            </h2>
            <p className="mt-2 leading-relaxed text-white/85">{feedback.resumo}</p>
          </section>
        )}

        {/* Pros & cons */}
        <section className="mt-6 grid gap-6 md:grid-cols-2">
          <ListCard
            title="Pontos fortes"
            icon="✅"
            accent="text-ok"
            items={feedback.pontos_fortes}
          />
          <ListCard
            title="Pontos a melhorar"
            icon="🎯"
            accent="text-warn"
            items={feedback.pontos_a_melhorar}
          />
        </section>

        {/* Corrections */}
        {feedback.frases_corrigidas.length > 0 && (
          <section className="mt-6 rounded-2xl border border-line bg-white/[0.03] p-6">
            <h2 className="mb-4 text-sm font-semibold uppercase tracking-wide text-white/50">
              Frases corrigidas
            </h2>
            <div className="space-y-4">
              {feedback.frases_corrigidas.map((f, i) => (
                <div key={i} className="rounded-xl bg-black/20 p-4">
                  <p className="text-sm text-danger/90 line-through decoration-danger/40">
                    {f.original}
                  </p>
                  <p className="mt-1 text-sm font-medium text-ok">
                    {f.corrected}
                  </p>
                  {f.explanation && (
                    <p className="mt-1.5 text-xs text-white/50">{f.explanation}</p>
                  )}
                </div>
              ))}
            </div>
          </section>
        )}

        {/* Suggestions */}
        {feedback.sugestoes.length > 0 && (
          <ListCard
            className="mt-6"
            title="Sugestões de estudo"
            icon="💡"
            accent="text-accent"
            items={feedback.sugestoes}
          />
        )}

        <div className="mt-8 flex flex-wrap gap-3 print:hidden">
          <Link
            href="/talk"
            className="rounded-xl border border-line px-5 py-2.5 text-sm font-semibold text-white/90 transition hover:border-white/30"
          >
            🎙️ Praticar conversa
          </Link>
          <Link
            href="/interview"
            className="rounded-xl bg-brand px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-brand-soft"
          >
            Nova entrevista
          </Link>
        </div>
      </div>
    </main>
  );
}

function ScoreGauge({ value }: { value: number }) {
  const size = 132;
  const stroke = 11;
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const pct = Math.max(0, Math.min(1, value / 10));
  const color = scoreColor(value);

  return (
    <div className="relative" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90">
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke="#23232f"
          strokeWidth={stroke}
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke={color}
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={c}
          strokeDashoffset={c * (1 - pct)}
        />
      </svg>
      <div className="absolute inset-0 grid place-items-center">
        <div className="text-center">
          <span className="text-3xl font-bold text-white">
            {value.toFixed(1)}
          </span>
          <span className="block text-xs text-white/40">/ 10</span>
        </div>
      </div>
    </div>
  );
}

function ScoreBar({ label, value }: { label: string; value: number }) {
  const color = scoreColor(value);
  return (
    <div>
      <div className="mb-1 flex items-center justify-between text-sm">
        <span className="text-white/70">{label}</span>
        <span className="font-medium tabular-nums text-white">
          {value.toFixed(1)}
        </span>
      </div>
      <div className="h-2 overflow-hidden rounded-full bg-line">
        <div
          className="h-full rounded-full transition-all"
          style={{ width: `${(value / 10) * 100}%`, backgroundColor: color }}
        />
      </div>
    </div>
  );
}

function ListCard({
  title,
  icon,
  accent,
  items,
  className = "",
}: {
  title: string;
  icon: string;
  accent: string;
  items: string[];
  className?: string;
}) {
  if (!items.length) return null;
  return (
    <section
      className={`rounded-2xl border border-line bg-white/[0.03] p-6 ${className}`}
    >
      <h2 className="mb-3 flex items-center gap-2 text-sm font-semibold uppercase tracking-wide text-white/50">
        <span>{icon}</span>
        <span className={accent}>{title}</span>
      </h2>
      <ul className="space-y-2">
        {items.map((it, i) => (
          <li key={i} className="flex gap-2 text-sm text-white/85">
            <span className="mt-1 text-white/30">•</span>
            <span>{it}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}
