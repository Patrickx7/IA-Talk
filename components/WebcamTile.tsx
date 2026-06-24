"use client";

import { useEffect, useRef, useState } from "react";

interface WebcamTileProps {
  enabled: boolean;
}

/** Small picture-in-picture self-view, like a video call. Optional. */
export default function WebcamTile({ enabled }: WebcamTileProps) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const [error, setError] = useState(false);

  useEffect(() => {
    let cancelled = false;

    async function start() {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: "user" },
          audio: false,
        });
        if (cancelled) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }
        streamRef.current = stream;
        if (videoRef.current) videoRef.current.srcObject = stream;
        setError(false);
      } catch {
        setError(true);
      }
    }

    function stop() {
      streamRef.current?.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }

    if (enabled) start();
    else stop();

    return () => {
      cancelled = true;
      stop();
    };
  }, [enabled]);

  if (!enabled) return null;

  return (
    <div className="absolute bottom-4 right-4 z-20 h-28 w-40 overflow-hidden rounded-xl border border-line bg-black shadow-xl sm:h-32 sm:w-48">
      {error ? (
        <div className="grid h-full place-items-center px-2 text-center text-[11px] text-white/50">
          Sem acesso à câmera
        </div>
      ) : (
        <video
          ref={videoRef}
          autoPlay
          playsInline
          muted
          className="h-full w-full -scale-x-100 object-cover"
        />
      )}
      <span className="absolute bottom-1 left-2 text-[10px] text-white/70">
        Você
      </span>
    </div>
  );
}
