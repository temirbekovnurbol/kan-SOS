# Кан-SOS

Next.js App Router MVP for a blood donor notification platform. The app supplements the national blood service; it does not make medical decisions. Public pages only expose request fields and an aggregate statistics view.

## GitHub and automatic deploys

This project is connected to [temirbekovnurbol/kan-SOS](https://github.com/temirbekovnurbol/kan-SOS) in Vercel. Pushes to `main` deploy to production; pushes to other branches create preview deployments. Configure the required production environment variables in Vercel before using database or Telegram features.

## Local setup

1. Install Node.js 20+ and run `npm install`.
2. Copy `.env.example` to `.env.local` and fill in server-only Supabase and Telegram settings. Never expose `SUPABASE_SERVICE_ROLE_KEY`, bot token or admin secret in client variables.
3. In Supabase SQL editor, run `supabase/migrations/001_init.sql`.
4. Start with `npm run dev`. Missing Supabase credentials produce empty states; submissions require the database.
5. Set `OFFICIAL_RULES_URL` to an official blood service page before launch.

## Telegram webhook

Create a bot with BotFather, set `TELEGRAM_BOT_TOKEN` and `TELEGRAM_BOT_USERNAME`, deploy the site over HTTPS, set `NEXT_PUBLIC_SITE_URL`, `TELEGRAM_WEBHOOK_SECRET`, and run `npm run set:webhook` to register `/api/telegram`. The bot supports self-contact sharing, city selection, consent, clinic verification codes, `/myid`, and donor deletion. Urgent request confirmation, donor notification broadcasts, and response/closure flows are still not implemented.

## Clinic confirmation

Apply `supabase/migrations/002_clinic_verification.sql` after the initial migration. Set `PHONE_HASH_SALT` and `CLINIC_SESSION_SECRET` (both should be long random secrets); set the Telegram bot username and token. In BotFather, register `kan-sos.vercel.app` as a Login Widget domain. The project administrator signs in at `/admin`, adds each participating clinic, then adds the Telegram IDs of its authorized staff. Staff can obtain their numeric ID from the bot with `/myid`.

At a participating clinic, the donor requests a one-time code from the bot. An allowlisted staff member signs in at `/clinic` with Telegram and submits the code plus the group and Rh read from the clinic's own record. Codes expire after 30 minutes, can be used once, and attempts are rate limited. The database records clinic, staff ID, time and verified group/Rh. Until staff confirms, the donor remains ineligible for matching. The donor's phone number is not stored; only a keyed hash is kept. The current deployment still needs the migration and environment variables applied before this flow works.

## Vercel

Import the repository, add server environment variables in project settings, deploy, execute the migration in Supabase, then register the webhook. Confirm the official rules link and `ADMIN_SECRET` before sharing the site. `npm run build` and `npm run typecheck` are the local checks.

## Demo records

`npm run seed:demo` creates 24 demo donors with synthetic negative Telegram IDs and notification disabled. Donor fixtures are explicitly marked `is_demo`; there are no fabricated request fixtures. `npm run clear:demo` removes demo rows. Demo donors must never be used for notification delivery.

## Manual MVP check

After Supabase migration, open `/requests/new`, submit a request and confirm the response is a Telegram deep link. The request remains pending until the bot verification flow is implemented. Active list, request detail, reports, aggregate stats and moderator login can be inspected after configuration. Full end-to-end donor matching is not available in this MVP build.

## Localization

Russian is the complete default interface. The KG interface strings are in `src/messages/ky.json`; review every string in `docs/ky-review.md` with a native speaker before public use. Bot copy is Russian only (bot flows are pending).
