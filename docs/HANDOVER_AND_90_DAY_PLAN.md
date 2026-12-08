# Pearl Reserves — Next.js Launch Hand-Over, Setup Guide & 90-Day SEO Plan

## Part 1 — Architecture Overview
- **Framework:** Next.js 15 App Router + TypeScript + Tailwind CSS (`Cormorant Garamond` + `Plus Jakarta Sans`).
- **Rendering:** Every storefront page (`/`, `/collections/[slug]/`, `/jewelry/[slug]/`, `/products/[slug]/`, `/guides/`, `/guides/[slug]/`, `/about/`, `/faq/`, `/contact/`) is **Server-Rendered (SSR) on demand**, delivering complete crawlable HTML, JSON-LD, meta tags, and product grids in the initial HTTP response without waiting for client JavaScript.
- **Storage Layer (`src/lib/store.ts`):** Uses `data/store/*.json` locally out of the box and automatically switches to **Supabase** (`pr_products`, `pr_settings`, `pr_connections` tables via PostgREST) when `SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY` environment variables are configured.

---

## Part 2 — Step-by-Step Human Setup Checklist (In Order)

### Step 1: Hosting, Domain & Supabase (Vercel + Supabase)
1. **Create a Supabase Project (for persistent `/admin` edits on Vercel):**
   - Run the SQL setup in Supabase SQL Editor to create three tables:
     ```sql
     CREATE TABLE IF NOT EXISTS pr_products (
       product_id TEXT PRIMARY KEY,
       sku TEXT, url_slug TEXT UNIQUE NOT NULL,
       pearl_category TEXT NOT NULL, jewelry_category TEXT NOT NULL,
       title TEXT NOT NULL, seo_title TEXT NOT NULL, seo_description TEXT NOT NULL,
       description TEXT NOT NULL, price_usd NUMERIC NOT NULL,
       max_price_usd NUMERIC, original_price_usd NUMERIC,
       currency TEXT DEFAULT 'USD', in_stock BOOLEAN DEFAULT TRUE,
       pearl_type_raw TEXT, pearl_size TEXT, pearl_color TEXT,
       pearl_shape TEXT, pearl_quality TEXT, pearl_luster TEXT,
       metal_type TEXT, origin TEXT, length TEXT, dimensions TEXT,
       tags JSONB DEFAULT '[]'::jsonb, variants JSONB DEFAULT '[]'::jsonb,
       images JSONB DEFAULT '[]'::jsonb, updated_at TIMESTAMPTZ DEFAULT NOW()
     );
     CREATE TABLE IF NOT EXISTS pr_settings (id INT PRIMARY KEY, payload JSONB NOT NULL);
     CREATE TABLE IF NOT EXISTS pr_connections (id INT PRIMARY KEY, payload JSONB NOT NULL);
     -- Order requests and reviews: without these two tables, orders placed on Vercel are lost
     CREATE TABLE IF NOT EXISTS pr_orders (
       ref TEXT PRIMARY KEY, created_at TIMESTAMPTZ NOT NULL, status TEXT NOT NULL,
       customer JSONB NOT NULL, payment_preference TEXT, payment_label TEXT,
       notes TEXT DEFAULT '', gift BOOLEAN DEFAULT FALSE, items JSONB NOT NULL,
       subtotal NUMERIC NOT NULL, currency TEXT DEFAULT 'USD', email_status TEXT
     );
     CREATE TABLE IF NOT EXISTS pr_reviews (
       id TEXT PRIMARY KEY, product_id TEXT NOT NULL, author_name TEXT NOT NULL,
       author_location TEXT DEFAULT '', rating INT NOT NULL CHECK (rating BETWEEN 1 AND 5),
       title TEXT DEFAULT '', body TEXT NOT NULL, status TEXT NOT NULL,
       source TEXT, created_at TIMESTAMPTZ NOT NULL
     );
     ALTER TABLE pr_orders ENABLE ROW LEVEL SECURITY;   -- only the server's service-role key may read them
     ALTER TABLE pr_reviews ENABLE ROW LEVEL SECURITY;
     ```
   - Seed initial data by uploading `data/store/products.json`, `settings.json`, and `connections.json` (or saving once from `/admin` when connected).
