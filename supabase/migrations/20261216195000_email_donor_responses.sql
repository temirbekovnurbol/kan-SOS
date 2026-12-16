-- Allow authenticated email donor accounts to respond without a Telegram donor row.
alter table public.responses
  alter column donor_id drop not null;

alter table public.responses
  add column if not exists donor_user_id uuid references auth.users(id) on delete cascade;

create unique index if not exists responses_request_donor_user_unique
  on public.responses(request_id, donor_user_id)
  where donor_user_id is not null;
