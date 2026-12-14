# Magizhini Home Bakes

> *"The place where real healthy snacks are made."*

A handcrafted, responsive product showcase and order-request website for **Magizhini Home Bakes** — built with Next.js (App Router), TypeScript, Tailwind CSS, Framer Motion, Supabase, and Resend on 100% free tiers.

---

## Key Features

- **Brand-Derived Design System**: Pixel-sampled directly from `/public/brand/logo.png` (rich cocoa brown `#3A2110`, espresso `#241308`, warm cream `#F8F0D9`, wheat gold `#C98D3C` / `#E3AA52`, dusty rose `#D07D67`, and leaf green `#374F2C`).
- **Global Brand Config**: All brand constants (name, tagline, `+91` phone/WhatsApp links, Instagram handle, FSSAI licence `22426505000495`, `OWNER_EMAIL`) live in `src/config/brand.ts`.
- **Creative Storefront**:
  - Floating glass pill navbar with sliding active indicator, rotating logo badge, animated mobile menu, slide-in basket drawer, and floating WhatsApp button.
  - Interactive landing page with parallax hero, purity marquee, 3D-tilt promise cards, featured bakes carousel, story section, count-up achievements, ordering timeline, swipeable reviews carousel, and Instagram showcase.
  - Amazon-inspired `/products` catalog with category, price slider, dietary tag filters, instant search, sorting, grid/list toggle, and dedicated `/products/[slug]` pages with photo lightbox and nutrition/ingredient tabs.
- **No-Payment Order Request Flow**:
  - Persistent `localStorage` basket, React Hook Form + Zod checkout validation (Indian 10-digit mobile & 6-digit PIN), honeypot & rate limiting.
  - Saves orders with `MHB-YYYYMMDD-XXXX` code, emails full HTML order details + one-click Call/WhatsApp/Reply buttons to the owner, sends customer confirmation, and shows an animated confetti confirmation screen.
- **Owner Admin Panel (`/admin`)**:
  - Manage products (with drag-and-drop multi-image upload & reordering), inspect/update orders (`New → Contacted → Confirmed → Delivered → Cancelled`), approve/reject/add reviews, and edit achievement counters.

---

## 1. Local Development Setup

```bash
npm install
cp .env.example .env.local
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

> **Local Preview Mode**: Before you configure Supabase and Resend in `.env.local`, the app automatically runs with a seeded local JSON store (`data/local-db.json`, 12 sample products, 5 categories, 6 reviews) and local email preview log (`data/last-emails.json`). For local preview admin access at `/admin`, use `owner@magizhinibakes.com` / `magizhini-admin-demo` (or override via `DEMO_ADMIN_EMAIL` / `DEMO_ADMIN_PASSWORD`).

---

## 2. Creating the Supabase Project & Running Migrations (Free Tier)

1. Go to [supabase.com](https://supabase.com) and create a new free-tier project.
2. In your Supabase Dashboard, open **SQL Editor** and run the two migration files in order:
   1. `supabase/migrations/001_initial_schema.sql` (creates tables, indexes, Row Level Security policies, and the public `product-images` Storage bucket)
   2. `supabase/migrations/002_seed_data.sql` (seeds 5 categories, 12 sample products, 6 approved reviews, and `site_stats`)
3. Create the **Owner Admin user**:
   - Go to **Authentication → Users → Add User** in Supabase Dashboard.
   - Enter your owner email & password and confirm the user.
   - Put that exact email in `ADMIN_EMAIL` in `.env.local`.
4. Copy your project credentials from **Project Settings → API** into `.env.local`:
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - `SUPABASE_SERVICE_ROLE_KEY`

---

## 3. Configuring Resend Emails (Free Tier)

1. Sign up at [resend.com](https://resend.com) and create an API key.
2. Set `RESEND_API_KEY` and `OWNER_EMAIL` in `.env.local`.
3. For production custom-domain sending, verify your domain in Resend and set:
   ```env
   RESEND_FROM_EMAIL=Magizhini Home Bakes <orders@yourdomain.com>
   ```
   *(If you don't have a custom domain yet, see the documented EmailJS fallback inside `src/lib/email.ts`.)*

---

## 4. Environment Variables Reference

| Variable | Required | Purpose |
| --- | --- | --- |
| `OWNER_EMAIL` | Yes | Email address that receives order requests and contact inquiries |
| `NEXT_PUBLIC_SUPABASE_URL` | Prod | Supabase project URL |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Prod | Public Supabase anon key |
| `SUPABASE_SERVICE_ROLE_KEY` | Prod | Server-only service role key for verified admin mutations |
| `ADMIN_EMAIL` | Prod | Restricts `/admin` login to this owner Supabase Auth email |
| `RESEND_API_KEY` | Prod | Server-only Resend API key |
| `RESEND_FROM_EMAIL` | Prod | Verified sender email address |
| `NEXT_PUBLIC_SITE_URL` | Prod | Canonical deployment URL for SEO metadata and `sitemap.xml` |

---

## 5. Deploying to Vercel (Free Tier)

1. Push this repository to GitHub/GitLab/Bitbucket.
2. Import the repository into [vercel.com](https://vercel.com).
3. Add all environment variables from `.env.example` in **Project Settings → Environment Variables**.
4. Click **Deploy**. Vercel automatically builds and serves the Next.js App Router application.

---

## 6. How the Owner Adds Real Products & Photos

1. Visit `/admin` and sign in with your owner credentials.
2. Open the **Products** tab and click **Add New Product** (or click **Edit** on any seeded sample item).
3. Drag and drop real kitchen photographs into the uploader—images are uploaded to Supabase Storage (`product-images` bucket), previewed, and can be reordered with the arrow buttons.
4. Fill in pack-size variants, dietary tags (`Eggless`, `Sugar-free`, `Vegan`, `Millet-based`, `Bestseller`, `New`), ingredients, allergens, and shelf life, then click **Save Product**.
5. Check **Orders** to move incoming requests from `New → Contacted → Confirmed → Delivered` and use one-click Call / WhatsApp buttons.
