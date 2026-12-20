-- =============================================================================
-- Kratius Security Lab — Full PostgreSQL & Supabase Security Schema
-- Includes:
--   1. Core Learners Progress & Certificates Table (JSONB + Composite Index + RLS)
--   2. Automatic auth.users -> kratius_learners Signup Trigger
--   3. Privacy-Safe Leaderboard & Certificate Verification RPCs (SECURITY DEFINER)
--   4. Closed-App Web Push Subscriptions Table (Strict Authenticated RLS)
--   5. Server-Only Admin Activity Logs & 5-Day Unconfirmed Email Lifecycle Tables
-- =============================================================================

-- 1. CORE LEARNERS TABLE
create table if not exists public.kratius_learners (
  user_id uuid primary key references auth.users(id) on delete cascade,
  username text not null,
  avatar text not null default '🛡',
  career_path text not null default 'Full-Stack Cyber',
  xp integer not null default 0,
  unlocked_max integer not null default 1,
  active_num integer not null default 1,
  solved_count integer not null default 0,
  streak_days integer not null default 1,
  solved jsonb not null default '{}'::jsonb,
  steps jsonb not null default '{}'::jsonb,
  notes jsonb not null default '{}'::jsonb,
  certificates jsonb not null default '[]'::jsonb,
  updated_at timestamptz not null default now()
);

create index if not exists idx_kratius_learners_leaderboard
  on public.kratius_learners (xp desc, solved_count desc);

alter table public.kratius_learners enable row level security;
revoke all on public.kratius_learners from anon;
grant select, insert, update, delete on public.kratius_learners to authenticated;

drop policy if exists "Learners manage own progress" on public.kratius_learners;
create policy "Learners manage own progress"
  on public.kratius_learners
  for all
  to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

-- 2. AUTOMATIC PROFILE SYNC TRIGGER ON NEW AUTH SIGNUP
create or replace function public.handle_new_kratius_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.kratius_learners (user_id, username, avatar, career_path, updated_at)
  values (
    new.id,
    coalesce(nullif(trim(new.raw_user_meta_data->>'display_name'), ''), split_part(new.email, '@', 1)),
    coalesce(nullif(trim(new.raw_user_meta_data->>'avatar'), ''), '🛡'),
    coalesce(nullif(trim(new.raw_user_meta_data->>'career_path'), ''), 'Full-Stack Cyber'),
    coalesce(new.created_at, now())
  )
  on conflict (user_id) do nothing;
  return new;
end;
$$;

revoke all on function public.handle_new_kratius_user() from public, anon, authenticated;

drop trigger if exists on_auth_user_created_kratius on auth.users;
create trigger on_auth_user_created_kratius
  after insert on auth.users
  for each row execute function public.handle_new_kratius_user();

-- 3. PRIVACY-SAFE PUBLIC LEADERBOARD RPC (Exposes zero user_id, email, or notes)
create or replace function public.get_kratius_leaderboard()
returns table (
  username text,
  avatar text,
  career_path text,
  xp integer,
  solved_count integer,
  streak_days integer
)
language sql
security definer
set search_path = ''
as $$
  select
    l.username,
    l.avatar,
    l.career_path,
    l.xp,
    l.solved_count,
    l.streak_days
  from public.kratius_learners l
  order by l.xp desc, l.solved_count desc, l.updated_at desc
  limit 25;
$$;

revoke all on function public.get_kratius_leaderboard() from public;
grant execute on function public.get_kratius_leaderboard() to anon, authenticated;

-- 4. PUBLIC CERTIFICATE ID VERIFICATION RPC (JSONB array lookup)
create or replace function public.verify_kratius_certificate(target_cert_id text)
returns table (
  student_name text,
  milestone integer,
  rank_title text,
  career_path text,
  issued_at text,
  cert_id text
)
language sql
security definer
set search_path = ''
as $$
  select
    coalesce(c->>'studentName', l.username) as student_name,
    coalesce((c->>'milestone')::integer, 0) as milestone,
    coalesce(c->>'rank', 'Verified Cyber Learner') as rank_title,
    coalesce(c->>'careerPath', l.career_path) as career_path,
    coalesce(c->>'issuedAt', '') as issued_at,
    c->>'certId' as cert_id
  from public.kratius_learners l,
       jsonb_array_elements(coalesce(l.certificates, '[]'::jsonb)) as c
  where upper(c->>'certId') = upper(trim(target_cert_id))
  limit 1;
$$;

revoke all on function public.verify_kratius_certificate(text) from public;
grant execute on function public.verify_kratius_certificate(text) to anon, authenticated;

-- 5. CLOSED-APP WEB PUSH SUBSCRIPTIONS (Strict per-user RLS)
create table if not exists public.kratius_push_subscriptions (
  user_id uuid primary key references auth.users(id) on delete cascade,
  endpoint text not null,
  p256dh text not null,
  auth text not null,
  vibe text not null default 'none',
  city text not null default '',
  country text not null default '',
  timezone text not null default 'UTC',
  last_pushed_at timestamptz,
  updated_at timestamptz not null default now()
);

alter table public.kratius_push_subscriptions enable row level security;
revoke all on public.kratius_push_subscriptions from anon;
grant select, insert, update, delete on public.kratius_push_subscriptions to authenticated;

drop policy if exists "Learners manage own push subscription" on public.kratius_push_subscriptions;
create policy "Learners manage own push subscription"
  on public.kratius_push_subscriptions
  for all
  to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

-- 6. SERVER-ONLY ADMIN ACTIVITY LOGS & 5-DAY EMAIL LIFECYCLE TABLES (Zero client access)
create table if not exists public.kratius_activity_logs (
  id bigint generated always as identity primary key,
  event text not null,
  display_name text not null default 'Guest',
  login_id text not null default 'guest',
  career_path text not null default '',
  class_code text,
  class_title text,
  xp integer not null default 0,
  solved_count integer not null default 0,
  device text not null default 'Web',
  created_at timestamptz not null default now()
);

create index if not exists idx_kratius_activity_logs_created_at
  on public.kratius_activity_logs (created_at desc);

alter table public.kratius_activity_logs enable row level security;
revoke all on public.kratius_activity_logs from anon, authenticated;

create table if not exists public.kratius_email_reminders (
  user_id uuid primary key references auth.users(id) on delete cascade,
  email text not null,
  last_reminded_at timestamptz,
  day4_warning_sent boolean not null default false,
  reminder_count integer not null default 0,
  updated_at timestamptz not null default now()
);

alter table public.kratius_email_reminders enable row level security;
revoke all on public.kratius_email_reminders from anon, authenticated;
