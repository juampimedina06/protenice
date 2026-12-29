# PROTENICE Web Page

Mobile-first storefront, playable ice-and-cherries minigame, flavor voting, and full-screen order builder (`"Mi pedido"`) that saves each order in Supabase, with an optional WhatsApp message afterwards, for **PROTENICE** (`protenice.com.ar`, Córdoba Capital, Argentina).

## Stack

- **Framework**: Next.js (App Router) + React + TypeScript
- **Backend**: Supabase, reached only from the Next.js server (two API routes and the page)
- **Styling**: Plain CSS faithful to `diseno/Main.dc.html` (Option A ice-blue & amber palette)
- **Persistence**: orders and votes in Supabase; cart, delivery mode, checkout form and vote choice in `localStorage`
- **Testing**: Node built-in test runner (`node:test`) with `tsx`

## Local Setup

Requires Node 22 or newer.

1. Install dependencies with `npm install`.
2. Copy `.env.example` to `.env` and set the three variables. `SUPABASE_SECRET_KEY` is server only: never
   give it a `NEXT_PUBLIC_` name. The build does not need it.
3. Run `npm run dev` and open `http://localhost:3000`.

`.env` points at whatever project it names: an order or vote sent from a local run is a real row there.

## Where the data lives

| Data | Source |
|---|---|
| Prices, names, availability, combos, vote candidates, store open or closed | Supabase (read by the server, refreshed about every 30 s) |
| Images, copy, contact details, nutrition text | [`src/config/catalogo.ts`](./src/config/catalogo.ts) |
| Fallback when Supabase cannot be read (display only, never charged) | `src/config/catalogo.ts` |

The database owns every stored total. A product missing from the database is not sold; a product that
only exists in the database is not shown until it has local images.

## Orders and votes

- `POST /api/orders` validates the request (same origin, JSON, 8 KB) and calls `create_web_order`. The page
  says an order is confirmed only after that succeeds. A retry of the same contents reuses its idempotency
  key, so it cannot create a second order.
- If the total the customer saw no longer matches the catalog, nothing is saved and they confirm again.
- `POST /api/votes` calls `cast_vote`. The voter is a random id in a signed, httpOnly cookie.

### Client IP and rate limits

The database limits web orders per `ip_hash`: an HMAC-SHA256 of the client address with a key derived from
the secret. The raw address is never stored or logged.

- On Vercel (`VERCEL=1`) the address comes from `x-vercel-forwarded-for` (`x-real-ip` as a spare). Vercel
  overwrites these headers, so a client cannot forge them
  ([docs](https://vercel.com/docs/headers/request-headers)). IPv6 is grouped by /64.
- Keep "Automatically expose System Environment Variables" enabled in the Vercel project. Without
  `VERCEL=1`, and in local development or any other host, every client shares one `local` bucket
  (5 orders per 10 minutes for everybody). Another host needs its own trusted header added in
  `src/server/security.ts`.
- Votes are not limited by the database. The server allows 10 new voter cookies per address per hour, counted
  in memory per server instance. Someone who clears cookies and changes address or waits can still vote again:
  treat the tally as indicative.

## Supplements (`/suplementos`)

- **Source**: the supplier's public read-only catalog endpoint, read by the server
  ([`src/server/suplementos.ts`](./src/server/suplementos.ts)). Supabase is not involved.
- **Freshness**: cached for 15 minutes. After that the next visit may still see the old answer while it is
  refreshed, and if the supplier is failing the old answer keeps being served.
- **Price**: the supplier's bank transfer price plus 25%, rounded to whole pesos. The transfer discount is read
  from the store's listing page; if that fails, `FALLBACK_TRANSFER_DISCOUNT_PERCENT` is used and logged. Change `MARKUP_PERCENT` in
  [`src/config/suplementos.ts`](./src/config/suplementos.ts). Cost, markup and supplier links are never
  sent to the browser (product photos are loaded from the supplier's image CDN).
- **Search and filters**: `q`, `categoria`, `marca`, `orden` and `stock=1` in the URL, with options listed
  in the config file. They are resolved on a cached copy of the whole catalog (50 products per request, four
  requests at a time, two retries per page). A partial copy is never used or cached. Without any of them, one
  supplier page is shown and the copy is warmed in the background, so only a cold cache waits (about 10 s).
- **Ordering**: by WhatsApp, with product, option and price prefilled. Deliveries are on Fridays or Saturdays. No order is saved.
- **Hidden products**: titles containing a term in `HIDDEN_TERMS` (SARM-type compounds and the supplier's own merchandise) are not shown. Edit
  the list in the same file. Without search or filters, the result count may include hidden products when there are several pages.

## Verification

```bash
npm test
npm run typecheck
npm run build
```
