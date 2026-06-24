"use client";

import { motion } from "framer-motion";
import type { AvatarState } from "@/lib/types";

interface AvatarProps {
  state: AvatarState;
  /** Audio amplitude 0..1, used to make the orb react to the voice. */
  level?: number;
  /** Diameter in pixels. */
  size?: number;
  className?: string;
}

const PALETTE: Record<
  AvatarState,
  { core: string; mid: string; glow: string; ring: string }
> = {
  idle: {
    core: "#a9a0ff",
    mid: "#6d5efc",
    glow: "rgba(109, 94, 252, 0.45)",
    ring: "rgba(109, 94, 252, 0.45)",
  },
  listening: {
    core: "#9bf3ff",
    mid: "#22d3ee",
    glow: "rgba(34, 211, 238, 0.5)",
    ring: "rgba(34, 211, 238, 0.6)",
  },
  thinking: {
    core: "#b9aeff",
    mid: "#8b7dff",
    glow: "rgba(139, 125, 255, 0.45)",
    ring: "rgba(139, 125, 255, 0.4)",
  },
  speaking: {
    core: "#b3a9ff",
    mid: "#6d5efc",
    glow: "rgba(109, 94, 252, 0.6)",
    ring: "rgba(109, 94, 252, 0.6)",
  },
};

export default function Avatar({
  state,
  level = 0,
  size = 240,
  className = "",
}: AvatarProps) {
  const p = PALETTE[state];
  const reacts = state === "listening" || state === "speaking";
  const clamped = Math.max(0, Math.min(1, level));
  const coreScale = 1 + (reacts ? clamped * 0.18 : 0);
  const glowStrength = reacts ? 0.4 + clamped * 0.6 : state === "thinking" ? 0.5 : 0.35;

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.85 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ duration: 0.6, ease: "easeOut" }}
      className={`relative grid place-items-center ${className}`}
      style={{ width: size, height: size }}
      aria-hidden
    >
      {/* Ambient pulsing rings */}
      <span
        className="absolute rounded-full animate-pulse-ring"
        style={{
          width: size * 0.82,
          height: size * 0.82,
          border: `2px solid ${p.ring}`,
        }}
      />
      <span
        className="absolute rounded-full animate-pulse-ring"
        style={{
          width: size * 0.82,
          height: size * 0.82,
          border: `2px solid ${p.ring}`,
          animationDelay: "1s",
        }}
      />

      {/* Soft glow halo */}
      <span
        className="absolute rounded-full blur-2xl transition-opacity duration-300"
        style={{
          width: size * 0.9,
          height: size * 0.9,
          background: p.glow,
          opacity: glowStrength,
        }}
      />

      {/* Core orb */}
      <div
        className="relative rounded-full"
        style={{
          width: size * 0.62,
          height: size * 0.62,
          background: `radial-gradient(circle at 35% 28%, ${p.core}, ${p.mid} 55%, #2b2470 100%)`,
          boxShadow: `inset 0 -12px 30px rgba(0,0,0,0.35), 0 10px 40px ${p.glow}`,
          transform: `scale(${coreScale})`,
          transition: "transform 90ms linear, background 300ms ease",
          animation:
            state === "idle" ? "float 6s ease-in-out infinite" : undefined,
        }}
      >
        {/* Glossy highlight */}
        <span
          className="absolute rounded-full"
          style={{
            top: "14%",
            left: "20%",
            width: "36%",
            height: "26%",
            background:
              "linear-gradient(180deg, rgba(255,255,255,0.65), rgba(255,255,255,0))",
            filter: "blur(2px)",
          }}
        />

        {/* Speaking equalizer */}
        {state === "speaking" && (
          <div className="absolute inset-0 grid place-items-center">
            <div className="flex items-end gap-1.5" style={{ height: "32%" }}>
              {[0, 1, 2, 3, 4].map((i) => (
                <motion.span
                  key={i}
                  className="w-1.5 rounded-full bg-white/80"
                  animate={{ height: ["28%", "100%", "40%"] }}
                  transition={{
                    duration: 0.5 + i * 0.07,
                    repeat: Infinity,
                    repeatType: "mirror",
                    ease: "easeInOut",
                    delay: i * 0.06,
                  }}
                  style={{ height: "40%" }}
                />
              ))}
            </div>
          </div>
        )}

        {/* Thinking dots */}
        {state === "thinking" && (
          <div className="absolute inset-0 grid place-items-center">
            <div className="flex gap-2">
              {[0, 1, 2].map((i) => (
                <motion.span
                  key={i}
                  className="h-2.5 w-2.5 rounded-full bg-white/85"
                  animate={{ y: [0, -7, 0], opacity: [0.5, 1, 0.5] }}
                  transition={{
                    duration: 0.9,
                    repeat: Infinity,
                    ease: "easeInOut",
                    delay: i * 0.15,
                  }}
                />
              ))}
            </div>
          </div>
        )}
      </div>
    </motion.div>
  );
}
