"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import CallRoom from "@/components/CallRoom";
import { setClips, type TurnClip } from "@/lib/audioStore";
import {
  anonClientId,
  loadInterview,
  saveInterview,
  type StoredInterview,
} from "@/lib/clientSession";
import { LEVEL_LABELS, MODE_LABELS, type ChatMessage } from "@/lib/types";

export default function InterviewRoomPage() {
  const params = useParams<{ sessionId: string }>();
  const sessionId = params.sessionId;
  const router = useRouter();
  const [stored, setStored] = useState<StoredInterview | null>(null);
  const [notFound, setNotFound] = useState(false);

  useEffect(() => {
    const s = loadInterview(sessionId);
    if (s) setStored(s);
    else setNotFound(true);
  }, [sessionId]);

  const handleEnd = (transcript: ChatMessage[], clips: TurnClip[]) => {
    setClips(sessionId, clips);
    if (stored) {
      saveInterview({ ...stored, transcript });
      // Best-effort persistence; silently ignored when Supabase isn't set up.
      void fetch("/api/sessions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: sessionId,
          type: "interview",
          mode: stored.config.mode,
          level: stored.level,
          transcript,
          anonClientId: anonClientId(),
        }),
      }).catch(() => {});
    }
    router.push(`/interview/${sessionId}/feedback`);
  };

  if (notFound) {
    return (
      <main className="aurora-bg grid min-h-screen place-items-center px-6">
        <div className="max-w-sm rounded-2xl border border-line bg-bg-elevated p-7 text-center">
          <p className="text-lg font-semibold text-white">
            Sessão não encontrada
          </p>
          <p className="mt-2 text-sm text-white/55">
            Essa entrevista expirou ou foi aberta em outra aba.
          </p>
          <Link
            href="/interview"
            className="mt-5 inline-block rounded-xl bg-brand px-5 py-2.5 font-semibold text-white transition hover:bg-brand-soft"
          >
            Configurar nova entrevista
          </Link>
        </div>
      </main>
    );
  }

  if (!stored) {
    return (
      <main className="aurora-bg grid min-h-screen place-items-center">
        <p className="animate-pulse text-white/50">Carregando entrevista…</p>
      </main>
    );
  }

  return (
    <CallRoom
      type="interview"
      level={stored.level}
      config={stored.config}
      title="Entrevista simulada"
      subtitle={`${MODE_LABELS[stored.config.mode]} · ${LEVEL_LABELS[stored.level]}`}
      assistantName="Entrevistador"
      endLabel="Encerrar e ver feedback"
      recordAudio
      onEnd={handleEnd}
    />
  );
}
