import 'server-only';

/** Added on top of the supplier's bank transfer price. It never reaches the browser. */
export const MARKUP_PERCENT = 25;

/** Used only when the live transfer discount cannot be read. Seen on 2026-12-29. */
export const FALLBACK_TRANSFER_DISCOUNT_PERCENT = 23;

export const SUPPLEMENTS_PAGE_SIZE = 24;

/** How long a supplier answer is reused. */
export const SUPPLEMENTS_CACHE_SECONDS = 900;

/** Products whose title contains any of these (SARM-type compounds and the supplier's own
 * merchandise) are not shown. */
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
  'suplefit',
];

/** Page size and parallel requests used to read the whole catalog. More requests get rejected. */
export const SNAPSHOT_PAGE_SIZE = 50;
export const SNAPSHOT_CONCURRENCY = 4;
export const SNAPSHOT_RETRIES = 2;
export const SNAPSHOT_RETRY_DELAY_MS = 500;

export interface CategoryOption {
  slug: string;
  label: string;
  /** Exact value of the supplier's merchant category. */
  merchant: string;
}

export const CATEGORIES: readonly CategoryOption[] = [
  { slug: 'proteinas', label: 'Proteínas', merchant: 'Proteinas' },
  { slug: 'creatinas', label: 'Creatinas', merchant: 'Creatinas' },
  { slug: 'pre-entrenos', label: 'Pre entrenos', merchant: 'Pre Entrenos' },
  { slug: 'barras', label: 'Barras', merchant: 'Barras proteicas' },
  { slug: 'aminoacidos', label: 'Aminoácidos', merchant: 'Aminoacidos' },
  { slug: 'vitaminas', label: 'Vitaminas', merchant: 'Multivitaminicos' },
  { slug: 'colagenos', label: 'Colágenos', merchant: 'Colagenos' },
  { slug: 'quemadores', label: 'Quemadores', merchant: 'Quemadores' },
  { slug: 'ganadores-de-peso', label: 'Ganadores de peso', merchant: 'Ganadores de Peso' },
  { slug: 'magnesio', label: 'Magnesio', merchant: 'Magnesio (Citrato, Glicinato, Etc)' },
  { slug: 'omega-3', label: 'Omega 3', merchant: 'Omega 3' },
  { slug: 'shakers', label: 'Shakers', merchant: 'Shakers' },
];

/** Matched as whole words in product titles. */
export const BRANDS: readonly { slug: string; label: string }[] = [
  'ENA', 'Star', 'Body Advance', 'Gold', 'Gentech', 'Hoch', 'XBody', 'Mervick',
  'One Fit', 'Granger', 'Xtrenght', 'Optimum', 'Nutrex', 'Universal', 'Nutrilab', 'BSN',
].map((label) => ({ slug: label.toLowerCase().replaceAll(' ', '-'), label }));

export const SORT_OPTIONS = [
  { value: 'menor', label: 'Menor precio' },
  { value: 'mayor', label: 'Mayor precio' },
] as const;
