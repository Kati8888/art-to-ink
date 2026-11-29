# ART TO INK — private artwork delivery

## Current implementation target

Paid artwork files are delivered from the private Cloudflare R2 bucket `art-to-ink-private-artwork` through the Worker binding `ARTWORK_BUCKET`. The bucket must have public access and the r2.dev domain disabled. Customers receive 24-hour, order-bound application download links; the application streams the object after validating the token, order state, expiry and refund status.

## R2 activation prerequisite

The connected Cloudflare account currently reports that R2 must first be enabled in the Cloudflare Dashboard. Enable R2, create the private bucket `art-to-ink-private-artwork`, then deploy the Worker configuration containing the `ARTWORK_BUCKET` binding. Do not deploy the R2-only storage adapter before the bucket is provisioned.

## Exact object names

The canonical SKU map is `src/config/artworkMapping.ts`. It maps all 80 SKUs to flat object keys of the form:

- `{designId}_{color|bw}_{mini|small|detailed|premium}.png`
- `{designId}_{color|bw}_collection.zip`

See `R2_ARTWORK_OBJECT_CHECKLIST.md` for the complete exact upload list. The D1 catalogue migration `migrations/0003_canonical_r2_artwork_catalogue.sql` publishes the same object keys and EUR prices.

## Upload process

The upload script `scripts/build-and-upload-commerce-assets.mjs` expects 16 private source PNGs arranged as:

```
<source-pack>/<designId>/<color|bw>/original.png
```

Run from a trusted local terminal after enabling R2 and authenticating Wrangler:

```bash
pnpm commerce:upload-assets "/path/to/artwork-pack"
```

It generates four PNG exports (1,200 / 2,000 / 3,200 / 4,000 px longest edge) and one ZIP collection for each design/variant pair, then uploads 80 private objects to R2. It does not publish any object URL. Verify the bucket object list against the checklist before enabling checkout.

## Security

- Never commit original deliverable PNGs or ZIPs to GitHub.
- Never put paid originals in `public/`.
- Never enable public bucket access, `r2.dev`, or a public custom domain.
- Do not put Cloudflare, Stripe, or Resend secrets in source control.
- Checkout refuses payment unless the exact SKU object exists in the private R2 binding.
