alter table public.clinics add column if not exists is_demo boolean not null default false;
update public.clinics set is_demo = true where name ilike 'ТЕСТОВАЯ%Кан-SOS%';
