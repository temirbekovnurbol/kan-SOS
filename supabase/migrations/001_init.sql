create extension if not exists pgcrypto;

create table if not exists public.donors (
  id uuid primary key default gen_random_uuid(), telegram_id bigint unique not null,
  blood_group text not null check (blood_group in ('O','A','B','AB')), rh text not null check (rh in ('+','-')),
  city text not null, notify boolean not null default true, consent_at timestamptz not null,
  created_at timestamptz not null default now(), last_notified_at timestamptz, is_demo boolean not null default false
);
create table if not exists public.requests (
  id uuid primary key default gen_random_uuid(), blood_group text not null check (blood_group in ('O','A','B','AB')),
  rh text not null check (rh in ('+','-')), city text not null,
  hospital text not null check (char_length(hospital) between 2 and 120), doses int not null check (doses between 1 and 10),
  comment text check (char_length(comment) <= 200), needed_until timestamptz not null,
  status text not null default 'pending_verification' check (status in ('pending_verification','active','closed','expired','hidden')),
  verify_token text unique, manage_token text unique, requester_telegram_id bigint, requester_phone text, phone_hash text,
  created_at timestamptz not null default now(), verified_at timestamptz, closed_at timestamptz,
  closed_reason text check (closed_reason in ('found','not_needed','other')), report_count int not null default 0,
  responses_count int not null default 0,
  is_demo boolean not null default false
);
create table if not exists public.responses (
  id uuid primary key default gen_random_uuid(), request_id uuid not null references public.requests on delete cascade,
  donor_id uuid not null references public.donors on delete cascade, created_at timestamptz not null default now(),
  unique(request_id, donor_id)
);
create table if not exists public.reports (
  id uuid primary key default gen_random_uuid(), request_id uuid not null references public.requests on delete cascade,
  reason text not null check (reason in ('fake','duplicate','outdated','other')), created_at timestamptz not null default now(), reporter_hash text not null,
  unique(request_id, reporter_hash)
);
create table if not exists public.rate_limits(key text primary key,count int not null,window_start timestamptz not null);
create index if not exists requests_public_filter_idx on public.requests(status,city,blood_group,rh,needed_until);
create index if not exists donors_notify_filter_idx on public.donors(city,blood_group,rh,notify);
create index if not exists responses_request_idx on public.responses(request_id);
create index if not exists requests_phone_hash_idx on public.requests(phone_hash,created_at);

create or replace function public.bump_response_count() returns trigger language plpgsql security invoker set search_path=public as $$
begin
  update public.requests set responses_count=responses_count+1 where id=new.request_id;
  return new;
end $$;
drop trigger if exists responses_count_after_insert on public.responses;
create trigger responses_count_after_insert after insert on public.responses for each row execute function public.bump_response_count();
revoke all on function public.bump_response_count() from public, anon, authenticated;
grant execute on function public.bump_response_count() to service_role;

alter table public.donors enable row level security;
alter table public.requests enable row level security;
alter table public.responses enable row level security;
alter table public.reports enable row level security;
alter table public.rate_limits enable row level security;
-- No anon/authenticated policies. Server uses service_role only.

create or replace view public.public_stats as
select
 (select count(*)::int from public.requests where status='closed' and closed_reason='found' and not is_demo) as found,
 (select count(*)::int from public.requests where status='active' and needed_until>now() and not is_demo) as active,
 (select count(*)::int from public.donors where not is_demo) as donors,
 (select round(avg(extract(epoch from (closed_at-verified_at))/3600)::numeric,1)::float8 from public.requests where status='closed' and closed_reason='found' and verified_at is not null and closed_at is not null and not is_demo) as avg_hours;
revoke all on public.public_stats from anon, authenticated;
grant select on public.public_stats to service_role;
