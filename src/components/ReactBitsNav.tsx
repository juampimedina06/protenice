'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { BagIcon } from './PixelIcons';

const NAV_ITEMS = [
  { id: 'sabores', href: '#sabores', label: 'Sabores' },
  { id: 'combos', href: '#combos', label: 'Combos' },
  { id: 'votar', href: '#votar', label: 'Votar' },
  { id: 'juego', href: '#juego', label: 'Jugar' },
] as const;

type NavSectionId = (typeof NAV_ITEMS)[number]['id'];

export interface ReactBitsNavProps {
  cartCount: number;
  onOpenStore: () => void;
}

/**
 * React Bits PillNav-inspired floating sticky navigation bar.
 * Features frosted-glass capsule styling, scroll-spy active section tracking,
 * an animated sliding pill indicator, vertical text-rollover hover, and a mobile drawer.
 */
export function ReactBitsNav({ cartCount, onOpenStore }: ReactBitsNavProps) {
  const [activeId, setActiveId] = useState<NavSectionId | null>(null);
  const [hoveredId, setHoveredId] = useState<NavSectionId | null>(null);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [pillStyle, setPillStyle] = useState<{ x: number; width: number; visible: boolean }>({
    x: 0,
    width: 0,
    visible: false,
  });

  const trackRef = useRef<HTMLDivElement>(null);
  const linkRefs = useRef<Record<NavSectionId, HTMLAnchorElement | null>>({
    sabores: null,
    combos: null,
    votar: null,
    juego: null,
  });

  const targetId = hoveredId ?? activeId;

  const measurePill = useCallback((id: NavSectionId | null) => {
    const track = trackRef.current;
    if (!track || !id) {
      setPillStyle((prev) => (prev.visible ? { ...prev, visible: false } : prev));
      return;
    }
    const link = linkRefs.current[id];
    if (!link) {
      return;
    }
    const trackRect = track.getBoundingClientRect();
    const linkRect = link.getBoundingClientRect();
    if (linkRect.width === 0) {
      return;
    }
    setPillStyle({
      x: linkRect.left - trackRect.left,
      width: linkRect.width,
      visible: true,
    });
  }, []);

  useEffect(() => {
    measurePill(targetId);
  }, [targetId, measurePill]);

  useEffect(() => {
    const onResize = () => {
      measurePill(targetId);
      if (window.innerWidth > 768) {
        setMobileOpen(false);
      }
    };
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, [targetId, measurePill]);

  useEffect(() => {
    if (typeof IntersectionObserver === 'undefined') {
      return;
    }

    const sections = NAV_ITEMS.map((item) => document.getElementById(item.id)).filter(
      (el): el is HTMLElement => el !== null
    );
    if (sections.length === 0) {
      return;
    }

    const visibleRatios = new Map<string, number>();

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          visibleRatios.set(entry.target.id, entry.isIntersecting ? entry.intersectionRatio : 0);
        }

        let bestId: NavSectionId | null = null;
        let bestRatio = 0;
        for (const item of NAV_ITEMS) {
          const ratio = visibleRatios.get(item.id) ?? 0;
          if (ratio > bestRatio) {
            bestRatio = ratio;
            bestId = item.id;
          }
        }
        if (bestId) {
          setActiveId(bestId);
        } else if (window.scrollY < 260) {
          setActiveId(null);
        }
      },
      {
        rootMargin: '-22% 0px -48% 0px',
        threshold: [0, 0.15, 0.35, 0.6],
      }
    );

    for (const section of sections) {
      observer.observe(section);
    }

    const onScrollTop = () => {
      if (window.scrollY < 220) {
        setActiveId(null);
      }
    };
    window.addEventListener('scroll', onScrollTop, { passive: true });

    return () => {
      observer.disconnect();
      window.removeEventListener('scroll', onScrollTop);
    };
  }, []);

  useEffect(() => {
    if (!mobileOpen) {
      return;
    }
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setMobileOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [mobileOpen]);

  return (
    <header className="rb-nav-header">
      <div className="rb-nav-shell">
        <div className="rb-nav-bar">
          <a
            href="#inicio"
            aria-label="PROTENICE, inicio"
            className="rb-nav-logo"
            onClick={() => {
              setActiveId(null);
              setMobileOpen(false);
            }}
          >
            <img src="/imagenes/logo-letras.png" alt="PROTENICE" className="rb-nav-logo-img" />
          </a>

          <nav aria-label="Principal" className="rb-pill-nav">
            <div
              ref={trackRef}
              className="rb-pill-track"
              onMouseLeave={() => setHoveredId(null)}
            >
              <span
                aria-hidden="true"
                className="rb-pill-indicator"
                style={{
                  width: pillStyle.width,
                  transform: `translate3d(${pillStyle.x}px, 0, 0)`,
                  opacity: pillStyle.visible ? 1 : 0,
                }}
              />
              {NAV_ITEMS.map((item) => {
                const isActive = activeId === item.id;
                const isHighlighted = targetId === item.id;
                return (
                  <a
                    key={item.id}
                    ref={(el) => {
                      linkRefs.current[item.id] = el;
                    }}
                    href={item.href}
                    className={`rb-pill-link${isHighlighted ? ' is-active' : ''}`}
                    aria-current={isActive ? 'true' : undefined}
                    onMouseEnter={() => setHoveredId(item.id)}
                    onFocus={() => setHoveredId(item.id)}
                    onBlur={() => setHoveredId(null)}
                    onClick={() => setActiveId(item.id)}
                  >
                    <span className="rb-pill-label-wrap">
                      <span className="rb-pill-label rb-pill-label-top">{item.label}</span>
                      <span aria-hidden="true" className="rb-pill-label rb-pill-label-bottom">
                        {item.label}
                      </span>
                    </span>
                  </a>
                );
              })}
              {/* A route, not a section: it stays out of NAV_ITEMS and the scroll-spy. */}
              <Link href="/suplementos" className="rb-pill-link" onMouseEnter={() => setHoveredId(null)}>
                <span className="rb-pill-label-wrap">
                  <span className="rb-pill-label rb-pill-label-top">Suplementos</span>
                  <span aria-hidden="true" className="rb-pill-label rb-pill-label-bottom">
                    Suplementos
                  </span>
                </span>
              </Link>
            </div>
          </nav>

          <div className="rb-nav-actions">
            <button
              type="button"
              className="b rb-cart-btn"
              onClick={() => {
                setMobileOpen(false);
                onOpenStore();
              }}
              aria-label={`Mi pedido, ${cartCount} productos`}
            >
              <BagIcon />
              <span>Mi pedido</span>
              {cartCount > 0 && <span className="rb-cart-badge">{cartCount}</span>}
            </button>

            <button
              type="button"
              className={`rb-menu-toggle${mobileOpen ? ' is-open' : ''}`}
              aria-label={mobileOpen ? 'Cerrar menú' : 'Abrir menú'}
              aria-expanded={mobileOpen}
              aria-controls="rb-mobile-drawer"
              onClick={() => setMobileOpen((prev) => !prev)}
            >
              <span className="rb-menu-bars" aria-hidden="true">
                <span />
                <span />
                <span />
              </span>
            </button>
          </div>
        </div>

        {mobileOpen && (
          <nav id="rb-mobile-drawer" aria-label="Secciones" className="rb-mobile-drawer">
            {NAV_ITEMS.map((item) => {
              const isActive = activeId === item.id;
              return (
                <a
                  key={item.id}
                  href={item.href}
                  className={`rb-mobile-link${isActive ? ' is-active' : ''}`}
                  aria-current={isActive ? 'true' : undefined}
                  onClick={() => {
                    setActiveId(item.id);
                    setMobileOpen(false);
                  }}
                >
                  <span>{item.label}</span>
                  <span aria-hidden="true" className="rb-mobile-dot" />
                </a>
              );
            })}
            <Link href="/suplementos" className="rb-mobile-link" onClick={() => setMobileOpen(false)}>
              <span>Suplementos</span>
              <span aria-hidden="true" className="rb-mobile-dot" />
            </Link>
          </nav>
        )}
      </div>
    </header>
  );
}
