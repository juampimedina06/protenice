import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { describe, it } from 'node:test';
import {
  buildOrderWhatsappUrl,
  calcularResumenPedido,
  CatalogValidationError,
  CONTACT_CONFIG,
  FALLBACK_CATALOG,
  parsearClaveCarrito,
  pesos,
  sanitizeStoredCart,
  VOTE_CANDIDATES,
} from '../src/config/catalogo';

const CATALOG = FALLBACK_CATALOG;
const { sizes: SIZE_PRICES, combos: COMBOS } = CATALOG;

describe('PROTENICE catalog pricing & order engine', () => {
  it('matches the mandatory control calculation for retiro ($33.840) and delivery ($45.360)', () => {
    const controlCart = {
      'h|cookies|m': 1,
      'h|choco|q': 2,
    };

    const retiroSummary = calcularResumenPedido(CATALOG, controlCart, 'r');
    assert.equal(retiroSummary.total, 33840);
    assert.equal(retiroSummary.totalFormateado, '$33.840');
    assert.equal(retiroSummary.cantidad, 3);
    assert.equal(retiroSummary.tieneCombo, false);
    assert.equal(retiroSummary.notaCombo, false);

    const deliverySummary = calcularResumenPedido(CATALOG, controlCart, 'd');
    assert.equal(deliverySummary.total, 45360);
    assert.equal(deliverySummary.totalFormateado, '$45.360');
    assert.equal(deliverySummary.cantidad, 3);
    assert.equal(deliverySummary.tieneCombo, false);
    assert.equal(deliverySummary.notaCombo, false);
  });

  it('verifies individual pot prices and ARS formatting', () => {
    assert.equal(SIZE_PRICES.q.retiro, 9360);
    assert.equal(SIZE_PRICES.q.delivery, 12960);
    assert.equal(SIZE_PRICES.m.retiro, 15120);
    assert.equal(SIZE_PRICES.m.delivery, 19440);
    assert.equal(pesos(9360), '$9.360');
    assert.equal(pesos(67400), '$67.400');
  });

  it('supports Chocolate Dubai and Menta granizada at standard 1/4 kg and 1/2 kg pricing', () => {
    const dubaiQuarter = parsearClaveCarrito(CATALOG, 'h|dubai|q', 'r');
    assert.equal(dubaiQuarter.nombre, 'Chocolate Dubai');
    assert.equal(dubaiQuarter.unitPrice, 9360);
    assert.equal(dubaiQuarter.pote, '/imagenes/pote-dubai-cuarto.png');

    const dubaiHalfDelivery = parsearClaveCarrito(CATALOG, 'h|dubai|m', 'd');
    assert.equal(dubaiHalfDelivery.unitPrice, 19440);
    assert.equal(dubaiHalfDelivery.pote, '/imagenes/pote-dubai-medio.png');

    const mentaQuarterDelivery = parsearClaveCarrito(CATALOG, 'h|menta|q', 'd');
    assert.equal(mentaQuarterDelivery.nombre, 'Menta granizada');
    assert.equal(mentaQuarterDelivery.unitPrice, 12960);
    assert.equal(mentaQuarterDelivery.pote, '/imagenes/pote-menta-cuarto.png');

    const mentaHalfRetiro = parsearClaveCarrito(CATALOG, 'h|menta|m', 'r');
    assert.equal(mentaHalfRetiro.unitPrice, 15120);
    assert.equal(mentaHalfRetiro.pote, '/imagenes/pote-menta-medio.png');

    assert.deepEqual(
      CATALOG.voteCandidates.map((c) => c.id),
      ['pistacho', 'avellanas', 'ddl']
    );
  });

  it('validates combo pricing, flavor splits, and delivery combo shipping flag', () => {
    assert.equal(COMBOS.deg.price, 16800);
    assert.equal(COMBOS.sem.price, 27200);
    assert.equal(COMBOS.club.price, 67400);
    assert.deepEqual(
      [COMBOS.deg.savingsLabel, COMBOS.sem.savingsLabel, COMBOS.club.savingsLabel],
      ['Ahorrás $1.920.', 'Ahorrás $3.040.', 'ahorrás $7.480']
    );

    const degLine = parsearClaveCarrito(CATALOG, 'c|deg|1', 'r');
    assert.equal(degLine.unitPrice, 16800);
    assert.equal(degLine.det, '1 Chocolate y 1 Cookies & Cream, 1/4 kg');

    const semAllCookies = parsearClaveCarrito(CATALOG, 'c|sem|0', 'r');
    assert.equal(semAllCookies.unitPrice, 27200);
    assert.equal(semAllCookies.det, '2 Cookies & Cream, 1/2 kg');

    const clubSplit = parsearClaveCarrito(CATALOG, 'c|club|5', 'd');
    assert.equal(clubSplit.unitPrice, 67400);
    assert.equal(clubSplit.det, '5 Chocolate y 3 Cookies & Cream, 1/4 kg');

    const comboCart = {
      'c|deg|1': 1,
      'c|sem|2': 1,
      'c|club|4': 1,
    };

    const retiroCombos = calcularResumenPedido(CATALOG, comboCart, 'r');
    assert.equal(retiroCombos.total, 16800 + 27200 + 67400);
    assert.equal(retiroCombos.tieneCombo, true);
    assert.equal(retiroCombos.notaCombo, false);

    const deliveryCombos = calcularResumenPedido(CATALOG, comboCart, 'd');
    assert.equal(deliveryCombos.total, 16800 + 27200 + 67400);
    assert.equal(deliveryCombos.tieneCombo, true);
    assert.equal(deliveryCombos.notaCombo, true);

    assert.throws(
      () => parsearClaveCarrito(CATALOG, 'c|deg|0', 'r'),
      CatalogValidationError
    );
    assert.throws(
      () => parsearClaveCarrito(CATALOG, 'c|deg|2', 'r'),
      CatalogValidationError
    );
    assert.throws(
      () => parsearClaveCarrito(CATALOG, 'c|sem|3', 'r'),
      CatalogValidationError
    );
    assert.throws(
      () => parsearClaveCarrito(CATALOG, 'c|club|9', 'r'),
      CatalogValidationError
    );
    assert.throws(
      () => parsearClaveCarrito(CATALOG, 'c|club|-1', 'r'),
      CatalogValidationError
    );
  });

  it('rejects Frutilla (Próximamente) and malformed cart keys or quantities', () => {
    assert.throws(
      () => parsearClaveCarrito(CATALOG, 'h|frutilla|q', 'r'),
      CatalogValidationError
    );
    assert.throws(
      () => calcularResumenPedido(CATALOG, { 'h|frutilla|m': 1 }, 'd'),
      CatalogValidationError
    );
    assert.throws(
      () => parsearClaveCarrito(CATALOG, 'h|vainilla|q', 'r'),
      CatalogValidationError
    );
    assert.throws(
      () => parsearClaveCarrito(CATALOG, 'x|choco|q', 'r'),
      CatalogValidationError
    );
    assert.throws(
      () => calcularResumenPedido(CATALOG, { 'h|choco|q': 0 }, 'r'),
      CatalogValidationError
    );
    assert.throws(
      () => calcularResumenPedido(CATALOG, { 'h|choco|q': -2 }, 'r'),
      CatalogValidationError
    );
    assert.throws(
      () => calcularResumenPedido(CATALOG, {}, 'r'),
      CatalogValidationError
    );

    const sanitized = sanitizeStoredCart(CATALOG, {
      'h|cookies|m': 1,
      'h|frutilla|q': 2,
      'c|deg|2': 1,
      'c|club|6': 1,
    });
    assert.deepEqual(sanitized, {
      'h|cookies|m': 1,
      'c|club|6': 1,
    });
  });

  it('uses "Avellanas y cacao" instead of "Nutella" in voting candidates and builds clean WhatsApp order URLs', () => {
    const candidateNames = VOTE_CANDIDATES.map((c) => c.name);
    assert.ok(candidateNames.includes('Avellanas y cacao'));
    assert.ok(!candidateNames.some((name) => name.toLowerCase().includes('nutella')));

    const avellanas = VOTE_CANDIDATES.find((c) => c.id === 'avellanas');
    assert.equal(avellanas?.image, '/imagenes/voto-nutella.png');

    const summary = calcularResumenPedido(CATALOG,
      {
        'h|cookies|m': 1,
        'c|sem|1': 1,
      },
      'd'
    );

    const waUrl = buildOrderWhatsappUrl({
      orderNumber: 12,
      customerName: 'Juampi',
      customerPhone: '351 555-1234',
      deliveryMode: 'd',
      customerAddress: 'Av. Hipólito Yrigoyen 123',
      customerNote: 'Timbre 4B',
      lineas: summary.lineas,
      totalFormateado: summary.totalFormateado,
      tieneCombo: summary.tieneCombo,
    });

    assert.ok(waUrl.startsWith(`https://wa.me/${CONTACT_CONFIG.whatsappE164}?text=`));
    assert.equal(CONTACT_CONFIG.whatsappE164, '5493516598216');

    const parsedUrl = new URL(waUrl);
    const decodedText = parsedUrl.searchParams.get('text') ?? '';
    assert.ok(decodedText.startsWith('Hola PROTENICE! Hice el pedido #12:'));
    assert.ok(decodedText.includes('Nombre: Juampi'));
    assert.ok(decodedText.includes('WhatsApp: 351 555-1234'));
    assert.ok(decodedText.includes('Av. Hipólito Yrigoyen 123'));
    assert.ok(decodedText.includes('1 x Cookies & Cream (1/2 kg): $19.440'));
    assert.ok(decodedText.includes('1 x Pack Semana Fit (1 Chocolate y 1 Cookies & Cream, 1/2 kg): $27.200'));
    assert.ok(decodedText.includes('Nota: Timbre 4B'));
    assert.ok(decodedText.includes(`Total: ${summary.totalFormateado}`));
    assert.ok(decodedText.includes('El envío de los combos se coordina por mensaje.'));
  });

  it('contains zero prohibited marketing phrases or retired local-database references in src/', () => {
    const srcRoot = path.resolve(__dirname, '..', 'src');
    const collectFiles = (dir: string): string[] => {
      const entries = fs.readdirSync(dir, { withFileTypes: true });
      return entries.flatMap((entry) => {
        const fullPath = path.join(dir, entry.name);
        return entry.isDirectory() ? collectFiles(fullPath) : [fullPath];
      });
    };

    const bannedPatterns = [
      /0%\s*az[uú]car/i,
      /sin\s+culpa/i,
      /100%\s*proteico/i,
      /bad\s+ice\s+cream/i,
      /node:sqlite/i,
      /ADMIN_PASSWORD/,
    ];

    for (const filePath of collectFiles(srcRoot)) {
      const content = fs.readFileSync(filePath, 'utf8');
      for (const pattern of bannedPatterns) {
        assert.equal(
          pattern.test(content),
          false,
          `Unexpected prohibited pattern ${pattern} in ${filePath}`
        );
      }
    }
  });
});
