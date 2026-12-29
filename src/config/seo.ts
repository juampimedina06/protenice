import { COMBO_IDS, CONTACT_CONFIG, repartosDisponibles, type Catalog } from './catalogo';

export const SITE_URL = 'https://protenice.com.ar';
export const SITE_NAME = 'PROTENICE';

export const SEO_TITLE = 'PROTENICE | Helado proteico artesanal en Córdoba Capital';

export const SEO_DESCRIPTION =
  'Helado proteico artesanal en Córdoba Capital, hecho con whey y leche: 30 g de proteína en cada pote de 1/4 kg. Capuchino, Cookies & Cream, Chocolate Dubai y Menta granizada. Retiro en puerta o delivery.';

// Google ignores the keywords meta tag for ranking; these mainly help other engines.
// Only generic terms: no competitor brand names.
export const SEO_KEYWORDS = [
  'helado',
  'helados',
  'helado proteico',
  'helado con proteína',
  'helado de proteína',
  'helado con whey',
  'proteína',
  'whey',
  'helado artesanal',
  'heladería',
  'heladería Córdoba',
  'helado Córdoba',
  'helados Córdoba Capital',
  'helado delivery Córdoba',
  'helado a domicilio Córdoba',
  'pote de helado',
  'helado 1/4 kg',
  'helado 1/2 kg',
  'helado de capuchino',
  'helado sabor capuchino',
  'helado cookies and cream',
  'helado chocolate dubai',
  'helado menta granizada',
  'helado fit',
  'postre proteico',
  'snack proteico',
  'helado para gimnasio',
  'PROTENICE',
];

function arsOffer(name: string, price: number, description?: string) {
  return {
    '@type': 'Offer',
    priceCurrency: 'ARS',
    price,
    availability: 'https://schema.org/InStock',
    itemOffered: { '@type': 'Product', name, ...(description ? { description } : {}) },
  };
}

/** schema.org structured data so Google understands this is a local ice cream shop. */
export function buildJsonLd(catalog: Catalog) {
  const flavorOffers = Object.values(catalog.flavors).filter((f) => f.available).flatMap((flavor) =>
    (['q', 'm'] as const).map((sizeId) => {
      const size = catalog.sizes[sizeId];
      return arsOffer(
        `Helado proteico ${flavor.name} ${size.label}`,
        size.retiro,
        `${flavor.description} ${size.proteinLabel}. Precio con retiro en puerta, efectivo.`,
      );
    }),
  );
  const comboOffers = COMBO_IDS.filter((id) => repartosDisponibles(catalog, id).length > 0).map((id) =>
    arsOffer(catalog.combos[id].name, catalog.combos[id].price, catalog.combos[id].storeDescription),
  );

  return {
    '@context': 'https://schema.org',
    '@type': 'IceCreamShop',
    '@id': `${SITE_URL}/#negocio`,
    name: SITE_NAME,
    description: SEO_DESCRIPTION,
    url: SITE_URL,
    logo: `${SITE_URL}/icon-512.png`,
    image: `${SITE_URL}/opengraph-image.png`,
    telephone: `+${CONTACT_CONFIG.whatsappE164}`,
    servesCuisine: ['Helado', 'Helado proteico'],
    address: {
      '@type': 'PostalAddress',
      addressLocality: 'Córdoba',
      addressRegion: 'Córdoba',
      addressCountry: 'AR',
    },
    areaServed: { '@type': 'City', name: 'Córdoba' },
    sameAs: [CONTACT_CONFIG.instagramUrl],
    paymentAccepted: 'Efectivo',
    currenciesAccepted: 'ARS',
    hasOfferCatalog: {
      '@type': 'OfferCatalog',
      name: 'Helados proteicos y combos',
      itemListElement: [...flavorOffers, ...comboOffers],
    },
  };
}
