# Sneaker Shop

Next.js storefront + seller admin, with Supabase (free tier) for database, login and image storage. Orders are saved to the database and sent to the seller on WhatsApp.

## Quick demo (no setup)

`npm install && npm run dev`, then open http://localhost:3000. Without a `.env.local` the site runs in demo mode with 9 sample products. Admin login at `/admin`: `admin@zistore.com` / `ZiStore#Admin2026`. Demo data is stored in your browser only and nothing is sent.

## Setup (real database)

1. **Supabase**: create a free project at supabase.com.
   - SQL Editor: paste and run `supabase/schema.sql`.
   - Authentication > Users > Add user: create the seller's email and password.
   - Authentication > Sign In / Providers: turn off "Allow new users to sign up" so only the seller can log in.
2. **Env**: `cp .env.example .env.local` and fill in the Supabase keys (Project Settings > API) and the seller WhatsApp number.
3. Seed: set `ADMIN_EMAIL` and `ADMIN_PASSWORD` (your own, min 8 characters) in `.env.local`, then run `npm run seed`. It creates the admin login and 9 dummy products (pictures from `public/dummy`). Change the password later in Admin > Settings.
4. Run: `npm install` then `npm run dev`, and open http://localhost:3000.

## Use

- `/` shop, `/cart` cart and order form.
- `/admin` seller login: add or remove products (sneakers, t-shirts, socks, others), mark sold out, view and delete orders.

## Deploy

Vercel's free tier works: import the repo and add the same environment variables from `.env.example` in Project Settings > Environment Variables. Never commit `.env.local`. `SUPABASE_SERVICE_ROLE_KEY` is a secret.
