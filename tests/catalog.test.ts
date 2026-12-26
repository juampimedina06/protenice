import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  calcularResumenPedido,
  describirClave,
  FALLBACK_CATALOG,
  parsearClaveCarrito,
  repartosDisponibles,
  revisarCarrito,
} from '../src/config/catalogo';
import { buildJsonLd } from '../src/config/seo';
import { mergeCatalog } from '../src/lib/catalog';
import { readCatalog } from '../src/server/catalog';
import { catalogRows } from './fixtures';

describe('catalog from Supabase', () => {
  it('takes prices, names, availability and store state from the database', () => {
    const rows = catalogRows();
    rows.sizes[0].price_pickup = 10000;
    rows.combos[1].name = 'Semana Nueva';
    rows.flavors[0].available = false;
    rows.store_settings[0].orders_open = false;
    const catalog = mergeCatalog(rows);
    assert.equal(catalog.sizes.q.retiro, 10000);
    assert.equal(catalog.combos.sem.name, 'Semana Nueva');
    assert.equal(catalog.combos.deg.savingsLabel, 'Ahorrás $3.200.');
    assert.equal(catalog.flavors.choco.pots.q, FALLBACK_CATALOG.flavors.choco.pots.q);
    assert.deepEqual(catalog.store, { open: false, closedMessage: 'Cerrado hasta el lunes.' });
    assert.deepEqual(catalog.voteCandidates.map((c) => c.id), ['pistacho', 'menta']);
    assert.equal(calcularResumenPedido(catalog, { 'h|cookies|q': 1 }, 'r').total, 10000);
  });

  it('does not sell what is unavailable or gone, and names it for stale carts', () => {
    const rows = catalogRows();
    rows.flavors[0].available = false;
    rows.combos = rows.combos.filter((combo) => combo.id !== 'club');
    const catalog = mergeCatalog(rows);
    assert.throws(() => parsearClaveCarrito(catalog, 'h|choco|q', 'r'));
    assert.deepEqual(repartosDisponibles(catalog, 'sem'), [0]);
    assert.deepEqual(repartosDisponibles(catalog, 'deg'), []);
    assert.deepEqual(repartosDisponibles(catalog, 'club'), []);
    assert.equal(describirClave(catalog, 'c|sem|0', 'r').motivo, null);
    const checked = revisarCarrito(catalog, { 'h|choco|q': 1, 'h|cookies|m': 2, 'nada': 1 });
    assert.deepEqual(checked.cart, { 'h|cookies|m': 2 });
    assert.deepEqual(checked.quitados, ['Chocolate (1/4 kg)']);
    const offers = JSON.stringify(buildJsonLd(catalog));
    assert.ok(!offers.includes('Protenice Club') && !offers.includes('Chocolate 1/4 kg'));
  });

  it('rejects unusable data so the page falls back instead of showing wrong prices', async () => {
    const rows = catalogRows();
    rows.sizes[0].price_pickup = 'gratis';
    assert.throws(() => mergeCatalog(rows));
    assert.throws(() => mergeCatalog({ ...catalogRows(), sizes: [] }));
    await assert.rejects(readCatalog(null));
  });

  it('keeps the control totals with the seeded rows', () => {
    const catalog = mergeCatalog(catalogRows());
    const cart = { 'h|cookies|m': 1, 'h|choco|q': 2 };
    assert.equal(calcularResumenPedido(catalog, cart, 'r').total, 33840);
    assert.equal(calcularResumenPedido(catalog, cart, 'd').total, 45360);
  });

  it('merges Chocolate Dubai and Menta granizada with local assets and standard pricing', () => {
    const rows = catalogRows();
    rows.vote_candidates[0].active = false;
    const catalog = mergeCatalog(rows);
    assert.equal(catalog.flavors.dubai.available, true);
    assert.equal(catalog.flavors.dubai.pots.q, FALLBACK_CATALOG.flavors.dubai.pots.q);
    assert.equal(catalog.flavors.menta.available, true);
    assert.equal(catalog.flavors.menta.pots.m, FALLBACK_CATALOG.flavors.menta.pots.m);
    assert.deepEqual(catalog.voteCandidates.map((c) => c.id), ['pistacho']);

    const order = calcularResumenPedido(catalog, { 'h|dubai|m': 1, 'h|menta|q': 1 }, 'r');
    assert.equal(order.total, 15120 + 9360);
    const deliveryOrder = calcularResumenPedido(catalog, { 'h|dubai|m': 1, 'h|menta|q': 1 }, 'd');
    assert.equal(deliveryOrder.total, 19440 + 12960);
  });
});
