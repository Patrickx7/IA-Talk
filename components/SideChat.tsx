"use client";

import { useEffect, useRef } from "react";
import type { ChatMessage } from "@/lib/types";

interface SideChatProps {
  messages: ChatMessage[];
  assistantName: string;
  open: boolean;
  onClose: () => void;
}

export default function SideChat({
  messages,
  assistantName,
  open,
  onClose,
}: SideChatProps) {
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (open) endRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, open]);

  if (!open) return null;

  return (
    <aside className="flex w-full flex-col border-l border-line bg-bg-soft/80 backdrop-blur md:w-80">
      <div className="flex items-center justify-between border-b border-line px-4 py-3">
        <h2 className="text-sm font-semibold text-white">Transcrição</h2>
        <button
          onClick={onClose}
          className="rounded-md px-2 py-1 text-white/50 transition hover:text-white"
          aria-label="Fechar chat"
        >
          ✕
        </button>
      </div>

      <div className="thin-scroll flex-1 space-y-3 overflow-y-auto px-4 py-4">
        {messages.length === 0 && (
          <p className="text-sm text-white/40">
            A conversa aparecerá aqui conforme vocês falam.
          </p>
        )}
        {messages.map((m, i) => {
          const isUser = m.role === "user";
          return (
            <div
              key={i}
              className={`flex flex-col ${isUser ? "items-end" : "items-start"}`}
            >
              <span className="mb-1 text-[10px] uppercase tracking-wide text-white/40">
                {isUser ? "Você" : assistantName}
              </span>
              <div
                className={`max-w-[85%] rounded-2xl px-3.5 py-2 text-sm leading-relaxed ${
                  isUser
                    ? "bg-brand text-white"
                    : "bg-white/[0.06] text-white/90"
                }`}
              >
                {m.content}
              </div>
            </div>
          );
        })}
        <div ref={endRef} />
      </div>
    </aside>
  );
}
