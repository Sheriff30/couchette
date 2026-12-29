# Couchette

Night trains: a window you can pull the whole night through, a real timetable, and beds to choose room by room.

**Live:** https://couchette-tau.vercel.app

## What it does

- A train window where the sky, the hills and the lights of the towns follow the hour; pull the slider and it says where the train is
- A search that only offers places a train really goes to, and works without scripts
- Beds drawn compartment by compartment, lower, middle and upper; a blanket is pulled up over the ones you choose
- Breakfast, a wake-up knock, a ticket with a QR code, and cancelling up to the day before
- No account needed: a visitor becomes a guest, and keeps the trips if they sign up later

## How it is built

- Next.js 16 (App Router): pages are Server Components, changes are server actions, and forms work before the scripts arrive
- Supabase for accounts and data, reached only from the server. The key in `.env.production` is the project's public one, made to be seen: Row Level Security is what protects the data.
- Tailwind CSS 4, Radix UI, Zod
- English and Arabic, light and dark, each language with its own addresses
- Selling a bed happens in one database function under a lock for each train and night, and a bed is part of the primary key of `berths`: two people can never both get it
- Times are kept as minutes after midnight of the day the train leaves, so 01:10 the next morning needs no special case

## Run it

```bash
pnpm install
cp .env.example .env.local   # your Supabase project's URL and publishable key
pnpm dev
```

Run `supabase/migrations` on the project, add the `couchette` schema under **Settings → Data API → Exposed schemas**, and turn on **Authentication → Sign In / Up → Allow anonymous sign-ins**.

`pnpm check` runs the formatting, lint, type and test checks.
