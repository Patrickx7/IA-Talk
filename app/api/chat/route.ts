import { NextResponse } from "next/server";
import { geminiGenerate, llmConfigured } from "@/lib/llm";
import {
  buildInterviewSystemPrompt,
  buildTalkSystemPrompt,
  kickoffPrompt,
} from "@/lib/prompts";
import type {
  ChatMessage,
  InterviewConfig,
  Level,
  SessionType,
} from "@/lib/types";

export const runtime = "nodejs";

interface ChatRequest {
  type: SessionType;
  level: Level;
  config?: InterviewConfig;
  messages: ChatMessage[];
}

// Demo fallback so the voice pipeline works even without a GEMINI_API_KEY.
function mockReply(type: SessionType, messages: ChatMessage[]): string {
  const firstTurn = messages.length === 0;
  if (firstTurn) {
    return type === "interview"
      ? "Hello, and thank you for joining today. I'm your interviewer. To start, could you tell me a little about yourself and your background?"
      : "Hi there! It's great to talk with you. To get us started — what did you do today?";
  }
  const followups =
    type === "interview"
      ? [
          "Thanks for sharing that. Can you give me a specific example from your experience?",
          "Interesting. What would you say is your greatest strength, and why?",
          "Got it. How do you usually handle a difficult problem or a tight deadline?",
        ]
      : [
          "That sounds nice! Why do you enjoy that?",
          "Cool. Can you tell me a bit more about it?",
          "Nice! What are you planning to do next?",
        ];
  return followups[messages.length % followups.length];
}

export async function POST(req: Request) {
  let payload: ChatRequest;
  try {
    payload = (await req.json()) as ChatRequest;
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const { type, level, config, messages = [] } = payload;

  const system =
    type === "interview" && config
      ? buildInterviewSystemPrompt(config)
      : buildTalkSystemPrompt(level || "intermediario");

  // The model needs the conversation to end on a user turn. If we're starting
  // (or somehow it doesn't), inject an invisible kickoff so the AI speaks first.
  const modelMessages: ChatMessage[] = [...messages];
  const last = modelMessages[modelMessages.length - 1];
  if (!last || last.role !== "user") {
    modelMessages.push({ role: "user", content: kickoffPrompt(type) });
  }

  if (!llmConfigured()) {
    return NextResponse.json({ reply: mockReply(type, messages), mock: true });
  }

  try {
    const reply = await geminiGenerate({
      system,
      messages: modelMessages,
      temperature: 0.85,
    });
    return NextResponse.json({ reply });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Unknown error";
    return NextResponse.json(
      { error: `AI request failed: ${message}` },
      { status: 502 },
    );
  }
}
