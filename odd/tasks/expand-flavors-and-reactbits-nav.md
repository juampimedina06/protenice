# Feature: Expand Flavors (Chocolate Dubai & Menta Granizada) + Modern React Bits Navigation (`expand-flavors-and-reactbits-nav`)

- **Repository Locator**: `odd/tasks/expand-flavors-and-reactbits-nav.md`
- **Engram Topic**: `odd/expand-flavors-and-reactbits-nav/tasks`
- **Branch**: `feat/supabase-orders`
- **Delivery Strategy**: `single-pr` (local development only; no remote push or Supabase remote migration push without explicit user OK)
- **TDD Mode**: `off` (ordinary functional checks + `node:test` suite expanded to cover new flavors)

## Objective

1. Add **Chocolate Dubai** (`dubai`) and **Menta granizada** (`menta`) as purchasable ice cream flavors at the same 1/4 kg and 1/2 kg pricing as Chocolate and Cookies & Cream, with matching 16-bit pixel-art transparent PNGs.
2. Create an idempotent Supabase SQL migration in the canonical `pedidos` repo (`../pedidos/supabase/migrations/20261226091500_add_dubai_and_menta_flavors.sql`, timestamp strictly after `20261226085018`) to upsert `dubai` and `menta` into `public.flavors`, seed their `public.stock` rows for both `'q'` and `'m'` sizes, and deactivate `menta` in `public.vote_candidates`.
3. Upgrade the navigation bar to a modern **React Bits** (`PillNav`-inspired) frosted-glass capsule nav with animated sliding active indicator, text rollover hover, scroll-spy section tracking, and clean mobile drawer, plus subtle React Bits `SpotlightCard` hover polish while preserving PROTENICE's Option A palette and `prefers-reduced-motion`.

## Actionable Checklist

- [x] **T1** — Generate missing pixel-art transparent PNG assets (`personaje-dubai.png`, `pote-dubai-cuarto.png`, `pote-dubai-medio.png`, `pote-menta-cuarto.png`, `pote-menta-medio.png`) and copy `voto-menta-granizada.png` to `personaje-menta.png` in `imagenes/` and `public/imagenes/`.
- [x] **T2** — Add `dubai` and `menta` to `src/config/catalogo.ts`, `src/lib/catalog.ts`, `src/config/seo.ts`, UI components, and tests; build modern React Bits `PillNav` (`src/components/ReactBitsNav.tsx`) + `SpotlightCard` (`src/components/SpotlightCard.tsx`); add Supabase SQL migration (`../pedidos/supabase/migrations/20261226091500_add_dubai_and_menta_flavors.sql`).
- [x] **T3** — Verify `npm test`, `npm run typecheck`, and `npm run build`.

## Verification Evidence

- `npm test`: **PASSED** (`32/32` tests passed across `7` suites in `610.55ms`, parent spot-checked).
- `npm run typecheck`: **PASSED** (`tsc --noEmit` 0 errors).
- `npm run build`: **PASSED** (Next.js `15.5.31` production build compiled cleanly, `12/12` static pages generated).
- Migration verified at `../pedidos/supabase/migrations/20261226091500_add_dubai_and_menta_flavors.sql` (no duplicate `supabase/` folder in `protenice-web-2`).
- Remote Supabase push NOT executed — awaiting user review & approval.
