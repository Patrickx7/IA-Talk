# 🎙️ IA Talk

Plataforma web para **praticar inglês por voz** com um avatar de IA e **simular entrevistas de emprego**, com **relatório de feedback** detalhado no final. Interface estilo Microsoft Teams / Google Meet / ChatGPT Voice, tema escuro.

> **MVP gratuito:** Web Speech API (voz) + Google Gemini (free tier) + Next.js na Vercel + Supabase. Custo: **R$ 0**.

---

## ✨ Funcionalidades

- **Conversa por voz** em tempo real com a IA (avatar orb que reage à voz).
- **Simulação de entrevista**: Geral, para Programador ou Personalizada (cargo, empresa, tecnologias).
- **Análise de pronúncia do seu áudio**: ao encerrar, um modelo de fala roda **no próprio navegador** (`wav2vec2`), compara o que você disse com o que soou, e gera uma nota de clareza + palavras a melhorar. 100% grátis, sem conta. (1º uso baixa um modelo de ~91 MB, depois fica em cache.)
- **Relatório de feedback**: notas de gramática, fluência, vocabulário e confiança, com frases corrigidas e sugestões. Exportável em PDF (imprimir).
- **Legendas em tempo real**, chat lateral, câmera opcional, indicador de conexão.
- Funciona **sem cadastro** (modo visitante).

## 🧱 Stack

| Camada | Tecnologia |
|--------|-----------|
| Front + API | Next.js 16 (App Router, TypeScript), Tailwind CSS, Framer Motion |
| Voz (STT/TTS) | Web Speech API (nativa do navegador) |
| "Cérebro" (LLM) | Google Gemini (`gemini-2.5-flash`), via REST |
| Banco (opcional) | Supabase (Postgres) |
| Deploy | Vercel (front + API) + Supabase (banco) |

---

## 🚀 Rodar localmente

```bash
npm install
cp .env.example .env.local   # no Windows: copy .env.example .env.local
npm run dev
```

Abra **http://localhost:3000** no **Chrome ou Edge** (o reconhecimento de voz não funciona bem em Firefox/Safari) e permita o microfone.

> Sem nenhuma chave configurada, o app roda em **modo demo** (respostas e feedback genéricos), útil para testar a interface e o fluxo de voz.

## 🔑 Variáveis de ambiente

| Variável | Obrigatória | Descrição |
|----------|:-----------:|-----------|
| `GEMINI_API_KEY` | Para IA real | Chave do Google Gemini (free tier) |
| `GEMINI_MODEL` | Não | Padrão `gemini-2.5-flash` |
| `NEXT_PUBLIC_SUPABASE_URL` | Para persistir | URL do projeto Supabase |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Para persistir | Chave anon (pública) |
| `SUPABASE_SERVICE_ROLE_KEY` | Para persistir | Chave service role (**só no servidor**) |

### Obter a chave do Gemini (grátis)
1. Acesse **https://aistudio.google.com/app/apikey**.
2. Clique em **Create API key** e copie.
3. Cole em `GEMINI_API_KEY` no `.env.local`.

### Configurar o Supabase (opcional)
1. Crie um projeto em **https://supabase.com**.
2. Em **SQL Editor**, cole e execute o conteúdo de [`supabase/schema.sql`](supabase/schema.sql).
3. Em **Project Settings → API**, copie:
   - **Project URL** → `NEXT_PUBLIC_SUPABASE_URL`
   - **anon public** → `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - **service_role** → `SUPABASE_SERVICE_ROLE_KEY`

> Sem o Supabase, o app funciona normalmente — as sessões apenas não ficam salvas no banco (usa `sessionStorage` no navegador).

---

## ☁️ Deploy (Vercel + Supabase)

**Sim, é totalmente possível** usar Supabase para o banco e Vercel para o front/API. A API roda como **Route Handlers serverless** na própria Vercel (sem servidor dedicado).

### 1. Banco — Supabase
- Crie o projeto e rode o `supabase/schema.sql` (passo acima). O Supabase já é o "deploy" do banco (gerenciado).

### 2. Front + API — Vercel
1. Suba este projeto para o GitHub.
2. Em **https://vercel.com**, clique em **Add New → Project** e importe o repositório.
3. Em **Environment Variables**, adicione as variáveis da tabela acima.
4. **Deploy**. A Vercel detecta o Next.js automaticamente.

> A `OpenAI Realtime API` não é usada neste MVP; por isso **não há servidor "always-on"** — tudo cabe no plano gratuito da Vercel.

---

## 📁 Estrutura

```
app/
  page.tsx                       # Landing
  talk/page.tsx                  # Conversa livre
  interview/page.tsx             # Setup da entrevista
  interview/[sessionId]/         # Sala + feedback
  api/chat | feedback | sessions # Route Handlers (serverless)
components/                      # Avatar, CallRoom, MicButton, Captions, SideChat, WebcamTile
hooks/                          # useSpeechRecognition, useSpeechSynthesis, useMicLevel, useConversation
lib/                            # llm (Gemini), prompts, types, supabase, clientSession
supabase/schema.sql             # Tabelas
```

## ⚠️ Limitações do MVP

- **Navegador:** voz de qualidade só em **Chrome/Edge** (Web Speech API).
- **Pronúncia:** a análise é de **clareza/inteligibilidade** baseada no seu áudio (compara o que você disse com o que o modelo entendeu) + ritmo de fala — **não** é um juiz fonético de IPA por fonema (não existe modelo de fonema pronto para navegador). O 1º uso baixa ~91 MB (em cache depois) e roda no CPU/GPU do aparelho.
- Conversa é **turn-based** (toque no microfone para falar, toque de novo para enviar).

## 🗺️ Próximos passos (fora do MVP)

Login/cadastro (Supabase Auth), histórico de sessões, ranking de evolução, plano de estudos automático, e upgrade de voz para OpenAI Realtime / ElevenLabs ou cérebro com Claude.
