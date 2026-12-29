import type { Metadata } from 'next';
import Link from 'next/link';
import { PRIMARY_BTN_STYLE } from '@/components/PixelIcons';
import { CONTACT_CONFIG } from '@/config/catalogo';
import { SupplementCard } from '@/components/SupplementCard';
import { MAX_PAGE, MAX_QUERY_LENGTH, parsePage, parseQuery, supplementsHref } from '@/lib/suplementos';
import { getSupplements } from '@/server/suplementos';

export const metadata: Metadata = {
  title: 'Suplementos | PROTENICE',
  description: 'Proteínas, creatinas y más suplementos en Córdoba Capital. Encargalos por WhatsApp, con entrega los viernes o sábados.',
  alternates: { canonical: '/suplementos' },
};

interface SuplementosPageProps {
  searchParams: Promise<{ q?: string | string[]; pagina?: string | string[] }>;
}

export default async function SuplementosPage({ searchParams }: SuplementosPageProps) {
  const params = await searchParams;
  const query = parseQuery(params.q);
  const page = parsePage(params.pagina);
  const data = await getSupplements(query, page);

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
        <p className="sup-delivery">
          Encargás por WhatsApp al {CONTACT_CONFIG.whatsappLocal}. <strong>Entregamos los viernes o sábados.</strong>
        </p>

        <form action="/suplementos" role="search" className="sup-search">
          <label htmlFor="sup-q">Buscar suplementos</label>
          <div className="sup-search-row">
            <input
              key={query}
              id="sup-q"
              type="search"
              name="q"
              defaultValue={query}
              maxLength={MAX_QUERY_LENGTH}
              placeholder="Creatina, whey..."
            />
            <button type="submit" className="b" style={PRIMARY_BTN_STYLE}>
              Buscar
            </button>
          </div>
        </form>

        {data === null ? (
          <div className="sup-state" role="alert">
            <p>No pudimos cargar los suplementos. Probá de nuevo en unos minutos.</p>
            <a href={supplementsHref(query, page)}>Reintentar</a>
          </div>
        ) : page > 1 && page > data.pageCount ? (
          <div className="sup-state">
            <p>No hay más productos en esta página.</p>
            <Link href={supplementsHref(query, 1)}>Volver a la primera página</Link>
          </div>
        ) : (
          <>
            {data.products.length === 0 ? (
              <div className="sup-state">
                <p>{query ? `No encontramos resultados para “${query}”.` : 'No hay productos para mostrar.'}</p>
                {query && <Link href="/suplementos">Ver todos los suplementos</Link>}
              </div>
            ) : (
              <>
                <p className="sup-count">
                  {data.total === 1 ? '1 producto' : `${data.total} productos`}
                  {query && ` para “${query}”`}
                </p>
                <ul className="sup-grid">
                  {data.products.map((product) => (
                    <SupplementCard key={product.id} product={product} />
                  ))}
                </ul>
              </>
            )}

            {data.pageCount > 1 && (
              <nav className="sup-pages" aria-label="Páginas">
                {page > 1 && (
                  <Link href={supplementsHref(query, page - 1)} rel="prev">
                    Anterior
                  </Link>
                )}
                <span>
                  Página {page} de {Math.min(data.pageCount, MAX_PAGE)}
                </span>
                {page < Math.min(data.pageCount, MAX_PAGE) && (
                  <Link href={supplementsHref(query, page + 1)} rel="next">
                    Siguiente
                  </Link>
                )}
              </nav>
            )}
          </>
        )}
      </main>
    </div>
  );
}
