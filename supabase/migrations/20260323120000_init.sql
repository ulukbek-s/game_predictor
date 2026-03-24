-- PulsePredict schema: tournaments, matches, live events, predictions, AI demo detections, notifications

create extension if not exists "uuid-ossp";

-- Profiles (1:1 with auth.users)
create table public.profiles (
  id uuid primary key references auth.users on delete cascade,
  display_name text not null default 'Player',
  avatar_url text,
  interests text[] default '{}',
  play_style text default 'balanced' check (play_style in ('aggressive', 'balanced', 'safe')),
  notification_prefs jsonb default '{"match": true, "ai": true, "tournament": true}'::jsonb,
  is_admin boolean not null default false,
  total_score int not null default 0,
  streak_current int not null default 0,
  streak_best int not null default 0,
  predictions_count int not null default 0,
  settled_predictions int not null default 0,
  correct_predictions int not null default 0,
  avg_error_ms int,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.tournaments (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  slug text not null unique,
  description text,
  sport text,
  starts_at timestamptz not null,
  ends_at timestamptz not null,
  score_multiplier numeric(4,2) not null default 1.0,
  created_at timestamptz not null default now()
);

create table public.matches (
  id uuid primary key default gen_random_uuid(),
  tournament_id uuid references public.tournaments(id) on delete set null,
  home_team text not null,
  away_team text not null,
  sport text not null,
  status text not null default 'scheduled' check (status in ('scheduled', 'live', 'finished')),
  stream_url text,
  match_clock_ms int not null default 0,
  home_score int not null default 0,
  away_score int not null default 0,
  started_at timestamptz,
  metadata jsonb default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create table public.match_events (
  id uuid primary key default gen_random_uuid(),
  match_id uuid not null references public.matches(id) on delete cascade,
  event_type text not null,
  match_time_ms int not null,
  payload jsonb default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create index idx_match_events_match on public.match_events(match_id);

create table public.predictions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  match_id uuid not null references public.matches(id) on delete cascade,
  event_type text not null,
  predicted_match_time_ms int not null,
  created_at timestamptz not null default now(),
  settled_at timestamptz,
  actual_match_time_ms int,
  error_ms int,
  points_awarded int,
  is_spam_penalized boolean default false
);

create index idx_predictions_match on public.predictions(match_id);
create index idx_predictions_user on public.predictions(user_id);

create table public.event_detections (
  id uuid primary key default gen_random_uuid(),
  match_id uuid not null references public.matches(id) on delete cascade,
  label text not null,
  confidence numeric(4,3) not null check (confidence >= 0 and confidence <= 1),
  match_time_ms int not null,
  pipeline_status text not null default 'demo_simulated',
  explanation text,
  created_at timestamptz not null default now()
);

create index idx_event_detections_match on public.event_detections(match_id);

create table public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  type text not null,
  title text not null,
  body text,
  read boolean not null default false,
  metadata jsonb default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create index idx_notifications_user on public.notifications(user_id);

create table public.ai_insights (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references public.profiles(id) on delete cascade,
  match_id uuid references public.matches(id) on delete cascade,
  kind text not null,
  payload jsonb not null,
  created_at timestamptz not null default now()
);

-- Auto profile on signup
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, display_name)
  values (new.id, coalesce(split_part(new.email, '@', 1), 'Player'));
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

alter table public.profiles enable row level security;
alter table public.tournaments enable row level security;
alter table public.matches enable row level security;
alter table public.match_events enable row level security;
alter table public.predictions enable row level security;
alter table public.event_detections enable row level security;
alter table public.notifications enable row level security;
alter table public.ai_insights enable row level security;

-- Policies
create policy "Profiles readable by authenticated"
  on public.profiles for select
  to authenticated
  using (true);

create policy "Users update own profile"
  on public.profiles for update
  to authenticated
  using (auth.uid() = id)
  with check (auth.uid() = id);

create policy "Tournaments readable"
  on public.tournaments for select
  to authenticated
  using (true);

create policy "Matches readable"
  on public.matches for select
  to authenticated
  using (true);

create policy "Match events readable"
  on public.match_events for select
  to authenticated
  using (true);

create policy "Admin insert match events"
  on public.match_events for insert
  to authenticated
  with check (
    exists (select 1 from public.profiles p where p.id = auth.uid() and p.is_admin = true)
  );

create policy "Predictions select own or public aggregate context"
  on public.predictions for select
  to authenticated
  using (true);

create policy "Predictions insert own"
  on public.predictions for insert
  to authenticated
  with check (auth.uid() = user_id);

create policy "Predictions update own unsettled"
  on public.predictions for update
  to authenticated
  using (auth.uid() = user_id);

create policy "Admin update predictions for settlement"
  on public.predictions for update
  to authenticated
  using (
    exists (select 1 from public.profiles p where p.id = auth.uid() and p.is_admin = true)
  );

create policy "Admin update profiles for scoring"
  on public.profiles for update
  to authenticated
  using (
    exists (select 1 from public.profiles p where p.id = auth.uid() and p.is_admin = true)
  );

create policy "Event detections readable"
  on public.event_detections for select
  to authenticated
  using (true);

create policy "Admin insert detections"
  on public.event_detections for insert
  to authenticated
  with check (
    exists (select 1 from public.profiles p where p.id = auth.uid() and p.is_admin = true)
  );

create policy "Notifications own"
  on public.notifications for select
  to authenticated
  using (auth.uid() = user_id);

create policy "Notifications update own"
  on public.notifications for update
  to authenticated
  using (auth.uid() = user_id);

create policy "Users insert own notifications"
  on public.notifications for insert
  to authenticated
  with check (auth.uid() = user_id);

create policy "Admin insert notifications"
  on public.notifications for insert
  to authenticated
  with check (
    exists (select 1 from public.profiles p where p.id = auth.uid() and p.is_admin = true)
  );

create policy "AI insights readable own"
  on public.ai_insights for select
  to authenticated
  using (user_id is null or auth.uid() = user_id);

create policy "AI insights insert own"
  on public.ai_insights for insert
  to authenticated
  with check (auth.uid() = user_id or user_id is null);

create policy "Admin insert tournaments"
  on public.tournaments for insert
  to authenticated
  with check (
    exists (select 1 from public.profiles p where p.id = auth.uid() and p.is_admin = true)
  );

create policy "Admin update tournaments"
  on public.tournaments for update
  to authenticated
  using (
    exists (select 1 from public.profiles p where p.id = auth.uid() and p.is_admin = true)
  );

create policy "Admin insert matches"
  on public.matches for insert
  to authenticated
  with check (
    exists (select 1 from public.profiles p where p.id = auth.uid() and p.is_admin = true)
  );

create policy "Admin update matches"
  on public.matches for update
  to authenticated
  using (
    exists (select 1 from public.profiles p where p.id = auth.uid() and p.is_admin = true)
  );

-- Realtime
alter publication supabase_realtime add table public.match_events;
alter publication supabase_realtime add table public.predictions;
alter publication supabase_realtime add table public.notifications;
alter publication supabase_realtime add table public.event_detections;
alter publication supabase_realtime add table public.matches;
