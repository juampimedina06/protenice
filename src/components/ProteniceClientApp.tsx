'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  buildOrderWhatsappUrl,
  calcularResumenPedido,
  CartMap,
  Catalog,
  ComboId,
  DeliveryMode,
  FlavorId,
  isDeliveryMode,
  isVoteCandidateId,
  MAX_LINE_QUANTITY,
  pesos,
  repartosDisponibles,
  revisarCarrito,
  VoteCandidateId,
} from '@/config/catalogo';
import {
  Attempt,
  attemptFor,
  clearError,
  CustomerForm,
  DRAFT_KEY,
  EMPTY_FORM,
  ErrorState,
  fingerprint,
  FormErrors,
  parseDraft,
  reportErrors,
  sendOrder,
  sendVote,
} from '@/lib/checkout';
import { LandingView } from './LandingView';
import {
  ConfirmedOrderSnapshot,
  OrderAppView,
  ProductDetailState,
  StoreStep,
} from './OrderAppView';

const STORAGE_CART_KEY = 'protenice_carrito_v1';
const STORAGE_MODE_KEY = 'protenice_modo_v1';
/** Only holds votes the server accepted; v1 was local only and just preselects. */
const STORAGE_VOTE_KEY = 'protenice_voto_v2';
const OLD_VOTE_KEY = 'protenice_voto_v1';

const FIELD_BY_CODE: Record<string, keyof FormErrors> = {
  invalid_name: 'nom',
  invalid_phone: 'tel',
  invalid_address: 'dir',
};

type AppView = 'inicio' | StoreStep;

interface ProteniceClientAppProps {
  catalog: Catalog;
  /** Server-rendered home section for the supplements page. */
  supplements: React.ReactNode;
}