2. **Deploy to Vercel & Add Environment Variables:**
   - Set `SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY` in Vercel Project Settings → Environment Variables.
   - Connect `pearlreserves.com` in Vercel → Domains and enforce `https://pearlreserves.com` as primary.
3. **Change Default Admin Password Immediately:**
   - Initial seeded local password: `PearlAdmin2026!`
   - Sign into `https://pearlreserves.com/admin`, open **Site Settings & Indexing**, and set a strong new password (10+ characters).

### Step 2: Confirm Business Identity & Prices (`/admin` → Site Settings & Indexing)
Replace all `[CONFIRM ...]` placeholders before opening for public orders:
1. **Store Name & Canonical Domain:** `Pearl Reserves` / `https://pearlreserves.com`
2. **Business Address, Phone, Email & Hours:** Feeds `Organization` / `LocalBusiness` JSON-LD, Footer, `/contact/`, and `/llms.txt`.
3. **Social Profile Links (`sameAs`):** JSON array of official profiles, e.g. `["https://www.instagram.com/pearlreserves"]`.
4. **Confirm Prices (`Prices Confirmed` checkbox):**
   - Review or adjust prices in `/admin` → **Products & Prices** (individual or bulk `%` updates).
   - Check **Prices Confirmed** and click **Save Settings & Republish** to remove the pending-confirmation notice across all 450 product pages and `/llms.txt`.

### Step 3: Google Analytics 4, Search Console, Bing & IndexNow
1. **GA4:** Paste Measurement ID (`G-XXXXXXXXXX`) in `/admin` → **Site Settings & Indexing** → `GA4 Measurement ID`.
2. **Google Search Console:** Add `https://pearlreserves.com`, copy the HTML verification token, paste into `Google Search Console Verification`, click **Save Settings & Republish**, verify in GSC, and submit `https://pearlreserves.com/sitemap.xml`.
3. **Bing Webmaster Tools:** Paste `<meta name="msvalidate.01">` token into `Bing Webmaster Verification` and save.
4. **IndexNow:** Click **Submit All URLs to IndexNow** inside `/admin` → **Site Settings & Indexing** (verification key file is hosted at `/<indexnow_key>.txt` in `public/`).

### Step 4: Google Service Account for Live `/admin` Dashboard (`/admin` → Google Connections)
1. Enable **Google Search Console API** and **Google Analytics Data API** in Google Cloud Console.
2. Create a Service Account, download its JSON key, and grant its `client_email` access as:
   - User in Google Search Console (`Settings → Users and permissions`)
   - Viewer in GA4 (`Admin → Property Access Management`)
3. Paste the Service Account JSON, Search Console property (`sc-domain:pearlreserves.com` or `https://pearlreserves.com/`), and GA4 numeric Property ID in `/admin` → **Google Connections** (stored server-side only).

### Step 5: Google Business Profile & Checkout Gateway
- Claim **Google Business Profile** only if you maintain a real physical office/showroom (exact NAP match with Site Settings).
- Connect Stripe / PayPal server-side before taking live payments on `/checkout/`.

---

## Part 3 — Honest SEO Expectations & First 90 Days
- **What this codebase guarantees:** Crawlable server-rendered HTML across `482` indexable pages, zero duplicate titles/descriptions, strictly 1 `<h1>` per page, full JSON-LD, `sitemap.xml` with image entries, explicit AI-bot access in `robots.txt`, `/llms.txt`, `/rss.xml`, and `noindex` utility/admin routes.
- **What lives outside code:** Backlinks from reputable jewelry/bridal/editorial sites, verified customer reviews, brand search demand, and domain aging over 3–6+ months. Do not expect a brand-new domain to outrank Mikimoto or Pearl Paradise on broad head terms overnight.
- **Days 1–30:** Verify GSC/Bing/GA4, confirm prices & NAP, submit sitemap & IndexNow, inspect top pages in GSC URL Inspection.
- **Days 31–60:** Target lower-difficulty guide & long-tail terms (`Edison vs South Sea`, `Tahitian vs black freshwater`, `CITES pearl rules`, `loose Tahitian pearls`, `mabe rings`) and pursue real editorial citations with original macro photography.
- **Days 61–90:** Review GSC queries & CTR in `/admin` Dashboard; refine `<title>` / `<meta description>` on high-impression low-CTR pages; collect verified buyer reviews before ever enabling review markup.
