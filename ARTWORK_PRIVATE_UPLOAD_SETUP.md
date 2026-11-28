# ART TO INK — private artwork storage

## Current production storage
The production Worker uses the Cloudflare KV namespace bound as `ARTWORK_FILES` (namespace ID `de03271ad6ff4435959f9e7d2581984a`). This namespace is private: it is not exposed through a public hostname or static asset route. The API accesses it server-side through the Worker binding.

A live Cloudflare API inspection confirmed 80 objects across 8 product collections: four PNG sizes (1,200 / 2,000 / 3,200 / 4,000 px) and one ZIP per colour / black-and-white format. Checkout checks that each selected private object exists before creating a Stripe session. The webhook creates order-bound, expiring download tokens, and `/api/download/[token]` streams the private object only when the associated order is fulfilled and the token is valid.

## Uploading or replacing artwork
Use the existing script `scripts/upload-private-artwork-kv.mjs` and its documented source-pack layout. Run it from a trusted local terminal with Wrangler authenticated to the correct Cloudflare account. Do not paste Cloudflare API tokens or artwork source files into ChatGPT or commit private source files into `public/`.

Before an upload, inspect the script's required source file list and output keys. It writes to the KV namespace configured in the script / Worker. Verify uploaded keys and metadata in Cloudflare before publishing related D1 variants.

## Public assets
Only low-resolution promotional/gallery previews should be kept in `public/assets`. Full-resolution transparent PNGs and ZIP archives must live in the private KV namespace (or a future private R2 bucket) and must never be referenced as direct public URLs. The two public transparent Seahorse original PNGs were removed after their matching private Assimilation product files were confirmed in KV.

## R2
R2 is not currently enabled for this Cloudflare account. The existing application is implemented against KV, and the current private assets are already in KV. Migrating to R2 requires enabling R2, creating a private bucket, changing the Worker binding and storage adapter, migrating every object, and verifying all catalogue object keys before switching checkout. Do not configure an empty R2 bucket and assume it contains the files.
