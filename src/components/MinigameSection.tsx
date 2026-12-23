'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  FiacaEnemySvg,
  GamepadIcon,
  PRIMARY_BTN_STYLE,
  SnowflakeIcon,
} from './PixelIcons';

const MAPA = [
  '.....F.....',
  '.##.###.##.',
  '.#F..#..F#.',
  '.#.#...#.#.',
  '...#...#...',
  '.#.#...#.#.',
  '.#F..#..F#.',
  '.##.###.##.',
  '.....F.....',
] as const;

const TOTAL_CHERRIES = 6;
const GRID_COLS = 11;
const GRID_ROWS = 9;

type GamePhase = 'listo' | 'jugando' | 'gano' | 'perdio';
type DirectionTuple = readonly [number, number];

interface Point {
  x: number;
  y: number;
}

interface GameState {
  fase: GamePhase;
  hielo: boolean[];
  fr: Point[];
  j: Point;
  dir: DirectionTuple;
  malos: Point[];
}

const DIRECTION_BY_KEY: Record<string, DirectionTuple> = {
  ArrowUp: [0, -1],
  ArrowDown: [0, 1],
  ArrowLeft: [-1, 0],
  ArrowRight: [1, 0],
};

const ALL_DIRECTIONS: readonly DirectionTuple[] = [
  [0, -1],
  [0, 1],
  [-1, 0],
  [1, 0],
];

const DPAD_BTN_STYLE: React.CSSProperties = {
  width: 56,
  height: 50,
  border: '2px solid #3FA9D8',
  borderRadius: 10,
  background: '#020A12',
  boxShadow: 'inset 0 0 14px 0 rgba(111,214,255,0.7)',
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  cursor: 'pointer',
  padding: 0,
};

function createInitialGameState(fase: GamePhase): GameState {
  const hielo: boolean[] = [];
  const fr: Point[] = [];
  MAPA.forEach((row, y) => {
    row.split('').forEach((cell, x) => {
      hielo.push(cell === '#');
      if (cell === 'F') {
        fr.push({ x, y });
      }
    });
  });

  return {
    fase,
    hielo,
    fr,
    j: { x: 5, y: 4 },
    dir: [1, 0],
    malos: [
      { x: 0, y: 0 },
      { x: 10, y: 8 },
    ],
  };
}

function isFreeCell(hielo: boolean[], x: number, y: number): boolean {
  return (
    x >= 0 &&
    y >= 0 &&
    x < GRID_COLS &&
    y < GRID_ROWS &&
    !hielo[y * GRID_COLS + x]
  );
}

function evaluateGameEnd(state: GameState): GameState {
  if (state.malos.some((enemy) => enemy.x === state.j.x && enemy.y === state.j.y)) {
    return { ...state, fase: 'perdio' };
  }
  if (state.fr.length === 0) {
    return { ...state, fase: 'gano' };
  }
  return state;
}

function toPercentPosition(point: Point): { x: string; y: string } {
  return {
    x: `${(point.x * 100) / GRID_COLS}%`,
    y: `${(point.y * 100) / GRID_ROWS}%`,
  };
}

export interface MinigameSectionProps {
  playerImage: string;
}

