export type DeliveryMode = 'r' | 'd';
export type SizeId = 'q' | 'm';
export type FlavorId = 'choco' | 'cookies' | 'dubai' | 'menta' | 'frutilla';
export type PurchasableFlavorId = 'choco' | 'cookies' | 'dubai' | 'menta';
export type ComboId = 'deg' | 'sem' | 'club';
export type VoteCandidateId = 'pistacho' | 'avellanas' | 'ddl' | 'menta';

export type CartMap = Record<string, number>;

export interface FlavorConfig {
  id: FlavorId;
  name: string;
  shortName: string;
  description: string;
  characterImage: string;
  characterAlt: string;
  pots: Record<SizeId, string>;
  available: boolean;
}

export interface SizePriceConfig {
  id: SizeId;
  label: string;
  proteinGrams: number;
  proteinLabel: string;
  retiro: number;
  delivery: number;
}

export interface ComboConfig {
  id: ComboId;
  name: string;
  price: number;
  sizeId: SizeId;
  sizeLabel: string;
  potCount: number;
  allowMix: boolean;
  storeDescription: string;
  fixedDetail?: string;
  savingsLabel: string;
  available: boolean;
}

export interface VoteCandidateConfig {
  id: VoteCandidateId;
  name: string;
  image: string;
}

/** Everything the storefront sells and shows. Supabase owns prices, names and availability. */
export interface Catalog {
  flavors: Record<FlavorId, FlavorConfig>;
  sizes: Record<SizeId, SizePriceConfig>;
  combos: Record<ComboId, ComboConfig>;
  voteCandidates: readonly VoteCandidateConfig[];
  store: { open: boolean; closedMessage: string };
}

export interface ParsedCartLine {
  key: string;
  kind: 'h' | 'c';
  productId: FlavorId | ComboId;
  nombre: string;
  det: string;
  pote: string;
  unitPrice: number;
  isCombo: boolean;
  /** Why it cannot be bought right now, or null. */
  motivo: string | null;
}

export interface OrderSummaryLine {
  key: string;
  nombre: string;
  det: string;
  pote: string;
  n: number;
  unitPrice: number;
  lineTotal: number;
  precio: string;
  isCombo: boolean;
}

export interface OrderCalculationResult {
  modo: DeliveryMode;
  lineas: OrderSummaryLine[];
  cantidad: number;
  total: number;
  totalFormateado: string;
  tieneCombo: boolean;
  notaCombo: boolean;
}

export interface BuildOrderWhatsappUrlParams {
  orderNumber?: number;
  customerName: string;
  customerPhone: string;
  deliveryMode: DeliveryMode;
  customerAddress?: string;
  customerNote?: string;
  lineas: readonly { n: number; nombre: string; det: string; precio: string | null }[];
  totalFormateado: string;
  tieneCombo: boolean;
}

export class CatalogValidationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'CatalogValidationError';
  }
}

/**
 * Contact & social channels.
 * Owner WhatsApp local number in Córdoba: 3516598216 -> E.164 for wa.me: 5493516598216.
 */
export const CONTACT_CONFIG = {
  whatsappLocal: '3516598216',
  whatsappE164: '5493516598216',
  instagramHandle: '@protenice',
  instagramUrl: 'https://www.instagram.com/protenice/',
  cityLabel: 'Córdoba Capital',
} as const;

/**
 * Editable nutritional & allergen copy shown in the hero and "Qué tiene adentro" section.
 * Edit these numbers here if the whey scoop weight (30 g vs 35 g), calories per 1/4 kg pot
 * (currently 290 kcal), or allergen notes change.
 */
export const NUTRITION_CONFIG = {
  proteinPerQuarterGrams: 30,
  proteinPerHalfGrams: 60,
  heroProteinBadgeLabel: '30 g',
  quarterPotKcal: 290,
  scoopGrams: 35,
  scoopProteinGrams: 24,
  scoopKcal: 132,
  ingredientsParagraph:
    'Best Whey y leche. Cada scoop de 35 g aporta 24 g de proteína y 132 kcal, con creatina, taurina, enzimas digestivas y BCAA.',
  caloriesAndAllergensParagraph:
    'El pote de 1/4 kg tiene 290 kcal. Contiene leche. Cookies & Cream contiene gluten.',
} as const;