export function ProteniceClientApp({ catalog, supplements }: ProteniceClientAppProps) {
  const router = useRouter();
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
  const [removedNotice, setRemovedNotice] = useState('');
  const [form, setForm] = useState<CustomerForm>(EMPTY_FORM);
  const [fieldErrors, setFieldErrors] = useState<ErrorState>({ errors: {}, report: 0 });
  const [problem, setProblem] = useState<{ message: string; code?: string } | null>(null);
  const [quote, setQuote] = useState<{ fingerprint: string; total: number } | null>(null);
  const [sending, setSending] = useState(false);
  const [voting, setVoting] = useState(false);
  const [voteError, setVoteError] = useState('');
  const sendingRef = useRef(false);
  const attemptRef = useRef<Attempt | null>(null);

  useEffect(() => {
    try {
      const rawCart = window.localStorage.getItem(STORAGE_CART_KEY);
      if (rawCart) {
        // Checked against the catalog by the effect below, which also reports removals.
        const stored: unknown = JSON.parse(rawCart);
        if (stored && typeof stored === 'object') {
          setCart(stored as CartMap);
        }
      }

      const draft = parseDraft(window.localStorage.getItem(DRAFT_KEY));
      setForm(draft.form);
      attemptRef.current = draft.attempt;

      const rawMode = window.localStorage.getItem(STORAGE_MODE_KEY);
      if (isDeliveryMode(rawMode)) {
        setModo(rawMode);
      }

      const rawVote = window.localStorage.getItem(STORAGE_VOTE_KEY);
      if (isVoteCandidateId(rawVote)) {
        setSavedVoteId(rawVote);
        setSelectedCandidateId(rawVote);
      } else {
        const oldVote = window.localStorage.getItem(OLD_VOTE_KEY);
        if (isVoteCandidateId(oldVote)) {
          setSelectedCandidateId(oldVote);
        }
      }
    } catch {
      // Ignore storage access or JSON parse errors in private/restricted browsers.
    } finally {
      setHydrated(true);
    }
  }, []);

  // A stored or open cart can hold products that are no longer on sale.
  useEffect(() => {
    if (!hydrated) {
      return;
    }
    const checked = revisarCarrito(catalog, cart);
    if (Object.keys(checked.cart).length !== Object.keys(cart).length) {
      setCart(checked.cart);
      if (checked.quitados.length > 0) {
        setRemovedNotice(
          `Sacamos de tu pedido lo que ya no está disponible: ${checked.quitados.join(', ')}.`
        );
      }
    }
  }, [catalog, cart, hydrated]);

  const persistDraft = useCallback((nextForm: CustomerForm) => {
    try {
      window.localStorage.setItem(
        DRAFT_KEY,
        JSON.stringify({ form: nextForm, attempt: attemptRef.current })
      );
    } catch {
      // Without storage a retry still works until the page is reloaded.
    }
  }, []);

  useEffect(() => {
    if (hydrated) {
      persistDraft(form);
    }
  }, [form, hydrated, persistDraft]);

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
    const empty = {
      lineas: [],
      cantidad: 0,
      total: 0,
      totalFormateado: pesos(0),
      tieneCombo: false,
      notaCombo: false,
    };
    const { cart: valid } = revisarCarrito(catalog, cart);
    if (Object.keys(valid).length === 0) {
      return empty;
    }
    try {
      return calcularResumenPedido(catalog, valid, modo);
    } catch {
      return empty;
    }
  }, [catalog, cart, modo]);

  const currentFingerprint = fingerprint(cart, modo, form);
  // After a price change, confirm against the total the server answered with.
  const expectedTotal =
    quote?.fingerprint === currentFingerprint ? quote.total : summary.total;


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
      if (!catalog.flavors[flavorId].available) {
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
    [catalog, navigateTo]
  );

  const openComboDetail = useCallback(
    (comboId: ComboId) => {
      const half = catalog.combos[comboId].potCount / 2;
      const splits = repartosDisponibles(catalog, comboId);
      if (splits.length === 0) {
        return;
      }
      setDetail({
        kind: 'c',
        id: comboId,
        ch: splits.includes(half) ? half : splits[0],
        n: 1,
      });
      navigateTo('ficha');
    },
    [catalog, navigateTo]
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

  const changeForm = useCallback((field: keyof CustomerForm, value: string) => {
    setForm((prev) => ({ ...prev, [field]: value }));
    if (field !== 'nota') {
      setFieldErrors((prev) => clearError(prev, field === 'calle' ? 'dir' : field));
    }
  }, []);

  const handleConfirmOrder = async (website: string) => {
    if (sendingRef.current || summary.lineas.length === 0 || !catalog.store.open) {
      return;
    }

    const name = form.nom.trim();
    const address = form.calle.trim();
    const errors: FormErrors = {};
    if (!name) {
      errors.nom = 'Decinos tu nombre.';
    } else if (name.length < 2) {
      errors.nom = 'El nombre tiene que tener al menos 2 letras.';
    }
    if (form.tel.replace(/\D/g, '').length < 8) {
      errors.tel = 'Poné tu WhatsApp con la característica.';
    }
    if (modo === 'd' && !address) {
      errors.dir = 'Decinos a dónde lo llevamos.';
    } else if (modo === 'd' && address.length < 5) {
      errors.dir = 'Poné la dirección completa, con calle y número.';
    }
    setFieldErrors((prev) => reportErrors(prev, errors));
    setProblem(null);
    if (Object.keys(errors).length > 0) {
      return;
    }

    sendingRef.current = true;
    setSending(true);
    attemptRef.current = attemptFor(attemptRef.current, currentFingerprint);
    persistDraft(form);

    const result = await sendOrder({
      idempotencyKey: attemptRef.current.key,
      name,
      phone: form.tel.trim(),
      mode: modo,
      address: modo === 'd' ? address : '',
      note: form.nota.trim(),
      items: cart,
      expectedTotal,
      website,
    });

    sendingRef.current = false;
    setSending(false);

    if (result.kind === 'ok') {
      const { order } = result;
      const notaCombo = order.shippingCost === null;
      const total = pesos(order.total);
      setConfirmedOrder({
        numero: order.number,
        texto: `Gracias, ${name}. Te escribimos por WhatsApp para coordinar ${
          modo === 'r' ? 'el retiro.' : 'la entrega.'
        }`,
        lineas: order.lines,
        total,
        notaCombo,
        whatsappUrl: buildOrderWhatsappUrl({
          orderNumber: order.number,
          customerName: name,
          customerPhone: form.tel.trim(),
          deliveryMode: modo,
          customerAddress: address,
          customerNote: form.nota.trim(),
          lineas: order.lines,
          totalFormateado: total,
          tieneCombo: notaCombo,
        }),
      });
      attemptRef.current = null;
      setForm((prev) => ({ ...prev, nota: '' }));
      setCart({});
      setQuote(null);
      setRemovedNotice('');
      setDetail(null);
      navigateTo('listo');
      return;
    }

    if (result.kind === 'price_changed') {
      setQuote({ fingerprint: currentFingerprint, total: result.total });
      setProblem({
        message: `Los precios cambiaron y todavía no guardamos tu pedido. El total ahora es ${pesos(
          result.total
        )}. Revisalo y confirmá de nuevo.`,
      });
      router.refresh();
      return;
    }

    if (result.kind === 'rejected') {
      const field = FIELD_BY_CODE[result.code];
      if (field) {
        setFieldErrors((prev) => reportErrors(prev, { [field]: result.message }));
      } else {
        setProblem({ message: result.message, code: result.code });
      }
      router.refresh();
      return;
    }

    setProblem({
      message:
        'No pudimos confirmar tu pedido. Tu carrito y tus datos siguen acá: revisá la conexión y tocá confirmar otra vez. Si no cambiás nada, no se duplica.',
    });
  };

  const handleConfirmVote = useCallback(async () => {
    if (!selectedCandidateId || voting) {
      return;
    }
    setVoting(true);
    setVoteError('');
    const error = await sendVote(selectedCandidateId);
    setVoting(false);
    if (error) {
      setVoteError(error);
    } else {
      setSavedVoteId(selectedCandidateId);
    }
  }, [selectedCandidateId, voting]);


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
          catalog={catalog}
          supplements={supplements}
          removedNotice={removedNotice}
          voting={voting}
          voteError={voteError}
          cartCount={summary.cantidad}
          aviso={aviso}
          onClearAviso={() => setAviso('')}
          onOpenStore={() => navigateTo('menu')}
          onOpenComboDetail={openComboDetail}
          onAddCartItem={adjustCartItem}
          selectedCandidateId={selectedCandidateId}
          savedVoteId={savedVoteId}
          onSelectCandidate={(candidateId) => {
            setVoteError('');
            setSelectedCandidateId(candidateId);
          }}
          onConfirmVote={handleConfirmVote}
        />
      ) : (
        <OrderAppView
          catalog={catalog}
          removedNotice={removedNotice}
          form={form}
          fieldErrors={fieldErrors}
          problem={problem}
          sending={sending}
          onChangeForm={changeForm}
          onClearErrors={() => {
            setFieldErrors((prev) => ({ ...prev, errors: {} }));
            setProblem(null);
          }}
          step={view}
          modo={modo}
          lineas={summary.lineas}
          cantidad={summary.cantidad}
          totalFormateado={summary.totalFormateado}
          totalAConfirmar={pesos(expectedTotal)}
          tieneCombo={summary.tieneCombo}
          notaCombo={summary.notaCombo}
          detail={detail}
          confirmedOrder={confirmedOrder}
          onChangeMode={(nextMode) => {
            setProblem(null);
            setModo(nextMode);
          }}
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
