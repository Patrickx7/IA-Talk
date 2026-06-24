"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import Avatar from "@/components/Avatar";

const features = [
  {
    icon: "🎙️",
    title: "Conversa por voz",
    desc: "Fale em inglês e a IA responde com voz natural, em tempo real, estilo ChatGPT Voice.",
  },
  {
    icon: "💼",
    title: "Simulação de entrevista",
    desc: "Geral, técnica para programadores ou personalizada para a vaga que você quer.",
  },
  {
    icon: "📊",
    title: "Feedback detalhado",
    desc: "Notas de gramática, fluência, vocabulário e confiança, com frases corrigidas.",
  },
  {
    icon: "🌐",
    title: "Roda no navegador",
    desc: "Sem instalar nada. Reconhecimento e síntese de voz nativos do Chrome/Edge.",
  },
];

const fadeUp = {
  hidden: { opacity: 0, y: 20 },
  show: (i: number) => ({
    opacity: 1,
    y: 0,
    transition: { delay: 0.1 + i * 0.08, duration: 0.5, ease: "easeOut" },
  }),
};

export default function LandingPage() {
  return (
    <main className="aurora-bg min-h-screen">
      {/* Nav */}
      <header className="mx-auto flex max-w-6xl items-center justify-between px-6 py-5">
        <Brand />
        <nav className="flex items-center gap-2 text-sm">
          <button className="hidden rounded-lg px-3 py-2 text-white/70 transition hover:text-white sm:block">
            Entrar
          </button>
          <button className="hidden rounded-lg border border-line px-3 py-2 text-white/80 transition hover:border-white/30 sm:block">
            Cadastrar
          </button>
        </nav>
      </header>

      {/* Hero */}
      <section className="mx-auto grid max-w-6xl items-center gap-12 px-6 pb-20 pt-8 lg:grid-cols-2 lg:pt-16">
        <div>
          <motion.span
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
            className="inline-flex items-center gap-2 rounded-full border border-line bg-white/5 px-3 py-1 text-xs text-white/70"
          >
            <span className="h-1.5 w-1.5 rounded-full bg-ok" />
            Pratique inglês falando de verdade
          </motion.span>

          <motion.h1
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.05, duration: 0.6 }}
            className="mt-5 text-4xl font-bold leading-tight tracking-tight sm:text-5xl"
          >
            Converse e simule entrevistas{" "}
            <span className="bg-gradient-to-r from-brand-soft to-accent bg-clip-text text-transparent">
              em inglês com IA
            </span>
          </motion.h1>

          <motion.p
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.12, duration: 0.6 }}
            className="mt-4 max-w-md text-lg text-white/65"
          >
            Uma chamada de vídeo com um avatar de IA. Treine a conversa, simule
            entrevistas de emprego e receba um relatório completo de desempenho.
          </motion.p>

          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2, duration: 0.6 }}
            className="mt-8 flex flex-wrap items-center gap-3"
          >
            <Link
              href="/talk"
              className="rounded-xl bg-brand px-6 py-3 font-semibold text-white shadow-glow transition hover:bg-brand-soft"
            >
              🎙️ Iniciar Conversação
            </Link>
            <Link
              href="/interview"
              className="rounded-xl border border-line bg-white/5 px-6 py-3 font-semibold text-white/90 transition hover:border-white/30"
            >
              💼 Simular Entrevista
            </Link>
          </motion.div>

          <motion.p
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.35, duration: 0.6 }}
            className="mt-4 text-sm text-white/45"
          >
            Sem cadastro —{" "}
            <Link href="/talk" className="text-accent underline-offset-2 hover:underline">
              entrar como visitante
            </Link>
            . Funciona melhor no Chrome ou Edge.
          </motion.p>
        </div>

        {/* Call-window preview */}
        <motion.div
          initial={{ opacity: 0, scale: 0.94 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ delay: 0.15, duration: 0.7, ease: "easeOut" }}
          className="relative"
        >
          <div className="overflow-hidden rounded-2xl border border-line bg-bg-elevated/80 shadow-2xl backdrop-blur">
            <div className="flex items-center justify-between border-b border-line px-4 py-3">
              <div className="flex items-center gap-2">
                <span className="h-3 w-3 rounded-full bg-danger/80" />
                <span className="h-3 w-3 rounded-full bg-warn/80" />
                <span className="h-3 w-3 rounded-full bg-ok/80" />
              </div>
              <span className="text-xs text-white/50">IA Talk · English practice</span>
              <span className="flex items-center gap-1.5 text-xs text-ok">
                <span className="h-1.5 w-1.5 rounded-full bg-ok" /> ao vivo
              </span>
            </div>

            <div className="grid place-items-center px-6 py-10">
              <Avatar state="speaking" level={0.4} size={210} />
              <div className="mt-8 max-w-sm rounded-xl bg-black/30 px-4 py-3 text-center text-sm text-white/80">
                “Hi! Let&apos;s practice together. Tell me about your day in
                English.”
              </div>
            </div>

            <div className="flex items-center justify-center gap-3 border-t border-line px-6 py-4">
              <span className="grid h-11 w-11 place-items-center rounded-full bg-white/10 text-lg">
                🎤
              </span>
              <span className="grid h-11 w-11 place-items-center rounded-full bg-white/10 text-lg">
                📹
              </span>
              <span className="grid h-11 w-11 place-items-center rounded-full bg-danger text-lg">
                📞
              </span>
            </div>
          </div>
        </motion.div>
      </section>

      {/* Features */}
      <section className="mx-auto max-w-6xl px-6 pb-24">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {features.map((f, i) => (
            <motion.div
              key={f.title}
              custom={i}
              variants={fadeUp}
              initial="hidden"
              whileInView="show"
              viewport={{ once: true, margin: "-60px" }}
              className="rounded-2xl border border-line bg-white/[0.03] p-5 transition hover:border-white/15 hover:bg-white/[0.05]"
            >
              <div className="text-2xl">{f.icon}</div>
              <h3 className="mt-3 font-semibold text-white">{f.title}</h3>
              <p className="mt-1.5 text-sm text-white/55">{f.desc}</p>
            </motion.div>
          ))}
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-line">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-3 px-6 py-6 text-sm text-white/40 sm:flex-row">
          <Brand small />
          <p>Feito para praticar inglês · MVP gratuito</p>
        </div>
      </footer>
    </main>
  );
}

function Brand({ small = false }: { small?: boolean }) {
  return (
    <Link href="/" className="flex items-center gap-2.5">
      <span
        className="rounded-full"
        style={{
          width: small ? 20 : 28,
          height: small ? 20 : 28,
          background:
            "radial-gradient(circle at 35% 28%, #b3a9ff, #6d5efc 55%, #2b2470 100%)",
          boxShadow: "0 0 18px rgba(109,94,252,0.6)",
        }}
      />
      <span className={`font-bold tracking-tight ${small ? "text-sm" : "text-lg"}`}>
        IA<span className="text-brand-soft"> Talk</span>
      </span>
    </Link>
  );
}
