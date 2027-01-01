# Emerald Belts

Next.js storefront for holeless track belts, styled in emerald marble with gold veins.

## Run locally

```bash
npm install
npm run dev
```

Create `.env.local` with:

```
NEXT_PUBLIC_SUPABASE_URL=...
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=...
```

## Products

Products load from the Supabase `products` table (set up with `supabase/products.sql`).
Without it, the shop shows four built-in starter products.

Photos: Unsplash (unsplash.com/license). Fonts: Outfit and Assistant (SIL Open Font License).