/**
 * Ice cream pot sizes and prices in Argentine Pesos (ARS integers).
 * Modify `retiro` (cash pickup at door) and `delivery` (delivery & apps) here.
 */
export const SIZE_PRICES: Record<SizeId, SizePriceConfig> = {
  q: {
    id: 'q',
    label: '1/4 kg',
    proteinGrams: NUTRITION_CONFIG.proteinPerQuarterGrams,
    proteinLabel: `${NUTRITION_CONFIG.proteinPerQuarterGrams} g de proteína`,
    retiro: 9360,
    delivery: 12960,
  },
  m: {
    id: 'm',
    label: '1/2 kg',
    proteinGrams: NUTRITION_CONFIG.proteinPerHalfGrams,
    proteinLabel: `${NUTRITION_CONFIG.proteinPerHalfGrams} g de proteína`,
    retiro: 15120,
    delivery: 19440,
  },
};

export const FLAVORS: readonly FlavorConfig[] = [
  {
    id: 'choco',
    name: 'Capuchino',
    shortName: 'CAPU',
    description: 'Café espresso intenso con crema suave y espuma.',
    characterImage: '/imagenes/personaje-capuchino.png',
    characterAlt: 'Personaje de Capuchino sacando músculo',
    pots: {
      q: '/imagenes/pote-capuchino-cuarto.png',
      m: '/imagenes/pote-capuchino-medio.png',
    },
    available: true,
  },
  {
    id: 'cookies',
    name: 'Cookies & Cream',
    shortName: 'COOKIES',
    description: 'Crema con galletitas trituradas.',
    characterImage: '/imagenes/personaje-cookies.png',
    characterAlt: 'Personaje de Cookies & Cream con muñequeras rojas',
    pots: {
      q: '/imagenes/pote-cookies-cuarto.png',
      m: '/imagenes/pote-cookies-medio.png',
    },
    available: true,
  },
  {
    id: 'dubai',
    name: 'Chocolate Dubai',
    shortName: 'DUBAI',
    description: 'Chocolate intenso con crema de pistacho y kataifi crocante.',
    characterImage: '/imagenes/personaje-dubai.png',
    characterAlt: 'Personaje de Chocolate Dubai con crema de pistacho',
    pots: {
      q: '/imagenes/pote-dubai-cuarto.png',
      m: '/imagenes/pote-dubai-medio.png',
    },
    available: true,
  },
  {
    id: 'menta',
    name: 'Menta granizada',
    shortName: 'MENTA',
    description: 'Menta fresca con granizado de chocolate amargo.',
    characterImage: '/imagenes/personaje-menta.png',
    characterAlt: 'Personaje de Menta granizada con los pulgares arriba',
    pots: {
      q: '/imagenes/pote-menta-cuarto.png',
      m: '/imagenes/pote-menta-medio.png',
    },
    available: true,
  },
  {
    id: 'frutilla',
    name: 'Frutilla',
    shortName: 'FRUTILLA',
    description: 'Próximamente.',
    characterImage: '/imagenes/personaje-frutilla.png',
    characterAlt: 'Personaje de Frutilla con los pulgares arriba',
    pots: {
      q: '/imagenes/pote-frutilla-cuarto.png',
      m: '/imagenes/pote-frutilla-cuarto.png',
    },
    available: false,
  },
] as const;

const FLAVOR_MAP: Record<FlavorId, FlavorConfig> = {
  choco: FLAVORS[0],
  cookies: FLAVORS[1],
  dubai: FLAVORS[2],
  menta: FLAVORS[3],
  frutilla: FLAVORS[4],
};

/**
 * Combo packs in ARS integers.
 * Combos keep cash pickup pricing; delivery shipping for combos is coordinated separately via WhatsApp.
 */
const COMBO_BASE: Record<ComboId, Omit<ComboConfig, 'savingsLabel' | 'available'>> = {
  deg: {
    id: 'deg',
    name: 'Pack Degustación',
    price: 16800,
    sizeId: 'q',
    sizeLabel: '1/4 kg',
    potCount: 2,
    allowMix: false,
    storeDescription: '2 potes de 1/4 kg, uno de cada sabor.',
    fixedDetail: '1 Capuchino y 1 Cookies & Cream, 1/4 kg',
  },
  sem: {
    id: 'sem',
    name: 'Pack Semana Fit',
    price: 27200,
    sizeId: 'm',
    sizeLabel: '1/2 kg',
    potCount: 2,
    allowMix: true,
    storeDescription: '2 potes de 1/2 kg con los sabores que quieras.',
  },
  club: {
    id: 'club',
    name: 'Protenice Club',
    price: 67400,
    sizeId: 'q',
    sizeLabel: '1/4 kg',
    potCount: 8,
    allowMix: true,
    storeDescription: '8 potes de 1/4 kg por mes, con entrega semanal.',
  },
};

