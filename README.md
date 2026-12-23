# PROTENICE Web Page

Mobile-first storefront, playable ice-and-cherries minigame, flavor voting, and full-screen order builder (`"Mi pedido"`) with WhatsApp order handoff for **PROTENICE** (`protenice.com.ar`, Córdoba Capital, Argentina).

## Stack

- **Framework**: Next.js (App Router) + React + TypeScript (pure frontend, no backend database or admin panel)
- **Styling**: Plain CSS faithful to `diseno/Main.dc.html` (Option A ice-blue & amber palette)
- **Persistence**: Client-side `localStorage` for cart items, delivery mode (`retiro` / `delivery`), and flavor vote
- **Testing**: Node built-in test runner (`node:test`) with `tsx`

## Local Setup

1. Install dependencies:

   ```bash
   npm install
   ```

2. Run the development server:

   ```bash
   npm run dev
   ```

   Open `http://localhost:3000` in your browser.

## Single Source of Truth

All prices, flavors, combos, voting candidates, nutritional copy, and contact details (WhatsApp `+54 9 351 659-8216` and Instagram `@protenice`) live in [`src/config/catalogo.ts`](./src/config/catalogo.ts).

## Verification

```bash
npm test
npm run typecheck
npm run build
```
