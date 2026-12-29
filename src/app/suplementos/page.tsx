import type { Metadata } from 'next';
import Link from 'next/link';
import { after } from 'next/server';
import { Suspense } from 'react';
import { SupplementCard } from '@/components/SupplementCard';
import { SupplementFiltersDialog } from '@/components/SupplementFiltersDialog';
import { CONTACT_CONFIG } from '@/config/catalogo';
import { BRANDS, CATEGORIES, SORT_OPTIONS } from '@/config/suplementos';
import {
  activeFilterCount,
  isPlainListing,
  MAX_PAGE,
  MAX_QUERY_LENGTH,
  parseFilters,
  parsePage,
  supplementsHref,
  type SupplementFilters,
} from '@/lib/suplementos';
import { getSupplements, warmSnapshot } from '@/server/suplementos';

/** A cold cache reads the whole supplier catalog. */
export const maxDuration = 60;

export const metadata: Metadata = {
  title: 'Suplementos | PROTENICE',
  description: 'Proteínas, creatinas y más suplementos en Córdoba Capital. Encargalos por WhatsApp, con entrega los viernes o sábados.',
  alternates: { canonical: '/suplementos' },
};

interface SuplementosPageProps {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

export default async function SuplementosPage({ searchParams }: SuplementosPageProps) {
  const params = await searchParams;
  const filters = parseFilters(params);
  const page = parsePage(params.pagina);
  const { query, category, brand, order, inStock } = filters;
  if (isPlainListing(filters)) after(warmSnapshot);

  return (
    <div className="sup-page">
      <header className="sup-header">
        <Link href="/" aria-label="PROTENICE, inicio" className="sup-logo">
          <img src="/imagenes/logo-letras.png" alt="PROTENICE" />
        </Link>
        <Link href="/">Volver al inicio</Link>
      </header>

      <main className="sup-main">
        <h1>Suplementos</h1>
        <p className="sup-muted">
          Encargás por WhatsApp al {CONTACT_CONFIG.whatsappLocal}. Entregamos los viernes o sábados.
        </p>

        <div className="sup-toolbar">
          <form action="/suplementos" role="search" className="sup-search">
            <label htmlFor="sup-q" className="sup-sr">
              Buscar suplementos
            </label>
            <input
              key={query}
              id="sup-q"
              type="search"
              name="q"
              defaultValue={query}
              maxLength={MAX_QUERY_LENGTH}
              placeholder="Buscar suplementos"
            />
            {category && <input type="hidden" name="categoria" value={category} />}
            {brand && <input type="hidden" name="marca" value={brand} />}
            {order && <input type="hidden" name="orden" value={order} />}
            {inStock && <input type="hidden" name="stock" value="1" />}
            <button type="submit" className="sup-btn sup-btn-secondary">
              Buscar
            </button>
          </form>
          <SupplementFiltersDialog
            values={{ query, category, brand, order, inStock }}
            count={activeFilterCount(filters)}
            categories={CATEGORIES.map(({ slug, label }) => ({ value: slug, label }))}
            brands={BRANDS.map(({ slug, label }) => ({ value: slug, label }))}
            orders={SORT_OPTIONS}
          />
        </div>

        <Suspense
          key={supplementsHref(filters, page)}
          fallback={
            <p className="sup-state sup-muted" role="status">
              Cargando productos...
            </p>
          }
        >
          <Results filters={filters} page={page} />
        </Suspense>
      </main>
    </div>
  );
}

async function Results({ filters, page }: { filters: SupplementFilters; page: number }) {
  const data = await getSupplements(filters, page);
  if (data === null) {
    return (
      <div className="sup-state" role="alert">
        <p>No pudimos cargar los suplementos. Probá de nuevo en unos minutos.</p>
        <a href={supplementsHref(filters, page)}>Reintentar</a>
      </div>
    );
  }

  const { query, category, brand, order, inStock } = filters;
  const pageCount = Math.min(data.pageCount, MAX_PAGE);
  const chips = [
    { label: CATEGORIES.find((item) => item.slug === category)?.label, without: { category: '' } },
    { label: BRANDS.find((item) => item.slug === brand)?.label, without: { brand: '' } },
    { label: SORT_OPTIONS.find((item) => item.value === order)?.label, without: { order: '' as const } },
    { label: inStock ? 'Solo con stock' : undefined, without: { inStock: false } },
  ].filter((chip) => chip.label);

  return (
    <>
      {data.products.length > 0 && (
        <p className="sup-muted">
          {data.total === 1 ? '1 producto' : `${data.total} productos`}
          {query && ` para “${query}”`}
        </p>
      )}
      {chips.length > 0 && (
        <ul className="sup-chips" aria-label="Filtros activos">
          {chips.map((chip) => (
            <li key={chip.label}>
              <Link href={supplementsHref({ ...filters, ...chip.without })} aria-label={`Quitar filtro ${chip.label}`}>
                {chip.label} <span aria-hidden="true">×</span>
              </Link>
            </li>
          ))}
        </ul>
      )}

      {page > 1 && page > data.pageCount ? (
        <div className="sup-state">
          <p>No hay más productos en esta página.</p>
          <Link href={supplementsHref(filters)}>Volver a la primera página</Link>
        </div>
      ) : data.products.length === 0 ? (
        <div className="sup-state">
          <p>No encontramos productos con esa búsqueda.</p>
          <Link href="/suplementos">Ver todos los suplementos</Link>
        </div>
      ) : (
        <ul className="sup-grid">
          {data.products.map(({ categories, ...product }) => (
            <SupplementCard key={product.id} product={product} />
          ))}
        </ul>
      )}

      {pageCount > 1 && page <= pageCount && (
        <nav className="sup-pages" aria-label="Páginas">
          {page > 1 && (
            <Link href={supplementsHref(filters, page - 1)} rel="prev" className="sup-btn sup-btn-secondary">
              Anterior
            </Link>
          )}
          <span className="sup-muted">
            Página {page} de {pageCount}
          </span>
          {page < pageCount && (
            <Link href={supplementsHref(filters, page + 1)} rel="next" className="sup-btn sup-btn-secondary">
              Siguiente
            </Link>
          )}
        </nav>
      )}
    </>
  );
}
