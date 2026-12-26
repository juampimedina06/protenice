'use client';

import React, { useState } from 'react';
import {
  Catalog,
  ComboId,
  CONTACT_CONFIG,
  NUTRITION_CONFIG,
  pesos,
  repartosDisponibles,
  SizeId,
  VoteCandidateId,
} from '@/config/catalogo';
import {
  BagIcon,
  CheckIcon,
  ConeIcon,
  GamepadIcon,
  GiftIcon,
  IceBadge30g,
  PRIMARY_BTN_STYLE,
  SECONDARY_BTN_STYLE,
  SnowBackgroundPattern,
  TrophyIcon,
} from './PixelIcons';
import { MinigameSection } from './MinigameSection';

const ACTIVE_BORDER = '#0A1F3A';
const INACTIVE_BORDER = '#8FC3DF';

export interface LandingViewProps {
  catalog: Catalog;
  removedNotice: string;
  voting: boolean;
  voteError: string;
  cartCount: number;
  aviso: string;
  onClearAviso: () => void;
  onOpenStore: () => void;
  onOpenComboDetail: (comboId: ComboId) => void;
  onAddCartItem: (key: string, qty: number, message: string) => void;
  selectedCandidateId: VoteCandidateId | null;
  savedVoteId: VoteCandidateId | null;
  onSelectCandidate: (candidateId: VoteCandidateId) => void;
  onConfirmVote: () => void;
}

