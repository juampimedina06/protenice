import React from 'react';
import Link from 'next/link';
import { PRIMARY_BTN_STYLE } from './PixelIcons';
import { SpotlightCard } from './SpotlightCard';

/** Shortcuts to searches of the supplements page. */
const CATEGORIES = [
  { label: 'Proteínas', query: 'proteina' },
  { label: 'Creatinas', query: 'creatina' },
  { label: 'Pre entrenos', query: 'pre entreno' },
  { label: 'Barras', query: 'barra' },
  { label: 'Vitaminas', query: 'vitamina' },
] as const;

/** Home page section that leads to /suplementos. It does not read the supplier. */
export function SupplementsPromo() {
  return (
    <section id="suplementos" className="sup-promo">
      <SpotlightCard className="f-hielo sup-promo-card" spotlightColor="rgba(255, 255, 255, 0.3)">
        <div className="sup-promo-text">
          <h2>También tenemos suplementos</h2>
          <p>
            Encargalos por WhatsApp. <strong>Entregamos los viernes o sábados.</strong>
          </p>
          <ul>
            {CATEGORIES.map(({ label, query }) => (
              <li key={query}>
                <Link href={{ pathname: '/suplementos', query: { q: query } }} prefetch={false}>
                  {label}
                </Link>
              </li>
            ))}
          </ul>
        </div>
        <Link href="/suplementos" className="b" style={PRIMARY_BTN_STYLE}>
          Ver suplementos
        </Link>
      </SpotlightCard>
    </section>
  );
}
