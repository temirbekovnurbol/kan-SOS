alter table public.requests
  add column if not exists clinic_id uuid references public.clinics(id) on delete restrict,
  add column if not exists requester_type text not null default 'representative',
  add column if not exists clinic_confirmed_at timestamptz,
  add column if not exists clinic_confirmed_by uuid references public.clinic_staff(id) on delete set null,
  add column if not exists clinic_rejected_at timestamptz,
  add column if not exists clinic_rejection_reason text;

alter table public.requests drop constraint if exists requests_status_check;
alter table public.requests add constraint requests_status_check
  check (status in ('pending_verification','pending_clinic_confirmation','pending_moderation','active','closed','expired','hidden','rejected'));
alter table public.requests drop constraint if exists requests_requester_type_check;
alter table public.requests add constraint requests_requester_type_check
  check (requester_type in ('representative','clinic'));
alter table public.requests drop constraint if exists requests_clinic_rejection_reason_check;
alter table public.requests add constraint requests_clinic_rejection_reason_check
  check (clinic_rejection_reason is null or char_length(clinic_rejection_reason) <= 240);
create index if not exists requests_clinic_queue_idx on public.requests(clinic_id,status,created_at desc);

alter table public.clinic_staff add column if not exists can_confirm_requests boolean not null default false;

comment on column public.requests.clinic_id is 'Participating clinic responsible for confirming this request before moderation.';
comment on column public.requests.clinic_confirmed_by is 'Clinic staff member who confirmed this request.';
