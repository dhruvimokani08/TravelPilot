-- TravelPilot Supabase Schema (PostgreSQL + Row Level Security)
-- Run this script in your Supabase SQL Editor when connecting a live Supabase project.

create extension if not exists "pgcrypto";

create table if not exists public.profiles (
  id uuid references auth.users on delete cascade primary key,
  name text not null,
  email text not null,
  home_city text default 'Mumbai',
  avatar_color text default '#FF927D',
  created_at timestamptz default now()
);

create table if not exists public.trips (
  id uuid default gen_random_uuid() primary key,
  user_id uuid references auth.users on delete cascade not null,
  title text not null,
  destination_id text not null,
  destination_name text not null,
  destination_code text not null,
  destination_image text not null,
  country text not null default 'India',
  lat double precision not null,
  lng double precision not null,
  start_date date not null,
  end_date date not null,
  travellers integer not null default 2,
  traveller_type text not null default 'couple',
  budget numeric not null,
  budget_allocations jsonb not null default '{}'::jsonb,
  moods text[] default '{}',
  interests text[] default '{}',
  transportation text not null default 'cab',
  accommodation text not null default 'boutique',
  pace text not null default 'balanced',
  status text not null default 'upcoming' check (status in ('upcoming', 'ongoing', 'completed')),
  hotel_anchor jsonb not null default '{}'::jsonb,
  backup_activities jsonb not null default '[]'::jsonb,
  transport_tips text[] default '{}',
  packing_list jsonb not null default '[]'::jsonb,
  memories jsonb not null default '[]'::jsonb,
  engine text not null default 'gemini',
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

create table if not exists public.itinerary_days (
  id uuid default gen_random_uuid() primary key,
  trip_id uuid references public.trips on delete cascade not null,
  day_number integer not null,
  date date not null,
  title text not null,
  summary text default '',
  unique (trip_id, day_number)
);

create table if not exists public.activities (
  id uuid default gen_random_uuid() primary key,
  day_id uuid references public.itinerary_days on delete cascade not null,
  trip_id uuid references public.trips on delete cascade not null,
  name text not null,
  start_time text not null,
  end_time text not null,
  location text not null,
  area text not null default '',
  category text not null default 'sightseeing',
  duration_minutes integer not null default 60,
  cost numeric not null default 0,
  travel_time_from_prev integer not null default 0,
  lat double precision not null,
  lng double precision not null,
  indoor boolean not null default false,
  description text default '',
  tip text,
  status text not null default 'scheduled',
  replaced_from text,
  sort_order integer not null default 0
);

create table if not exists public.change_history (
  id uuid default gen_random_uuid() primary key,
  trip_id uuid references public.trips on delete cascade not null,
  type text not null,
  title text not null,
  summary text not null,
  budget_delta numeric not null default 0,
  created_at timestamptz default now()
);

-- Enable Row Level Security
alter table public.profiles enable row level security;
alter table public.trips enable row level security;
alter table public.itinerary_days enable row level security;
alter table public.activities enable row level security;
alter table public.change_history enable row level security;

create policy "Users view own profile" on public.profiles for select using (auth.uid() = id);
create policy "Users update own profile" on public.profiles for update using (auth.uid() = id);

create policy "Users manage own trips" on public.trips for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "Users manage own days" on public.itinerary_days for all using (
  exists (select 1 from public.trips where trips.id = itinerary_days.trip_id and trips.user_id = auth.uid())
);
create policy "Users manage own activities" on public.activities for all using (
  exists (select 1 from public.trips where trips.id = activities.trip_id and trips.user_id = auth.uid())
);
create policy "Users manage own change history" on public.change_history for all using (
  exists (select 1 from public.trips where trips.id = change_history.trip_id and trips.user_id = auth.uid())
);
