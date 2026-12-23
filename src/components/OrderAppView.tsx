'use client';

import React, { useRef, useState } from 'react';
import {
  buildOrderWhatsappUrl,
  COMBO_IDS,
  COMBOS,
  ComboId,
  DeliveryMode,
  FLAVOR_MAP,
  FLAVORS,
  FlavorId,
  MAX_LINE_QUANTITY,
  OrderSummaryLine,
  parsearClaveCarrito,
  pesos,
  SIZE_PRICES,
  SizeId,
} from '@/config/catalogo';
import {
  BackArrowIcon,
  BagIcon,
  CheckIcon,
  PRIMARY_BTN_STYLE,
  SECONDARY_BTN_STYLE,
} from './PixelIcons';

export type StoreStep = 'menu' | 'ficha' | 'carrito' | 'datos' | 'listo';

export type ProductDetailState =
  | {
      kind: 'h';
      id: FlavorId;
      tam: SizeId;
      n: number;
    }
  | {
      kind: 'c';
      id: ComboId;
      ch: number;
      n: number;
    };

export interface ConfirmedOrderSnapshot {
  texto: string;
  lineas: OrderSummaryLine[];
  total: string;
  notaCombo: boolean;
  whatsappUrl: string;
}

interface FormErrors {
  nom?: string;
  tel?: string;
  dir?: string;
}

const ACTIVE_BORDER = '#0A1F3A';
const INACTIVE_BORDER = '#8FC3DF';

const STEPPER_BTN_STYLE: React.CSSProperties = {
  width: 44,
  height: 44,
  border: '2px solid #3FA9D8',
  borderRadius: 10,
  background: '#020A12',
  boxShadow: 'inset 0 0 12px -1px rgba(111,214,255,0.7)',
  color: '#EEF3FA',
  font: '600 20px/1 Inter, sans-serif',
  cursor: 'pointer',
  padding: 0,
};

const INPUT_STYLE: React.CSSProperties = {
  width: '100%',
  boxSizing: 'border-box',
  minHeight: 54,
  padding: '12px 16px',
  border: '2px solid #4B7C9C',
  borderRadius: 12,
  background: '#FFFFFF',
  color: '#0A1F3A',
  font: '500 17px/1.3 Inter, sans-serif',
};

export interface OrderAppViewProps {
  step: StoreStep;
  modo: DeliveryMode;
  lineas: OrderSummaryLine[];
  cantidad: number;
  totalFormateado: string;
  tieneCombo: boolean;
  notaCombo: boolean;
  detail: ProductDetailState | null;
  confirmedOrder: ConfirmedOrderSnapshot | null;
  onChangeMode: (nextMode: DeliveryMode) => void;
  onNavigateStep: (nextStep: StoreStep) => void;
  onBack: () => void;
  onExitToLanding: () => void;
  onOpenFlavorDetail: (flavorId: FlavorId) => void;
  onOpenComboDetail: (comboId: ComboId) => void;
  onUpdateDetail: (nextDetail: ProductDetailState) => void;
  onAdjustCartItem: (key: string, delta: number) => void;
  onConfirmOrder: (snapshot: ConfirmedOrderSnapshot) => void;
}

