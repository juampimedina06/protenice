'use client';

import React, { useId, useState } from 'react';
import { CONTACT_CONFIG, pesos } from '@/config/catalogo';
import type { Supplement } from '@/lib/suplementos';

export function SupplementCard({ product }: { product: Supplement }) {
  const selectId = useId();
  const [variantId, setVariantId] = useState(
    () => (product.variants.find((item) => item.available) ?? product.variants[0]).id
  );
  const variant = product.variants.find((item) => item.id === variantId) ?? product.variants[0];
  const variantName = variant.title && variant.title !== product.title ? ` (${variant.title})` : '';
  const message = `Hola PROTENICE! Quiero encargar: ${product.title}${variantName}: ${pesos(variant.price)}. Sé que las entregas son los viernes o sábados.`;

  return (
    <li className={variant.available ? 'sup-card' : 'sup-card sup-card-out'}>
      {product.image ? (
        <img
          src={product.image}
          alt={product.title}
          loading="lazy"
          referrerPolicy="no-referrer"
          className="sup-image"
        />
      ) : (
        <span className="sup-image sup-no-image">Sin foto</span>
      )}

      <div className="sup-body">
        <h2 className="sup-title">{product.title}</h2>

        {product.variants.length > 1 && (
          <>
            <label htmlFor={selectId} className="sup-sr">
              Opción de {product.title}
            </label>
            <select id={selectId} value={variant.id} onChange={(event) => setVariantId(event.target.value)}>
              {product.variants.map((item, index) => (
                <option key={item.id} value={item.id}>
                  {item.title || `Opción ${index + 1}`}
                  {item.available ? '' : ' (sin stock)'}
                </option>
              ))}
            </select>
          </>
        )}

        <p className="sup-price">{pesos(variant.price)}</p>

        {variant.available ? (
          <a
            className="sup-btn"
            href={`https://wa.me/${CONTACT_CONFIG.whatsappE164}?text=${encodeURIComponent(message)}`}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={`Encargar ${product.title} por WhatsApp`}
          >
            Encargar
          </a>
        ) : (
          <p className="sup-sold-out">Sin stock</p>
        )}
      </div>
    </li>
  );
}
