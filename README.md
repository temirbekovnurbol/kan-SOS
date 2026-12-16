# Кан-SOS

Next.js App Router MVP for a blood donor notification platform. The app supplements the national blood service; it does not make medical decisions. Public pages only expose request fields and an aggregate statistics view.

## GitHub and automatic deploys

This project is connected to [temirbekovnurbol/kan-SOS](https://github.com/temirbekovnurbol/kan-SOS) in Vercel. Pushes to `main` deploy to production; pushes to other branches create preview deployments. Configure the required production environment variables in Vercel before using database or Telegram features.

## Local setup

1. Install Node.js 20+ and run `npm install`.
2. Copy `.env.example` to `.env.local` and fill in server-only Supabase and Telegram settings. Prefer `SUPABASE_SECRET_KEY` for the server connection; `SUPABASE_SERVICE_ROLE_KEY` remains supported as a legacy fallback. Never expose either key, the bot token or admin secret in client variables.
3. In Supabase SQL editor, run `supabase/migrations/001_init.sql`.
4. Start with `npm run dev`. Missing Supabase credentials produce empty states; submissions require the database.
5. Set `OFFICIAL_RULES_URL` to an official blood service page before launch.

## Email and Google sign-in

The `/login` and `/profile` flow uses Supabase Auth with email/password registration and sign-in plus Google OAuth. Set `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` in local and Vercel environments (`NEXT_PUBLIC_SUPABASE_ANON_KEY` remains a supported fallback). In Supabase Auth, enable Google OAuth and configure its provider credentials. Set the Site URL and allow `/auth/callback` for both production and local origins. Email/password registration requires users to confirm their email by default; configure custom SMTP before inviting public users. The profile schema migration `supabase/migrations/20261216150921_email_auth_profiles.sql` has been applied to the hosted database.

## Telegram bot

Create the bot with BotFather and set these server-side variables in `.env.local` and Vercel: `TELEGRAM_BOT_TOKEN`, `TELEGRAM_BOT_USERNAME` (without `@`), `TELEGRAM_WEBHOOK_SECRET`, `NEXT_PUBLIC_SITE_URL` (the deployed HTTPS origin), `SUPABASE_URL`, a server-only Supabase key, and `PHONE_HASH_SALT`. `TELEGRAM_WEBHOOK_SECRET` must contain only letters, numbers, `_` or `-`; use a long random value. Never add the bot token or Supabase server key to a `NEXT_PUBLIC_` variable or commit them.

Deploy the site with those variables, then run `npm run set:webhook` from a machine whose `.env.local` contains the bot settings. The script verifies the configured username against the token, registers `/api/telegram` with Telegram using the webhook secret, sets bot commands, and checks the resulting webhook URL. The webhook requires HTTPS.

The public request flow is: a patient or representative chooses a participating clinic, submits a request, and confirms their Telegram contact. The selected clinic checks that the request reflects a real need; an authorized staff member can confirm or reject it from `/clinic`. Confirmed requests go to the project moderator at `/admin`; only publication sends notifications to opted-in, clinic-verified donors with an exact city, blood-group and Rh match. Clinic staff can also create requests directly; those go to moderator review. Donors confirm responses in Telegram, and request owners receive a button to contact them. Donor blood-group/Rh verification remains a separate clinic process and is never inferred from a request.

`/start` opens the bot menu. The bot must be deployed before setting the webhook; otherwise Telegram will retry updates against a version that may not understand the new request and response flows.

## Clinic confirmation

Apply `supabase/migrations/002_clinic_verification.sql` after the initial migration. Set `PHONE_HASH_SALT` and `CLINIC_SESSION_SECRET` (both should be long random secrets); set the Telegram bot username and token. In BotFather, register `kan-sos.vercel.app` as a Login Widget domain. The project administrator signs in at `/admin`, adds each participating clinic, then adds the Telegram IDs of its authorized staff. Grant the request-confirmation permission only to staff responsible for reviewing requests. Staff can obtain their numeric ID from the bot with `/myid`. The additional request-workflow migrations add the clinic confirmation step and isolate fictional demo clinics from public request submissions.

At a participating clinic, the donor requests a one-time code from the bot. An allowlisted staff member signs in at `/clinic` with Telegram and submits the code plus the group and Rh read from the clinic's own record. Both group and Rh must be selected explicitly; the form has no preselected blood type. Codes expire after 30 minutes, can be used once, and attempts are rate limited. The database records clinic, staff ID, time and verified group/Rh. After verification, the bot notifies the donor. Until staff confirms, the donor remains ineligible for matching. The donor's phone number is not stored; only a keyed hash is kept. Confirm `CLINIC_SESSION_SECRET`, `PHONE_HASH_SALT`, bot settings and Telegram Login Widget domain are configured in production.

## Vercel

Import the repository, add server environment variables in project settings, deploy, execute the migration in Supabase, then register the webhook. Confirm the official rules link and `ADMIN_SECRET` before sharing the site. `npm run build` and `npm run typecheck` are the local checks.

## Demo records

`npm run seed:demo` creates 24 demo donors with synthetic negative Telegram IDs and notification disabled, plus a clearly labeled `ТЕСТОВАЯ — Кан-SOS (демо)` clinic in Bishkek. Donor fixtures are explicitly marked `is_demo`; they cannot receive notifications or be verified by a clinic. There are no fabricated request fixtures or demo clinic staff. `npm run clear:demo` removes demo donors and the labeled clinic when no staff are attached. Demo donors must never be used for notification delivery.

## Manual MVP check

After Supabase migrations and production environment variables are ready, test the full path with consenting test accounts: register a donor in the bot, use `/status` to check the pending profile, issue a clinic code, verify it from `/clinic` using the clinic record, confirm the bot's verification message, then publish a test request from `/admin` and check the exact-match donor notification and response flow. Use a real authorized clinic and its own records before verifying any real donor.

## Localization

Russian is the complete default interface. The KG interface strings are in `src/messages/ky.json`; review every string in `docs/ky-review.md` with a native speaker before public use. Bot messages and bot command descriptions are currently Russian.
