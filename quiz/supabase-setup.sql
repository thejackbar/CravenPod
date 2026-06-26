-- =====================================================================
-- That's So Craven Quiz — Supabase setup (run ONCE)
-- Paste this whole file into the Supabase SQL Editor for the Cravenpod
-- project and click "Run". Safe to run again; it won't duplicate anything.
-- =====================================================================

create table if not exists public.quiz_state (
  quiz_id    text primary key,
  stage_id   text not null default 'intro',
  revealed   boolean not null default false,
  clue_step  int not null default 0,
  updated_at timestamptz not null default now()
);

create table if not exists public.quiz_teams (
  quiz_id    text not null,
  team_id    text not null,
  name       text,
  updated_at timestamptz not null default now(),
  primary key (quiz_id, team_id)
);

create table if not exists public.quiz_answers (
  quiz_id    text not null,
  stage_id   text not null,
  team_id    text not null,
  payload    jsonb not null default '{}'::jsonb,
  submitted  boolean not null default false,
  updated_at timestamptz not null default now(),
  primary key (quiz_id, stage_id, team_id)
);

create table if not exists public.quiz_scores (
  quiz_id  text not null,
  stage_id text not null,
  team_id  text not null,
  points   numeric not null default 0,
  primary key (quiz_id, stage_id, team_id)
);

create table if not exists public.quiz_reveal (
  quiz_id    text not null,
  stage_id   text not null,
  answers    jsonb not null,
  updated_at timestamptz not null default now(),
  primary key (quiz_id, stage_id)
);

-- Row Level Security: open read/write — fine for a casual one-night game.
alter table public.quiz_state   enable row level security;
alter table public.quiz_teams   enable row level security;
alter table public.quiz_answers enable row level security;
alter table public.quiz_scores  enable row level security;
alter table public.quiz_reveal  enable row level security;

do $$
declare t text;
begin
  foreach t in array array['quiz_state','quiz_teams','quiz_answers','quiz_scores','quiz_reveal'] loop
    execute format('drop policy if exists %I_all on public.%I;', t, t);
    execute format('create policy %I_all on public.%I for all to anon, authenticated using (true) with check (true);', t, t);
  end loop;
end $$;

-- Realtime: push live changes to the quiz pages.
do $$
declare t text;
begin
  foreach t in array array['quiz_state','quiz_teams','quiz_answers','quiz_scores','quiz_reveal'] loop
    begin
      execute format('alter publication supabase_realtime add table public.%I;', t);
    exception when duplicate_object then null;
    end;
  end loop;
end $$;
