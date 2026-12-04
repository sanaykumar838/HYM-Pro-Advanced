# HYM Pro Manual Subscription System

## Architecture

The bookmarklet is a browser client; it must not be trusted to approve payments or decide subscription expiry. Supabase Auth identifies users, Postgres stores payment requests and subscriptions, and Edge Functions perform privileged operations with the service-role key held only on the server.

## Included backend

- `supabase/migrations/202612050001_manual_subscriptions.sql`: plans, admin allowlist, payment submissions, subscriptions, indexes, and row-level security.
- `supabase/functions/submit-payment`: authenticated bKash/Nagad transaction submission; duplicate transaction IDs are rejected.
- `supabase/functions/review-payment`: admin-only approval/rejection; approval extends an existing active term rather than shortening it.
- `supabase/functions/my-access`: server-verified active subscription status.

## Required setup before live use

1. Create a Supabase project and keep its database and Auth settings private.
2. Apply the SQL migration in the Supabase SQL Editor.
3. Deploy all three Edge Functions.
4. Add the first admin by signing in that account once, then inserting its Auth user UUID into `public.hym_admins` from the SQL Editor. Never put a service-role key in HYM Pro, GitHub Pages, a bookmarklet, or browser storage.
5. Configure Supabase Auth email OTP/magic-link settings and allowed redirect URLs.
6. Set real plan prices and payment receiver instructions only after confirming the merchant/personal account details.
7. Test with a separate test account and a low-value test payment. Do not use real customer identity/payment data in development.

## Default plan rows

Monthly (30 days), 3 Months (90 days), and Yearly (365 days) are seeded with a placeholder price of 0 BDT. They are not ready to sell until an admin sets actual prices and activates the intended plans.

## Security notes

- The service-role key is server-only.
- Admin privileges are determined by `hym_admins`, never by a client-side flag.
- A submitted transaction remains pending until an authenticated admin approves it.
- Transaction IDs are unique per payment channel.
- The browser must fail closed if the access endpoint cannot verify the subscription.
- Do not store NID, birth-registration, bank-account, or government application data in subscription records.
- A successful build is not a live payment verification. Verify transaction receipts in the official bKash/Nagad account before approval.

## Current implementation status

This is the backend foundation only. The Supabase project, admin account, payment receiver details, and browser sign-in/subscription UI must be configured before the feature can be used by customers.
