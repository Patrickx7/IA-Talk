interface ConnectionBadgeProps {
  connected: boolean;
}

export default function ConnectionBadge({ connected }: ConnectionBadgeProps) {
  return (
    <span className="flex items-center gap-2 rounded-full border border-line bg-white/5 px-3 py-1 text-xs text-white/70">
      <span
        className={`h-2 w-2 rounded-full ${
          connected ? "animate-pulse bg-ok" : "bg-warn"
        }`}
      />
      {connected ? "Conectado" : "Conectando…"}
    </span>
  );
}
