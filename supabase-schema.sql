-- =====================================================================
-- Đua Xe Từ Vựng — cloud saving per username.
-- Run this once in Supabase → SQL Editor (New query → paste → Run).
-- It creates one table that holds each teacher's word sets + settings
-- as a single JSON blob, locked so a user can only read/write her own.
-- =====================================================================

create table if not exists public.game_data (
  user_id    uuid primary key references auth.users (id) on delete cascade,
  username   text,
  data       jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

alter table public.game_data enable row level security;

-- Let logged-in users reach the table at all (RLS below still limits them
-- to their own row). Some newer projects don't grant this automatically.
grant usage on schema public to anon, authenticated;
grant select, insert, update on public.game_data to authenticated;

-- A logged-in user may see and change only her own row.
drop policy if exists "own row read"   on public.game_data;
drop policy if exists "own row insert" on public.game_data;
drop policy if exists "own row update" on public.game_data;

create policy "own row read"   on public.game_data
  for select using (auth.uid() = user_id);
create policy "own row insert" on public.game_data
  for insert with check (auth.uid() = user_id);
create policy "own row update" on public.game_data
  for update using (auth.uid() = user_id) with check (auth.uid() = user_id);
