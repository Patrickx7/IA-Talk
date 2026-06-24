"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { newSessionId, saveInterview } from "@/lib/clientSession";
import {
  LEVEL_LABELS,
  type InterviewConfig,
  type InterviewMode,
  type Level,
} from "@/lib/types";

const MODES: {
  id: InterviewMode;
  icon: string;
  title: string;
  desc: string;
}[] = [
  {
    id: "geral",
    icon: "💼",
    title: "Entrevista Geral",
    desc: "Perguntas comuns de RH: fale sobre você, pontos fortes, por que contratá-lo.",
  },
  {
    id: "programador",
    icon: "💻",
    title: "Para Programador",
    desc: "Técnica: JavaScript, React, TypeScript, SQL, APIs, Git e lógica.",
  },
  {
    id: "personalizada",
    icon: "🎯",
    title: "Personalizada",
    desc: "Informe cargo, empresa e tecnologias para perguntas sob medida.",
  },
];

export default function InterviewSetupPage() {
  const router = useRouter();
  const [mode, setMode] = useState<InterviewMode>("geral");
  const [level, setLevel] = useState<Level>("intermediario");
  const [jobTitle, setJobTitle] = useState("");
  const [company, setCompany] = useState("");
  const [technologies, setTechnologies] = useState("");

  const personalizada = mode === "personalizada";
  const canStart = !personalizada || jobTitle.trim().length > 0;

  const start = () => {
    if (!canStart) return;
    const id = newSessionId();
    const config: InterviewConfig = {
      mode,
      level,
      jobTitle: jobTitle.trim() || undefined,
      company: company.trim() || undefined,
      technologies: technologies.trim() || undefined,
    };
    saveInterview({ id, type: "interview", level, config, createdAt: Date.now() });
    router.push(`/interview/${id}`);
  };

  return (
    <main className="aurora-bg min-h-screen">
      <header className="mx-auto flex max-w-3xl items-center justify-between px-6 py-5">
        <Link href="/" className="text-sm text-white/60 transition hover:text-white">
          ← Voltar
        </Link>
        <span className="text-sm font-semibold">
          IA<span className="text-brand-soft"> Talk</span>
        </span>
      </header>

      <div className="mx-auto max-w-3xl px-6 pb-16">
        <h1 className="text-3xl font-bold tracking-tight">Simular entrevista</h1>
        <p className="mt-2 text-white/60">
          Escolha o tipo de entrevista e o seu nível de inglês. A IA conduz a
          entrevista por voz e gera um relatório no final.
        </p>

        {/* Mode selection */}
        <section className="mt-8">
          <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-white/50">
            1. Tipo de entrevista
          </h2>
          <div className="grid gap-3 sm:grid-cols-3">
            {MODES.map((m) => (
              <button
                key={m.id}
                onClick={() => setMode(m.id)}
                className={`rounded-2xl border p-4 text-left transition ${
                  mode === m.id
                    ? "border-brand bg-brand/10 shadow-glow"
                    : "border-line bg-white/[0.03] hover:border-white/20"
                }`}
              >
                <div className="text-2xl">{m.icon}</div>
                <h3 className="mt-2 font-semibold text-white">{m.title}</h3>
                <p className="mt-1 text-xs text-white/55">{m.desc}</p>
              </button>
            ))}
          </div>
        </section>

        {/* Custom fields */}
        {personalizada && (
          <section className="mt-6 grid gap-3 rounded-2xl border border-line bg-white/[0.03] p-4 sm:grid-cols-3">
            <Field
              label="Cargo desejado *"
              placeholder="Ex: Frontend Developer"
              value={jobTitle}
              onChange={setJobTitle}
            />
            <Field
              label="Empresa"
              placeholder="Ex: Nubank"
              value={company}
              onChange={setCompany}
            />
            <Field
              label="Tecnologias"
              placeholder="Ex: React, Node, AWS"
              value={technologies}
              onChange={setTechnologies}
            />
          </section>
        )}

        {/* Level */}
        <section className="mt-8">
          <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-white/50">
            2. Seu nível de inglês
          </h2>
          <div className="flex flex-wrap gap-2">
            {(Object.keys(LEVEL_LABELS) as Level[]).map((lv) => (
              <button
                key={lv}
                onClick={() => setLevel(lv)}
                className={`rounded-xl border px-4 py-2 text-sm transition ${
                  level === lv
                    ? "border-brand bg-brand/20 text-white"
                    : "border-line text-white/60 hover:border-white/30"
                }`}
              >
                {LEVEL_LABELS[lv]}
              </button>
            ))}
          </div>
        </section>

        <button
          onClick={start}
          disabled={!canStart}
          className="mt-10 w-full rounded-xl bg-brand px-6 py-3.5 font-semibold text-white shadow-glow transition hover:bg-brand-soft disabled:cursor-not-allowed disabled:opacity-50 sm:w-auto sm:px-10"
        >
          🎤 Iniciar entrevista
        </button>
        {!canStart && (
          <p className="mt-2 text-sm text-warn">
            Informe ao menos o cargo desejado para a entrevista personalizada.
          </p>
        )}
      </div>
    </main>
  );
}

function Field({
  label,
  placeholder,
  value,
  onChange,
}: {
  label: string;
  placeholder: string;
  value: string;
  onChange: (v: string) => void;
}) {
  return (
    <label className="block">
      <span className="mb-1 block text-xs text-white/50">{label}</span>
      <input
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className="w-full rounded-lg border border-line bg-bg-soft px-3 py-2 text-sm text-white outline-none transition placeholder:text-white/30 focus:border-brand"
      />
    </label>
  );
}
