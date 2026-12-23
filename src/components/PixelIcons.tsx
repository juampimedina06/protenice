import React from 'react';

const ICE_GRID_30G: readonly number[] = [
  1, 1, 1, 0, 1, 1, 1, 0, 0, 1, 1, 1,
  0, 0, 1, 0, 1, 0, 1, 0, 0, 1, 0, 0,
  1, 1, 1, 0, 1, 0, 1, 0, 0, 1, 0, 1,
  0, 0, 1, 0, 1, 0, 1, 0, 0, 1, 0, 1,
  1, 1, 1, 0, 1, 1, 1, 0, 0, 1, 1, 1,
];

export const PRIMARY_BTN_STYLE: React.CSSProperties = {
  display: 'inline-flex',
  alignItems: 'center',
  justifyContent: 'center',
  gap: 11,
  minHeight: 54,
  boxSizing: 'border-box',
  padding: '12px 26px',
  borderRadius: 14,
  font: '600 18px/1.2 Inter, sans-serif',
  textDecoration: 'none',
  cursor: 'pointer',
  border: 0,
  background: '#020A12',
  color: '#B5EAFF',
  boxShadow:
    'inset 0 0 0 2px #3FA9D8, inset 0 0 20px 3px rgba(111,214,255,0.85), 0 0 18px -1px rgba(111,214,255,0.55)',
};

export const SECONDARY_BTN_STYLE: React.CSSProperties = {
  display: 'inline-flex',
  alignItems: 'center',
  justifyContent: 'center',
  gap: 11,
  minHeight: 54,
  boxSizing: 'border-box',
  padding: '12px 26px',
  borderRadius: 14,
  font: '600 18px/1.2 Inter, sans-serif',
  textDecoration: 'none',
  cursor: 'pointer',
  border: 0,
  background: '#020A12',
  color: '#B5EAFF',
  boxShadow: 'inset 0 0 0 2px #2B7FA8, inset 0 0 12px -3px rgba(111,214,255,0.6)',
};

export function BagIcon() {
  return (
    <svg
      aria-hidden="true"
      width="22"
      height="22"
      viewBox="0 0 10 10"
      shapeRendering="crispEdges"
      style={{ flex: 'none' }}
    >
      <path
        d="M3 0h1v1h-1zM4 0h1v1h-1zM5 0h1v1h-1zM2 1h1v1h-1zM6 1h1v1h-1zM1 2h1v1h-1zM2 2h1v1h-1zM3 2h1v1h-1zM4 2h1v1h-1zM5 2h1v1h-1zM6 2h1v1h-1zM7 2h1v1h-1zM1 3h1v1h-1zM2 3h1v1h-1zM3 3h1v1h-1zM4 3h1v1h-1zM5 3h1v1h-1zM6 3h1v1h-1zM7 3h1v1h-1zM1 4h1v1h-1zM2 4h1v1h-1zM4 4h1v1h-1zM6 4h1v1h-1zM7 4h1v1h-1zM1 5h1v1h-1zM2 5h1v1h-1zM3 5h1v1h-1zM4 5h1v1h-1zM5 5h1v1h-1zM6 5h1v1h-1zM7 5h1v1h-1zM1 6h1v1h-1zM2 6h1v1h-1zM3 6h1v1h-1zM4 6h1v1h-1zM5 6h1v1h-1zM6 6h1v1h-1zM7 6h1v1h-1zM1 7h1v1h-1zM2 7h1v1h-1zM3 7h1v1h-1zM4 7h1v1h-1zM5 7h1v1h-1zM6 7h1v1h-1zM7 7h1v1h-1z"
        fill="currentColor"
      />
    </svg>
  );
}

export function ConeIcon() {
  return (
    <svg
      aria-hidden="true"
      width="22"
      height="22"
      viewBox="0 0 10 10"
      shapeRendering="crispEdges"
      style={{ flex: 'none' }}
    >
      <path
        d="M4 0h1v1h-1zM3 1h1v1h-1zM4 1h1v1h-1zM5 1h1v1h-1zM2 2h1v1h-1zM3 2h1v1h-1zM4 2h1v1h-1zM5 2h1v1h-1zM6 2h1v1h-1zM1 3h1v1h-1zM2 3h1v1h-1zM3 3h1v1h-1zM4 3h1v1h-1zM5 3h1v1h-1zM6 3h1v1h-1zM7 3h1v1h-1zM1 4h1v1h-1zM2 4h1v1h-1zM3 4h1v1h-1zM4 4h1v1h-1zM5 4h1v1h-1zM6 4h1v1h-1zM7 4h1v1h-1zM2 6h1v1h-1zM3 6h1v1h-1zM4 6h1v1h-1zM5 6h1v1h-1zM6 6h1v1h-1zM2 7h1v1h-1zM3 7h1v1h-1zM4 7h1v1h-1zM5 7h1v1h-1zM6 7h1v1h-1zM3 8h1v1h-1zM4 8h1v1h-1zM5 8h1v1h-1zM4 9h1v1h-1z"
        fill="currentColor"
      />
    </svg>
  );
}

