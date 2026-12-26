'use client';

import React, { useRef } from 'react';

export interface SpotlightCardProps {
  className?: string;
  style?: React.CSSProperties;
  spotlightColor?: string;
  children: React.ReactNode;
}

/**
 * React Bits-inspired SpotlightCard wrapper.
 * Tracks pointer position via CSS custom properties without triggering React re-renders.
 * Disabled automatically under prefers-reduced-motion: reduce and touch-only devices.
 */
export function SpotlightCard({
  className = '',
  style,
  spotlightColor = 'rgba(255, 255, 255, 0.28)',
  children,
}: SpotlightCardProps) {
  const cardRef = useRef<HTMLDivElement>(null);

  const handlePointerMove = (event: React.PointerEvent<HTMLDivElement>) => {
    const node = cardRef.current;
    if (!node || event.pointerType === 'touch') {
      return;
    }
    const rect = node.getBoundingClientRect();
    node.style.setProperty('--spot-x', `${event.clientX - rect.left}px`);
    node.style.setProperty('--spot-y', `${event.clientY - rect.top}px`);
  };

  return (
    <div
      ref={cardRef}
      className={`rb-spotlight-card ${className}`.trim()}
      onPointerMove={handlePointerMove}
      style={
        {
          ...style,
          '--spot-color': spotlightColor,
        } as React.CSSProperties
      }
    >
      <span aria-hidden="true" className="rb-spotlight-overlay" />
      {children}
    </div>
  );
}
