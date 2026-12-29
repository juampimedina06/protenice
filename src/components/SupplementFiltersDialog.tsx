'use client';

import React, { useRef } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import type { SupplementFilters } from '@/lib/suplementos';

type Option = { readonly value: string; readonly label: string };

interface SupplementFiltersDialogProps {
  values: SupplementFilters;
  count: number;
  categories: readonly Option[];
  brands: readonly Option[];
  orders: readonly Option[];
}

/** Side drawer (bottom sheet on mobile) holding a GET-style form for the filter URL params. */
export function SupplementFiltersDialog({ values, count, categories, brands, orders }: SupplementFiltersDialogProps) {
  const router = useRouter();
  const dialogRef = useRef<HTMLDialogElement>(null);
  const formRef = useRef<HTMLFormElement>(null);
  const openerRef = useRef<HTMLButtonElement>(null);
  const close = () => dialogRef.current?.close();

  const open = () => {
    // Drop choices left unsubmitted the last time.
    formRef.current?.reset();
    dialogRef.current?.showModal();
  };

  const submit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const params = new URLSearchParams();
    for (const [name, value] of new FormData(event.currentTarget)) {
      if (typeof value === 'string' && value) params.set(name, value);
    }
    close();
    const search = params.toString();
    router.push(search ? `/suplementos?${search}` : '/suplementos');
  };

  return (
    <>
      <button ref={openerRef} type="button" className="sup-btn sup-btn-secondary" aria-haspopup="dialog" onClick={open}>
        Filtros
        {count > 0 && (
          <span className="sup-count-badge" aria-label={`${count} activos`}>
            {count}
          </span>
        )}
      </button>

      <dialog
        ref={dialogRef}
        className="sup-dialog"
        aria-labelledby="sup-filters-title"
        onClose={() => openerRef.current?.focus()}
        onClick={(event) => {
          // Only a click on the backdrop targets the dialog itself.
          if (event.target === event.currentTarget) close();
        }}
      >
        {/* The key resets the fields when the URL changes. */}
        <form ref={formRef} key={JSON.stringify(values)} action="/suplementos" onSubmit={submit}>
          <div className="sup-dialog-head">
            <h2 id="sup-filters-title">Filtros</h2>
            <button type="button" className="sup-btn sup-btn-secondary" onClick={close}>
              Cerrar
            </button>
          </div>

          {values.query && <input type="hidden" name="q" value={values.query} />}

          <fieldset>
            <legend>Categoría</legend>
            <div className="sup-pills">
              {[{ value: '', label: 'Todas' }, ...categories].map((option) => (
                <label key={option.value}>
                  <input
                    type="radio"
                    name="categoria"
                    value={option.value}
                    defaultChecked={values.category === option.value}
                  />
                  {option.label}
                </label>
              ))}
            </div>
          </fieldset>

          <label className="sup-field">
            Marca
            <select name="marca" defaultValue={values.brand}>
              <option value="">Todas</option>
              {brands.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </label>

          <label className="sup-field">
            Orden
            <select name="orden" defaultValue={values.order}>
              <option value="">Más relevantes</option>
              {orders.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </label>

          <label className="sup-check">
            <input type="checkbox" name="stock" value="1" defaultChecked={values.inStock} />
            Solo con stock
          </label>

          <div className="sup-dialog-actions">
            <button type="submit" className="sup-btn">
              Ver resultados
            </button>
            <Link
              href={values.query ? { pathname: '/suplementos', query: { q: values.query } } : '/suplementos'}
              className="sup-btn sup-btn-secondary"
              onClick={close}
            >
              Limpiar
            </Link>
          </div>
        </form>
      </dialog>
    </>
  );
}