export const COMBO_IDS: readonly ComboId[] = ['deg', 'sem', 'club'] as const;

/** Adds the "you save" copy, computed against buying the same pots one by one. */
export function conAhorro(
  combo: Omit<ComboConfig, 'savingsLabel'>,
  sizes: Record<SizeId, SizePriceConfig>
): ComboConfig {
  const saved = sizes[combo.sizeId].retiro * combo.potCount - combo.price;
  let savingsLabel = '';
  if (saved > 0) {
    savingsLabel = combo.id === 'club' ? `ahorrás ${pesos(saved)}` : `Ahorrás ${pesos(saved)}.`;
  }
  return { ...combo, savingsLabel };
}

export const VOTE_CANDIDATES: readonly VoteCandidateConfig[] = [
  {
    id: 'pistacho',
    name: 'Pistacho',
    image: '/imagenes/voto-pistacho.png',
  },
  {
    id: 'avellanas',
    name: 'Avellanas y cacao',
    image: '/imagenes/voto-nutella.png',
  },
  {
    id: 'ddl',
    name: 'Dulce de leche',
    image: '/imagenes/voto-dulce-de-leche.png',
  },
  {
    id: 'menta',
    name: 'Menta granizada',
    image: '/imagenes/voto-menta-granizada.png',
  },
] as const;

export const MAX_LINE_QUANTITY = 50;
export const MAX_CART_ITEMS = 200;

export const DEFAULT_CLOSED_MESSAGE = 'Por ahora no estamos tomando pedidos.';

export function isDeliveryMode(value: unknown): value is DeliveryMode {
  return value === 'r' || value === 'd';
}

export function isVoteCandidateId(value: unknown): value is VoteCandidateId {
  return VOTE_CANDIDATES.some((candidate) => candidate.id === value);
}

/**
 * Formats an integer ARS amount with dot thousands separator (e.g. 33840 -> "$33.840").
 */
export function pesos(amount: number): string {
  const rounded = Math.round(amount);
  const absFormatted = String(Math.abs(rounded)).replace(/\B(?=(\d{3})+$)/g, '.');
  return rounded < 0 ? `-$${absFormatted}` : `$${absFormatted}`;
}

/** Used when Supabase cannot be read, so the page still renders. Never used to charge. */
export const FALLBACK_CATALOG: Catalog = {
  flavors: FLAVOR_MAP,
  sizes: SIZE_PRICES,
  combos: {
    deg: conAhorro({ ...COMBO_BASE.deg, available: true }, SIZE_PRICES),
    sem: conAhorro({ ...COMBO_BASE.sem, available: true }, SIZE_PRICES),
    club: conAhorro({ ...COMBO_BASE.club, available: true }, SIZE_PRICES),
  },
  voteCandidates: VOTE_CANDIDATES.filter((candidate) => candidate.id !== 'menta'),
  store: { open: true, closedMessage: DEFAULT_CLOSED_MESSAGE },
};

function motivoDeSabor(catalog: Catalog, id: FlavorId): string | null {
  const flavor = catalog.flavors[id];
  return flavor.available ? null : `${flavor.name} todavía no está a la venta.`;
}

function motivoDeCombo(catalog: Catalog, combo: ComboConfig, ch: number): string | null {
  if (!combo.available) {
    return `${combo.name} no está disponible por ahora.`;
  }
  return (
    (ch > 0 ? motivoDeSabor(catalog, 'choco') : null) ??
    (ch < combo.potCount ? motivoDeSabor(catalog, 'cookies') : null)
  );
}

/** Chocolate counts of a combo that can be bought right now; the other pots are Cookies & Cream. */
export function repartosDisponibles(catalog: Catalog, comboId: ComboId): number[] {
  const combo = catalog.combos[comboId];
  const all = combo.allowMix
    ? Array.from({ length: combo.potCount + 1 }, (_, i) => i)
    : [combo.potCount / 2];
  return all.filter((ch) => !motivoDeCombo(catalog, combo, ch));
}

