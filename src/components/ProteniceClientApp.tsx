'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  calcularResumenPedido,
  CartMap,
  COMBOS,
  ComboId,
  DeliveryMode,
  FLAVOR_MAP,
  FlavorId,
  isDeliveryMode,
  isVoteCandidateId,
  MAX_LINE_QUANTITY,
  pesos,
  sanitizeStoredCart,
  VoteCandidateId,
} from '@/config/catalogo';
import { LandingView } from './LandingView';
import {
  ConfirmedOrderSnapshot,
  OrderAppView,
  ProductDetailState,
  StoreStep,
} from './OrderAppView';

const STORAGE_CART_KEY = 'protenice_carrito_v1';
const STORAGE_MODE_KEY = 'protenice_modo_v1';
const STORAGE_VOTE_KEY = 'protenice_voto_v1';

type AppView = 'inicio' | StoreStep;

export function ProteniceClientApp() {
  const [view, setView] = useState<AppView>('inicio');
  const [datosOrigin, setDatosOrigin] = useState<'menu' | 'carrito'>('menu');
  const [cart, setCart] = useState<CartMap>({});
  const [modo, setModo] = useState<DeliveryMode>('r');
  const [aviso, setAviso] = useState('');
  const [detail, setDetail] = useState<ProductDetailState | null>(null);
  const [confirmedOrder, setConfirmedOrder] = useState<ConfirmedOrderSnapshot | null>(
    null
  );
  const [selectedCandidateId, setSelectedCandidateId] =
    useState<VoteCandidateId | null>(null);
  const [savedVoteId, setSavedVoteId] = useState<VoteCandidateId | null>(null);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    try {
      const rawCart = window.localStorage.getItem(STORAGE_CART_KEY);
      if (rawCart) {
        setCart(sanitizeStoredCart(JSON.parse(rawCart)));
      }

      const rawMode = window.localStorage.getItem(STORAGE_MODE_KEY);
      if (isDeliveryMode(rawMode)) {
        setModo(rawMode);
      }

      const rawVote = window.localStorage.getItem(STORAGE_VOTE_KEY);
      if (isVoteCandidateId(rawVote)) {
        setSavedVoteId(rawVote);
        setSelectedCandidateId(rawVote);
      }
    } catch {
      // Ignore storage access or JSON parse errors in private/restricted browsers.
    } finally {
      setHydrated(true);
    }
  }, []);

  useEffect(() => {
    if (!hydrated) {
      return;
    }
    try {
      window.localStorage.setItem(STORAGE_CART_KEY, JSON.stringify(cart));
    } catch {
      // Ignore quota or storage restriction errors.
    }
  }, [cart, hydrated]);

  useEffect(() => {
    if (!hydrated) {
      return;
    }
    try {
      window.localStorage.setItem(STORAGE_MODE_KEY, modo);
    } catch {
      // Ignore storage restriction errors.
    }
  }, [modo, hydrated]);

  useEffect(() => {
    if (!hydrated || !savedVoteId) {
      return;
    }
    try {
      window.localStorage.setItem(STORAGE_VOTE_KEY, savedVoteId);
    } catch {
      // Ignore storage restriction errors.
    }
  }, [savedVoteId, hydrated]);

  const summary = useMemo(() => {
    if (Object.keys(cart).length === 0) {
      return {
        lineas: [],
        cantidad: 0,
        total: 0,
        totalFormateado: pesos(0),
        tieneCombo: false,
        notaCombo: false,
      };
    }
    try {
      return calcularResumenPedido(cart, modo);
    } catch {
      return {
        lineas: [],
        cantidad: 0,
        total: 0,
        totalFormateado: pesos(0),
        tieneCombo: false,
        notaCombo: false,
      };
    }
  }, [cart, modo]);

  const navigateTo = useCallback((nextView: AppView) => {
    setAviso('');
    setView(nextView);
    if (typeof window !== 'undefined') {
      window.scrollTo(0, 0);
    }
  }, []);

  const adjustCartItem = useCallback((key: string, delta: number, message?: string) => {
    setCart((prev) => {
      const next = { ...prev };
      const updatedQty = Math.min(MAX_LINE_QUANTITY, (next[key] ?? 0) + delta);
      if (updatedQty <= 0) {
        delete next[key];
      } else {
        next[key] = updatedQty;
      }
      return next;
    });
    if (message !== undefined) {
      setAviso(message);
    }
  }, []);

  const openFlavorDetail = useCallback(
    (flavorId: FlavorId) => {
      if (!FLAVOR_MAP[flavorId].available) {
        return;
      }
      setDetail({
        kind: 'h',
        id: flavorId,
        tam: 'q',
        n: 1,
      });
      navigateTo('ficha');
    },
    [navigateTo]
  );

  const openComboDetail = useCallback(
    (comboId: ComboId) => {
      const combo = COMBOS[comboId];
      setDetail({
        kind: 'c',
        id: comboId,
        ch: combo.allowMix ? combo.potCount / 2 : 1,
        n: 1,
      });
      navigateTo('ficha');
    },
    [navigateTo]
  );

  const handleStoreStepNavigation = useCallback(
    (nextStep: StoreStep) => {
      if (nextStep === 'datos') {
        setDatosOrigin(view === 'carrito' ? 'carrito' : 'menu');
      }
      if (nextStep === 'menu') {
        setDetail(null);
      }
      navigateTo(nextStep);
    },
    [navigateTo, view]
  );

  const handleStoreBack = useCallback(() => {
    if (view === 'ficha' || view === 'carrito') {
      setDetail(null);
      navigateTo('menu');
      return;
    }
    if (view === 'datos') {
      const isMobileViewport =
        typeof window !== 'undefined' && window.innerWidth <= 860;
      navigateTo(isMobileViewport || datosOrigin === 'carrito' ? 'carrito' : 'menu');
      return;
    }
    navigateTo('inicio');
  }, [datosOrigin, navigateTo, view]);

  const handleConfirmOrder = useCallback(
    (snapshot: ConfirmedOrderSnapshot) => {
      setConfirmedOrder(snapshot);
      setCart({});
      setDetail(null);
      navigateTo('listo');
    },
    [navigateTo]
  );

  const handleConfirmVote = useCallback(() => {
    if (!selectedCandidateId) {
      return;
    }
    setSavedVoteId(selectedCandidateId);
  }, [selectedCandidateId]);

  return (
    <div
      style={{
        background: '#0A1626',
        color: '#EEF3FA',
        fontFamily: 'Inter, system-ui, sans-serif',
        fontSize: 17,
        lineHeight: 1.55,
        overflowX: 'clip',
      }}
    >
      {view === 'inicio' ? (
        <LandingView
          cartCount={summary.cantidad}
          aviso={aviso}
          onClearAviso={() => setAviso('')}
          onOpenStore={() => navigateTo('menu')}
          onOpenComboDetail={openComboDetail}
          onAddCartItem={adjustCartItem}
          selectedCandidateId={selectedCandidateId}
          savedVoteId={savedVoteId}
          onSelectCandidate={setSelectedCandidateId}
          onConfirmVote={handleConfirmVote}
        />
      ) : (
        <OrderAppView
          step={view}
          modo={modo}
          lineas={summary.lineas}
          cantidad={summary.cantidad}
          totalFormateado={summary.totalFormateado}
          tieneCombo={summary.tieneCombo}
          notaCombo={summary.notaCombo}
          detail={detail}
          confirmedOrder={confirmedOrder}
          onChangeMode={setModo}
          onNavigateStep={handleStoreStepNavigation}
          onBack={handleStoreBack}
          onExitToLanding={() => navigateTo('inicio')}
          onOpenFlavorDetail={openFlavorDetail}
          onOpenComboDetail={openComboDetail}
          onUpdateDetail={setDetail}
          onAdjustCartItem={(key, delta) => adjustCartItem(key, delta)}
          onConfirmOrder={handleConfirmOrder}
        />
      )}
    </div>
  );
}
