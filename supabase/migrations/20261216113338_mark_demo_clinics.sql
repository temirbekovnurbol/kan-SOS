update public.clinics
set is_demo = true
where name ilike 'ТЕСТОВАЯ%Кан-SOS%'
   or name ilike 'ДЕМО%вымышленная клиника%';
