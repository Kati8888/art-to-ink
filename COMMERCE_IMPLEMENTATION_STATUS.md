# ART TO INK — commerce implementation status

Working / deployment branch: `commerce-completion`. The production workflows run only for pushes to this branch.

## Verified Cloudflare resources
- Worker configuration binds D1 database `DB` to `ART_TO_INK_DB`.
- Worker configuration binds private KV namespace `ARTWORK_FILES` to namespace ID `de03271ad6ff4435959f9e7d2581984a`.
- Cloudflare API inspection confirmed 80 private KV objects: 8 artwork collections × 2 formats × 4 PNG sizes plus 16 ZIP collections. These are private KV objects, not public R2 objects.
- Private object keys are referenced by D1 product variants and streamed only through `/api/download/[token]`.
- The public source files `01-seahorses-colour-transparent-original.png` and `02-seahorses-black-white-transparent-original.png` were removed from `public/assets`; matching private Assimilation variants are present in the private KV namespace.
- No R2 bucket is configured or required by this branch's current implementation. R2 API access reported that R2 must first be enabled in the Cloudflare Dashboard. Do not add an R2 binding unless the storage adapter and upload process are migrated together.

## Implemented in this branch
- D1-backed guest cart checkout with server-side catalogue price lookup and private-object existence checks.
- Stripe Checkout Session creation with server-calculated prices.
- Stripe webhook signature verification and idempotent event records.
- Paid order updates, private download token issuance, refund revocation, and download expiry checks.
- Brevo transactional email delivery from the Stripe webhook.
- Thank-you page polls the verified order endpoint and displays private download links when fulfillment completes.
- Private downloads stream from KV through a token-protected API route; no public object URL is exposed.
- CI workflow runs TypeScript, ESLint, and production build on pushes to `commerce-completion`.
- Cloudflare deployment workflow deploys the Worker on pushes to `commerce-completion`.

## Remaining production verification
- Confirm the latest GitHub Actions CI and Cloudflare deployment runs succeed after the latest commit.
- Confirm Cloudflare Worker production secrets `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET`, `BREVO_API_KEY`, and `BREVO_FROM_EMAIL` are set. `NEXT_PUBLIC_SITE_URL` is configured in `wrangler.jsonc`.
- Confirm the Stripe endpoint is subscribed to `checkout.session.completed`, `checkout.session.async_payment_succeeded`, and `charge.refunded`; copy its signing secret into `STRIPE_WEBHOOK_SECRET`.
- Run a real end-to-end test using Stripe test mode before enabling live payments. Confirm paid D1 order, email delivery, thank-you download button, successful PNG download, expiry and refund revocation.
- The current private storage is Cloudflare KV. KV is already populated and bound. R2 is not enabled in the Cloudflare account, so no R2 bucket name or R2 credentials are required for this implementation.
