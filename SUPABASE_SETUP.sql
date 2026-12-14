-- Optional Supabase Cloud Database Schema for Kratius Security Lab
-- Run this once in Supabase SQL Editor if connecting global cloud sync:

create table if not exists public.kratius_learners (
  user_id uuid primary key references auth.users(id) on delete cascade,
  username text not null,
  avatar text default '🛡',
  career_path text default 'Full-Stack Cyber',
  xp integer default 0,
  unlocked_max integer default 1,
  active_num integer default 1,
  solved jsonb default '{}'::jsonb,
  steps jsonb default '{}'::jsonb,
  notes jsonb default '{}'::jsonb,
  updated_at timestamptz default now()
);

alter table public.kratius_learners enable row level security;

drop policy if exists "Learners manage own progress" on public.kratius_learners;

create policy "Learners manage own progress"
  on public.kratius_learners
  for all
  to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);
