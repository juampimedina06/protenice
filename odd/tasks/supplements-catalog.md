# Feature: Supplier supplements catalog (`supplements-catalog`)

- **Repository Locator**: `odd/tasks/supplements-catalog.md`
- **Engram Topic**: `odd/supplements-catalog/tasks`
- **Branch**: `feat/supplements-catalog` (own worktree; another session is active in the main checkout)
- **Delivery Strategy**: `ask-on-risk`; forecast about 400 authored lines
- **TDD Mode**: `off` (source: previous feature documents); runner `npm test`

## Objective

Show SupleFit's products at `/suplementos`, always current, at the supplier's transfer price plus 25% (20% until the owner changed it on 2026-12-29).

## Why and constraints

- The owner states there is an agreement with the supplier and asked for live data from its website.
- Source: the store's public read-only catalog endpoint, advertised in its `/agents.md`
  (`POST https://ucp.tiendanube.com/stores/3684940/mcp`, tool `search_catalog`). Lighter and steadier than HTML.
- Pages are fetched on demand and cached: a full crawl takes about 50 s for 1,127 products.
- Supplier cost, markup and supplier links never reach the browser.
- Base price is the supplier's bank transfer price (owner's decision on 2026-12-29: that is what they pay).
  The endpoint only has listed prices, so the discount is read live from the store's listing page.
- Orders go through WhatsApp. Supabase orders only know ice cream; that needs a separate migration.
- Products naming SARM compounds are hidden (owner can change the list).

## Checklist

- [x] **T1** Supplier client, mapping, markup and tests. Route: delegated writer (2+ non-trivial files).
- [x] **T2** `/suplementos` page, navigation link, sitemap, README. Route: same writer.
- [x] **T3** Tests, typecheck, build and a check against the live supplier.
- [x] **T4** Use the transfer price as the base. Route: inline (small, understood edits).
- [x] **T5** "Encargar" button and Friday or Saturday delivery notice (owner's request). Route: inline.
- [x] **T6** Markup raised to 25% (owner's decision). Route: inline.
- [x] **T7** Home page section that leads to `/suplementos` (owner's request). Route: inline.
- [x] **T8** Minimalist redesign and a filters panel (category, brand, order, stock) over the whole catalog.
  Route: delegated writer. Filters read a cached snapshot of all products, warmed in the background.

## Acceptance

- Each final price equals supplier transfer price x 1.25, rounded to whole pesos.
- Search, pagination, out-of-stock, empty and supplier-down states work.
- No supplier cost or supplier link in the HTML.

## Verification evidence

- `npm test`: 43 pass, 0 fail. `npm run typecheck` and `npm run build`: pass.
- Live check on the production build: 138 of 138 variant prices for "creatina" equal supplier price x 1.20.
- Search, page 2, past the end, no results and a hidden product answered 200; no supplier name, link or cost
  text in the generated HTML. First load about 1.5 s, cached about 0.02 s.
- Viewed in headless Chrome at 390, 800 and 1360 px. Keyboard use was not tested by hand. The supplier-down
  state is covered by failure tests of the reader, not seen on screen.
- Size: about 800 lines, above the 400 forecast: one coherent page with its styles, tests and docs.

## Known limits

- Supplier photos show its brand, and their URLs contain its store id.
- Prices can be older than 15 minutes on the first visit after a quiet period or while the supplier fails.

## Next step

Owner decides on photos, base price and delivery (merge, push).

## T4 evidence

- The discount was 23% on all 620 variants sampled across 11 store pages (10 more blocks could not be parsed).
- 44 tests, typecheck and build pass. Live: 138 of 138 "creatina" prices equal listed x 0.77 x 1.20.
- Native review of commit 1b605b5 (medium risk): declined by the owner.

## T8 evidence

- 58 tests, typecheck and build pass. Snapshot: 567 KB for 1,130 products, 9 to 14 s to load at concurrency 3 to 4.
- Live: every filter answered in about 0.02 s once the snapshot was cached.
- Browser: panel opens, closes with Escape and backdrop, returns focus, submits; no overflow at 390 px, no errors.
- Native review of T4 to T7 was not due (under budget).