export function OrderAppView({
  step,
  modo,
  lineas,
  cantidad,
  totalFormateado,
  tieneCombo,
  notaCombo,
  detail,
  confirmedOrder,
  onChangeMode,
  onNavigateStep,
  onBack,
  onExitToLanding,
  onOpenFlavorDetail,
  onOpenComboDetail,
  onUpdateDetail,
  onAdjustCartItem,
  onConfirmOrder,
}: OrderAppViewProps) {
  const [nom, setNom] = useState('');
  const [tel, setTel] = useState('');
  const [calle, setCalle] = useState('');
  const [nota, setNota] = useState('');
  const [errors, setErrors] = useState<FormErrors>({});
  const isConfirmingRef = useRef(false);

  const isRetiro = modo === 'r';
  const backButtonLabel =
    step === 'ficha' || step === 'carrito' || step === 'datos' ? 'Volver' : 'Salir';

  const verMenu = step === 'menu' || step === 'carrito';
  const verFicha = step === 'ficha' && detail !== null;
  const verDatos = step === 'datos';
  const verListo = step === 'listo' && confirmedOrder !== null;
  const verLado = step !== 'listo';
  const verBarra = step === 'menu' && cantidad > 0;

  const textoModo = isRetiro
    ? 'Lo pasás a buscar por la puerta y pagás en efectivo.'
    : 'Te lo llevamos dentro de Córdoba Capital, a precio de delivery.';

  const textoPago = isRetiro
    ? 'Pagás en efectivo cuando lo retirás. Te escribimos por WhatsApp para coordinar el horario.'
    : 'Te escribimos por WhatsApp para coordinar la entrega y el pago.';

  const handleConfirm = () => {
    if (isConfirmingRef.current || lineas.length === 0) {
      return;
    }

    const nextErrors: FormErrors = {};
    const cleanName = nom.trim();
    const digitsOnly = tel.replace(/\D/g, '');
    const cleanAddress = calle.trim();

    if (!cleanName) {
      nextErrors.nom = 'Decinos tu nombre.';
    }
    if (digitsOnly.length < 8) {
      nextErrors.tel = 'Poné tu WhatsApp con la característica.';
    }
    if (modo === 'd' && !cleanAddress) {
      nextErrors.dir = 'Decinos a dónde lo llevamos.';
    }

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      return;
    }

    isConfirmingRef.current = true;
    try {
      const whatsappUrl = buildOrderWhatsappUrl({
        customerName: cleanName,
        customerPhone: tel.trim(),
        deliveryMode: modo,
        customerAddress: cleanAddress,
        customerNote: nota.trim(),
        lineas,
        totalFormateado,
        tieneCombo,
      });

      const snapshot: ConfirmedOrderSnapshot = {
        texto: `Gracias, ${cleanName}. Te escribimos por WhatsApp para coordinar ${
          isRetiro ? 'el retiro.' : 'la entrega.'
        }`,
        lineas,
        total: totalFormateado,
        notaCombo,
        whatsappUrl,
      };

      setErrors({});
      setNota('');
      onConfirmOrder(snapshot);
    } finally {
      isConfirmingRef.current = false;
    }
  };

  return (
    <div className="app">
      <header style={{ borderBottom: '2px solid #1B2435' }}>
        <div
          style={{
            maxWidth: 1280,
            margin: '0 auto',
            padding: '14px 24px',
            boxSizing: 'border-box',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 16,
          }}
        >
          <button
            type="button"
            className="b"
            onClick={() => {
              setErrors({});
              onBack();
            }}
            style={{
              ...SECONDARY_BTN_STYLE,
              minHeight: 46,
              padding: '10px 16px',
              fontSize: 16,
            }}
          >
            <BackArrowIcon />
            {backButtonLabel}
          </button>
          <img
            src="/imagenes/logo-letras.png"
            alt="PROTENICE"
            style={{ width: 142, height: 36 }}
          />
        </div>
      </header>

      <main className="cuerpo">
        <div className={`centro${step === 'carrito' ? ' tapado' : ''}`}>
          {verMenu && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 26 }}>
              <div
                style={{
                  display: 'flex',
                  flexWrap: 'wrap',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: '18px 28px',
                }}
              >
                <h1
                  style={{
                    margin: 0,
                    fontFamily: "'Space Grotesk', Inter, sans-serif",
                    fontWeight: 700,
                    textTransform: 'uppercase',
                    letterSpacing: '-0.035em',
                    textWrap: 'balance',
                    fontSize: 'clamp(30px, 3.9vw, 50px)',
                    lineHeight: 1.04,
                    color: '#6FD6FF',
                  }}
                >
                  Armá tu pedido
                </h1>

                <div
                  role="group"
                  aria-label="Forma de entrega"
                  style={{
                    flex: '0 1 380px',
                    minWidth: 'min(100%, 300px)',
                    display: 'grid',
                    gridTemplateColumns: 'repeat(2, minmax(0, 1fr))',
                    gap: 6,
                    padding: 6,
                    borderRadius: 16,
                    background: '#16304F',
                  }}
                >
                  <button
                    type="button"
                    className="b"
                    onClick={() => onChangeMode('r')}
                    aria-pressed={isRetiro}
                    style={{
                      minHeight: 46,
                      border: 0,
                      borderRadius: 12,
                      font: '600 17px/1.2 Inter, sans-serif',
                      cursor: 'pointer',
                      background: isRetiro ? '#FFB51F' : 'transparent',
                      color: isRetiro ? '#15100A' : '#EEF3FA',
                    }}
                  >
                    Retiro
                  </button>
                  <button
                    type="button"
                    className="b"
                    onClick={() => onChangeMode('d')}
                    aria-pressed={!isRetiro}
                    style={{
                      minHeight: 46,
                      border: 0,
                      borderRadius: 12,
                      font: '600 17px/1.2 Inter, sans-serif',
                      cursor: 'pointer',
                      background: !isRetiro ? '#FFB51F' : 'transparent',
                      color: !isRetiro ? '#15100A' : '#EEF3FA',
                    }}
                  >
                    Delivery
                  </button>
                </div>
              </div>

              <p role="status" style={{ margin: '-10px 0 0', color: '#C9D8E8' }}>
                {textoModo}
              </p>

              <h2
                style={{
                  margin: 0,
                  fontFamily: "'Space Grotesk', Inter, sans-serif",
                  fontWeight: 700,
                  textTransform: 'uppercase',
                  letterSpacing: '-0.035em',
                  textWrap: 'balance',
                  fontSize: 'clamp(25px, 2.6vw, 34px)',
                  lineHeight: 1.06,
                }}
              >
                Helados
              </h2>

              <div className="lista">
                {FLAVORS.map((flavor) => {
                  const baseQuarterPrice = isRetiro
                    ? SIZE_PRICES.q.retiro
                    : SIZE_PRICES.q.delivery;
                  return (
                    <button
                      key={flavor.id}
                      type="button"
                      className="b f-hielo"
                      onClick={() => onOpenFlavorDetail(flavor.id)}
                      disabled={!flavor.available}
                      style={{
                        width: '100%',
                        border: 0,
                        textAlign: 'left',
                        cursor: flavor.available ? 'pointer' : 'default',
                        color: '#0A1F3A',
                        font: '400 17px/1.35 Inter, sans-serif',
                        borderRadius: 20,
                        padding: '14px 16px 14px 14px',
                        display: 'flex',
                        alignItems: 'center',
                        gap: 14,
                      }}
                    >
                      <span
                        style={{
                          position: 'relative',
                          flex: 'none',
                          width: 152,
                          height: 128,
                          opacity: flavor.available ? 1 : 0.45,
                        }}
                      >
                        <img
                          src={flavor.pots.q}
                          alt=""
                          style={{
                            position: 'absolute',
                            left: 0,
                            bottom: 0,
                            width: 112,
                            height: 'auto',
                          }}
                        />
                        <img
                          src={flavor.characterImage}
                          alt=""
                          style={{
                            position: 'absolute',
                            right: 0,
                            bottom: 0,
                            width: 66,
                            height: 'auto',
                          }}
                        />
                      </span>

                      <span
                        style={{
                          flex: '1 1 0',
                          minWidth: 0,
                          display: 'flex',
                          flexDirection: 'column',
                          gap: 5,
                        }}
                      >
                        <span
                          style={{
                            fontFamily: "'Space Grotesk', Inter, sans-serif",
                            fontWeight: 700,
                            letterSpacing: '-0.03em',
                            lineHeight: 1.15,
                            fontSize: 23,
                          }}
                        >
                          {flavor.name}
                        </span>
                        <span style={{ fontSize: 16, lineHeight: 1.4, color: '#27435F' }}>
                          {flavor.available ? flavor.description : 'Todavía no está a la venta.'}
                        </span>
                        <span
                          style={{
                            alignSelf: 'flex-start',
                            marginTop: 3,
                            padding: '3px 10px',
                            borderRadius: 8,
                            background: '#FFB51F',
                            fontWeight: 600,
                            fontSize: 17,
                            color: '#0A1F3A',
                          }}
                        >
                          {flavor.available
                            ? `Desde ${pesos(baseQuarterPrice)}`
                            : 'Próximamente'}
                        </span>
                      </span>
                    </button>
                  );
                })}
              </div>

              <h2
                style={{
                  margin: 0,
                  fontFamily: "'Space Grotesk', Inter, sans-serif",
                  fontWeight: 700,
                  textTransform: 'uppercase',
                  letterSpacing: '-0.035em',
                  textWrap: 'balance',
                  fontSize: 'clamp(25px, 2.6vw, 34px)',
                  lineHeight: 1.06,
                  paddingTop: 8,
                }}
              >
                Combos
              </h2>

              <div className="lista">
                {COMBO_IDS.map((comboId) => {
                  const combo = COMBOS[comboId];
                  const potSize: SizeId = comboId === 'sem' ? 'm' : 'q';
                  return (
                    <button
                      key={combo.id}
                      type="button"
                      className="b f-ambar"
                      onClick={() => onOpenComboDetail(combo.id)}
                      style={{
                        width: '100%',
                        border: 0,
                        textAlign: 'left',
                        cursor: 'pointer',
                        color: '#0A1F3A',
                        font: '400 17px/1.35 Inter, sans-serif',
                        borderRadius: 20,
                        padding: '14px 16px 14px 14px',
                        display: 'flex',
                        alignItems: 'center',
                        gap: 14,
                      }}
                    >
                      <span
                        style={{
                          position: 'relative',
                          flex: 'none',
                          width: 152,
                          height: 128,
                        }}
                      >
                        <img
                          src={FLAVOR_MAP.choco.pots[potSize]}
                          alt=""
                          style={{
                            position: 'absolute',
                            left: 0,
                            bottom: 8,
                            width: 86,
                            height: 'auto',
                          }}
                        />
                        <img
                          src={FLAVOR_MAP.cookies.pots[potSize]}
                          alt=""
                          style={{
                            position: 'absolute',
                            right: 0,
                            bottom: 0,
                            width: 86,
                            height: 'auto',
                          }}
                        />
                      </span>

                      <span
                        style={{
                          flex: '1 1 0',
                          minWidth: 0,
                          display: 'flex',
                          flexDirection: 'column',
                          gap: 5,
                        }}
                      >
                        <span
                          style={{
                            fontFamily: "'Space Grotesk', Inter, sans-serif",
                            fontWeight: 700,
                            letterSpacing: '-0.03em',
                            lineHeight: 1.15,
                            fontSize: 23,
                          }}
                        >
                          {combo.name}
                        </span>
                        <span style={{ fontSize: 16, lineHeight: 1.4, color: '#27435F' }}>
                          {combo.storeDescription}
                        </span>
                        <span
                          style={{
                            alignSelf: 'flex-start',
                            marginTop: 3,
                            padding: '3px 10px',
                            borderRadius: 8,
                            background: '#FFFFFF',
                            fontWeight: 600,
                            fontSize: 17,
                            color: '#0A1F3A',
                          }}
                        >
                          {pesos(combo.price)}
                        </span>
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {verFicha && detail && (() => {
            const isHelado = detail.kind === 'h';
            const cartKey = isHelado
              ? `h|${detail.id}|${detail.tam}`
              : `c|${detail.id}|${detail.ch}`;
            const parsed = parsearClaveCarrito(cartKey, modo);
            const flavor = isHelado ? FLAVOR_MAP[detail.id] : null;
            const combo = !isHelado ? COMBOS[detail.id] : null;
            const comboPotSize: SizeId = combo?.id === 'sem' ? 'm' : 'q';

            const img1 = isHelado && flavor
              ? flavor.pots[detail.tam]
              : FLAVOR_MAP.choco.pots[comboPotSize];
            const img2 = isHelado && flavor
              ? flavor.characterImage
              : FLAVOR_MAP.cookies.pots[comboPotSize];
            const alt1 = `Pote de telgopor con helado de ${
              isHelado && flavor ? flavor.name : 'Chocolate'
            }`;
            const alt2 =
              isHelado && flavor
                ? flavor.characterAlt
                : 'Pote de telgopor con helado de Cookies & Cream';

            return (
              <div
                className={isHelado ? 'f-hielo' : 'f-ambar'}
                style={{
                  color: '#0A1F3A',
                  borderRadius: 24,
                  padding: 'clamp(20px, 3vw, 40px) clamp(20px, 3vw, 40px) 56px',
                  display: 'flex',
                  flexWrap: 'wrap',
                  gap: '24px 40px',
                  alignItems: 'center',
                }}
              >
                <div className="foto">
                  <div className="duo">
                    <img
                      src={img1}
                      alt={alt1}
                      style={{
                        width: isHelado ? '62%' : '54%',
                        marginRight: isHelado ? '-7%' : '-6%',
                      }}
                    />
                    <img
                      src={img2}
                      alt={alt2}
                      style={{
                        position: 'relative',
                        width: isHelado ? '42%' : '54%',
                      }}
                    />
                  </div>
                </div>

                <div
                  style={{
                    flex: '1 1 320px',
                    minWidth: 0,
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 22,
                  }}
                >
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                    <h1
                      style={{
                        margin: 0,
                        fontFamily: "'Space Grotesk', Inter, sans-serif",
                        fontWeight: 700,
                        textTransform: 'uppercase',
                        letterSpacing: '-0.035em',
                        textWrap: 'balance',
                        fontSize: 'clamp(30px, 3.9vw, 50px)',
                        lineHeight: 1.04,
                        color: '#0A1F3A',
                      }}
                    >
                      {parsed.nombre}
                    </h1>
                    <p style={{ margin: 0, fontSize: 18, color: '#27435F' }}>
                      {isHelado && flavor
                        ? flavor.description
                        : combo?.storeDescription}
                    </p>
                  </div>

                  {isHelado && flavor && (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                      <p style={{ margin: 0, fontWeight: 600, fontSize: 18 }}>Tamaño</p>
                      {(['q', 'm'] as const).map((sizeId) => {
                        const s = SIZE_PRICES[sizeId];
                        const isSelected = detail.tam === sizeId;
                        const sizePrice = isRetiro ? s.retiro : s.delivery;
                        return (
                          <button
                            key={sizeId}
                            type="button"
                            className="b op"
                            onClick={() => onUpdateDetail({ ...detail, tam: sizeId })}
                            aria-pressed={isSelected}
                            style={{
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'space-between',
                              gap: 12,
                              textAlign: 'left',
                              minHeight: 70,
                              padding: '10px 14px 10px 18px',
                              borderRadius: 14,
                              background: '#F4FBFF',
                              color: '#0A1F3A',
                              font: '500 17px/1.35 Inter, sans-serif',
                              cursor: 'pointer',
                              border: `3px solid ${isSelected ? ACTIVE_BORDER : INACTIVE_BORDER}`,
                            }}
                          >
                            <img
                              src={flavor.pots[sizeId]}
                              alt=""
                              style={{
                                flex: 'none',
                                width: sizeId === 'q' ? 44 : 54,
                                height: 'auto',
                              }}
                            />
                            <span
                              style={{
                                flex: '1 1 0',
                                minWidth: 0,
                                display: 'flex',
                                flexDirection: 'column',
                              }}
                            >
                              <span style={{ fontWeight: 600, fontSize: 20 }}>{s.label}</span>
                              <span style={{ fontSize: 16, color: '#27435F' }}>
                                {s.proteinLabel}
                              </span>
                            </span>
                            <span
                              style={{
                                fontFamily: "'Space Grotesk', Inter, sans-serif",
                                fontWeight: 700,
                                letterSpacing: '-0.03em',
                                lineHeight: 1.15,
                                fontSize: 24,
                              }}
                            >
                              {pesos(sizePrice)}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  )}

                  {!isHelado && combo && combo.allowMix && (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                      <p style={{ margin: 0, fontWeight: 600, fontSize: 18 }}>
                        Repartí los {combo.potCount} potes de {combo.sizeLabel}
                      </p>

                      {(
                        [
                          {
                            label: 'Chocolate',
                            count: detail.ch,
                            deltaOnPlus: 1,
                          },
                          {
                            label: 'Cookies & Cream',
                            count: combo.potCount - detail.ch,
                            deltaOnPlus: -1,
                          },
                        ] as const
                      ).map((row) => {
                        const isMin = row.count === 0;
                        const isMax = row.count === combo.potCount;
                        return (
                          <div
                            key={row.label}
                            style={{
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'space-between',
                              gap: 12,
                              textAlign: 'left',
                              minHeight: 70,
                              padding: '10px 14px 10px 18px',
                              borderRadius: 14,
                              background: '#F4FBFF',
                              color: '#0A1F3A',
                              font: '500 17px/1.35 Inter, sans-serif',
                              border: '3px solid #7FB9D8',
                            }}
                          >
                            <span style={{ fontWeight: 600, fontSize: 18 }}>{row.label}</span>
                            <span style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                              <button
                                type="button"
                                className="b"
                                aria-label={`Un pote menos de ${row.label}`}
                                disabled={isMin}
                                onClick={() =>
                                  onUpdateDetail({
                                    ...detail,
                                    ch: Math.min(
                                      combo.potCount,
                                      Math.max(0, detail.ch - row.deltaOnPlus)
                                    ),
                                  })
                                }
                                style={{
                                  ...STEPPER_BTN_STYLE,
                                  opacity: isMin ? 0.4 : 1,
                                }}
                              >
                                −
                              </button>
                              <span
                                style={{
                                  minWidth: 24,
                                  textAlign: 'center',
                                  fontWeight: 600,
                                  fontSize: 18,
                                }}
                              >
                                {row.count}
                              </span>
                              <button
                                type="button"
                                className="b"
                                aria-label={`Un pote más de ${row.label}`}
                                disabled={isMax}
                                onClick={() =>
                                  onUpdateDetail({
                                    ...detail,
                                    ch: Math.min(
                                      combo.potCount,
                                      Math.max(0, detail.ch + row.deltaOnPlus)
                                    ),
                                  })
                                }
                                style={{
                                  ...STEPPER_BTN_STYLE,
                                  opacity: isMax ? 0.4 : 1,
                                }}
                              >
                                +
                              </button>
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  )}

                  <div
                    style={{
                      display: 'flex',
                      flexWrap: 'wrap',
                      alignItems: 'center',
                      gap: 14,
                    }}
                  >
                    <div
                      role="group"
                      aria-label="Cantidad"
                      style={{ display: 'flex', alignItems: 'center', gap: 8 }}
                    >
                      <button
                        type="button"
                        className="b"
                        aria-label="Uno menos"
                        onClick={() =>
                          onUpdateDetail({
                            ...detail,
                            n: Math.max(1, detail.n - 1),
                          })
                        }
                        style={{ ...STEPPER_BTN_STYLE, height: 54 }}
                      >
                        −
                      </button>
                      <span
                        aria-live="polite"
                        style={{
                          minWidth: 28,
                          textAlign: 'center',
                          fontWeight: 600,
                          fontSize: 20,
                        }}
                      >
                        {detail.n}
                      </span>
                      <button
                        type="button"
                        className="b"
                        aria-label="Uno más"
                        onClick={() =>
                          onUpdateDetail({
                            ...detail,
                            n: Math.min(MAX_LINE_QUANTITY, detail.n + 1),
                          })
                        }
                        style={{ ...STEPPER_BTN_STYLE, height: 54 }}
                      >
                        +
                      </button>
                    </div>

                    <button
                      type="button"
                      className="b"
                      onClick={() => {
                        onAdjustCartItem(cartKey, detail.n);
                        onNavigateStep('menu');
                      }}
                      style={{ ...PRIMARY_BTN_STYLE, flex: '1 1 190px' }}
                    >
                      <BagIcon />
                      <span>Agregar {pesos(parsed.unitPrice * detail.n)}</span>
                    </button>
                  </div>
                </div>
              </div>
            );
          })()}

          {verDatos && (
            <div
              className="f-hielo"
              style={{
                color: '#0A1F3A',
                borderRadius: 24,
                padding: 'clamp(24px, 3vw, 40px) clamp(20px, 3vw, 40px) 60px',
                display: 'flex',
                flexDirection: 'column',
                gap: 20,
              }}
            >
              <h1
                style={{
                  margin: 0,
                  fontFamily: "'Space Grotesk', Inter, sans-serif",
                  fontWeight: 700,
                  textTransform: 'uppercase',
                  letterSpacing: '-0.035em',
                  textWrap: 'balance',
                  fontSize: 'clamp(30px, 3.9vw, 50px)',
                  lineHeight: 1.04,
                  color: '#0A4C86',
                }}
              >
                Tus datos
              </h1>

              <div
                role="group"
                aria-label="Forma de entrega"
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(2, minmax(0, 1fr))',
                  gap: 12,
                }}
              >
                <button
                  type="button"
                  className="op"
                  onClick={() => onChangeMode('r')}
                  aria-pressed={isRetiro}
                  style={{
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'flex-start',
                    gap: 2,
                    textAlign: 'left',
                    minHeight: 78,
                    minWidth: 0,
                    padding: '12px 16px',
                    borderRadius: 14,
                    background: '#F4FBFF',
                    color: '#0A1F3A',
                    font: '500 17px/1.35 Inter, sans-serif',
                    cursor: 'pointer',
                    border: `3px solid ${isRetiro ? ACTIVE_BORDER : INACTIVE_BORDER}`,
                  }}
                >
                  <span style={{ fontWeight: 600 }}>Retiro</span>
                  <span style={{ fontSize: 15, color: '#27435F' }}>En puerta, efectivo</span>
                </button>
                <button
                  type="button"
                  className="op"
                  onClick={() => onChangeMode('d')}
                  aria-pressed={!isRetiro}
                  style={{
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'flex-start',
                    gap: 2,
                    textAlign: 'left',
                    minHeight: 78,
                    minWidth: 0,
                    padding: '12px 16px',
                    borderRadius: 14,
                    background: '#F4FBFF',
                    color: '#0A1F3A',
                    font: '500 17px/1.35 Inter, sans-serif',
                    cursor: 'pointer',
                    border: `3px solid ${!isRetiro ? ACTIVE_BORDER : INACTIVE_BORDER}`,
                  }}
                >
                  <span style={{ fontWeight: 600 }}>Delivery</span>
                  <span style={{ fontSize: 15, color: '#27435F' }}>Córdoba Capital</span>
                </button>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                <label htmlFor="nom" style={{ fontWeight: 600 }}>
                  Nombre
                </label>
                <input
                  id="nom"
                  type="text"
                  autoComplete="name"
                  value={nom}
                  onChange={(e) => {
                    setNom(e.target.value);
                    if (errors.nom) {
                      setErrors((prev) => ({ ...prev, nom: undefined }));
                    }
                  }}
                  style={INPUT_STYLE}
                />
                {errors.nom ? (
                  <p
                    role="alert"
                    style={{ margin: 0, fontWeight: 600, color: '#A3202F', fontSize: 16 }}
                  >
                    {errors.nom}
                  </p>
                ) : null}
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                <label htmlFor="tel" style={{ fontWeight: 600 }}>
                  WhatsApp
                </label>
                <input
                  id="tel"
                  type="tel"
                  inputMode="tel"
                  autoComplete="tel"
                  value={tel}
                  onChange={(e) => {
                    setTel(e.target.value);
                    if (errors.tel) {
                      setErrors((prev) => ({ ...prev, tel: undefined }));
                    }
                  }}
                  style={INPUT_STYLE}
                />
                {errors.tel ? (
                  <p
                    role="alert"
                    style={{ margin: 0, fontWeight: 600, color: '#A3202F', fontSize: 16 }}
                  >
                    {errors.tel}
                  </p>
                ) : null}
              </div>

              {!isRetiro && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                  <label htmlFor="dir" style={{ fontWeight: 600 }}>
                    Dirección en Córdoba Capital
                  </label>
                  <input
                    id="dir"
                    type="text"
                    autoComplete="street-address"
                    value={calle}
                    onChange={(e) => {
                      setCalle(e.target.value);
                      if (errors.dir) {
                        setErrors((prev) => ({ ...prev, dir: undefined }));
                      }
                    }}
                    style={INPUT_STYLE}
                  />
                  {errors.dir ? (
                    <p
                      role="alert"
                      style={{ margin: 0, fontWeight: 600, color: '#A3202F', fontSize: 16 }}
                    >
                      {errors.dir}
                    </p>
                  ) : null}
                </div>
              )}

              <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                <label htmlFor="nota" style={{ fontWeight: 600 }}>
                  Nota <span style={{ fontWeight: 400, color: '#27435F' }}>(opcional)</span>
                </label>
                <input
                  id="nota"
                  type="text"
                  value={nota}
                  onChange={(e) => setNota(e.target.value)}
                  style={INPUT_STYLE}
                />
              </div>

              <p style={{ margin: '6px 0 0', color: '#27435F' }}>{textoPago}</p>

              <button
                type="button"
                className="b"
                disabled={lineas.length === 0}
                onClick={handleConfirm}
                style={{
                  ...PRIMARY_BTN_STYLE,
                  width: '100%',
                  opacity: lineas.length === 0 ? 0.5 : 1,
                }}
              >
                <CheckIcon />
                <span>Confirmar pedido {totalFormateado}</span>
              </button>
            </div>
          )}

          {verListo && confirmedOrder && (
            <div
              className="f-ambar"
              style={{
                color: '#0A1F3A',
                borderRadius: 24,
                padding: 'clamp(28px, 4vw, 52px) clamp(20px, 4vw, 52px) 68px',
                display: 'flex',
                flexWrap: 'wrap',
                alignItems: 'center',
                gap: '24px 44px',
              }}
            >
              <div className="foto">
                <img
                  className="fl"
                  src="/imagenes/personaje-frutilla.png"
                  alt="Personaje rosa con los pulgares arriba"
                  style={{ width: '100%', maxWidth: 320, height: 'auto', objectFit: 'contain' }}
                />
              </div>

              <div
                style={{
                  flex: '1 1 340px',
                  minWidth: 0,
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 18,
                }}
              >
                <h1
                  role="status"
                  style={{
                    margin: 0,
                    fontFamily: "'Space Grotesk', Inter, sans-serif",
                    fontWeight: 700,
                    textTransform: 'uppercase',
                    letterSpacing: '-0.035em',
                    textWrap: 'balance',
                    fontSize: 'clamp(30px, 3.9vw, 50px)',
                    lineHeight: 1.04,
                  }}
                >
                  <span style={{ color: '#0A4C86' }}>¡Pedido confirmado!</span>
                </h1>

                <p style={{ margin: 0, fontSize: 18, color: '#27435F' }}>
                  {confirmedOrder.texto}
                </p>

                {confirmedOrder.lineas.map((line) => (
                  <div
                    key={line.key}
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      gap: 16,
                      paddingBottom: 12,
                      borderBottom: '2px solid rgba(10,31,58,0.22)',
                    }}
                  >
                    <span>
                      {line.n} x {line.nombre}
                      <span style={{ display: 'block', fontSize: 15, color: '#27435F' }}>
                        {line.det}
                      </span>
                    </span>
                    <span style={{ fontWeight: 600 }}>{line.precio}</span>
                  </div>
                ))}

                {confirmedOrder.notaCombo ? (
                  <p style={{ margin: 0, fontSize: 15, color: '#27435F' }}>
                    El envío de los combos se coordina por mensaje.
                  </p>
                ) : null}

                <div
                  style={{
                    display: 'flex',
                    alignItems: 'baseline',
                    justifyContent: 'space-between',
                  }}
                >
                  <span style={{ fontSize: 20, fontWeight: 500 }}>Total</span>
                  <span
                    style={{
                      fontFamily: "'Space Grotesk', Inter, sans-serif",
                      fontWeight: 700,
                      letterSpacing: '-0.03em',
                      lineHeight: 1.15,
                      fontSize: 38,
                      color: '#0A1F3A',
                    }}
                  >
                    {confirmedOrder.total}
                  </span>
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                  <a
                    href={confirmedOrder.whatsappUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="b"
                    style={{ ...PRIMARY_BTN_STYLE, width: '100%' }}
                  >
                    <CheckIcon />
                    <span>Enviar pedido por WhatsApp</span>
                  </a>

                  <button
                    type="button"
                    className="b"
                    onClick={onExitToLanding}
                    style={{ ...SECONDARY_BTN_STYLE, width: '100%' }}
                  >
                    Volver a la página
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>

        {verLado && (
          <aside
            aria-label="Carrito"
            className={`lado${step === 'carrito' ? ' ver' : ''}`}
          >
            <div
              className="f-ambar"
              style={{
                color: '#0A1F3A',
                borderRadius: 24,
                padding: '28px 24px 52px',
                display: 'flex',
                flexDirection: 'column',
                gap: 16,
              }}
            >
              <h2
                style={{
                  margin: 0,
                  fontFamily: "'Space Grotesk', Inter, sans-serif",
                  fontWeight: 700,
                  textTransform: 'uppercase',
                  letterSpacing: '-0.035em',
                  textWrap: 'balance',
                  fontSize: 'clamp(25px, 2.6vw, 34px)',
                  lineHeight: 1.06,
                  color: '#0A4C86',
                }}
              >
                Mi pedido
              </h2>

              {lineas.length === 0 ? (
                <p style={{ margin: 0, color: '#27435F' }}>
                  Todavía está vacío. Tocá un helado o un combo para elegir tamaño y sabores.
                </p>
              ) : (
                <>
                  {lineas.map((line) => {
                    const labelFull = `${line.nombre}, ${line.det}`;
                    return (
                      <div
                        key={line.key}
                        style={{
                          display: 'flex',
                          flexDirection: 'column',
                          gap: 10,
                          paddingBottom: 14,
                          borderBottom: '2px solid rgba(10,31,58,0.22)',
                        }}
                      >
                        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                          <img
                            src={line.pote}
                            alt=""
                            style={{ flex: 'none', width: 50, height: 'auto' }}
                          />
                          <span style={{ flex: '1 1 0', minWidth: 0, fontWeight: 600 }}>
                            {line.nombre}
                            <span
                              style={{
                                display: 'block',
                                fontWeight: 400,
                                fontSize: 15,
                                lineHeight: 1.4,
                                color: '#27435F',
                              }}
                            >
                              {line.det}
                            </span>
                          </span>
                          <span style={{ fontWeight: 600 }}>{line.precio}</span>
                        </div>

                        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                          <button
                            type="button"
                            className="b"
                            aria-label={`Quitar uno de ${labelFull}`}
                            onClick={() => onAdjustCartItem(line.key, -1)}
                            style={STEPPER_BTN_STYLE}
                          >
                            −
                          </button>
                          <span
                            style={{
                              minWidth: 26,
                              textAlign: 'center',
                              fontWeight: 600,
                            }}
                          >
                            {line.n}
                          </span>
                          <button
                            type="button"
                            className="b"
                            aria-label={`Sumar uno de ${labelFull}`}
                            onClick={() => onAdjustCartItem(line.key, 1)}
                            style={STEPPER_BTN_STYLE}
                          >
                            +
                          </button>
                        </div>
                      </div>
                    );
                  })}

                  <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                    <div
                      style={{
                        display: 'flex',
                        alignItems: 'baseline',
                        justifyContent: 'space-between',
                        gap: 12,
                      }}
                    >
                      <span style={{ fontWeight: 500 }}>
                        Total con {isRetiro ? 'retiro' : 'delivery'}
                      </span>
                      <span
                        style={{
                          fontFamily: "'Space Grotesk', Inter, sans-serif",
                          fontWeight: 700,
                          letterSpacing: '-0.03em',
                          lineHeight: 1.15,
                          fontSize: 36,
                          color: '#0A1F3A',
                        }}
                      >
                        {totalFormateado}
                      </span>
                    </div>

                    {notaCombo ? (
                      <p style={{ margin: 0, fontSize: 15, color: '#27435F' }}>
                        El envío de los combos se coordina por mensaje.
                      </p>
                    ) : null}

                    {step !== 'datos' ? (
                      <button
                        type="button"
                        className="b"
                        onClick={() => {
                          setErrors({});
                          onNavigateStep('datos');
                        }}
                        style={{ ...PRIMARY_BTN_STYLE, width: '100%' }}
                      >
                        Continuar
                      </button>
                    ) : null}
                  </div>
                </>
              )}
            </div>
          </aside>
        )}
      </main>

      {verBarra && (
        <div className="barra">
          <button
            type="button"
            className="b"
            onClick={() => onNavigateStep('carrito')}
            style={{
              ...PRIMARY_BTN_STYLE,
              width: '100%',
              justifyContent: 'space-between',
            }}
          >
            <span style={{ display: 'flex', alignItems: 'center', gap: 11 }}>
              <BagIcon />
              <span>Ver mi pedido ({cantidad})</span>
            </span>
            <span>{totalFormateado}</span>
          </button>
        </div>
      )}
    </div>
  );
}
