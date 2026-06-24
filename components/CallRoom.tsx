"use client";

import { useEffect, useState } from "react";
import Avatar from "./Avatar";
import Captions from "./Captions";
import ConnectionBadge from "./ConnectionBadge";
import MicButton from "./MicButton";
import SideChat from "./SideChat";
import WebcamTile from "./WebcamTile";
import { useConversation } from "@/hooks/useConversation";
import type { TurnClip } from "@/lib/audioStore";
import {
  LEVEL_LABELS,
  type AvatarState,
  type ChatMessage,
  type InterviewConfig,
  type Level,
  type SessionType,
} from "@/lib/types";

interface CallRoomProps {
  type: SessionType;
  level: Level;
  config?: InterviewConfig;
  title: string;
  subtitle?: string;
  assistantName: string;
  endLabel: string;
  /** Allow picking the English level in the lobby (used for free talk). */
  levelEditable?: boolean;
  /** Record per-turn audio for the pronunciation report. */
  recordAudio?: boolean;
  onEnd: (transcript: ChatMessage[], clips: TurnClip[]) => void;
}

const STATUS_LABEL: Record<AvatarState, string> = {
  idle: "Pronto",
  listening: "Ouvindo você",
  thinking: "Pensando…",
  speaking: "Falando",
};

function formatTime(s: number) {
  const m = Math.floor(s / 60);
  const sec = s % 60;
  return `${m}:${sec.toString().padStart(2, "0")}`;
}

