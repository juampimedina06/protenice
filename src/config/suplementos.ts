import 'server-only';

/** Added on top of the supplier's bank transfer price. It never reaches the browser. */
export const MARKUP_PERCENT = 25;

/** Used only when the live transfer discount cannot be read. Seen on 2026-12-29. */
export const FALLBACK_TRANSFER_DISCOUNT_PERCENT = 23;

export const SUPPLEMENTS_PAGE_SIZE = 24;

/** How long a supplier answer is reused. */
export const SUPPLEMENTS_CACHE_SECONDS = 900;

/** Products whose title contains any of these (SARM-type compounds) are not shown. */
export const HIDDEN_TERMS: readonly string[] = [
  'ostarine',
  'ligandrol',
  'cardarine',
  'mk677',
  'mk-677',
  'mk 677',
  'ibutamoren',
  'rad140',
  'rad-140',
  'rad 140',
  'sarm',
];