export function GamepadIcon() {
  return (
    <svg
      aria-hidden="true"
      width="22"
      height="22"
      viewBox="0 0 10 10"
      shapeRendering="crispEdges"
      style={{ flex: 'none' }}
    >
      <path
        d="M1 1h1v1h-1zM2 1h1v1h-1zM3 1h1v1h-1zM4 1h1v1h-1zM5 1h1v1h-1zM6 1h1v1h-1zM7 1h1v1h-1zM8 1h1v1h-1zM0 2h1v1h-1zM1 2h1v1h-1zM2 2h1v1h-1zM3 2h1v1h-1zM4 2h1v1h-1zM5 2h1v1h-1zM6 2h1v1h-1zM7 2h1v1h-1zM8 2h1v1h-1zM9 2h1v1h-1zM0 3h1v1h-1zM1 3h1v1h-1zM3 3h1v1h-1zM4 3h1v1h-1zM5 3h1v1h-1zM6 3h1v1h-1zM8 3h1v1h-1zM9 3h1v1h-1zM0 4h1v1h-1zM4 4h1v1h-1zM5 4h1v1h-1zM6 4h1v1h-1zM7 4h1v1h-1zM8 4h1v1h-1zM9 4h1v1h-1zM0 5h1v1h-1zM1 5h1v1h-1zM3 5h1v1h-1zM4 5h1v1h-1zM5 5h1v1h-1zM7 5h1v1h-1zM8 5h1v1h-1zM9 5h1v1h-1zM0 6h1v1h-1zM1 6h1v1h-1zM2 6h1v1h-1zM3 6h1v1h-1zM4 6h1v1h-1zM5 6h1v1h-1zM6 6h1v1h-1zM7 6h1v1h-1zM8 6h1v1h-1zM9 6h1v1h-1zM0 7h1v1h-1zM1 7h1v1h-1zM2 7h1v1h-1zM7 7h1v1h-1zM8 7h1v1h-1zM9 7h1v1h-1zM1 8h1v1h-1zM8 8h1v1h-1z"
        fill="currentColor"
      />
    </svg>
  );
}

export function TrophyIcon() {
  return (
    <svg
      aria-hidden="true"
      width="22"
      height="22"
      viewBox="0 0 10 10"
      shapeRendering="crispEdges"
      style={{ flex: 'none' }}
    >
      <path
        d="M0 0h1v1h-1zM1 0h1v1h-1zM2 0h1v1h-1zM3 0h1v1h-1zM4 0h1v1h-1zM5 0h1v1h-1zM6 0h1v1h-1zM7 0h1v1h-1zM8 0h1v1h-1zM0 1h1v1h-1zM2 1h1v1h-1zM3 1h1v1h-1zM4 1h1v1h-1zM5 1h1v1h-1zM6 1h1v1h-1zM8 1h1v1h-1zM0 2h1v1h-1zM2 2h1v1h-1zM3 2h1v1h-1zM4 2h1v1h-1zM5 2h1v1h-1zM6 2h1v1h-1zM8 2h1v1h-1zM1 3h1v1h-1zM2 3h1v1h-1zM3 3h1v1h-1zM4 3h1v1h-1zM5 3h1v1h-1zM6 3h1v1h-1zM7 3h1v1h-1zM2 4h1v1h-1zM3 4h1v1h-1zM4 4h1v1h-1zM5 4h1v1h-1zM6 4h1v1h-1zM3 5h1v1h-1zM4 5h1v1h-1zM5 5h1v1h-1zM4 6h1v1h-1zM3 7h1v1h-1zM4 7h1v1h-1zM5 7h1v1h-1zM2 8h1v1h-1zM3 8h1v1h-1zM4 8h1v1h-1zM5 8h1v1h-1zM6 8h1v1h-1z"
        fill="currentColor"
      />
    </svg>
  );
}

export function GiftIcon() {
  return (
    <svg
      aria-hidden="true"
      width="22"
      height="22"
      viewBox="0 0 10 10"
      shapeRendering="crispEdges"
      style={{ flex: 'none' }}
    >
      <path
        d="M2 0h1v1h-1zM3 0h1v1h-1zM5 0h1v1h-1zM6 0h1v1h-1zM2 1h1v1h-1zM4 1h1v1h-1zM6 1h1v1h-1zM1 2h1v1h-1zM2 2h1v1h-1zM3 2h1v1h-1zM4 2h1v1h-1zM5 2h1v1h-1zM6 2h1v1h-1zM7 2h1v1h-1zM1 3h1v1h-1zM2 3h1v1h-1zM3 3h1v1h-1zM5 3h1v1h-1zM6 3h1v1h-1zM7 3h1v1h-1zM1 5h1v1h-1zM2 5h1v1h-1zM3 5h1v1h-1zM5 5h1v1h-1zM6 5h1v1h-1zM7 5h1v1h-1zM1 6h1v1h-1zM2 6h1v1h-1zM3 6h1v1h-1zM5 6h1v1h-1zM6 6h1v1h-1zM7 6h1v1h-1zM1 7h1v1h-1zM2 7h1v1h-1zM3 7h1v1h-1zM5 7h1v1h-1zM6 7h1v1h-1zM7 7h1v1h-1zM1 8h1v1h-1zM2 8h1v1h-1zM3 8h1v1h-1zM5 8h1v1h-1zM6 8h1v1h-1zM7 8h1v1h-1z"
        fill="currentColor"
      />
    </svg>
  );
}

