"use client";

import type { AvatarState } from "@/lib/types";

interface MicButtonProps {
  status: AvatarState;
  onClick: () => void;
}

const CONFIG: Record<
  AvatarState,
  { label: string; icon: string; cls: string }
> = {
  idle: { label: "Toque para falar", icon: "🎤", cls: "bg-brand hover:bg-brand-soft" },
  listening: {
    label: "Ouvindo — toque para enviar",
    icon: "⏹",
    cls: "bg-danger hover:brightness-110",
  },
  speaking: {
    label: "Toque para interromper",
    icon: "🎤",
    cls: "bg-white/10 hover:bg-white/20",
  },
  thinking: { label: "Pensando…", icon: "⏳", cls: "bg-white/10" },
};

export default function MicButton({ status, onClick }: MicButtonProps) {
  const cfg = CONFIG[status];
  const disabled = status === "thinking";
  return (
    <div className="flex flex-col items-center gap-2">
      <button
        type="button"
        onClick={onClick}
        disabled={disabled}
        aria-label={cfg.label}
        className={`relative grid h-16 w-16 place-items-center rounded-full text-2xl text-white shadow-lg transition disabled:cursor-not-allowed disabled:opacity-70 ${cfg.cls}`}
      >
        {status === "listening" && (
          <span className="absolute inset-0 animate-ping rounded-full bg-danger/40" />
        )}
        <span className="relative">{cfg.icon}</span>
      </button>
      <span className="text-center text-xs text-white/55">{cfg.label}</span>
    </div>
  );
}
