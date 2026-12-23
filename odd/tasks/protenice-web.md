# Feature: PROTENICE Web Page (`protenice-web`)

- **Repository Locator**: `odd/tasks/protenice-web.md`
- **Engram Topic**: `odd/protenice-web/tasks`
- **Branch**: `feat/protenice-web` (branched from `main`)
- **Delivery Strategy**: `single-pr` (greenfield local frontend page; user explicitly forbade publishing/deploying before local review)
- **TDD Mode**: `off` (source: greenfield workspace with no pre-existing test configuration; ordinary functional checks + automated pricing/cart tests enabled)
- **Forecast Authored Changed Lines**: ~2,800 lines across Next.js components, catalog config, global CSS, docs, and tests (excluding static PNG assets and lockfiles). Exceeds the ~400-line advisory ODD heuristic intentionally because porting `diseno/Main.dc.html` (landing sections, pixel icons, minigame, and `"Mi pedido"` cart/checkout UI) forms one indivisible runnable page.

## Objective

Build the PROTENICE frontend web page ONLY (no backend system, no database, no admin panel — per explicit user correction: `"solo la pagina sin el sistema"`), faithful to `INSTRUCCIONES.md`, `diseno/Main.dc.html`, and `capturas/`, with WhatsApp order handoff (`3516598216`).

## Scope Change Rationale

- User explicitly narrowed scope: `"para no te pedi sistema solo la paginaaa sin el sistema"` — the private panel/backend system will live in a separate project later. All SQLite, auth, API routes, and admin panel items were removed immediately.

## Authorized Scope & Constraints

- **Stack**: Next.js (App Router + TypeScript, pure client/static frontend without database or backend system) + plain CSS faithful to `Main.dc.html` (Option A palette: ice blue `#6FD6FF` / `#D9F3FF`->`#9AD8F8` and amber `#FFB51F` / `#FFDB85`->`#FFB92E` on `#0A1626`).
- **Assets**: Use original PNGs from `imagenes/` verbatim without redrawing.
- **Confirmed Product Decisions**:
  1. Frontend-only storefront + `"Mi pedido"` app flow + WhatsApp order handoff to `+54 9 351 659-8216` (`3516598216`). No database, no admin panel, no backend system.
  2. Centralized config in `src/config/catalogo.ts` holding all prices, combo rules, nutritional figures (`30 g` whey note / editable calories & allergens), and contact links (`@protenice`, WhatsApp).
  3. Combos (`Pack Degustación` $16.800, `Pack Semana Fit` $27.200, `Protenice Club` $67.400) keep pickup cash pricing; delivery shipping for all combos (including Club) is coordinated separately (`"El envío de los combos se coordina por mensaje."`).
  4. Voting candidate `"Nutella"` renamed to `"Avellanas y cacao"` (using `voto-nutella.png`), with vote selection persisted in `localStorage`.
  5. Voting promise `"Elegí tu favorito. El más votado es el próximo que hacemos."` preserved verbatim.
  6. Pink character confirmed as `Frutilla` (`"Próximamente"`, non-purchasable).
- **Prohibitions**: Never add `"0% azúcar"`, `"sin culpa"`, `"100% proteico"`, reviews, unapproved data, online payment, or Bad Ice Cream assets/names/sounds. Do NOT build any backend/admin system and do NOT publish/deploy anywhere before showing the user locally.

## Actionable Checklist

- [x] **T1** — Build pure frontend PROTENICE Next.js web page (hero, flavor selector, combos, flavor voting, playable ice-and-cherries minigame, info sections, and `"Mi pedido"` full-screen order flow with `localStorage` persistence and WhatsApp handoff) + pricing verification tests.
  - **Route**: `delegated` (`protenice-writer`, Mandatory Writer Trigger: touched 2+ non-trivial files across catalog config, global CSS, layout/page/components, and pricing tests).
  - **Acceptance Criteria**:
    - Single source of truth `src/config/catalogo.ts` for all prices, products, combos, candidates, and contact data (no DB/status/server code).
    - Control calculation verified: `1 Cookies & Cream 1/2 kg + 2 Chocolate 1/4 kg` = `$33.840` (retiro) and `$45.360` (delivery).
    - Cart, delivery mode (`retiro` / `delivery`), and flavor vote persist across reloads in `localStorage`.
    - `"Mi pedido"` flow covers Retiro/Delivery toggle, product variants & combo pot splits (`Semana Fit` = 2, `Club` = 8), sticky desktop side cart & sticky mobile bottom bar, inline form validation (`Nombre`, `WhatsApp` >= 8 digits, `Dirección` when delivery, `Nota` optional), double-click guard, and `"¡Pedido confirmado!"` screen with direct WhatsApp order send button/link to `5493516598216`.
    - Minigame playable with keyboard (Arrows + Spacebar) and touch buttons; animations respect `prefers-reduced-motion`.
    - Responsive layout clean at `390px` and `1360px` with `overflow-x: clip`, responsive `clamp()`, keyboard focus outlines, and image `alt` attributes.

## Applicable Checks

1. `npm test` — **PASSED** (`6/6` tests passed in `213.45ms`: control math `$33.840` retiro / `$45.360` delivery, individual pot prices, combo pricing & splits, `Frutilla` rejection, `"Avellanas y cacao"` candidate + WhatsApp URL encoding for `5493516598216`, and zero prohibited claims or SQLite references).
2. `npm run typecheck` & `npm run build` — **PASSED** (`tsc --noEmit` 0 errors; Next.js `15.5.31` static prerender of `/` `13.9 kB` succeeded with 0 errors).
3. Live browser check at `390px` and `1360px` — **UNAVAILABLE (automated Chrome MCP)** / **READY FOR USER INSPECTION**: Chrome DevTools MCP reported `Could not find DevToolsActivePort` / `403` because remote debugging (`chrome://inspect/#remote-debugging`) is not enabled in the user's Chrome session; structural CSS/JSX responsive readback passed and local dev server is live at `http://localhost:3000`.

## Progress & Verification Evidence

- Work-unit commit `9d31fd1` (`feat(web): build protenice storefront, minigame, and whatsapp order flow`) recorded on `feat/protenice-web`.
- Rollback boundary: `feat/protenice-web` commits above `main` (`9d1d5d3`) isolate the entire Next.js frontend page (`src/`, `public/imagenes/`, `tests/`, `package.json`, `tsconfig.json`, `next.config.ts`, `README.md`) without touching original reference files (`INSTRUCCIONES.md`, `capturas/`, `diseno/`, `imagenes/`).
- Local server running at `http://localhost:3000` for user review prior to any publication.
