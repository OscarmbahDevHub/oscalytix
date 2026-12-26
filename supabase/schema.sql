drop table if exists public.match_details, public.summaries, public.matches, public.standings;

create table public.standings (
  competition text not null,
  team_id int not null,
  team_name text not null,
  position int not null,
  played int not null,
  goal_difference int not null,
  points int not null,
  updated_at timestamptz not null default now(),
  primary key (competition, team_id)
);

create table public.matches (
  id int primary key,
  competition text not null,
  utc_date timestamptz not null,
  status text not null,
  stage text,
  matchday int,
  home_team_id int,
  home_team text,
  away_team_id int,
  away_team text,
  home_score int,
  away_score int,
  updated_at timestamptz not null default now()
);

create table public.summaries (
  match_id int primary key references public.matches(id),
  content text not null,
  created_at timestamptz not null default now()
);

alter table public.standings enable row level security;
alter table public.matches enable row level security;
alter table public.summaries enable row level security;

create policy "Public read" on public.standings for select to anon using (true);
create policy "Public read" on public.matches for select to anon using (true);
create policy "Public read" on public.summaries for select to anon using (true);

grant select on public.standings, public.matches, public.summaries to anon;
grant select, insert, update, delete on public.standings, public.matches, public.summaries to service_role;

alter table public.summaries add column kind text not null default 'summary';
alter table public.summaries drop constraint summaries_pkey;
alter table public.summaries add primary key (match_id, kind);

create table public.match_details (
  match_id int primary key references public.matches(id),
  data jsonb,
  fetched_at timestamptz not null default now()
);
alter table public.match_details enable row level security;
grant select, insert, update, delete on public.match_details to service_role;