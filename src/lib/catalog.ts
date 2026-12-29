import {
  COMBO_IDS,
  conAhorro,
  DEFAULT_CLOSED_MESSAGE,
  FALLBACK_CATALOG,
  VOTE_CANDIDATES,
  type Catalog,
  type ComboConfig,
  type FlavorConfig,
  type FlavorId,
  type SizeId,
  type SizePriceConfig,
  type VoteCandidateConfig,
} from '../config/catalogo';

/** Public catalog columns read from Supabase. */
export const CATALOG_QUERIES = {
  store_settings: 'orders_open, closed_message',
  flavors: 'id, name, short_name, description, available',
  sizes: 'id, label, protein_grams, price_pickup, price_delivery',
  combos: 'id, name, description, price, size_id, pot_count, allow_mix, available',
  vote_candidates: 'id, name, active, sort_order',
} as const;

export type CatalogRows = Record<keyof typeof CATALOG_QUERIES, Record<string, unknown>[]>;

function text(value: unknown, fallback: string): string {
  return typeof value === 'string' && value.trim() !== '' ? value : fallback;
}

function amount(value: unknown): number {
  if (typeof value !== 'number' || !Number.isInteger(value) || value < 0) {
    throw new Error('invalid_catalog');
  }
  return value;
}

/**
 * Database prices, names and availability over the local images and copy. A product the database
 * no longer has is not on sale; products without local images are ignored.
 */
export function mergeCatalog(rows: CatalogRows): Catalog {
  const [settings] = rows.store_settings;
  if (!settings || rows.sizes.length === 0 || rows.flavors.length === 0) {
    throw new Error('invalid_catalog');
  }
  const find = (list: Record<string, unknown>[], id: string) => list.find((row) => row.id === id);
  const base = FALLBACK_CATALOG;

  const flavors = {} as Record<FlavorId, FlavorConfig>;
  for (const local of Object.values(base.flavors)) {
    const row = find(rows.flavors, local.id);
    flavors[local.id] = row
      ? {
          ...local,
          name: text(row.name, local.name),
          shortName: text(row.short_name, local.shortName),
          description: text(row.description, local.description),
          available: row.available === true,
        }
      : { ...local, available: false };
  }

  const sizes = {} as Record<SizeId, SizePriceConfig>;
  for (const local of Object.values(base.sizes)) {
    const row = find(rows.sizes, local.id);
    if (!row) {
      throw new Error('invalid_catalog');
    }
    const grams = amount(row.protein_grams);
    sizes[local.id] = {
      id: local.id,
      label: text(row.label, local.label),
      proteinGrams: grams,
      proteinLabel: `${grams} g de proteína`,
      retiro: amount(row.price_pickup),
      delivery: amount(row.price_delivery),
    };
  }

  const combos = {} as Record<(typeof COMBO_IDS)[number], ComboConfig>;
  for (const id of COMBO_IDS) {
    const local = base.combos[id];
    const row = find(rows.combos, id);
    const sizeId: SizeId = row?.size_id === 'q' || row?.size_id === 'm' ? row.size_id : local.sizeId;
    const sizeLabel = sizes[sizeId].label;
    combos[id] = conAhorro(
      {
        ...local,
        sizeId,
        sizeLabel,
        ...(local.fixedDetail
          ? { fixedDetail: `1 ${flavors.choco.name} y 1 ${flavors.cookies.name}, ${sizeLabel}` }
          : {}),
        ...(row
          ? {
              name: text(row.name, local.name),
              storeDescription: text(row.description, local.storeDescription),
              price: amount(row.price),
              potCount: amount(row.pot_count),
              allowMix: row.allow_mix === true,
              available: row.available === true,
            }
          : { available: false }),
      },
      sizes
    );
  }

  const voteCandidates = rows.vote_candidates
    .filter((row) => row.active === true)
    .sort((a, b) => Number(a.sort_order) - Number(b.sort_order))
    .flatMap((row): VoteCandidateConfig[] => {
      const local = VOTE_CANDIDATES.find((candidate) => candidate.id === row.id);
      return local ? [{ ...local, name: text(row.name, local.name) }] : [];
    });

  return {
    flavors,
    sizes,
    combos,
    voteCandidates,
    store: {
      open: settings.orders_open === true,
      closedMessage: text(settings.closed_message, DEFAULT_CLOSED_MESSAGE),
    },
  };
}