export default function CallRoom({
  type,
  level: levelProp,
  config,
  title,
  subtitle,
  assistantName,
  endLabel,
  levelEditable = false,
  recordAudio = false,
  onEnd,
}: CallRoomProps) {
  const [level, setLevel] = useState<Level>(levelProp);
  const conv = useConversation({ type, level, config, recordAudio });
  const [chatOpen, setChatOpen] = useState(false);
  const [camOn, setCamOn] = useState(false);
  const [elapsed, setElapsed] = useState(0);

  useEffect(() => {
    if (!conv.started) return;
    const id = setInterval(() => setElapsed((e) => e + 1), 1000);
    return () => clearInterval(id);
  }, [conv.started]);

  const unsupported = !conv.sttSupported || !conv.ttsSupported;

  const handleEnd = () => {
    const transcript = conv.endSession();
    onEnd(transcript, conv.getClips());
  };

  return (
    <div className="aurora-bg relative flex h-screen flex-col overflow-hidden">
      {/* Header */}
      <header className="flex items-center justify-between border-b border-line/60 px-4 py-3 sm:px-6">
        <div className="min-w-0">
          <h1 className="truncate text-sm font-semibold text-white sm:text-base">
            {title}
          </h1>
          {subtitle && (
            <p className="truncate text-xs text-white/50">{subtitle}</p>
          )}
        </div>
        <div className="flex items-center gap-2 sm:gap-3">
          {conv.mock && (
            <span className="hidden rounded-full border border-warn/40 bg-warn/10 px-2.5 py-1 text-[11px] text-warn sm:inline">
              Modo demo (sem chave de IA)
            </span>
          )}
          <span className="rounded-full border border-line bg-white/5 px-2.5 py-1 text-xs tabular-nums text-white/70">
            {formatTime(elapsed)}
          </span>
          <ConnectionBadge connected={conv.started} />
        </div>
      </header>

      {/* Body */}
      <div className="flex min-h-0 flex-1">
        <main className="relative flex min-h-0 flex-1 flex-col items-center justify-center">
          {/* Status pill */}
          <div className="absolute top-4 left-1/2 -translate-x-1/2">
            <span className="rounded-full bg-black/30 px-3 py-1 text-xs text-white/70 backdrop-blur">
              {assistantName} · {STATUS_LABEL[conv.status]}
            </span>
          </div>

          <Avatar state={conv.status} level={conv.micLevel} size={260} />

          <div className="mt-3 h-6 text-sm text-white/60">
            {conv.status === "listening" && "🎙️ pode falar…"}
          </div>

          {/* Captions */}
          <div className="absolute bottom-6 left-0 right-0">
            <Captions
              text={conv.caption}
              status={conv.status}
              assistantName={assistantName}
            />
          </div>

          <WebcamTile enabled={camOn} />
        </main>

        <SideChat
          messages={conv.messages}
          assistantName={assistantName}
          open={chatOpen}
          onClose={() => setChatOpen(false)}
        />
      </div>

      {/* Error toast */}
      {conv.error && (
        <div className="pointer-events-none absolute bottom-28 left-1/2 z-30 -translate-x-1/2">
          <div className="rounded-lg border border-danger/40 bg-danger/15 px-4 py-2 text-sm text-white">
            {conv.error}
          </div>
        </div>
      )}

      {/* Controls */}
      <footer className="flex items-center justify-between gap-3 border-t border-line/60 px-4 py-4 sm:px-6">
        <div className="flex items-center gap-2">
          <CircleToggle
            active={camOn}
            onClick={() => setCamOn((v) => !v)}
            title="Câmera"
            icon="📹"
          />
          <CircleToggle
            active={chatOpen}
            onClick={() => setChatOpen((v) => !v)}
            title="Chat"
            icon="💬"
          />
        </div>

        <MicButton status={conv.status} onClick={conv.toggleMic} />

        <button
          onClick={handleEnd}
          className="flex items-center gap-2 rounded-xl bg-danger px-4 py-2.5 text-sm font-semibold text-white transition hover:brightness-110"
        >
          <span>📞</span>
          <span className="hidden sm:inline">{endLabel}</span>
        </button>
      </footer>

      {/* Pre-call lobby */}
      {!conv.started && (
        <div className="absolute inset-0 z-40 grid place-items-center bg-bg/80 backdrop-blur-sm">
          <div className="mx-4 w-full max-w-md rounded-2xl border border-line bg-bg-elevated p-7 text-center shadow-2xl">
            <div className="mx-auto mb-5 grid place-items-center">
              <Avatar state="idle" size={150} />
            </div>
            <h2 className="text-xl font-bold text-white">{title}</h2>
            {subtitle && <p className="mt-1 text-sm text-white/55">{subtitle}</p>}

            {unsupported ? (
              <p className="mt-4 rounded-lg border border-warn/40 bg-warn/10 px-4 py-3 text-sm text-warn">
                Seu navegador não suporta totalmente voz. Use <b>Chrome</b> ou{" "}
                <b>Edge</b> no desktop para a melhor experiência.
              </p>
            ) : (
              <p className="mt-4 text-sm text-white/55">
                Vamos pedir acesso ao seu microfone. Fale em inglês e a IA
                responde por voz.
              </p>
            )}

            {levelEditable && (
              <div className="mt-5">
                <p className="mb-2 text-xs uppercase tracking-wide text-white/40">
                  Seu nível de inglês
                </p>
                <div className="flex justify-center gap-2">
                  {(Object.keys(LEVEL_LABELS) as Level[]).map((lv) => (
                    <button
                      key={lv}
                      onClick={() => setLevel(lv)}
                      className={`rounded-lg border px-3 py-1.5 text-sm transition ${
                        level === lv
                          ? "border-brand bg-brand/20 text-white"
                          : "border-line text-white/60 hover:border-white/30"
                      }`}
                    >
                      {LEVEL_LABELS[lv]}
                    </button>
                  ))}
                </div>
              </div>
            )}

            <button
              onClick={() => void conv.begin()}
              className="mt-6 w-full rounded-xl bg-brand px-6 py-3 font-semibold text-white shadow-glow transition hover:bg-brand-soft"
            >
              🎤 Entrar na chamada
            </button>
            <p className="mt-3 text-xs text-white/40">
              Dica: toque no microfone para falar e toque de novo para enviar.
            </p>
          </div>
        </div>
      )}
    </div>
  );
}

function CircleToggle({
  active,
  onClick,
  title,
  icon,
}: {
  active: boolean;
  onClick: () => void;
  title: string;
  icon: string;
}) {
  return (
    <button
      onClick={onClick}
      title={title}
      aria-pressed={active}
      className={`grid h-11 w-11 place-items-center rounded-full text-lg transition ${
        active
          ? "bg-brand text-white"
          : "bg-white/10 text-white/80 hover:bg-white/20"
      }`}
    >
      {icon}
    </button>
  );
}
