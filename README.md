# ALARCO CLUB

Closed-loop perks marketplace: members unlock exclusive product deals, store
coupons and gift vouchers by getting a water filter pass (Starter / VIP /
custom bundles). No payments or fulfilment happen on the platform: activating
an offer reveals a code and redirects to the partner's e-shop.

**Status: Step 2 — interactive frontend MVP with mock data.** Nothing talks to
a backend yet; all state lives in the browser (`localStorage`).

## Run it

```bash
npm install
npm run dev      # http://localhost:3000
```

## Try every role

Use the floating **Ρόλος / Role** button (bottom right) to switch between
Guest, Starter member, VIP member, Supplier and Admin. "Reset demo data" in the
same panel restores the seed data.

Suggested walkthrough:

1. **Guest**: browse `/offers`, open an offer (code and member price are
   locked), go through `/join` and submit a request.
2. **Admin**: `/admin/applications` → press "Τοποθετήθηκε" on your request;
   approve pending suppliers and offers; edit passes in the Bundle Builder.
3. **Starter / VIP**: activate an offer (code is copied, redirect tab opens),
   check the Wallet, savings counter, favourites and upgrade flow.
4. **Supplier**: create an offer, import voucher codes (paste or CSV), mark
   codes as redeemed, view analytics.

## Stack

- Next.js 16 (App Router, `src/proxy.ts` instead of middleware), TypeScript
- Tailwind CSS v4, hand-written shadcn-style components in `src/components/ui`
- `next-intl`: Greek is the default locale at `/`, English at `/en`.
  UI strings live in `messages/el.json` and `messages/en.json`.
  Translatable content uses `{ el, en }` objects with Greek as the fallback.

## Layout

| Path | What |
| --- | --- |
| `src/app/[locale]/**` | Routes (thin server components) |
| `src/components/screens/*` | The screens for each area |
| `src/lib/types.ts` | Types mirroring the approved database schema |
| `src/lib/mock-data.ts` | Seed data (all suppliers and people are fictional) |
| `src/lib/store.tsx` | Client store; each action maps to a Supabase query/RPC in Step 3 |

## Next: Step 3

Supabase Auth (SMS + email OTP), database with RLS, `claim_offer()` /
`mark_installed()` RPCs, Storage uploads, the real `/go/:claimId` redirect
handler, and the PWA manifest + service worker.

## Step 3: Supabase and PWA

The app runs in two modes, decided by two environment variables:

| Mode | When | What happens |
| --- | --- | --- |
| Demo | `NEXT_PUBLIC_SUPABASE_URL` / `NEXT_PUBLIC_SUPABASE_ANON_KEY` are empty | Mock data in the browser, role switcher |
| Live | both are set (see `.env.example`) | Real accounts (SMS or email code), data in Supabase, no role switcher |

Database:

- `supabase/migrations/0001_schema.sql`: 18 tables, row level security, views and RPCs
  (`claim_offer`, `claim_redirect`, `submit_application`, `set_application_status`,
  `import_codes`, `mark_redeemed`, `register_supplier`, moderation functions).
- `supabase/seed.sql`: the demo catalog (fictional partners). Regenerate with
  `node --experimental-strip-types scripts/gen-seed.mjs`.
- Make someone an admin: `update public.profiles set role = 'admin' where email = '...';`
- Codes never reach a member's browser except through `claim_offer()`; visitors read
  offers only through the `offers_catalog` view, which hides locked member prices.

Sign in: Supabase Auth one-time codes. Email works out of the box (add `{{ .Token }}` to the
"Magic Link" email template to show the 6-digit code). SMS needs a provider such as Twilio
under Authentication > Providers > Phone. Set the Site URL to the deployed address.

PWA: `src/app/manifest.ts`, icons in `public/icons`, service worker `public/sw.js`
(registered in production only) and an offline page.

Not wired to Supabase yet: categories are still a fixed list in the code (matched to the
database by slug), offer photos (Storage), and the cartridge reminder notification UI.