export function CheckIcon() {
  return (
    <svg
      aria-hidden="true"
      width="22"
      height="22"
      viewBox="0 0 10 10"
      shapeRendering="crispEdges"
      style={{ flex: 'none' }}
    >
      <path
        d="M9 0h1v1h-1zM8 1h1v1h-1zM9 1h1v1h-1zM7 2h1v1h-1zM8 2h1v1h-1zM0 3h1v1h-1zM6 3h1v1h-1zM7 3h1v1h-1zM0 4h1v1h-1zM1 4h1v1h-1zM5 4h1v1h-1zM6 4h1v1h-1zM1 5h1v1h-1zM2 5h1v1h-1zM4 5h1v1h-1zM5 5h1v1h-1zM2 6h1v1h-1zM3 6h1v1h-1zM4 6h1v1h-1zM3 7h1v1h-1z"
        fill="currentColor"
      />
    </svg>
  );
}

export function SnowflakeIcon() {
  return (
    <svg
      aria-hidden="true"
      width="22"
      height="22"
      viewBox="0 0 10 10"
      shapeRendering="crispEdges"
      style={{ flex: 'none' }}
    >
      <path
        d="M4 0h1v1h-1zM1 1h1v1h-1zM4 1h1v1h-1zM7 1h1v1h-1zM2 2h1v1h-1zM4 2h1v1h-1zM6 2h1v1h-1zM3 3h1v1h-1zM4 3h1v1h-1zM5 3h1v1h-1zM0 4h1v1h-1zM1 4h1v1h-1zM2 4h1v1h-1zM3 4h1v1h-1zM4 4h1v1h-1zM5 4h1v1h-1zM6 4h1v1h-1zM7 4h1v1h-1zM8 4h1v1h-1zM3 5h1v1h-1zM4 5h1v1h-1zM5 5h1v1h-1zM2 6h1v1h-1zM4 6h1v1h-1zM6 6h1v1h-1zM1 7h1v1h-1zM4 7h1v1h-1zM7 7h1v1h-1zM4 8h1v1h-1z"
        fill="currentColor"
      />
    </svg>
  );
}

export function BackArrowIcon() {
  return (
    <svg
      aria-hidden="true"
      width="18"
      height="18"
      viewBox="0 0 10 10"
      shapeRendering="crispEdges"
      style={{ flex: 'none' }}
    >
      <path
        d="M6 0h2v3H6zM4 2h3v3H4zM2 4h3v2H2zM4 5h3v3H4zM6 7h2v3H6z"
        fill="currentColor"
      />
    </svg>
  );
}

export function SnowBackgroundPattern() {
  return (
    <svg
      aria-hidden="true"
      width="100%"
      height="100%"
      style={{ position: 'absolute', inset: 0 }}
    >
      <defs>
        <pattern id="nieve" width="220" height="180" patternUnits="userSpaceOnUse">
          <path
            d="M18 22h6v6h-6zM96 70h4v4h-4zM170 34h8v8h-8zM52 128h8v8h-8zM138 150h4v4h-4zM204 104h6v6h-6z"
            fill="#6FD6FF"
            opacity="0.18"
          />
        </pattern>
      </defs>
      <rect width="100%" height="100%" fill="url(#nieve)" />
    </svg>
  );
}

export function IceBadge30g({ label }: { label: string }) {
  return (
    <div
      role="img"
      aria-label={label}
      style={{
        width: 'min(100%, 432px)',
        display: 'grid',
        gridTemplateColumns: 'repeat(12, minmax(0, 1fr))',
        aspectRatio: '12 / 5',
      }}
    >
      {ICE_GRID_30G.map((cell, idx) => (
        <i key={idx} className={cell ? 'h' : undefined} />
      ))}
    </div>
  );
}

export function FiacaEnemySvg({ left, top }: { left: string; top: string }) {
  return (
    <svg
      className="mv"
      aria-hidden="true"
      viewBox="0 0 12 12"
      shapeRendering="crispEdges"
      style={{
        position: 'absolute',
        left,
        top,
        width: '9.09%',
        height: '11.11%',
      }}
    >
      <path d="M3 1h6v1h1v1h1v7h-1v1H2v-1H1V3h1V2h1z" fill="#6B5BB5" />
      <path d="M3 2h6v1H3zM2 3h1v3H2z" fill="#9C8DE6" />
      <path d="M3 5h2v1H3zM7 5h2v1H7z" fill="#15102B" />
      <path d="M4 8h4v1H4z" fill="#15102B" />
    </svg>
  );
}