/**
 * Reads a cart key ('h|<flavor>|<size>' or 'c|<combo>|<chocolateCount>') against the catalog.
 * Throws for unknown or malformed keys; unavailability is reported in `motivo`.
 */
export function describirClave(catalog: Catalog, key: string, modo: DeliveryMode): ParsedCartLine {
  if (typeof key !== 'string' || !isDeliveryMode(modo)) {
    throw new CatalogValidationError('Clave de carrito o modo de entrega inválido.');
  }

  const parts = key.split('|');
  if (parts.length !== 3) {
    throw new CatalogValidationError('Formato de clave de producto inválido.');
  }

  const [kind, rawId, rawVariant] = parts;

  if (kind === 'h') {
    if (!Object.prototype.hasOwnProperty.call(catalog.flavors, rawId)) {
      throw new CatalogValidationError('Sabor desconocido.');
    }
    const flavor = catalog.flavors[rawId as FlavorId];
    if (!Object.prototype.hasOwnProperty.call(catalog.sizes, rawVariant)) {
      throw new CatalogValidationError('Tamaño de pote inválido.');
    }
    const size = catalog.sizes[rawVariant as SizeId];

    return {
      key,
      kind: 'h',
      productId: flavor.id,
      nombre: flavor.name,
      det: size.label,
      pote: flavor.pots[size.id],
      unitPrice: modo === 'r' ? size.retiro : size.delivery,
      isCombo: false,
      motivo: motivoDeSabor(catalog, flavor.id),
    };
  }

  if (kind === 'c') {
    if (!Object.prototype.hasOwnProperty.call(catalog.combos, rawId)) {
      throw new CatalogValidationError('Combo desconocido.');
    }
    const combo = catalog.combos[rawId as ComboId];
    if (!/^(0|[1-9]\d?)$/.test(rawVariant)) {
      throw new CatalogValidationError('Reparto de sabores inválido en el combo.');
    }
    const ch = Number(rawVariant);
    if (ch > combo.potCount) {
      throw new CatalogValidationError('La cantidad de potes del combo no coincide.');
    }
    if (!combo.allowMix && ch !== combo.potCount / 2) {
      throw new CatalogValidationError(
        `El ${combo.name} lleva 1 ${catalog.flavors.choco.name} y 1 ${catalog.flavors.cookies.name}.`
      );
    }

    const co = combo.potCount - ch;
    const det = combo.allowMix
      ? `${[ch ? `${ch} ${catalog.flavors.choco.name}` : '', co ? `${co} ${catalog.flavors.cookies.name}` : ''].filter(Boolean).join(' y ')}, ${combo.sizeLabel}`
      : (combo.fixedDetail ?? '');
    const pote = catalog.flavors[ch > 0 ? 'choco' : 'cookies'].pots[combo.sizeId];

    return {
      key,
      kind: 'c',
      productId: combo.id,
      nombre: combo.name,
      det,
      pote,
      unitPrice: combo.price,
      isCombo: true,
      motivo: motivoDeCombo(catalog, combo, ch),
    };
  }

  throw new CatalogValidationError('Tipo de producto desconocido.');
}

/** Like `describirClave`, but also rejects what cannot be bought right now. */
export function parsearClaveCarrito(catalog: Catalog, key: string, modo: DeliveryMode): ParsedCartLine {
  const line = describirClave(catalog, key, modo);
  if (line.motivo) {
    throw new CatalogValidationError(line.motivo);
  }
  return line;
}

/**
 * Pure pricing engine that computes itemized lines, quantities, and totals from catalog prices.
 * With `incluirNoDisponibles` it also prices what is sold out, so the server can name it.
 */
