-- Run with Supabase migrations. A project owner must grant the first admin role
-- manually in the SQL editor after that user has signed in.
create type public.app_role as enum ('traveler', 'admin');
create type public.event_kind as enum ('application_error', 'ai_usage', 'vulnerability');

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text,
  role public.app_role not null default 'traveler',
  created_at timestamptz not null default now()
);

create function public.create_profile_for_new_user()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (id, display_name)
  values (new.id, coalesce(new.raw_user_meta_data ->> 'full_name', ''));
  return new;
end;
$$;

create trigger on_auth_user_created
after insert on auth.users
for each row execute function public.create_profile_for_new_user();

create function public.is_admin()
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.profiles where id = (select auth.uid()) and role = 'admin'::public.app_role);
$$;

create table public.itineraries (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade default auth.uid(),
  origin text not null check (length(trim(origin)) between 1 and 120),
  destination text not null check (destination in ('Barranquilla', 'Bogotá', 'Medellín', 'Cali', 'Cartagena')),
  travelers integer not null check (travelers between 1 and 30),
  days integer not null check (days between 1 and 14),
  budget_cop numeric(14,0) not null check (budget_cop >= 0),
  interests text[] not null default '{}',
  plan jsonb not null,
  created_at timestamptz not null default now()
);

create table public.observability_events (
  id bigint generated always as identity primary key,
  actor_id uuid references auth.users(id) on delete set null,
  kind public.event_kind not null,
  severity text not null default 'info' check (severity in ('info', 'warning', 'critical')),
  source text not null check (length(source) between 1 and 100),
  message text not null check (length(message) between 1 and 1000),
  -- Store counts and prices only. Do not place credentials or personal data here.
  ai_tokens integer check (ai_tokens >= 0),
  ai_cost_cop numeric(14,2) check (ai_cost_cop >= 0),
  created_at timestamptz not null default now()
);

alter table public.profiles enable row level security;
alter table public.itineraries enable row level security;
alter table public.observability_events enable row level security;

create policy "profiles read self or admin" on public.profiles
  for select to authenticated using (id = (select auth.uid()) or (select public.is_admin()));
create policy "profiles admin update" on public.profiles
  for update to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));

create policy "itineraries read owner or admin" on public.itineraries
  for select to authenticated using (owner_id = (select auth.uid()) or (select public.is_admin()));
create policy "itineraries insert owner" on public.itineraries
  for insert to authenticated with check (owner_id = (select auth.uid()));
create policy "itineraries update owner or admin" on public.itineraries
  for update to authenticated using (owner_id = (select auth.uid()) or (select public.is_admin()))
  with check (owner_id = (select auth.uid()) or (select public.is_admin()));
create policy "itineraries delete owner or admin" on public.itineraries
  for delete to authenticated using (owner_id = (select auth.uid()) or (select public.is_admin()));

create policy "events admin read" on public.observability_events
  for select to authenticated using ((select public.is_admin()));
create policy "events admin insert" on public.observability_events
  for insert to authenticated with check ((select public.is_admin()) and actor_id = (select auth.uid()));

create index itineraries_owner_created_idx on public.itineraries (owner_id, created_at desc);
create index observability_kind_created_idx on public.observability_events (kind, created_at desc);

-- Example one-time bootstrap, using the ID of a trusted account:
-- update public.profiles set role = 'admin' where id = '<user-uuid>';
