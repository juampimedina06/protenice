import React from 'react';
import Link from 'next/link';
import { CATEGORIES } from '@/config/suplementos';

const PROMOTED = ['proteinas', 'creatinas', 'pre-entrenos', 'barras', 'vitaminas'];

/** Home page section that leads to /suplementos. It does not read the supplier. */
export function SupplementsPromo() {
  return (
    <section id="suplementos" className="sup-promo">
      <h2>Suplementos</h2>
      <p className="sup-muted">Encargalos por WhatsApp. Entregamos los viernes o sábados.</p>
      <ul>
        {CATEGORIES.filter((category) => PROMOTED.includes(category.slug)).map(({ slug, label }) => (
          <li key={slug}>
            <Link href={{ pathname: '/suplementos', query: { categoria: slug } }} prefetch={false}>
              {label}
            </Link>
          </li>
        ))}
      </ul>
      <Link href="/suplementos" className="sup-btn">
        Ver suplementos
      </Link>
    </section>
  );
}
