"use client";

import { usePronunciation } from "@/hooks/usePronunciation";

function scoreColor(v: number): string {
  if (v >= 8) return "#34d399";
  if (v >= 6) return "#6d5efc";
  if (v >= 4) return "#fbbf24";
  return "#f43f5e";
}

interface PronunciationPanelProps {
  sessionId: string;
}

export default function PronunciationPanel({
  sessionId,
}: PronunciationPanelProps) {
  const pron = usePronunciation(sessionId);

  // Nothing to analyze (e.g. page was reloaded) — stay quiet but informative.
  if (pron.status === "none") {
    return (
      <Shell>
        <p className="text-sm text-white/50">
          Análise de pronúncia indisponível para esta sessão (o áudio não fica
          salvo após recarregar a página). Faça uma nova conversa para ver sua
          pronúncia.
        </p>
      </Shell>
    );
  }

  if (pron.status === "error") {
    return (
      <Shell>
        <p className="text-sm text-warn">
          Não foi possível analisar o áudio neste navegador. Tente no Chrome ou
          Edge mais recente.
        </p>
      </Shell>
    );
  }

  if (pron.status === "loading-model" || pron.status === "analyzing") {
    const isDownloading = pron.status === "loading-model";
    const pct = isDownloading
      ? pron.modelPct
      : pron.analyzeTotal
        ? Math.round((pron.analyzeIndex / pron.analyzeTotal) * 100)
        : 0;
    return (
      <Shell>
        <div className="flex items-center gap-3">
          <div className="h-5 w-5 animate-spin rounded-full border-2 border-line border-t-brand" />
          <div className="flex-1">
            <p className="text-sm text-white/80">
              {isDownloading
                ? "Baixando o modelo de voz… (só na primeira vez)"
                : `Analisando seu áudio… (${pron.analyzeIndex}/${pron.analyzeTotal})`}
            </p>
            <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-line">
              <div
                className="h-full rounded-full bg-brand transition-all"
                style={{ width: `${pct}%` }}
              />
            </div>
          </div>
        </div>
      </Shell>
    );
  }

  const r = pron.result;
  if (!r) return null;
  const color = scoreColor(r.score);

  return (
    <Shell>
      <div className="flex flex-col gap-5 sm:flex-row sm:items-center">
        <div className="flex items-center gap-4">
          <div
            className="grid h-20 w-20 shrink-0 place-items-center rounded-full text-2xl font-bold"
            style={{
              color,
              border: `4px solid ${color}`,
              boxShadow: `0 0 30px -8px ${color}`,
            }}
          >
            {r.score.toFixed(1)}
          </div>
          <div>
            <p className="font-semibold text-white">{r.verdict}</p>
            <p className="mt-0.5 text-sm text-white/55">
              Clareza {r.clarityPct}% · ritmo {r.paceWpm} palavras/min ·{" "}
              {r.analyzedTurns}{" "}
              {r.analyzedTurns === 1 ? "fala analisada" : "falas analisadas"}
            </p>
          </div>
        </div>
      </div>

      {r.flagged.length > 0 ? (
        <div className="mt-5">
          <p className="mb-2 text-xs uppercase tracking-wide text-white/50">
            Palavras que soaram pouco claras
          </p>
          <div className="flex flex-wrap gap-2">
            {r.flagged.map((f, i) => (
              <span
                key={i}
                className="rounded-lg border border-line bg-black/20 px-2.5 py-1 text-sm"
                title={
                  f.heard === "—"
                    ? "não foi reconhecida no áudio"
                    : `soou como "${f.heard}"`
                }
              >
                <span className="text-white">{f.intended}</span>
                <span className="text-white/40">
                  {" "}
                  → {f.heard === "—" ? "não captado" : f.heard}
                </span>
              </span>
            ))}
          </div>
        </div>
      ) : (
        <p className="mt-4 text-sm text-ok">
          Nenhuma palavra problemática detectada. Mandou bem! 👏
        </p>
      )}

      <p className="mt-4 text-xs text-white/35">
        Análise de clareza baseada no seu áudio (comparando o que você disse com
        o que o modelo entendeu). É uma estimativa de inteligibilidade, não um
        julgamento fonético perfeito.
      </p>
    </Shell>
  );
}

function Shell({ children }: { children: React.ReactNode }) {
  return (
    <section className="rounded-2xl border border-brand/30 bg-brand/[0.06] p-6">
      <h2 className="mb-4 flex items-center gap-2 text-sm font-semibold uppercase tracking-wide text-white/60">
        <span>🎤</span>
        <span className="text-brand-soft">Pronúncia — análise do seu áudio</span>
      </h2>
      {children}
    </section>
  );
}
