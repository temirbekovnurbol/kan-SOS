-- Clinic-attested blood type verification. Unverified donors are never eligible for matching.
create extension if not exists pgcrypto;

create table if not exists public.clinics (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 2 and 120),
  city text not null,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists public.clinic_staff (
  id uuid primary key default gen_random_uuid(),
  clinic_id uuid not null references public.clinics(id) on delete restrict,
  telegram_id bigint not null unique,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

alter table public.donors alter column blood_group drop not null;
alter table public.donors alter column rh drop not null;
alter table public.donors add column if not exists phone_hash text;
alter table public.donors add column if not exists verification_status text not null default 'pending'
  check (verification_status in ('pending','verified','rejected'));
alter table public.donors add column if not exists verified_clinic_id uuid references public.clinics(id) on delete set null;
alter table public.donors add column if not exists verified_by uuid references public.clinic_staff(id) on delete set null;
alter table public.donors add column if not exists verified_at timestamptz;
create unique index if not exists donors_phone_hash_unique on public.donors(phone_hash) where phone_hash is not null;
create index if not exists donors_verified_match_idx on public.donors(city,blood_group,rh,notify) where verification_status='verified';

create table if not exists public.telegram_sessions (
  telegram_id bigint primary key,
  stage text not null check (stage in ('phone','city','consent')),
  data jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

create table if not exists public.clinic_verification_codes (
  id uuid primary key default gen_random_uuid(),
  donor_id uuid not null references public.donors(id) on delete cascade,
  code_hash text not null unique,
  expires_at timestamptz not null,
  used_at timestamptz,
  created_at timestamptz not null default now()
);
create index if not exists clinic_codes_pending_idx on public.clinic_verification_codes(code_hash,expires_at) where used_at is null;

create table if not exists public.donor_verification_events (
  id uuid primary key default gen_random_uuid(),
  donor_id uuid not null references public.donors(id) on delete cascade,
  clinic_id uuid not null references public.clinics(id) on delete restrict,
  staff_id uuid not null references public.clinic_staff(id) on delete restrict,
  blood_group text not null check (blood_group in ('O','A','B','AB')),
  rh text not null check (rh in ('+','-')),
  created_at timestamptz not null default now()
);
create index if not exists donor_verification_events_idx on public.donor_verification_events(donor_id,created_at desc);

alter table public.clinics enable row level security;
alter table public.clinic_staff enable row level security;
alter table public.telegram_sessions enable row level security;
alter table public.clinic_verification_codes enable row level security;
alter table public.donor_verification_events enable row level security;
-- No policies for anon/authenticated; access stays on server via service_role.

create or replace view public.public_stats as
select
 (select count(*)::int from public.requests where status='closed' and closed_reason='found' and not is_demo) as found,
 (select count(*)::int from public.requests where status='active' and needed_until>now() and not is_demo) as active,
 (select count(*)::int from public.donors where verification_status='verified' and not is_demo) as donors,
 (select round(avg(extract(epoch from (closed_at-verified_at))/3600)::numeric,1)::float8 from public.requests where status='closed' and closed_reason='found' and verified_at is not null and closed_at is not null and not is_demo) as avg_hours;
revoke all on public.public_stats from anon, authenticated;
grant select on public.public_stats to service_role;

create or replace function public.verify_donor_at_clinic(p_code_hash text,p_staff_id uuid,p_blood_group text,p_rh text)
returns jsonb language plpgsql security definer set search_path=public as $$
declare v_donor_id uuid; v_clinic_id uuid; v_clinic_name text; v_verified_at timestamptz;
begin
  if p_blood_group not in ('O','A','B','AB') or p_rh not in ('+','-') then raise exception 'invalid_blood_type'; end if;
  select s.clinic_id,c.name into v_clinic_id,v_clinic_name
    from public.clinic_staff s join public.clinics c on c.id=s.clinic_id
    where s.id=p_staff_id and s.is_active and c.is_active;
  if not found then raise exception 'staff_not_authorized'; end if;
  update public.clinic_verification_codes set used_at=now()
    where code_hash=p_code_hash and used_at is null and expires_at>now()
    returning donor_id into v_donor_id;
  if not found then raise exception 'verification_code_invalid_or_expired'; end if;
  v_verified_at:=now();
  update public.donors set blood_group=p_blood_group,rh=p_rh,verification_status='verified',
    verified_clinic_id=v_clinic_id,verified_by=p_staff_id,verified_at=v_verified_at
    where id=v_donor_id and not is_demo;
  if not found then raise exception 'donor_not_found'; end if;
  insert into public.donor_verification_events(donor_id,clinic_id,staff_id,blood_group,rh,created_at)
    values(v_donor_id,v_clinic_id,p_staff_id,p_blood_group,p_rh,v_verified_at);
  return jsonb_build_object('clinic_name',v_clinic_name,'verified_at',v_verified_at);
end $$;
revoke all on function public.verify_donor_at_clinic(text,uuid,text,text) from public, anon, authenticated;
grant execute on function public.verify_donor_at_clinic(text,uuid,text,text) to service_role;
