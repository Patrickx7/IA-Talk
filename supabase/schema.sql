-- IA Talk — database schema for Supabase (Postgres).
-- Run this in the Supabase SQL editor. The app's API routes use the service
-- role key, which bypasses RLS, so no public policies are required for the MVP.

-- Sessions: one row per conversation / interview.
create table if not exists public.sessions (
  id text primary key,
  type text not null check (type in ('talk', 'interview')),
  mode text,
  level text,
  transcript jsonb not null default '[]'::jsonb,
  anon_client_id text,
  created_at timestamptz not null default now()
);

create index if not exists sessions_anon_idx on public.sessions (anon_client_id);
create index if not exists sessions_created_idx on public.sessions (created_at desc);

-- Feedback: optional, for persisting generated reports (future history feature).
create table if not exists public.feedback (
  id uuid primary key default gen_random_uuid(),
  session_id text references public.sessions (id) on delete cascade,
  scores jsonb,
  strengths jsonb,
  improvements jsonb,
  corrections jsonb,
  suggestions jsonb,
  created_at timestamptz not null default now()
);

-- Enable Row Level Security. With no policies, the public anon key cannot
-- read or write these tables directly; only the server (service role) can.
alter table public.sessions enable row level security;
alter table public.feedback enable row level security;
