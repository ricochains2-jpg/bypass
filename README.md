# BYP Services

## Local setup
1. Run `npm install`.
2. Copy `.env.example` to `.env` and set `DATABASE_URL`, `DIRECT_URL`, and `SESSION_SECRET`.
3. Apply the checked-in database migrations with `npm run db:deploy`.
4. Run `npm run dev`.

For Neon, use its pooled connection URL for `DATABASE_URL` and its direct (non-pooled) URL for `DIRECT_URL`. Both URLs should target the same database.

## Vercel deployment
Set `DATABASE_URL`, `DIRECT_URL`, `SESSION_SECRET`, `APP_URL`, and `SETTINGS_ENCRYPTION_KEY` in the Vercel project environment. Apply migrations to the Neon database with `npm run db:deploy` before sending traffic to the deployment. The build runs `prisma generate` automatically.

`UPLOAD_DIR` requires persistent storage and Vercel's local filesystem is not persistent; use object storage for production uploads.

Stripe and Discord bot settings are configured from the admin UI. See `docs/API.md` for the bot API.
