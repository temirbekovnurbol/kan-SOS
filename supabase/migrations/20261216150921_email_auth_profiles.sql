create table if not exists public.user_profiles (
  user_id uuid primary key references auth.users(id) on delete cascade,
  role text check (role in ('donor','requester')),
  display_name text check (display_name is null or char_length(display_name) <= 100),
  phone text check (phone is null or char_length(phone) between 7 and 32),
  phone_verified_at timestamptz,
  city text,
  blood_group text check (blood_group in ('O','A','B','AB')),
  rh text check (rh in ('+','-')),
  donor_blood_verified_at timestamptz,
  consent_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table public.requests add column if not exists requester_user_id uuid references auth.users(id) on delete set null;
create index if not exists requests_requester_user_idx on public.requests(requester_user_id,created_at desc);
alter table public.user_profiles enable row level security;
create policy "Users can read own profile" on public.user_profiles for select to authenticated using ((select auth.uid()) = user_id);
grant select on public.user_profiles to authenticated;
revoke all on public.user_profiles from anon;
