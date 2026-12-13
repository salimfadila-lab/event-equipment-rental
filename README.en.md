# Event Equipment Rental — MVP

> 🇮🇱 [קרא בעברית](README.md)

Mobile-first Hebrew (RTL) web app for renting event equipment, with an admin panel for the owner.
Built with **Next.js 16 + Neon** (Postgres, Neon Auth, Data API, Object Storage). UI style comes from the Stitch project
"השכרת ציוד לאירועים" (design reference in `design/stitch/`).

## Preview mode

Without `.env.local`, `npm run dev` runs in **preview mode**: the catalog, product pages and cart use sample data (`lib/demo.ts`) so the design can be reviewed. Sign-in, ordering, payment and the admin panel show a notice until the database is connected.

## Setup

1. Install the Neon CLI (`npm i -g neon`) and run `neon deploy`. It provisions Postgres, Neon Auth, the Data API and the `product-images` bucket declared in `neon.ts` and writes their variables to `.env.local`.
2. Add `NEON_AUTH_COOKIE_SECRET` (32+ random characters) and `PAYMENT_MOCK_SECRET` to `.env.local` (see `.env.example`).
3. `npm run db:migrate` applies the schema (`neon/compat.sql`, `supabase/migrations/`, `neon/migrations/`) and the seed catalog. It reloads the Data API schema cache when done.
4. `npm install` and then `npm run dev`. The app runs at http://localhost:3000.
5. Register through the app, then make yourself the admin in the Neon SQL editor:
   ```sql
   update profiles set role = 'admin' where email = 'you@example.com';
   ```
6. In the admin panel (`/admin`), set the real prices, stock, grass roll size, images and cancellation policy. Seed values are placeholders.

## Tests

```
npm test          # unit tests (pricing/dates) + DB tests (DB tests skip without .env.local)
npm run lint      # TypeScript type-check
npm run build
```

The DB integration tests in `tests/db/` create their own test category, product and users (real Neon Auth sign-ups) on your Neon branch and delete them afterwards.

## Business rules (implemented in `supabase/migrations/*_functions.sql`)

| Rule | Implementation |
|---|---|
| Billing days = end − start + 1 | `lib/pricing.ts`, `create_order_with_hold` |
| Stock blocked 1 day before and 1 day after | `block_start/block_end` on orders and allocations |
| Available = stock − peak daily usage in the block range | `get_availability` |
| No overselling under concurrent orders | `create_order_with_hold` locks variant rows (`FOR UPDATE`) and re-checks |
| Double-submit protection | `idempotency_key` unique per order |
| Price snapshot | `order_items.unit_daily_price` |
| Payment holds stock for N minutes (setting) | `hold_expires_at`; `confirm_payment` re-checks if the hold expired |
| Order confirmed only after a verified payment | `confirm_payment` is callable only by the server (service role) |
| Stock can't drop below future allocations | `set_variant_stock` |
| Cancel releases stock | `admin_set_order_status` |

## Payments

`lib/payments/mock.ts` is a **development stand-in** with an HMAC-signed callback. To go live, implement
`PaymentProvider` (`lib/payments/provider.ts`) for the chosen Israeli provider (Tranzila / CardCom / Grow),
using its hosted payment page and server callback, and return it from `getPaymentProvider()`. No card data touches the app server.

## Email

Order confirmation emails are sent through Resend when `RESEND_API_KEY` and `EMAIL_FROM` are set; otherwise they are logged.

## Still open with the business owner (spec §15)

Real prices and stock, grass roll size, payment provider and terms, cancellation and refund policy wording,
invoices and receipts, and delivery time slots (currently coordinated by phone).
