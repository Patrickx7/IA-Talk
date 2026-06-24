"use client";

import type { AvatarState } from "@/lib/types";

interface CaptionsProps {
  text: string;
  status: AvatarState;
  assistantName: string;
}

export default function Captions({ text, status, assistantName }: CaptionsProps) {
  const speaker =
    status === "speaking"
      ? assistantName
      : status === "listening"
        ? "Você"
        : "";

  const placeholder: Record<AvatarState, string> = {
    idle: "Toque no microfone e fale em inglês…",
    listening: "Ouvindo…",
    thinking: `${assistantName} está pensando…`,
    speaking: "",
  };

  const body = text || placeholder[status];

  return (
    <div className="pointer-events-none mx-auto w-full max-w-2xl px-4">
      <div className="rounded-2xl bg-black/45 px-5 py-4 text-center backdrop-blur-sm">
        {speaker && (
          <div className="mb-1 text-xs font-medium uppercase tracking-wide text-accent">
            {speaker}
          </div>
        )}
        <p
          className={`text-lg leading-relaxed ${
            text ? "text-white" : "text-white/45"
          }`}
        >
          {body}
        </p>
      </div>
    </div>
  );
}
