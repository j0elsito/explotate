create schema if not exists private;

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  name text not null default 'Mi Espacio',
  handle text not null default '@usuario',
  email text,
  day_number integer not null default 1 check (day_number >= 1),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.habits (
  id text primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null,
  emoji text not null default '⚡',
  slot text not null check (slot in ('manana', 'tarde', 'noche')),
  estimated_minutes integer not null default 30 check (estimated_minutes >= 1),
  minimum_minutes integer not null default 5 check (minimum_minutes >= 1),
  streak integer not null default 0 check (streak >= 0),
  best_streak integer not null default 0 check (best_streak >= 0),
  total_minutes integer not null default 0 check (total_minutes >= 0),
  completed_today boolean not null default false,
  today_minutes integer not null default 0 check (today_minutes >= 0),
  today_was_rescue boolean not null default false,
  history boolean[] not null default array_fill(false, array[14]),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.habit_goals (
  id text primary key,
  habit_id text not null references public.habits(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  text text not null,
  target_label text not null default 'Hoy',
  completed boolean not null default false,
  source text not null default 'manual' check (source in ('manual', 'ai')),
  created_day integer not null default 1,
  created_at timestamptz not null default now()
);

create table if not exists public.habit_entries (
  id text primary key,
  habit_id text not null references public.habits(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  day_number integer not null default 1,
  date_label text not null,
  kind text not null default 'note' check (kind in ('note', 'negative')),
  content text not null,
  tags text[] not null default '{}',
  minutes_spent integer not null default 0 check (minutes_spent >= 0),
  review_enabled boolean not null default false,
  review_stage integer not null default 0,
  next_review_day integer,
  last_reviewed_day integer,
  created_at timestamptz not null default now()
);

create index if not exists habits_user_id_idx on public.habits (user_id);
create index if not exists habit_goals_habit_id_idx on public.habit_goals (habit_id);
create index if not exists habit_goals_user_id_idx on public.habit_goals (user_id);
create index if not exists habit_entries_habit_id_idx on public.habit_entries (habit_id);
create index if not exists habit_entries_user_id_idx on public.habit_entries (user_id);

alter table public.profiles enable row level security;
alter table public.habits enable row level security;
alter table public.habit_goals enable row level security;
alter table public.habit_entries enable row level security;

create policy "profiles_select_own" on public.profiles
  for select to authenticated
  using ((select auth.uid()) = id);

create policy "profiles_insert_own" on public.profiles
  for insert to authenticated
  with check ((select auth.uid()) = id);

create policy "profiles_update_own" on public.profiles
  for update to authenticated
  using ((select auth.uid()) = id)
  with check ((select auth.uid()) = id);

create policy "habits_select_own" on public.habits
  for select to authenticated
  using ((select auth.uid()) = user_id);

create policy "habits_insert_own" on public.habits
  for insert to authenticated
  with check ((select auth.uid()) = user_id);

create policy "habits_update_own" on public.habits
  for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create policy "habits_delete_own" on public.habits
  for delete to authenticated
  using ((select auth.uid()) = user_id);

create policy "habit_goals_select_own" on public.habit_goals
  for select to authenticated
  using ((select auth.uid()) = user_id);

create policy "habit_goals_insert_own" on public.habit_goals
  for insert to authenticated
  with check ((select auth.uid()) = user_id);

create policy "habit_goals_update_own" on public.habit_goals
  for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create policy "habit_goals_delete_own" on public.habit_goals
  for delete to authenticated
  using ((select auth.uid()) = user_id);

create policy "habit_entries_select_own" on public.habit_entries
  for select to authenticated
  using ((select auth.uid()) = user_id);

create policy "habit_entries_insert_own" on public.habit_entries
  for insert to authenticated
  with check ((select auth.uid()) = user_id);

create policy "habit_entries_update_own" on public.habit_entries
  for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create policy "habit_entries_delete_own" on public.habit_entries
  for delete to authenticated
  using ((select auth.uid()) = user_id);

create or replace function private.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  default_name text;
  default_handle text;
begin
  default_name := coalesce(
    nullif(trim(new.raw_user_meta_data->>'full_name'), ''),
    nullif(trim(new.raw_user_meta_data->>'name'), ''),
    nullif(split_part(coalesce(new.email, ''), '@', 1), ''),
    'Mi Espacio'
  );
  default_handle := '@' || lower(regexp_replace(
    coalesce(nullif(split_part(coalesce(new.email, ''), '@', 1), ''), 'usuario'),
    '[^a-zA-Z0-9_]', '', 'g'
  ));

  insert into public.profiles (id, name, handle, email, day_number)
  values (new.id, default_name, default_handle, new.email, 1)
  on conflict (id) do nothing;

  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function private.handle_new_user();