export function MinigameSection({ playerImage }: MinigameSectionProps) {
  const [game, setGame] = useState<GameState>(() => createInitialGameState('listo'));
  const freezeButtonRef = useRef<HTMLButtonElement | null>(null);

  const mover = useCallback((direction: DirectionTuple) => {
    setGame((prev) => {
      if (prev.fase !== 'jugando') {
        return prev;
      }
      const nextX = prev.j.x + direction[0];
      const nextY = prev.j.y + direction[1];
      let nextPlayer = prev.j;
      let nextCherries = prev.fr;

      if (isFreeCell(prev.hielo, nextX, nextY)) {
        nextPlayer = { x: nextX, y: nextY };
        nextCherries = prev.fr.filter((cherry) => cherry.x !== nextX || cherry.y !== nextY);
      }

      return evaluateGameEnd({
        ...prev,
        dir: direction,
        j: nextPlayer,
        fr: nextCherries,
      });
    });
  }, []);

  const congelar = useCallback(() => {
    setGame((prev) => {
      if (prev.fase !== 'jugando') {
        return prev;
      }
      const hielo = prev.hielo.slice();
      const [dx, dy] = prev.dir;
      let x = prev.j.x + dx;
      let y = prev.j.y + dy;
      const inBounds = () => x >= 0 && y >= 0 && x < GRID_COLS && y < GRID_ROWS;

      if (!inBounds()) {
        return prev;
      }

      const romper = hielo[y * GRID_COLS + x];
      while (inBounds() && hielo[y * GRID_COLS + x] === romper) {
        if (
          !romper &&
          (prev.malos.some((enemy) => enemy.x === x && enemy.y === y) ||
            prev.fr.some((cherry) => cherry.x === x && cherry.y === y))
        ) {
          break;
        }
        hielo[y * GRID_COLS + x] = !romper;
        x += dx;
        y += dy;
      }

      return {
        ...prev,
        hielo,
      };
    });
  }, []);

  const iniciarJuego = useCallback(() => {
    setGame(createInitialGameState('jugando'));
    freezeButtonRef.current?.focus({ preventScroll: true });
  }, []);

  useEffect(() => {
    if (game.fase !== 'jugando') {
      return;
    }

    const timer = window.setInterval(() => {
      setGame((prev) => {
        if (prev.fase !== 'jugando') {
          return prev;
        }
        const malos = prev.malos.map((enemy) => {
          const candidates = ALL_DIRECTIONS.map((d) => ({
            x: enemy.x + d[0],
            y: enemy.y + d[1],
          })).filter((cell) => isFreeCell(prev.hielo, cell.x, cell.y));

          if (candidates.length === 0) {
            return enemy;
          }

          const manhattan = (cell: Point) =>
            Math.abs(cell.x - prev.j.x) + Math.abs(cell.y - prev.j.y);

          if (Math.random() < 0.55) {
            return [...candidates].sort((a, b) => manhattan(a) - manhattan(b))[0];
          }
          return candidates[Math.floor(Math.random() * candidates.length)];
        });

        return evaluateGameEnd({
          ...prev,
          malos,
        });
      });
    }, 560);

    return () => {
      window.clearInterval(timer);
    };
  }, [game.fase]);

  useEffect(() => {
    if (game.fase !== 'jugando') {
      return;
    }

    const handleKeyDown = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA')) {
        return;
      }

      const direction = DIRECTION_BY_KEY[event.key];
      if (direction) {
        event.preventDefault();
        mover(direction);
        return;
      }

      if (event.key === ' ' || event.code === 'Space') {
        event.preventDefault();
        congelar();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [game.fase, mover, congelar]);

  const playerPos = toPercentPosition(game.j);
  const collectedCount = TOTAL_CHERRIES - game.fr.length;
  const showOverlay = game.fase !== 'jugando';
  const overlayTitle =
    game.fase === 'listo'
      ? '¿Listo para el frío?'
      : game.fase === 'gano'
        ? '¡Nivel completado!'
        : game.fase === 'perdio'
          ? 'Te agarró la Fiaca'
          : '';
  const playButtonLabel = game.fase === 'listo' ? 'Jugar' : 'Jugar de nuevo';

  return (
    <section
      id="juego"
      style={{
        maxWidth: 1280,
        margin: '0 auto',
        padding: '96px 24px 0',
        boxSizing: 'border-box',
        display: 'flex',
        flexWrap: 'wrap',
        gap: 36,
        alignItems: 'center',
      }}
    >
      <div
        style={{
          flex: '1 1 320px',
          minWidth: 0,
          display: 'flex',
          flexDirection: 'column',
          gap: 20,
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
          <span style={{ color: '#FFB51F' }}>Nivel 1.</span> Juntá las cerezas
        </h2>
        <p style={{ margin: 0, color: '#C3D0E0', fontSize: 18 }}>
          Que no te agarre la Fiaca. Congelá el camino para frenarla y rompé el hielo para pasar.
        </p>
        <p
          style={{
            margin: 0,
            fontFamily: "'Jersey 10', sans-serif",
            fontSize: 34,
            lineHeight: 1,
            color: '#FFB51F',
          }}
        >
          Cerezas {collectedCount} de {TOTAL_CHERRIES}
        </p>
        <p style={{ margin: 0, color: '#A9B7C9', fontSize: 16 }}>
          En la compu usá las flechas y la barra espaciadora.
        </p>
      </div>

      <div
        style={{
          flex: '999 1 520px',
          minWidth: 0,
          display: 'flex',
          flexDirection: 'column',
          gap: 22,
        }}
      >
        <div
          className="f-hielo"
          style={{
            color: '#0A1F3A',
            borderRadius: 24,
            padding: 'clamp(14px, 2vw, 26px)',
          }}
        >
          <div
            style={{
              position: 'relative',
              width: '100%',
              aspectRatio: '11 / 9',
              borderRadius: 8,
              overflow: 'hidden',
            }}
          >
            <div
              style={{
                position: 'absolute',
                inset: 0,
                display: 'grid',
                gridTemplateColumns: 'repeat(11, minmax(0, 1fr))',
                gridTemplateRows: 'repeat(9, minmax(0, 1fr))',
              }}
            >
              {game.hielo.map((isIce, idx) => (
                <div key={idx} className={isIce ? 'h' : 'v'} />
              ))}
            </div>

            {game.fr.map((cherry) => {
              const pos = toPercentPosition(cherry);
              return (
                <img
                  key={`${cherry.x}-${cherry.y}`}
                  src="/imagenes/juego-cereza.png"
                  alt="Cereza"
                  style={{
                    position: 'absolute',
                    left: pos.x,
                    top: pos.y,
                    width: '9.09%',
                    height: '11.11%',
                    boxSizing: 'border-box',
                    padding: '1%',
                    objectFit: 'contain',
                  }}
                />
              );
            })}

            {game.malos.map((enemy, idx) => {
              const pos = toPercentPosition(enemy);
              return <FiacaEnemySvg key={idx} left={pos.x} top={pos.y} />;
            })}

            <img
              className="mv"
              src={playerImage}
              alt="Tu personaje"
              style={{
                position: 'absolute',
                left: playerPos.x,
                top: playerPos.y,
                width: '9.09%',
                height: '11.11%',
                objectFit: 'contain',
              }}
            />

            {showOverlay && (
              <div
                style={{
                  position: 'absolute',
                  inset: 0,
                  background: 'rgba(4, 8, 16, 0.88)',
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: 18,
                  textAlign: 'center',
                  padding: 16,
                }}
              >
                <p
                  role="status"
                  style={{
                    margin: 0,
                    fontFamily: "'Jersey 10', sans-serif",
                    fontSize: 'clamp(34px, 5vw, 64px)',
                    lineHeight: 0.95,
                    color: '#FFB51F',
                  }}
                >
                  {overlayTitle}
                </p>
                <button
                  type="button"
                  className="b"
                  onClick={iniciarJuego}
                  style={PRIMARY_BTN_STYLE}
                >
                  <GamepadIcon />
                  {playButtonLabel}
                </button>
              </div>
            )}
          </div>
        </div>

        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'center',
            gap: '20px 32px',
            justifyContent: 'center',
          }}
        >
          <div
            role="group"
            aria-label="Mover"
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(3, 56px)',
              gap: 6,
            }}
          >
            <button
              type="button"
              aria-label="Arriba"
              onClick={() => mover(DIRECTION_BY_KEY.ArrowUp)}
              style={{ ...DPAD_BTN_STYLE, gridColumn: 2 }}
            >
              <svg aria-hidden="true" width="22" height="22" viewBox="0 0 22 22">
                <path d="M11 4 19 17H3Z" fill="#DDF2FF" />
              </svg>
            </button>
            <button
              type="button"
              aria-label="Izquierda"
              onClick={() => mover(DIRECTION_BY_KEY.ArrowLeft)}
              style={{ ...DPAD_BTN_STYLE, gridColumn: 1 }}
            >
              <svg aria-hidden="true" width="22" height="22" viewBox="0 0 22 22">
                <path d="M4 11 17 3V19Z" fill="#DDF2FF" />
              </svg>
            </button>
            <button
              type="button"
              aria-label="Abajo"
              onClick={() => mover(DIRECTION_BY_KEY.ArrowDown)}
              style={{ ...DPAD_BTN_STYLE, gridColumn: 2 }}
            >
              <svg aria-hidden="true" width="22" height="22" viewBox="0 0 22 22">
                <path d="M11 18 3 5H19Z" fill="#DDF2FF" />
              </svg>
            </button>
            <button
              type="button"
              aria-label="Derecha"
              onClick={() => mover(DIRECTION_BY_KEY.ArrowRight)}
              style={{ ...DPAD_BTN_STYLE, gridColumn: 3 }}
            >
              <svg aria-hidden="true" width="22" height="22" viewBox="0 0 22 22">
                <path d="M18 11 5 19V3Z" fill="#DDF2FF" />
              </svg>
            </button>
          </div>

          <button
            type="button"
            className="b"
            ref={freezeButtonRef}
            onClick={congelar}
            style={PRIMARY_BTN_STYLE}
          >
            <SnowflakeIcon />
            Congelar o romper
          </button>
        </div>
      </div>
    </section>
  );
}
