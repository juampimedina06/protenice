# Feature: Replace Chocolate with Capuchino (Web + Pedidos System) & Build 60 FPS Canvas Arcade Game (`capuchino-and-arcade-game`)

- **Repository Locator**: `odd/tasks/capuchino-and-arcade-game.md`
- **Engram Topic**: `odd/capuchino-and-arcade-game/tasks`
- **Branches**: `protenice-web-2` (`feat/supabase-orders`) and `../pedidos` (`feat/orders-panel`)
- **Delivery Strategy**: `single-pr` (local commits only; no remote git push or remote Supabase push without user confirmation)
- **TDD Mode**: `off` (ordinary functional checks + automated test suites in both `protenice-web-2` and `../pedidos`)

## Objective

1. Replace the classic **Chocolate** flavor (`id: 'choco'`) with **Capuchino** across both the public storefront (`protenice-web-2`) and the order management system + Supabase migrations (`../pedidos`), including combo descriptions, Protenice Club weekly delivery labels, product artwork, and tests, while preserving `id = 'choco'` foreign-key & historical order integrity.
2. Replace the basic DOM minigame with a custom, original 60 FPS HTML5 `<canvas>` ice-maze arcade game (`src/lib/arcadeEngine.ts` + `src/components/MinigameSection.tsx`) with smooth continuous sub-tile movement, cascading domino ice-ray freeze & shatter with particles, character selector across all 4 purchasable PROTENICE heroes, 3 levels × 2 fruit waves, distinct enemy behaviors (**La Fiaca** patrol + **El Antojo** corridor charger), synthesized 8-bit Web Audio SFX with mute toggle, touch D-pad + keyboard controls, and `prefers-reduced-motion` support.

## Actionable Checklist

- [x] **T1** — Map all `'choco'` / `'Chocolate'` references across `../pedidos` and `protenice-web-2`, and generate matching 16-bit pixel-art transparent PNGs & WebPs for **Capuchino** (`personaje-capuchino.png`, `pote-capuchino-cuarto.png`, `pote-capuchino-medio.png`, and `../pedidos/public/images/art/{buddy-choco,pot-choco-q,pot-choco-m}.webp`).
- [x] **T2** — Update `protenice-web-2` and `../pedidos` (UI, catalog config, product images, tests, and idempotent Supabase SQL migration `../pedidos/supabase/migrations/20261229170000_replace_chocolate_with_capuchino.sql` updating flavor metadata and `create_order_internal` combo detail labels to `Capuchino`).
- [x] **T3** — Build the 60 FPS `<canvas>` PROTENICE ice-maze arcade game (`src/lib/arcadeEngine.ts`, `src/components/MinigameSection.tsx`, `tests/arcade.test.ts`).
- [x] **T4** — Run full automated test suites, typechecks, and production builds in BOTH `protenice-web-2` and `../pedidos`.

## Verification Evidence

- `../pedidos`:
  - `npm test`: **PASSED** (`148/148` PGlite database, permissions, stock, Club, and UI tests passed).
  - `npm run typecheck` & `npm run build`: **PASSED** (`0` errors).
- `protenice-web-2`:
  - `npm test`: **PASSED** (`37/37` tests across `8` suites passed, including `arcade.test.ts` and control math `$33.840` / `$45.360`).
  - `npm run typecheck` & `npm run build`: **PASSED** (`0` errors).
- Remote GitHub push and remote Supabase `db push` NOT executed — awaiting user review & confirmation.