export function LandingView({
  catalog,
  removedNotice,
  voting,
  voteError,
  cartCount,
  aviso,
  onClearAviso,
  onOpenStore,
  onOpenComboDetail,
  onAddCartItem,
  selectedCandidateId,
  savedVoteId,
  onSelectCandidate,
  onConfirmVote,
}: LandingViewProps) {
  const [selectedFlavorIndex, setSelectedFlavorIndex] = useState<number>(1);
  const [selectedSize, setSelectedSize] = useState<SizeId>('q');

  const flavors = Object.values(catalog.flavors);
  const activeFlavor = flavors[selectedFlavorIndex] ?? flavors[1];
  const sizeConfig = catalog.sizes[selectedSize];
  const { deg, sem, club } = catalog.combos;
  const degOnSale = repartosDisponibles(catalog, 'deg').length > 0;
  const semOnSale = repartosDisponibles(catalog, 'sem').length > 0;
  const clubOnSale = repartosDisponibles(catalog, 'club').length > 0;

  const selectedCandidate =
    catalog.voteCandidates.find((candidate) => candidate.id === selectedCandidateId) ?? null;
  const savedVoteCandidate =
    catalog.voteCandidates.find((candidate) => candidate.id === savedVoteId) ?? null;
  const alreadyVotedCurrent =
    Boolean(selectedCandidate) && selectedCandidateId === savedVoteId;
  const voteDisabled = !selectedCandidate || alreadyVotedCurrent || voting;

  const voteButtonLabel = voting
    ? 'Guardando tu voto…'
    : !selectedCandidate
    ? 'Elegí un sabor'
    : alreadyVotedCurrent
      ? 'Ya votaste'
      : savedVoteCandidate
        ? `Cambiar a ${selectedCandidate.name}`
        : `Votar ${selectedCandidate.name}`;

  const voteStatusLabel = savedVoteCandidate
    ? `Tu voto es para ${savedVoteCandidate.name}.`
    : '';

  return (
    <div>
      <header
        style={{
          maxWidth: 1280,
          margin: '0 auto',
          padding: '20px 24px',
          boxSizing: 'border-box',
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '12px 28px',
        }}
      >
        <a
          href="#inicio"
          aria-label="PROTENICE, inicio"
          style={{ display: 'block', lineHeight: 0 }}
        >
          <img
            src="/imagenes/logo-letras.png"
            alt="PROTENICE"
            style={{ width: 190, height: 48 }}
          />
        </a>
        <nav
          aria-label="Principal"
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'center',
            gap: '4px 24px',
            fontWeight: 500,
            fontSize: 16,
          }}
        >
          <a href="#sabores" style={{ color: '#EEF3FA', textDecoration: 'none', padding: '10px 0' }}>
            Sabores
          </a>
          <a href="#combos" style={{ color: '#EEF3FA', textDecoration: 'none', padding: '10px 0' }}>
            Combos
          </a>
          <a href="#votar" style={{ color: '#EEF3FA', textDecoration: 'none', padding: '10px 0' }}>
            Votar
          </a>
          <a href="#juego" style={{ color: '#EEF3FA', textDecoration: 'none', padding: '10px 0' }}>
            Jugar
          </a>
          <button
            type="button"
            className="b"
            onClick={onOpenStore}
            style={{
              ...PRIMARY_BTN_STYLE,
              minHeight: 46,
              padding: '10px 18px',
              fontSize: 16,
            }}
          >
            <BagIcon />
            <span>Mi pedido ({cartCount})</span>
          </button>
        </nav>
      </header>

      {(!catalog.store.open || removedNotice) && (
        <div role="status" style={{ maxWidth: 1280, margin: '0 auto', padding: '0 24px 16px' }}>
          {!catalog.store.open && (
            <p style={{ margin: 0, fontWeight: 600, color: '#FFB51F' }}>
              {catalog.store.closedMessage}
            </p>
          )}
          {removedNotice && <p style={{ margin: 0, color: '#A9E3FF' }}>{removedNotice}</p>}
        </div>
      )}

      <main>
        <section id="inicio" style={{ position: 'relative', overflow: 'hidden' }}>
          <SnowBackgroundPattern />
          <div
            style={{
              position: 'relative',
              maxWidth: 1280,
              margin: '0 auto',
              padding: '26px 24px 0',
              boxSizing: 'border-box',
              display: 'flex',
              flexDirection: 'column',
              gap: 30,
            }}
          >
            <h1
              style={{
                margin: 0,
                fontFamily: "'Jersey 10', 'Space Grotesk', sans-serif",
                fontWeight: 400,
                textTransform: 'uppercase',
                fontSize: 'clamp(96px, 11.6vw, 158px)',
                lineHeight: 0.94,
                padding: '0 0 0.06em',
                textAlign: 'center',
                color: '#FFB51F',
                textShadow:
                  '0.02em 0.02em 0 #B8324F, 0.04em 0.04em 0 #B8324F, 0.06em 0.06em 0 #B8324F, 0.08em 0.08em 0 #232A5C, 0.1em 0.1em 0 #232A5C',
              }}
            >
              Helado con músculo
            </h1>

            <div
              style={{
                display: 'flex',
                flexWrap: 'wrap',
                alignItems: 'flex-end',
                justifyContent: 'space-between',
                gap: '40px 32px',
              }}
            >
              <div
                style={{
                  flex: '1 1 400px',
                  minWidth: 0,
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'flex-start',
                  gap: 24,
                  paddingBottom: 44,
                }}
              >
                <IceBadge30g label={NUTRITION_CONFIG.heroProteinBadgeLabel} />
                <p
                  style={{
                    margin: 0,
                    fontFamily: "'Jersey 10', sans-serif",
                    fontSize: 'clamp(36px, 3.4vw, 46px)',
                    lineHeight: 0.95,
                    color: '#6FD6FF',
                  }}
                >
                  de proteína en cada pote de&nbsp;1/4&nbsp;kg
                </p>
                <p
                  style={{
                    margin: 0,
                    fontSize: 19,
                    maxWidth: '40ch',
                    color: '#C9D8E8',
                  }}
                >
                  Helado proteico artesanal, hecho en Córdoba con whey y leche. Lo retirás en la
                  puerta o te lo llevamos.
                </p>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 14 }}>
                  <button
                    type="button"
                    className="b"
                    onClick={onOpenStore}
                    style={PRIMARY_BTN_STYLE}
                  >
                    <ConeIcon />
                    Elegir mi helado
                  </button>
                  <a href="#juego" className="b" style={SECONDARY_BTN_STYLE}>
                    <GamepadIcon />
                    Jugar un nivel
                  </a>
                </div>
              </div>

              <div
                style={{
                  position: 'relative',
                  flex: '1 1 560px',
                  minWidth: 0,
                  display: 'flex',
                  alignItems: 'flex-end',
                  justifyContent: 'center',
                }}
              >
                <img
                  src="/imagenes/personaje-chocolate.png"
                  alt="Personaje de Chocolate sacando músculo"
                  style={{
                    width: '41%',
                    height: 'auto',
                    marginRight: '-9%',
                    aspectRatio: '620 / 762',
                  }}
                />
                <img
                  src="/imagenes/personaje-cookies.png"
                  alt="Personaje de Cookies & Cream"
                  style={{
                    position: 'relative',
                    width: '48%',
                    height: 'auto',
                    flex: 'none',
                    aspectRatio: '640 / 871',
                  }}
                />
                <img
                  src="/imagenes/personaje-frutilla.png"
                  alt="Personaje de Frutilla con los pulgares arriba"
                  style={{
                    width: '41%',
                    height: 'auto',
                    marginLeft: '-9%',
                    aspectRatio: '620 / 724',
                  }}
                />
                <img
                  src="/imagenes/pote-chocolate-cuarto.png"
                  alt="Pote de telgopor con helado de Chocolate"
                  style={{
                    position: 'absolute',
                    left: '15%',
                    bottom: 0,
                    width: '25%',
                    height: 'auto',
                  }}
                />
                <img
                  src="/imagenes/pote-cookies-cuarto.png"
                  alt="Pote de telgopor con helado de Cookies & Cream"
                  style={{
                    position: 'absolute',
                    right: '14%',
                    bottom: 0,
                    width: '25%',
                    height: 'auto',
                  }}
                />
              </div>
            </div>
          </div>

          <div aria-hidden="true" style={{ position: 'relative' }}>
            <div className="piso" style={{ height: 64 }} />
            <div className="piso roto" style={{ height: 64 }} />
          </div>
        </section>

        <section
          id="sabores"
          style={{
            maxWidth: 1280,
            margin: '0 auto',
            padding: '72px 24px 0',
            boxSizing: 'border-box',
            display: 'flex',
            flexDirection: 'column',
            gap: 28,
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
              fontSize: 'clamp(30px, 3.9vw, 50px)',
              lineHeight: 1.04,
              color: '#6FD6FF',
            }}
          >
            Elegí tu sabor
          </h2>

          <div
            className="f-hielo"
            style={{
              color: '#0A1F3A',
              borderRadius: 24,
              padding: 'clamp(22px, 3.4vw, 44px)',
              display: 'flex',
              flexWrap: 'wrap',
              gap: 36,
              alignItems: 'stretch',
            }}
          >
            <div
              style={{
                flex: '1 1 420px',
                minWidth: 0,
                display: 'flex',
                flexDirection: 'column',
                gap: 22,
              }}
            >
              <div
                style={{
                  position: 'relative',
                  flex: '1 1 auto',
                  minHeight: 'clamp(280px, 28vw, 380px)',
                  display: 'flex',
                  alignItems: 'flex-end',
                  justifyContent: 'center',
                  overflow: 'hidden',
                }}
              >
                <span
                  aria-hidden="true"
                  style={{
                    position: 'absolute',
                    left: '50%',
                    top: 12,
                    transform: 'translateX(-50%)',
                    fontFamily: "'Jersey 10', sans-serif",
                    fontSize: 'clamp(92px, 15vw, 210px)',
                    lineHeight: 0.8,
                    color: '#0A4C86',
                    opacity: 0.16,
                    whiteSpace: 'nowrap',
                  }}
                >
                  {activeFlavor.shortName}
                </span>
                <div className="duo" style={{ position: 'relative' }}>
                  <img
                    src={activeFlavor.pots[selectedSize]}
                    alt={`Pote de telgopor con helado de ${activeFlavor.name}`}
                    style={{ width: '62%', marginRight: '-7%' }}
                  />
                  <img
                    className="fl"
                    src={activeFlavor.characterImage}
                    alt={activeFlavor.characterAlt}
                    style={{ position: 'relative', width: '42%' }}
                  />
                </div>
              </div>

              <div
                role="group"
                aria-label="Sabores"
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(3, minmax(0, 1fr))',
                  gap: 12,
                }}
              >
                {flavors.map((flavor, idx) => {
                  const isActive = idx === selectedFlavorIndex;
                  return (
                    <button
                      key={flavor.id}
                      type="button"
                      className="b op"
                      onClick={() => {
                        setSelectedFlavorIndex(idx);
                        onClearAviso();
                      }}
                      aria-pressed={isActive}
                      aria-label={flavor.name}
                      style={{
                        minHeight: 104,
                        minWidth: 0,
                        border: `3px solid ${isActive ? ACTIVE_BORDER : INACTIVE_BORDER}`,
                        background: '#F4FBFF',
                        borderRadius: 16,
                        padding: '8px 4px',
                        cursor: 'pointer',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                      }}
                    >
                      <img
                        src={flavor.pots.q}
                        alt=""
                        style={{
                          height: 82,
                          width: 'auto',
                          maxWidth: '100%',
                          objectFit: 'contain',
                        }}
                      />
                    </button>
                  );
                })}
              </div>
            </div>

            <div
              style={{
                flex: '1 1 380px',
                minWidth: 0,
                display: 'flex',
                flexDirection: 'column',
                gap: 24,
                paddingBottom: 16,
              }}
            >
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                <h3
                  style={{
                    margin: 0,
                    fontFamily: "'Space Grotesk', Inter, sans-serif",
                    fontWeight: 700,
                    textTransform: 'uppercase',
                    letterSpacing: '-0.035em',
                    textWrap: 'balance',
                    fontSize: 'clamp(32px, 3.6vw, 48px)',
                    lineHeight: 1.02,
                    color: '#0A1F3A',
                  }}
                >
                  {activeFlavor.name}
                </h3>
                <p style={{ margin: 0, fontSize: 18, color: '#27435F' }}>
                  {activeFlavor.description}
                </p>
              </div>

              {activeFlavor.available ? (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
                  <div
                    role="group"
                    aria-label="Tamaño"
                    style={{
                      display: 'grid',
                      gridTemplateColumns: 'repeat(2, minmax(0, 1fr))',
                      gap: 12,
                    }}
                  >
                    {(['q', 'm'] as const).map((sizeId) => {
                      const s = catalog.sizes[sizeId];
                      const isSizeActive = selectedSize === sizeId;
                      return (
                        <button
                          key={sizeId}
                          type="button"
                          className="op"
                          onClick={() => setSelectedSize(sizeId)}
                          aria-pressed={isSizeActive}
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
                            border: `3px solid ${isSizeActive ? ACTIVE_BORDER : INACTIVE_BORDER}`,
                          }}
                        >
                          <span style={{ fontWeight: 600, fontSize: 22 }}>{s.label}</span>
                          <span style={{ fontSize: 15, color: '#27435F' }}>{s.proteinLabel}</span>
                        </button>
                      );
                    })}
                  </div>

                  <div
                    style={{
                      display: 'grid',
                      gridTemplateColumns: 'repeat(2, minmax(0, 1fr))',
                      gap: 12,
                    }}
                  >
                    <div style={{ display: 'flex', flexDirection: 'column', minWidth: 0 }}>
                      <span style={{ fontSize: 15, color: '#27435F' }}>
                        Retiro en puerta, efectivo
                      </span>
                      <span
                        style={{
                          fontFamily: "'Space Grotesk', Inter, sans-serif",
                          fontWeight: 700,
                          letterSpacing: '-0.03em',
                          lineHeight: 1.15,
                          fontSize: 'clamp(28px, 6.5vw, 34px)',
                          alignSelf: 'flex-start',
                          padding: '0 12px',
                          borderRadius: 10,
                          background: '#FFB51F',
                          color: '#0A1F3A',
                        }}
                      >
                        {pesos(sizeConfig.retiro)}
                      </span>
                    </div>
                    <div style={{ display: 'flex', flexDirection: 'column', minWidth: 0 }}>
                      <span style={{ fontSize: 15, color: '#27435F' }}>Delivery y apps</span>
                      <span
                        style={{
                          fontFamily: "'Space Grotesk', Inter, sans-serif",
                          fontWeight: 700,
                          letterSpacing: '-0.03em',
                          lineHeight: 1.15,
                          fontSize: 'clamp(30px, 7vw, 36px)',
                        }}
                      >
                        {pesos(sizeConfig.delivery)}
                      </span>
                    </div>
                  </div>

                  <button
                    type="button"
                    className="b"
                    onClick={() =>
                      onAddCartItem(
                        `h|${activeFlavor.id}|${selectedSize}`,
                        1,
                        `Sumaste ${activeFlavor.name} de ${sizeConfig.label}.`
                      )
                    }
                    style={{ ...PRIMARY_BTN_STYLE, width: '100%' }}
                  >
                    <ConeIcon />
                    Agregar al pedido
                  </button>

                  <p
                    role="status"
                    style={{
                      margin: 0,
                      minHeight: 44,
                      fontSize: 16,
                      color: '#27435F',
                    }}
                  >
                    {aviso}{' '}
                    {aviso ? (
                      <button
                        type="button"
                        onClick={onOpenStore}
                        style={{
                          border: 0,
                          background: 'none',
                          padding: '10px 4px',
                          font: '600 17px/1.3 Inter, sans-serif',
                          color: '#0A1F3A',
                          textDecoration: 'underline',
                          cursor: 'pointer',
                        }}
                      >
                        Ver mi pedido
                      </button>
                    ) : null}
                  </p>
                </div>
              ) : (
                <p
                  style={{
                    margin: 0,
                    fontFamily: "'Jersey 10', sans-serif",
                    fontSize: 40,
                    lineHeight: 1,
                    color: '#0A4C86',
                  }}
                >
                  Todavía no está a la venta
                </p>
              )}
            </div>
          </div>
        </section>

        <section
          id="combos"
          style={{
            maxWidth: 1280,
            margin: '0 auto',
            padding: '96px 24px 0',
            boxSizing: 'border-box',
            display: 'flex',
            flexDirection: 'column',
            gap: 22,
          }}
        >
          <div
            className="f-ambar"
            style={{
              color: '#0A1F3A',
              borderRadius: 24,
              padding: 'clamp(26px, 3.4vw, 42px) clamp(24px, 3.4vw, 42px) 54px',
              display: 'flex',
              flexWrap: 'wrap',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 24,
            }}
          >
            <div
              style={{
                flex: '999 1 420px',
                minWidth: 0,
                display: 'flex',
                flexDirection: 'column',
                gap: 14,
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
                  fontSize: 'clamp(30px, 3.9vw, 50px)',
                  lineHeight: 1.04,
                }}
              >
                <span style={{ color: '#0A4C86' }}>{club.name}.</span> {club.potCount} potes de{' '}
                {club.sizeLabel.replace(' ', '\u00a0')} por mes
                {club.savingsLabel ? `, ${club.savingsLabel}` : '.'}
              </h2>
              <p style={{ margin: 0, color: '#27435F' }}>
                Suscripción mensual con entrega semanal. Precio en efectivo.
              </p>
            </div>

            <span style={{ position: 'relative', flex: 'none', width: 168, height: 128 }}>
              <img
                src="/imagenes/pote-chocolate-cuarto.png"
                alt="Pote de Chocolate"
                style={{ position: 'absolute', left: 0, bottom: 8, width: 96, height: 'auto' }}
              />
              <img
                src="/imagenes/pote-cookies-cuarto.png"
                alt="Pote de Cookies & Cream"
                style={{ position: 'absolute', right: 0, bottom: 0, width: 96, height: 'auto' }}
              />
            </span>

            <div
              style={{
                flex: '1 1 230px',
                minWidth: 0,
                display: 'flex',
                flexDirection: 'column',
                gap: 14,
              }}
            >
              <span
                style={{
                  fontFamily: "'Space Grotesk', Inter, sans-serif",
                  fontWeight: 700,
                  letterSpacing: '-0.03em',
                  lineHeight: 1.15,
                  fontSize: 48,
                  color: '#0A1F3A',
                }}
              >
                {pesos(club.price)}
              </span>
              <button
                type="button"
                className="b"
                onClick={() => onOpenComboDetail('club')}
                disabled={!clubOnSale}
                style={{ ...PRIMARY_BTN_STYLE, opacity: clubOnSale ? 1 : 0.5 }}
              >
                <TrophyIcon />
                {clubOnSale ? 'Elegir sabores' : 'No disponible'}
              </button>
            </div>
          </div>

          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(min(420px, 100%), 1fr))',
              gap: 22,
            }}
          >
            <div
              className="f-hielo"
              style={{
                color: '#0A1F3A',
                borderRadius: 24,
                padding: '34px 34px 50px',
                display: 'flex',
                flexDirection: 'column',
                gap: 14,
              }}
            >
              <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'flex-end', gap: 14 }}>
                <div
                  style={{
                    flex: '1 1 210px',
                    minWidth: 0,
                    alignSelf: 'flex-start',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 14,
                  }}
                >
                  <h3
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
                    <span style={{ color: '#0A1F3A' }}>{deg.name}.</span> {deg.potCount} potes de{' '}
                    {deg.sizeLabel}
                  </h3>
                  <p style={{ margin: 0, color: '#27435F' }}>
                    Uno de Chocolate y uno de Cookies &amp; Cream. {deg.savingsLabel}
                  </p>
                </div>
                <span style={{ position: 'relative', flex: 'none', width: 168, height: 128 }}>
                  <img
                    src="/imagenes/pote-chocolate-cuarto.png"
                    alt="Pote de Chocolate"
                    style={{ position: 'absolute', left: 0, bottom: 8, width: 96, height: 'auto' }}
                  />
                  <img
                    src="/imagenes/pote-cookies-cuarto.png"
                    alt="Pote de Cookies & Cream"
                    style={{ position: 'absolute', right: 0, bottom: 0, width: 96, height: 'auto' }}
                  />
                </span>
              </div>

              <div
                style={{
                  marginTop: 'auto',
                  paddingTop: 10,
                  display: 'flex',
                  flexWrap: 'wrap',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: 14,
                }}
              >
                <span
                  style={{
                    fontFamily: "'Space Grotesk', Inter, sans-serif",
                    fontWeight: 700,
                    letterSpacing: '-0.03em',
                    lineHeight: 1.15,
                    fontSize: 40,
                  }}
                >
                  {pesos(deg.price)}
                </span>
                <button
                  type="button"
                  className="b"
                  onClick={() =>
                    onAddCartItem('c|deg|1', 1, 'Sumaste el Pack Degustación.')
                  }
                  disabled={!degOnSale}
                  style={{ ...PRIMARY_BTN_STYLE, opacity: degOnSale ? 1 : 0.5 }}
                >
                  <GiftIcon />
                  {degOnSale ? 'Sumar pack' : 'No disponible'}
                </button>
              </div>
            </div>

            <div
              className="f-hielo"
              style={{
                color: '#0A1F3A',
                borderRadius: 24,
                padding: '34px 34px 50px',
                display: 'flex',
                flexDirection: 'column',
                gap: 14,
              }}
            >
              <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'flex-end', gap: 14 }}>
                <div
                  style={{
                    flex: '1 1 210px',
                    minWidth: 0,
                    alignSelf: 'flex-start',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 14,
                  }}
                >
                  <h3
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
                    <span style={{ color: '#0A1F3A' }}>{sem.name}.</span> {sem.potCount} potes de{' '}
                    {sem.sizeLabel}
                  </h3>
                  <p style={{ margin: 0, color: '#27435F' }}>
                    Elegís los sabores que quieras. {sem.savingsLabel}
                  </p>
                </div>
                <span style={{ position: 'relative', flex: 'none', width: 168, height: 128 }}>
                  <img
                    src="/imagenes/pote-chocolate-medio.png"
                    alt="Pote de Chocolate"
                    style={{ position: 'absolute', left: 0, bottom: 8, width: 96, height: 'auto' }}
                  />
                  <img
                    src="/imagenes/pote-cookies-medio.png"
                    alt="Pote de Cookies & Cream"
                    style={{ position: 'absolute', right: 0, bottom: 0, width: 96, height: 'auto' }}
                  />
                </span>
              </div>

              <div
                style={{
                  marginTop: 'auto',
                  paddingTop: 10,
                  display: 'flex',
                  flexWrap: 'wrap',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: 14,
                }}
              >
                <span
                  style={{
                    fontFamily: "'Space Grotesk', Inter, sans-serif",
                    fontWeight: 700,
                    letterSpacing: '-0.03em',
                    lineHeight: 1.15,
                    fontSize: 40,
                  }}
                >
                  {pesos(sem.price)}
                </span>
                <button
                  type="button"
                  className="b"
                  onClick={() => onOpenComboDetail('sem')}
                  disabled={!semOnSale}
                  style={{ ...PRIMARY_BTN_STYLE, opacity: semOnSale ? 1 : 0.5 }}
                >
                  <GiftIcon />
                  {semOnSale ? 'Elegir sabores' : 'No disponible'}
                </button>
              </div>
            </div>
          </div>

          <p style={{ margin: 0, color: '#A9B7C9' }}>
            Los precios de los combos son con retiro en puerta, en efectivo.
          </p>

          {aviso ? (
            <p role="status" style={{ margin: 0, color: '#A9E3FF' }}>
              {aviso}{' '}
              <button
                type="button"
                onClick={onOpenStore}
                style={{
                  border: 0,
                  background: 'none',
                  padding: '10px 4px',
                  font: '600 17px/1.3 Inter, sans-serif',
                  color: '#FFB51F',
                  textDecoration: 'underline',
                  cursor: 'pointer',
                }}
              >
                Ver mi pedido
              </button>
            </p>
          ) : null}
        </section>

        <section
          id="votar"
          style={{
            maxWidth: 1280,
            margin: '0 auto',
            padding: '96px 24px 0',
            boxSizing: 'border-box',
          }}
        >
          <div
            className="f-ambar"
            style={{
              color: '#0A1F3A',
              borderRadius: 24,
              padding: 'clamp(26px, 4vw, 52px) clamp(18px, 4vw, 52px) 64px',
              display: 'flex',
              flexDirection: 'column',
              gap: 28,
            }}
          >
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <h2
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
                <span style={{ color: '#0A4C86' }}>Votá el próximo sabor.</span> ¿Cuál sumamos?
              </h2>
              <p style={{ margin: 0, fontSize: 18, color: '#27435F' }}>
                Elegí tu favorito. El más votado es el próximo que hacemos.
              </p>
            </div>

            <div
              role="group"
              aria-label="Sabores para votar"
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(min(128px, 100%), 1fr))',
                gap: 14,
              }}
            >
              {catalog.voteCandidates.map((candidate) => {
                const isSelected = candidate.id === selectedCandidateId;
                return (
                  <button
                    key={candidate.id}
                    type="button"
                    className="b op"
                    onClick={() => onSelectCandidate(candidate.id)}
                    aria-pressed={isSelected}
                    style={{
                      minWidth: 0,
                      border: `3px solid ${isSelected ? ACTIVE_BORDER : INACTIVE_BORDER}`,
                      borderRadius: 18,
                      background: '#FFF7E2',
                      color: '#0A1F3A',
                      cursor: 'pointer',
                      padding: '18px 8px 16px',
                      display: 'flex',
                      flexDirection: 'column',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: 12,
                    }}
                  >
                    <img
                      src={candidate.image}
                      alt=""
                      style={{
                        height: 'clamp(130px, 17vw, 220px)',
                        width: '100%',
                        objectFit: 'contain',
                      }}
                    />
                    <span
                      style={{
                        fontFamily: "'Jersey 10', sans-serif",
                        fontSize: 'clamp(27px, 2.7vw, 36px)',
                        lineHeight: 0.95,
                        minHeight: '2em',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        textAlign: 'center',
                        width: '100%',
                      }}
                    >
                      {candidate.name}
                    </span>
                  </button>
                );
              })}
            </div>

            <div
              style={{
                display: 'flex',
                flexWrap: 'wrap',
                alignItems: 'center',
                gap: '16px 24px',
              }}
            >
              <button
                type="button"
                className="b"
                onClick={onConfirmVote}
                disabled={voteDisabled}
                style={{
                  ...PRIMARY_BTN_STYLE,
                  color: voteDisabled ? '#A9BFD2' : '#B5EAFF',
                  boxShadow: voteDisabled
                    ? 'inset 0 0 0 2px #2B5F80'
                    : PRIMARY_BTN_STYLE.boxShadow,
                }}
              >
                <CheckIcon />
                {voteButtonLabel}
              </button>
              <p role="status" style={{ margin: 0, fontSize: 18, color: '#27435F' }}>
                {voteStatusLabel}
              </p>
              {voteError && (
                <p role="alert" style={{ margin: 0, fontWeight: 600, color: '#A3202F' }}>
                  {voteError}
                </p>
              )}
            </div>
          </div>
        </section>

        <MinigameSection playerImage={activeFlavor.characterImage} />

        <div aria-hidden="true" style={{ paddingTop: 96 }}>
          <div className="piso" style={{ height: 64 }} />
          <div className="piso roto" style={{ height: 64 }} />
        </div>

        <section
          style={{
            maxWidth: 1280,
            margin: '0 auto',
            padding: '64px 24px 88px',
            boxSizing: 'border-box',
            display: 'flex',
            flexWrap: 'wrap',
            gap: '40px 64px',
          }}
        >
          <div
            style={{
              flex: '1 1 400px',
              minWidth: 0,
              display: 'flex',
              flexDirection: 'column',
              gap: 18,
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
                fontSize: 'clamp(30px, 3.9vw, 50px)',
                lineHeight: 1.04,
                color: '#6FD6FF',
              }}
            >
              Qué tiene adentro
            </h2>
            <p style={{ margin: 0, fontSize: 18, color: '#C3D0E0' }}>
              {NUTRITION_CONFIG.ingredientsParagraph}
            </p>
            <p style={{ margin: 0, fontSize: 18, color: '#C3D0E0' }}>
              {NUTRITION_CONFIG.caloriesAndAllergensParagraph}
            </p>
          </div>

          <div
            style={{
              flex: '1 1 400px',
              minWidth: 0,
              display: 'flex',
              flexDirection: 'column',
              gap: 18,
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
                fontSize: 'clamp(30px, 3.9vw, 50px)',
                lineHeight: 1.04,
                color: '#6FD6FF',
              }}
            >
              Cómo lo recibís
            </h2>
            <p style={{ margin: 0, fontSize: 18, color: '#C3D0E0' }}>
              <strong style={{ color: '#FFB51F', fontWeight: 600 }}>Retiro en puerta.</strong>{' '}
              Coordinamos el horario y lo pasás a buscar. Es el precio más bajo, en efectivo.
            </p>
            <p style={{ margin: 0, fontSize: 18, color: '#C3D0E0' }}>
              <strong style={{ color: '#FFB51F', fontWeight: 600 }}>Delivery.</strong> Te lo
              llevamos dentro de {CONTACT_CONFIG.cityLabel}, al precio de delivery y apps.
            </p>
          </div>
        </section>
      </main>

      <footer style={{ borderTop: '2px solid #1B2435' }}>
        <div
          style={{
            maxWidth: 1280,
            margin: '0 auto',
            padding: '28px 24px 36px',
            boxSizing: 'border-box',
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '14px 28px',
            color: '#A9B7C9',
          }}
        >
          <img
            src="/imagenes/logo-letras.png"
            alt="PROTENICE"
            style={{ width: 150, height: 38 }}
          />
          <span>Helado proteico artesanal, {CONTACT_CONFIG.cityLabel}</span>
          <a
            href={CONTACT_CONFIG.instagramUrl}
            target="_blank"
            rel="noopener noreferrer"
            style={{ padding: '10px 0' }}
          >
            {CONTACT_CONFIG.instagramHandle}
          </a>
        </div>
      </footer>
    </div>
  );
}
