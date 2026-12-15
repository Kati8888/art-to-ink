# ART TO INK — Cloudflare / Stripe / Resend commerce setup

The storefront is a Next.js app deployed to Cloudflare Workers through OpenNext. Paid source files are stored only in the private R2 bucket bound as `ARTWORK_BUCKET`. They must never be placed in `public/`, GitHub, or a public R2 custom domain.

## Required Cloudflare Worker variables and secrets

Set these in **Cloudflare Dashboard → Workers & Pages → art-to-ink → Settings → Variables and Secrets**:

| Name | Type | Purpose |
|---|---|---|
| `NEXT_PUBLIC_SITE_URL` | Variable | `https://art-to-ink.com` |
| `STRIPE_SECRET_KEY` | Secret | Stripe secret API key |
| `STRIPE_WEBHOOK_SECRET` | Secret | Signing secret for `/api/webhooks/stripe` |
| `RESEND_API_KEY` | Secret | Resend API key used after successful payment |
| `RESEND_FROM_EMAIL` | Variable | Verified sender, e.g. `ART TO INK <orders@art-to-ink.com>` |

Legacy Supabase and Brevo settings are only needed for any older account/admin routes that still use those integrations; the digital artwork order webhook now sends via Resend.

## Private R2 bucket

1. Enable R2 in the Cloudflare account billing/dashboard if it has not been activated yet.
2. Create a bucket named `art-to-ink-private-artwork`.
3. Keep public access / r2.dev access disabled. Do not attach a public custom domain.
4. The repository's `wrangler.jsonc` binds this private bucket as `ARTWORK_BUCKET`.
5. Run the approved catalogue migration `migrations/0003_canonical_r2_artwork_catalogue.sql` against D1 after the R2 bucket is ready.
6. Upload the 16 transparent source PNGs in the source-pack structure described below using `pnpm commerce:upload-assets "/path/to/artwork-pack"`.

Source pack structure (the filenames inside the pack are intentionally stable):
```
artwork-pack/
  brain-heart/color/original.png
  brain-heart/bw/original.png
  lion-heart/color/original.png
  lion-heart/bw/original.png
  aura-of-pete/color/original.png
  aura-of-pete/bw/original.png
  war-mask/color/original.png
  war-mask/bw/original.png
  assimilation-seahorses/color/original.png
  assimilation-seahorses/bw/original.png
  mrs-beer/color/original.png
  mrs-beer/bw/original.png
  goodbye-london/color/original.png
  goodbye-london/bw/original.png
  war-inside/color/original.png
  war-inside/bw/original.png
```

The uploader creates four PNG tiers and one ZIP collection for each design/variant pair (80 objects total) using the exact names in `src/config/artworkMapping.ts`. Keep the source pack and R2 credentials private.

## Stripe webhook

Create a Stripe webhook endpoint at:

`https://art-to-ink.com/api/webhooks/stripe`

Subscribe to:
- `checkout.session.completed`
- `checkout.session.async_payment_succeeded`
- `charge.refunded`

Copy the endpoint signing secret into `STRIPE_WEBHOOK_SECRET`. The checkout session metadata stores the comma-separated canonical `skus` plus `intendedUse`. The webhook validates those SKUs, checks each private R2 object, creates order-bound download tokens and sends the customer a Resend email. Download tokens expire after 24 hours and are served through the authenticated application route; raw R2 URLs are never exposed.

## Deploy and verify

After R2 has been enabled and the private bucket created:
1. Configure the Worker variables/secrets above.
2. Apply D1 migrations in order, including `0003_canonical_r2_artwork_catalogue.sql`.
3. Upload all 80 private objects and confirm the object list matches the SKU map.
4. Deploy the Worker.
5. In Stripe test mode, buy one colour and one B&W variant, including a collection ZIP; verify payment, webhook signature, Resend delivery, download response, 24-hour expiry and refund revocation.
6. Only then switch Stripe to live mode.

Do not mark an order as fulfilled until the Resend request succeeds. Webhook failures return a retryable 5xx response so Stripe can retry delivery.