export function calcularResumenPedido(
  catalog: Catalog,
  cart: unknown,
  modo: unknown,
  incluirNoDisponibles = false
): OrderCalculationResult {
  if (!isDeliveryMode(modo)) {
    throw new CatalogValidationError('Elegí retiro o delivery.');
  }
  if (!cart || typeof cart !== 'object' || Array.isArray(cart)) {
    throw new CatalogValidationError('El carrito es inválido.');
  }

  const entries = Object.entries(cart as Record<string, unknown>);
  if (entries.length === 0) {
    throw new CatalogValidationError('Tu pedido está vacío.');
  }

  const lineas: OrderSummaryLine[] = [];
  let total = 0;
  let cantidad = 0;
  let tieneCombo = false;
  const leer = incluirNoDisponibles ? describirClave : parsearClaveCarrito;

  for (const [key, rawQty] of entries) {
    if (
      typeof rawQty !== 'number' ||
      !Number.isInteger(rawQty) ||
      rawQty <= 0 ||
      rawQty > MAX_LINE_QUANTITY
    ) {
      throw new CatalogValidationError('Cantidad de producto inválida.');
    }

    const parsed = leer(catalog, key, modo);
    const lineTotal = parsed.unitPrice * rawQty;
    total += lineTotal;
    cantidad += rawQty;
    if (parsed.isCombo) {
      tieneCombo = true;
    }

    lineas.push({
      key,
      nombre: parsed.nombre,
      det: parsed.det,
      pote: parsed.pote,
      n: rawQty,
      unitPrice: parsed.unitPrice,
      lineTotal,
      precio: pesos(lineTotal),
      isCombo: parsed.isCombo,
    });
  }

  if (cantidad <= 0 || cantidad > MAX_CART_ITEMS) {
    throw new CatalogValidationError('La cantidad total del pedido es inválida.');
  }

  return {
    modo,
    lineas,
    cantidad,
    total,
    totalFormateado: pesos(total),
    tieneCombo,
    notaCombo: tieneCombo && modo === 'd',
  };
}

/**
 * Sanitizes a stored CartMap, dropping invalid or unavailable entries. `quitados` names the
 * products that were dropped because they are no longer on sale, to tell the customer.
 */
export function revisarCarrito(catalog: Catalog, raw: unknown): { cart: CartMap; quitados: string[] } {
  const cart: CartMap = {};
  const quitados: string[] = [];
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return { cart, quitados };
  }
  for (const [key, rawQty] of Object.entries(raw as Record<string, unknown>)) {
    if (
      typeof rawQty === 'number' &&
      Number.isInteger(rawQty) &&
      rawQty > 0 &&
      rawQty <= MAX_LINE_QUANTITY
    ) {
      try {
        const line = describirClave(catalog, key, 'r');
        if (line.motivo) {
          quitados.push(`${line.nombre} (${line.det})`);
        } else {
          cart[key] = rawQty;
        }
      } catch {
        // Ignore stale or invalid cart keys stored in browser localStorage.
      }
    }
  }
  return { cart, quitados };
}

export function sanitizeStoredCart(catalog: Catalog, raw: unknown): CartMap {
  return revisarCarrito(catalog, raw).cart;
}

/**
 * Builds a pre-filled WhatsApp URL to send the customer's order directly to PROTENICE.
 */
export function buildOrderWhatsappUrl(params: BuildOrderWhatsappUrlParams): string {
  const cleanName = params.customerName.trim();
  const cleanPhone = params.customerPhone.trim();
  const cleanAddress = (params.customerAddress ?? '').trim();
  const cleanNote = (params.customerNote ?? '').trim();

  const deliveryLine =
    params.deliveryMode === 'r'
      ? 'Entrega: Retiro en puerta (efectivo)'
      : `Entrega: Delivery (${cleanAddress}, ${CONTACT_CONFIG.cityLabel})`;

  const itemLines = params.lineas.map(
    (line) => `- ${line.n} x ${line.nombre} (${line.det})${line.precio ? `: ${line.precio}` : ''}`
  );

  const messageParts = [
    params.orderNumber
      ? `Hola PROTENICE! Hice el pedido #${params.orderNumber}:`
      : 'Hola PROTENICE! Quiero hacer un pedido:',
    `Nombre: ${cleanName}`,
    `WhatsApp: ${cleanPhone}`,
    deliveryLine,
    'Detalle:',
    ...itemLines,
    cleanNote ? `Nota: ${cleanNote}` : '',
    `Total: ${params.totalFormateado}`,
    params.deliveryMode === 'd' && params.tieneCombo
      ? 'El envío de los combos se coordina por mensaje.'
      : '',
  ].filter(Boolean);

  return `https://wa.me/${CONTACT_CONFIG.whatsappE164}?text=${encodeURIComponent(messageParts.join('\n'))}`;
}
