"use client";

import { useRouter } from "next/navigation";
import CallRoom from "@/components/CallRoom";
import { setClips, type TurnClip } from "@/lib/audioStore";
import { newSessionId, saveInterview } from "@/lib/clientSession";
import type { ChatMessage } from "@/lib/types";

export default function TalkPage() {
  const router = useRouter();

  const handleEnd = (transcript: ChatMessage[], clips: TurnClip[]) => {
    if (transcript.length === 0 && clips.length === 0) {
      router.push("/");
      return;
    }
    const id = newSessionId();
    setClips(id, clips);
    saveInterview({
      id,
      type: "talk",
      level: "intermediario",
      config: { mode: "geral", level: "intermediario" },
      transcript,
      createdAt: Date.now(),
    });
    router.push(`/interview/${id}/feedback`);
  };

  return (
    <CallRoom
      type="talk"
      level="intermediario"
      levelEditable
      recordAudio
      title="Conversa livre em inglês"
      subtitle="Pratique falando com a Ava"
      assistantName="Ava"
      endLabel="Encerrar e ver pronúncia"
      onEnd={handleEnd}
    />
  );
}
