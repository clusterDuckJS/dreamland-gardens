# Dreamland Gardens — Live Nursery Catalogue & QR Price Finder

A minimalist botanical nursery catalogue designed for customers walking through the greenhouse floor. Because only **one master display pot/stake per plant type and variant** carries a QR code, shoppers can scan the stake (or enter its short alphanumeric code such as `MON06`, `SNK04`, or `ALV05`) to check live pricing, pot sizes, bench stock, and care guides directly from their phone.

## Features
- **Instant Code Lookup & QR Deep-Links**: Case-insensitive alphanumeric search (tolerates spaces/hyphens) and direct URLs (`?code=MON10` / `#/plant/MON10`) so phone camera scans jump straight to the exact variant and live price.
- **In-App QR Scanner**: Camera scanning via `getUserMedia` + `jsQR`, photo upload fallback, manual entry, and sample demo tag chips.
- **Single-Tag-Per-Variant Model**: Every plant species maps to unique pot-size/finish variants stored in Supabase Postgres (`zones`, `plants`, `plant_variants`).
- **Printable Master QR Display Stakes (`#/tags`)**: Generates crisp vector SVG QR codes formatted for `@media print`. Prices stay off printed stakes by default so staff can update prices digitally without reprinting tags.
- **Nursery Shortlist Drawer**: Shoppers save scanned plants, adjust quantities, track a running total, and copy a coded summary for the billing counter.
- **Authenticated Admin Console (`#/admin`)**: Protected by Supabase Auth + `public.admins` allow-list and strict RLS policies. Add/edit/hide/delete plants and variants, upload photos to Supabase Storage (`plant-images`), and sync prices live across every customer's device.

## Local Development

```bash
npm install
cp .env.example .env.local # fill in VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY
npm run dev
```

Build for production:

```bash
npm run build
```

## Database Setup (Supabase)
1. Apply [`supabase/migrations/001_init.sql`](supabase/migrations/001_init.sql) to create tables, RLS policies, and the `plant-images` storage bucket.
2. Optionally run [`supabase/seed.sql`](supabase/seed.sql) to populate the 4 zones, 13 plants, and 29 sample tags.
3. Add an email user in **Supabase Auth → Users**, then authorize them in `public.admins`:
   ```sql
   INSERT INTO public.admins (user_id, email)
   SELECT id, email FROM auth.users WHERE email = 'you@yourdomain.com'
   ON CONFLICT (user_id) DO NOTHING;
   ```

## Deployment (GitHub Pages)
Push to `main` triggers [`.github/workflows/deploy.yml`](.github/workflows/deploy.yml), building `dist/` with repository variables `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` and deploying via GitHub Pages.
