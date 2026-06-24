// Shared domain types for IA Talk.

export type Level = "basico" | "intermediario" | "avancado";

export type InterviewMode = "geral" | "programador" | "personalizada";

export type SessionType = "talk" | "interview";

export type Role = "user" | "assistant";

export interface ChatMessage {
  role: Role;
  content: string;
}

export interface InterviewConfig {
  mode: InterviewMode;
  level: Level;
  /** Cargo desejado (modo personalizado) */
  jobTitle?: string;
  /** Empresa (modo personalizado) */
  company?: string;
  /** Tecnologias / stack (modo personalizado) */
  technologies?: string;
}

/** State machine of the on-screen avatar. */
export type AvatarState = "idle" | "listening" | "thinking" | "speaking";

/** Numeric scores (0-10) returned by the feedback model. */
export interface FeedbackScores {
  nota_geral: number;
  pronuncia: number;
  gramatica: number;
  fluencia: number;
  vocabulario: number;
  confianca: number;
}

export interface CorrectedPhrase {
  original: string;
  corrected: string;
  explanation?: string;
}

export interface Feedback {
  scores: FeedbackScores;
  resumo: string;
  pontos_fortes: string[];
  pontos_a_melhorar: string[];
  frases_corrigidas: CorrectedPhrase[];
  sugestoes: string[];
}

export const LEVEL_LABELS: Record<Level, string> = {
  basico: "Básico",
  intermediario: "Intermediário",
  avancado: "Avançado",
};

export const MODE_LABELS: Record<InterviewMode, string> = {
  geral: "Entrevista Geral",
  programador: "Entrevista para Programador",
  personalizada: "Entrevista Personalizada",
};
