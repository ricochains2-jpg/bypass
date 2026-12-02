# Discord bot ↔ website API
All requests: `Authorization: Bearer <inbound secret>` (set in /admin/discord). JSON bodies. Rate limit 120/min/IP.

## Bot → website
`POST /api/bot/verify` `{ "invoiceRef": "BYP-XXXX-XXXX-XXXX", "username": "<website username>", "discordId": "1234567890" }`
→ 200 `{status:"verified", product, amountCents, currency, delivery}`. Errors: 404 not_found · 403 not_owner / claimed_by_other · 402 unpaid / refunded · 401 unauthorized · 503 not_configured.

`POST /api/bot/deliver` same body → 200 `{status:"delivered", key, product, alreadyDelivered}` (safe to retry: idempotent, same key returned) or 202 `{status:"awaiting_approval"}` when manual approval is on.
The first Discord ID to claim an invoice owns it; others get 403. The username must match the invoice's owner.

`POST /api/bot/report` `{ "invoiceRef", "ok": true|false, "detail": "..." }` — report whether the DM was sent.

## Website → bot (bot must implement; Bearer = outbound secret)
`GET {botUrl}/health` → 2xx when online.
`POST {botUrl}/events` `{ "event": "order.paid" | "ticket.created" | "delivery.needs_approval", "data": {...} }` → 2xx. Failures are logged and never block the website.

## Flow
Customer pays → Stripe webhook marks order PAID and creates the invoice ID (shown in /dashboard/orders) → customer opens a ticket and gives the bot invoice ID + website username → bot calls /deliver → bot DMs the key → bot calls /report.
