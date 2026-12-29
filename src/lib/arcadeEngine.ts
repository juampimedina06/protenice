export const ARENA_COLS = 13;
export const ARENA_ROWS = 11;
export const TILE_PX = 48;
export const CANVAS_WIDTH = ARENA_COLS * TILE_PX;
export const CANVAS_HEIGHT = ARENA_ROWS * TILE_PX;

export const CASCADE_STEP_SECONDS = 0.035;
export const PLAYER_SPEED = 5.4;

export type CellType = '.' | '#' | 'S';
export type GamePhase = 'ready' | 'playing' | 'levelClear' | 'gameWon' | 'lost';
export type FruitKind = 'cherry' | 'banana' | 'grape';
export type EnemyKind = 'fiaca' | 'antojo';
export type HeroId = 'choco' | 'cookies' | 'dubai' | 'menta';

export interface Direction {
  readonly dx: -1 | 0 | 1;
  readonly dy: -1 | 0 | 1;
}

export const DIR_UP: Direction = { dx: 0, dy: -1 };
export const DIR_DOWN: Direction = { dx: 0, dy: 1 };
export const DIR_LEFT: Direction = { dx: -1, dy: 0 };
export const DIR_RIGHT: Direction = { dx: 1, dy: 0 };

export const CARDINAL_DIRS: readonly Direction[] = [
  DIR_UP,
  DIR_DOWN,
  DIR_LEFT,
  DIR_RIGHT,
];

export interface HeroOption {
  readonly id: HeroId;
  readonly name: string;
  readonly shortName: string;
  readonly image: string;
  readonly accent: string;
}

export const PLAYABLE_HEROES: readonly HeroOption[] = [
  {
    id: 'choco',
    name: 'Capuchino',
    shortName: 'CAPU',
    image: '/imagenes/personaje-capuchino.png',
    accent: '#D89B65',
  },
  {
    id: 'cookies',
    name: 'Cookies & Cream',
    shortName: 'COOKIES',
    image: '/imagenes/personaje-cookies.png',
    accent: '#FFE5A3',
  },
  {
    id: 'dubai',
    name: 'Chocolate Dubai',
    shortName: 'DUBAI',
    image: '/imagenes/personaje-dubai.png',
    accent: '#A3E063',
  },
  {
    id: 'menta',
    name: 'Menta granizada',
    shortName: 'MENTA',
    image: '/imagenes/personaje-menta.png',
    accent: '#63F0C6',
  },
];

export interface GridPoint {
  readonly x: number;
  readonly y: number;
}

export interface FruitSpawn extends GridPoint {
  readonly kind: FruitKind;
}

export interface EnemySpawn extends GridPoint {
  readonly kind: EnemyKind;
  readonly dir: Direction;
}

export interface LevelBlueprint {
  readonly number: 1 | 2 | 3;
  readonly title: string;
  readonly rows: readonly string[];
  readonly playerSpawn: GridPoint;
  readonly enemies: readonly EnemySpawn[];
  readonly wave1: readonly FruitSpawn[];
  readonly wave2: readonly FruitSpawn[];
}

export const LEVELS: readonly LevelBlueprint[] = [
  {
    number: 1,
    title: 'Patio Helado',
    rows: [
      '.............',
      '.###.###.###.',
      '.#....#....#.',
      '.#.##...##.#.',
      '...#.....#...',
      '.#.........#.',
      '...#.....#...',
      '.#.##...##.#.',
      '.#....#....#.',
      '.###.###.###.',
      '.............',
    ],
    playerSpawn: { x: 6, y: 5 },
    enemies: [
      { x: 0, y: 0, kind: 'fiaca', dir: DIR_RIGHT },
      { x: 12, y: 10, kind: 'fiaca', dir: DIR_LEFT },
    ],
    wave1: [
      { x: 6, y: 0, kind: 'cherry' },
      { x: 2, y: 2, kind: 'cherry' },
      { x: 10, y: 2, kind: 'cherry' },
      { x: 2, y: 8, kind: 'cherry' },
      { x: 10, y: 8, kind: 'cherry' },
      { x: 6, y: 10, kind: 'cherry' },
    ],
    wave2: [
      { x: 0, y: 5, kind: 'banana' },
      { x: 12, y: 5, kind: 'banana' },
      { x: 4, y: 4, kind: 'banana' },
      { x: 8, y: 4, kind: 'banana' },
      { x: 4, y: 6, kind: 'banana' },
      { x: 8, y: 6, kind: 'banana' },
    ],
  },
  {
    number: 2,
    title: 'Laberinto Crocante',
    rows: [
      '.............',
      '.##.##.##.##.',
      '.#.........#.',
      '.#.S.###.S.#.',
      '...#.....#...',
      '.##.......##.',
      '...#.....#...',
      '.#.S.###.S.#.',
      '.#.........#.',
      '.##.##.##.##.',
      '.............',
    ],
    playerSpawn: { x: 6, y: 5 },
    enemies: [
      { x: 0, y: 0, kind: 'fiaca', dir: DIR_RIGHT },
      { x: 12, y: 10, kind: 'fiaca', dir: DIR_LEFT },
      { x: 6, y: 0, kind: 'antojo', dir: DIR_RIGHT },
    ],
    wave1: [
      { x: 2, y: 2, kind: 'cherry' },
      { x: 6, y: 2, kind: 'cherry' },
      { x: 10, y: 2, kind: 'cherry' },
      { x: 0, y: 5, kind: 'cherry' },
      { x: 12, y: 5, kind: 'cherry' },
      { x: 2, y: 8, kind: 'cherry' },
      { x: 6, y: 8, kind: 'cherry' },
      { x: 10, y: 8, kind: 'cherry' },
    ],
    wave2: [
      { x: 3, y: 0, kind: 'grape' },
      { x: 9, y: 0, kind: 'grape' },
      { x: 4, y: 4, kind: 'grape' },
      { x: 8, y: 4, kind: 'grape' },
      { x: 4, y: 6, kind: 'grape' },
      { x: 8, y: 6, kind: 'grape' },
      { x: 3, y: 10, kind: 'grape' },
      { x: 9, y: 10, kind: 'grape' },
    ],
  },
  {
    number: 3,
    title: 'Cámara Bajo Cero',
    rows: [
      '.............',
      '.###.###.###.',
      '.#...#.#...#.',
      '.#.S.....S.#.',
      '...##.#.##...',
      '.#.........#.',
      '...##.#.##...',
      '.#.S.....S.#.',
      '.#...#.#...#.',
      '.###.###.###.',
      '.............',
    ],
    playerSpawn: { x: 6, y: 5 },
    enemies: [
      { x: 0, y: 0, kind: 'antojo', dir: DIR_RIGHT },
      { x: 12, y: 0, kind: 'fiaca', dir: DIR_LEFT },
      { x: 0, y: 10, kind: 'fiaca', dir: DIR_RIGHT },
      { x: 12, y: 10, kind: 'antojo', dir: DIR_LEFT },
    ],
    wave1: [
      { x: 2, y: 2, kind: 'cherry' },
      { x: 6, y: 2, kind: 'cherry' },
      { x: 10, y: 2, kind: 'cherry' },
      { x: 0, y: 5, kind: 'cherry' },
      { x: 12, y: 5, kind: 'cherry' },
      { x: 2, y: 8, kind: 'cherry' },
      { x: 6, y: 8, kind: 'cherry' },
      { x: 10, y: 8, kind: 'cherry' },
    ],
    wave2: [
      { x: 4, y: 0, kind: 'banana' },
      { x: 8, y: 0, kind: 'grape' },
      { x: 4, y: 3, kind: 'grape' },
      { x: 8, y: 3, kind: 'banana' },
      { x: 2, y: 5, kind: 'banana' },
      { x: 10, y: 5, kind: 'grape' },
      { x: 4, y: 7, kind: 'banana' },
      { x: 8, y: 7, kind: 'grape' },
      { x: 4, y: 10, kind: 'grape' },
      { x: 8, y: 10, kind: 'banana' },
    ],
  },
];

export interface PlayerEntity {
  gx: number;
  gy: number;
  tx: number;
  ty: number;
  progress: number;
  facing: Direction;
  walkCycle: number;
}

export interface EnemyEntity {
  id: number;
  kind: EnemyKind;
  gx: number;
  gy: number;
  tx: number;
  ty: number;
  progress: number;
  dir: Direction;
  charging: boolean;
  stunTimer: number;
  animPhase: number;
}

export interface FruitEntity {
  x: number;
  y: number;
  kind: FruitKind;
  spawnAnim: number;
}

export interface CascadeRay {
  mode: 'freeze' | 'shatter';
  cells: GridPoint[];
  cursor: number;
  timer: number;
}

export interface IceShardParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  life: number;
  maxLife: number;
}

export interface ScorePopup {
  x: number;
  y: number;
  text: string;
  color: string;
  life: number;
  maxLife: number;
}

export type ArcadeEvent =
  | { type: 'freeze'; step: number }
  | { type: 'shatter'; step: number }
  | { type: 'pickup'; kind: FruitKind }
  | { type: 'wave2' }
  | { type: 'blockCharge' }
  | { type: 'blocked' }
  | { type: 'levelClear' }
  | { type: 'gameWon' }
  | { type: 'playerHit'; by: EnemyKind };

export interface ArcadeState {
  phase: GamePhase;
  levelIndex: number;
  wave: 1 | 2;
  waveTotal: number;
  score: number;
  grid: CellType[];
  icePopTimers: Record<number, number>;
  player: PlayerEntity;
  enemies: EnemyEntity[];
  fruits: FruitEntity[];
  rays: CascadeRay[];
  particles: IceShardParticle[];
  popups: ScorePopup[];
  bannerText: string | null;
  bannerTimer: number;
  shakeTimer: number;
  defeatedBy: EnemyKind | null;
  elapsed: number;
  rngState: number;
}

export interface InputSnapshot {
  heldDir: Direction | null;
  bufferedDir: Direction | null;
  reducedMotion: boolean;
}

export function cellIndex(x: number, y: number): number {
  return y * ARENA_COLS + x;
}

export function inBounds(x: number, y: number): boolean {
  return x >= 0 && y >= 0 && x < ARENA_COLS && y < ARENA_ROWS;
}

export function isWalkable(grid: readonly CellType[], x: number, y: number): boolean {
  return inBounds(x, y) && grid[cellIndex(x, y)] === '.';
}

export function sameDir(a: Direction | null, b: Direction | null): boolean {
  if (!a || !b) return false;
  return a.dx === b.dx && a.dy === b.dy;
}

export function oppositeDir(d: Direction): Direction {
  return { dx: (-d.dx) as -1 | 0 | 1, dy: (-d.dy) as -1 | 0 | 1 };
}

export function entityVisualPos(entity: {
  gx: number;
  gy: number;
  tx: number;
  ty: number;
  progress: number;
}): { rx: number; ry: number } {
  return {
    rx: entity.gx + (entity.tx - entity.gx) * entity.progress,
    ry: entity.gy + (entity.ty - entity.gy) * entity.progress,
  };
}

function nextRandom(state: ArcadeState): number {
  // Deterministic LCG so AI patrols stay smooth and reproducible in tests.
  state.rngState = (state.rngState * 1664525 + 1013904223) >>> 0;
  return state.rngState / 0x100000000;
}

export function resolveHeroByImage(imagePath: string): HeroId {
  const match = PLAYABLE_HEROES.find((hero) => hero.image === imagePath);
  return match ? match.id : 'choco';
}

export function createLevelState(
  levelIndex: number,
  phase: GamePhase = 'ready',
  carryScore = 0
): ArcadeState {
  const clampedIndex = Math.max(0, Math.min(LEVELS.length - 1, levelIndex));
  const blueprint = LEVELS[clampedIndex];
  const grid: CellType[] = [];

  for (let y = 0; y < ARENA_ROWS; y += 1) {
    const row = blueprint.rows[y];
    for (let x = 0; x < ARENA_COLS; x += 1) {
      const ch = row[x];
      grid.push(ch === '#' ? '#' : ch === 'S' ? 'S' : '.');
    }
  }

  const fruits: FruitEntity[] = blueprint.wave1.map((f) => ({
    x: f.x,
    y: f.y,
    kind: f.kind,
    spawnAnim: 0,
  }));

  const enemies: EnemyEntity[] = blueprint.enemies.map((e, idx) => ({
    id: idx + 1,
    kind: e.kind,
    gx: e.x,
    gy: e.y,
    tx: e.x,
    ty: e.y,
    progress: 0,
    dir: e.dir,
    charging: false,
    stunTimer: 0,
    animPhase: idx * 1.3,
  }));

  return {
    phase,
    levelIndex: clampedIndex,
    wave: 1,
    waveTotal: fruits.length,
    score: carryScore,
    grid,
    icePopTimers: {},
    player: {
      gx: blueprint.playerSpawn.x,
      gy: blueprint.playerSpawn.y,
      tx: blueprint.playerSpawn.x,
      ty: blueprint.playerSpawn.y,
      progress: 0,
      facing: DIR_DOWN,
      walkCycle: 0,
    },
    enemies,
    fruits,
    rays: [],
    particles: [],
    popups: [],
    bannerText: phase === 'playing' ? `NIVEL ${blueprint.number}` : null,
    bannerTimer: phase === 'playing' ? 1.2 : 0,
    shakeTimer: 0,
    defeatedBy: null,
    elapsed: 0,
    rngState: 0x9e3779b9 ^ (clampedIndex + 1),
  };
}

function isCellOccupiedByEnemy(enemies: readonly EnemyEntity[], x: number, y: number): boolean {
  for (const enemy of enemies) {
    const pos = entityVisualPos(enemy);
    if (Math.hypot(pos.rx - x, pos.ry - y) < 0.66) {
      return true;
    }
  }
  return false;
}

function isCellOccupiedByPlayer(player: PlayerEntity, x: number, y: number): boolean {
  const pos = entityVisualPos(player);
  return Math.hypot(pos.rx - x, pos.ry - y) < 0.55;
}

function spawnShatterParticles(
  state: ArcadeState,
  cellX: number,
  cellY: number,
  reducedMotion: boolean
): void {
  if (reducedMotion) return;
  const colors = ['#F0FCFF', '#9BE4FF', '#58C4F6', '#338EC2'];
  const centerX = (cellX + 0.5) * TILE_PX;
  const centerY = (cellY + 0.5) * TILE_PX;

  for (let i = 0; i < 8; i += 1) {
    const angle = (Math.PI * 2 * i) / 8 + (nextRandom(state) - 0.5) * 0.4;
    const speed = 70 + nextRandom(state) * 95;
    const life = 0.28 + nextRandom(state) * 0.18;
    state.particles.push({
      x: centerX + (nextRandom(state) - 0.5) * 14,
      y: centerY + (nextRandom(state) - 0.5) * 14,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed - 38,
      size: i % 2 === 0 ? 6 : 4,
      color: colors[i % colors.length],
      life,
      maxLife: life,
    });
  }
}

function applyRayStep(
  state: ArcadeState,
  ray: CascadeRay,
  reducedMotion: boolean,
  events: ArcadeEvent[]
): boolean {
  if (ray.cursor >= ray.cells.length) {
    return false;
  }

  const target = ray.cells[ray.cursor];
  const idx = cellIndex(target.x, target.y);

  if (ray.mode === 'shatter') {
    if (state.grid[idx] === '#') {
      state.grid[idx] = '.';
      delete state.icePopTimers[idx];
      spawnShatterParticles(state, target.x, target.y, reducedMotion);
      events.push({ type: 'shatter', step: ray.cursor });
    }
    ray.cursor += 1;
    return ray.cursor < ray.cells.length;
  }

  // Freeze mode: stop cascade right in front of any entity that entered the tile.
  if (
    isCellOccupiedByEnemy(state.enemies, target.x, target.y) ||
    isCellOccupiedByPlayer(state.player, target.x, target.y)
  ) {
    return false;
  }

  if (state.grid[idx] !== '.') {
    return false;
  }

  state.grid[idx] = '#';
  state.icePopTimers[idx] = 1;
  events.push({ type: 'freeze', step: ray.cursor });

  // Bounce enemies walking into or charging toward this newly frozen ice block.
  for (const enemy of state.enemies) {
    const headingIntoBlock =
      (enemy.tx === target.x && enemy.ty === target.y) ||
      (enemy.gx + enemy.dir.dx === target.x && enemy.gy + enemy.dir.dy === target.y);

    if (headingIntoBlock) {
      if (enemy.kind === 'antojo' && enemy.charging) {
        enemy.charging = false;
        enemy.stunTimer = 0.45;
        state.score += 150;
        state.popups.push({
          x: target.x + 0.5,
          y: target.y,
          text: '+150 ¡FRENADO!',
          color: '#6FD6FF',
          life: 0.95,
          maxLife: 0.95,
        });
        if (!reducedMotion) {
          state.shakeTimer = 0.14;
        }
        events.push({ type: 'blockCharge' });
      }

      if (enemy.tx === target.x && enemy.ty === target.y) {
        enemy.tx = enemy.gx;
        enemy.ty = enemy.gy;
        enemy.progress = 0;
      }
      enemy.dir = oppositeDir(enemy.dir);
    }
  }

  ray.cursor += 1;
  return ray.cursor < ray.cells.length;
}

export function triggerIceBreath(
  state: ArcadeState,
  reducedMotion = false
): ArcadeEvent[] {
  const events: ArcadeEvent[] = [];
  if (state.phase !== 'playing') {
    return events;
  }

  const anchorX = state.player.progress > 0.55 ? state.player.tx : state.player.gx;
  const anchorY = state.player.progress > 0.55 ? state.player.ty : state.player.gy;
  const { dx, dy } = state.player.facing;

  let cx = anchorX + dx;
  let cy = anchorY + dy;

  if (!inBounds(cx, cy) || state.grid[cellIndex(cx, cy)] === 'S') {
    events.push({ type: 'blocked' });
    return events;
  }

  const firstCell = state.grid[cellIndex(cx, cy)];

  if (firstCell === '#') {
    const cells: GridPoint[] = [];
    while (inBounds(cx, cy) && state.grid[cellIndex(cx, cy)] === '#') {
      cells.push({ x: cx, y: cy });
      cx += dx;
      cy += dy;
    }
    if (cells.length === 0) {
      return events;
    }
    const ray: CascadeRay = {
      mode: 'shatter',
      cells,
      cursor: 0,
      timer: 0,
    };
    const hasMore = applyRayStep(state, ray, reducedMotion, events);
    if (hasMore) {
      state.rays.push(ray);
    }
    return events;
  }

  if (isCellOccupiedByEnemy(state.enemies, cx, cy)) {
    events.push({ type: 'blocked' });
    return events;
  }

  const cells: GridPoint[] = [];
  while (
    inBounds(cx, cy) &&
    state.grid[cellIndex(cx, cy)] === '.' &&
    !isCellOccupiedByEnemy(state.enemies, cx, cy)
  ) {
    cells.push({ x: cx, y: cy });
    cx += dx;
    cy += dy;
  }

  if (cells.length === 0) {
    events.push({ type: 'blocked' });
    return events;
  }

  const ray: CascadeRay = {
    mode: 'freeze',
    cells,
    cursor: 0,
    timer: 0,
  };
  const hasMore = applyRayStep(state, ray, reducedMotion, events);
  if (hasMore) {
    state.rays.push(ray);
  }
  return events;
}

function collectFruitsAtPlayer(
  state: ArcadeState,
  events: ArcadeEvent[]
): void {
  if (state.phase !== 'playing') return;

  const px = state.player.progress > 0.65 ? state.player.tx : state.player.gx;
  const py = state.player.progress > 0.65 ? state.player.ty : state.player.gy;

  // Fruits frozen inside '#' blocks stay protected until the block is shattered.
  if (state.grid[cellIndex(px, py)] !== '.') {
    return;
  }

  const idx = state.fruits.findIndex((f) => f.x === px && f.y === py);
  if (idx === -1) {
    return;
  }

  const [picked] = state.fruits.splice(idx, 1);
  const pts = picked.kind === 'cherry' ? 100 : 150;
  state.score += pts;
  state.popups.push({
    x: px + 0.5,
    y: py,
    text: `+${pts}`,
    color: picked.kind === 'cherry' ? '#FFB51F' : '#A6F4DC',
    life: 0.75,
    maxLife: 0.75,
  });
  events.push({ type: 'pickup', kind: picked.kind });

  if (state.fruits.length > 0) {
    return;
  }

  const blueprint = LEVELS[state.levelIndex];
  if (state.wave === 1) {
    state.wave = 2;
    state.fruits = blueprint.wave2.map((f) => ({
      x: f.x,
      y: f.y,
      kind: f.kind,
      spawnAnim: 1,
    }));
    state.waveTotal = state.fruits.length;
    state.bannerText = '¡OLEADA 2!';
    state.bannerTimer = 1.65;
    events.push({ type: 'wave2' });
    return;
  }

  // Wave 2 cleared -> level complete or full game victory!
  const clearBonus = 300 * blueprint.number;
  state.score += clearBonus;
  state.rays = [];
  if (state.levelIndex < LEVELS.length - 1) {
    state.phase = 'levelClear';
    events.push({ type: 'levelClear' });
  } else {
    state.phase = 'gameWon';
    events.push({ type: 'gameWon' });
  }
}

function findLineOfSightDirection(
  grid: readonly CellType[],
  ex: number,
  ey: number,
  px: number,
  py: number
): Direction | null {
  if (ex === px && ey === py) return null;

  if (ex === px && Math.abs(py - ey) <= 9) {
    const step: -1 | 1 = py > ey ? 1 : -1;
    for (let y = ey + step; y !== py; y += step) {
      if (!isWalkable(grid, ex, y)) return null;
    }
    return isWalkable(grid, ex, py) ? { dx: 0, dy: step } : null;
  }

  if (ey === py && Math.abs(px - ex) <= 9) {
    const step: -1 | 1 = px > ex ? 1 : -1;
    for (let x = ex + step; x !== px; x += step) {
      if (!isWalkable(grid, x, ey)) return null;
    }
    return isWalkable(grid, px, ey) ? { dx: step, dy: 0 } : null;
  }

  return null;
}

function chooseEnemyDirection(
  state: ArcadeState,
  enemy: EnemyEntity,
  playerTileX: number,
  playerTileY: number
): Direction | null {
  if (enemy.kind === 'antojo') {
    const los = findLineOfSightDirection(
      state.grid,
      enemy.gx,
      enemy.gy,
      playerTileX,
      playerTileY
    );
    if (los && isWalkable(state.grid, enemy.gx + los.dx, enemy.gy + los.dy)) {
      enemy.charging = true;
      return los;
    }
    if (
      enemy.charging &&
      isWalkable(state.grid, enemy.gx + enemy.dir.dx, enemy.gy + enemy.dir.dy)
    ) {
      return enemy.dir;
    }
    enemy.charging = false;
  }

  const walkable = CARDINAL_DIRS.filter((d) =>
    isWalkable(state.grid, enemy.gx + d.dx, enemy.gy + d.dy)
  );
  if (walkable.length === 0) {
    enemy.charging = false;
    return null;
  }
  if (walkable.length === 1) {
    return walkable[0];
  }

  const reverse = oppositeDir(enemy.dir);
  const forwardCandidates = walkable.filter((d) => !sameDir(d, reverse));
  const pool = forwardCandidates.length > 0 ? forwardCandidates : walkable;

  // Fiaca prefers smooth corridor cruising without erratic zig-zagging.
  if (
    enemy.kind === 'fiaca' &&
    pool.some((d) => sameDir(d, enemy.dir)) &&
    nextRandom(state) < 0.68
  ) {
    return enemy.dir;
  }

  const chaseBias = enemy.kind === 'antojo' ? 0.68 : 0.52;
  if (nextRandom(state) < chaseBias) {
    const sorted = [...pool].sort((a, b) => {
      const da =
        Math.abs(enemy.gx + a.dx - playerTileX) +
        Math.abs(enemy.gy + a.dy - playerTileY);
      const db =
        Math.abs(enemy.gx + b.dx - playerTileX) +
        Math.abs(enemy.gy + b.dy - playerTileY);
      return da - db;
    });
    return sorted[0];
  }

  const pickIdx = Math.floor(nextRandom(state) * pool.length);
  return pool[pickIdx];
}

function updatePlayer(
  state: ArcadeState,
  dt: number,
  input: InputSnapshot,
  events: ArcadeEvent[]
): { consumedBuffer: boolean } {
  const p = state.player;
  let consumedBuffer = false;
  const moving = p.tx !== p.gx || p.ty !== p.gy;
  const desired = input.bufferedDir ?? input.heldDir;

  if (!moving) {
    if (desired) {
      p.facing = desired;
      const nx = p.gx + desired.dx;
      const ny = p.gy + desired.dy;
      if (isWalkable(state.grid, nx, ny)) {
        p.tx = nx;
        p.ty = ny;
        p.progress = 0.0001;
        if (input.bufferedDir && sameDir(desired, input.bufferedDir)) {
          consumedBuffer = true;
        }
      }
    }
  } else {
    const moveDir: Direction = {
      dx: (p.tx - p.gx) as -1 | 0 | 1,
      dy: (p.ty - p.gy) as -1 | 0 | 1,
    };

    // Instant mid-tile reversal makes dodging charges ultra-responsive.
    if (
      desired &&
      sameDir(desired, oppositeDir(moveDir)) &&
      isWalkable(state.grid, p.gx, p.gy)
    ) {
      const oldGx = p.gx;
      const oldGy = p.gy;
      p.gx = p.tx;
      p.gy = p.ty;
      p.tx = oldGx;
      p.ty = oldGy;
      p.progress = 1 - p.progress;
      p.facing = desired;
      if (input.bufferedDir && sameDir(desired, input.bufferedDir)) {
        consumedBuffer = true;
      }
    }
  }

  if (p.tx !== p.gx || p.ty !== p.gy) {
    p.progress += PLAYER_SPEED * dt;
    p.walkCycle += dt * 14;

    while (p.progress >= 1) {
      const overflow = p.progress - 1;
      p.gx = p.tx;
      p.gy = p.ty;
      p.progress = 0;

      collectFruitsAtPlayer(state, events);
      if (state.phase !== 'playing') {
        return { consumedBuffer: true };
      }

      let nextDir: Direction | null = null;
      if (
        input.bufferedDir &&
        isWalkable(state.grid, p.gx + input.bufferedDir.dx, p.gy + input.bufferedDir.dy)
      ) {
        nextDir = input.bufferedDir;
        consumedBuffer = true;
      } else if (
        input.heldDir &&
        isWalkable(state.grid, p.gx + input.heldDir.dx, p.gy + input.heldDir.dy)
      ) {
        nextDir = input.heldDir;
      } else if (input.heldDir) {
        p.facing = input.heldDir;
      }

      if (nextDir) {
        p.facing = nextDir;
        p.tx = p.gx + nextDir.dx;
        p.ty = p.gy + nextDir.dy;
        p.progress = Math.min(0.95, overflow);
      } else {
        p.tx = p.gx;
        p.ty = p.gy;
        p.progress = 0;
        break;
      }
    }
  }

  collectFruitsAtPlayer(state, events);
  return { consumedBuffer };
}

function updateEnemies(state: ArcadeState, dt: number): void {
  const levelSpeedBoost = state.levelIndex * 0.14;
  const playerTileX = state.player.progress > 0.5 ? state.player.tx : state.player.gx;
  const playerTileY = state.player.progress > 0.5 ? state.player.ty : state.player.gy;

  for (const enemy of state.enemies) {
    enemy.animPhase += dt * (enemy.charging ? 14 : 7);

    if (enemy.stunTimer > 0) {
      enemy.stunTimer = Math.max(0, enemy.stunTimer - dt);
      continue;
    }

    if (enemy.tx !== enemy.gx || enemy.ty !== enemy.gy) {
      if (!isWalkable(state.grid, enemy.tx, enemy.ty)) {
        enemy.tx = enemy.gx;
        enemy.ty = enemy.gy;
        enemy.progress = 0;
        enemy.charging = false;
        enemy.dir = oppositeDir(enemy.dir);
      }
    }

    if (enemy.tx === enemy.gx && enemy.ty === enemy.gy) {
      const nextDir = chooseEnemyDirection(state, enemy, playerTileX, playerTileY);
      if (nextDir) {
        enemy.dir = nextDir;
        enemy.tx = enemy.gx + nextDir.dx;
        enemy.ty = enemy.gy + nextDir.dy;
        enemy.progress = 0.0001;
      }
    }

    if (enemy.tx !== enemy.gx || enemy.ty !== enemy.gy) {
      const speed =
        enemy.kind === 'antojo'
          ? (enemy.charging ? 4.45 : 2.75) + levelSpeedBoost
          : 2.38 + levelSpeedBoost;

      enemy.progress += speed * dt;
      if (enemy.progress >= 1) {
        const overflow = enemy.progress - 1;
        enemy.gx = enemy.tx;
        enemy.gy = enemy.ty;
        enemy.progress = 0;

        const nextDir = chooseEnemyDirection(state, enemy, playerTileX, playerTileY);
        if (nextDir) {
          enemy.dir = nextDir;
          enemy.tx = enemy.gx + nextDir.dx;
          enemy.ty = enemy.gy + nextDir.dy;
          enemy.progress = Math.min(0.9, overflow);
        }
      }
    }
  }
}

export function stepArcadeState(
  state: ArcadeState,
  rawDt: number,
  input: InputSnapshot
): { events: ArcadeEvent[]; consumedBuffer: boolean } {
  const dt = Math.min(0.05, Math.max(0, rawDt));
  const events: ArcadeEvent[] = [];
  state.elapsed += dt;

  // Decay visual timers regardless of phase so particles settle smoothly.
  if (state.bannerTimer > 0) {
    state.bannerTimer = Math.max(0, state.bannerTimer - dt);
    if (state.bannerTimer === 0) state.bannerText = null;
  }
  if (state.shakeTimer > 0) {
    state.shakeTimer = Math.max(0, state.shakeTimer - dt);
  }

  for (const key of Object.keys(state.icePopTimers)) {
    const idx = Number(key);
    const next = state.icePopTimers[idx] - dt * 6.5;
    if (next <= 0) delete state.icePopTimers[idx];
    else state.icePopTimers[idx] = next;
  }

  for (const fruit of state.fruits) {
    if (fruit.spawnAnim > 0) {
      fruit.spawnAnim = Math.max(0, fruit.spawnAnim - dt * 3.5);
    }
  }

  state.particles = state.particles.filter((pt) => {
    pt.x += pt.vx * dt;
    pt.y += pt.vy * dt;
    pt.vy += 280 * dt;
    pt.life -= dt;
    return pt.life > 0;
  });

  state.popups = state.popups.filter((pop) => {
    pop.y -= 0.75 * dt;
    pop.life -= dt;
    return pop.life > 0;
  });

  if (state.phase !== 'playing') {
    return { events, consumedBuffer: false };
  }

  // Advance domino-cascade ice/shatter rays (~35ms per cell).
  const activeRays: CascadeRay[] = [];
  for (const ray of state.rays) {
    ray.timer += dt;
    let keep = true;
    while (ray.timer >= CASCADE_STEP_SECONDS && keep) {
      ray.timer -= CASCADE_STEP_SECONDS;
      keep = applyRayStep(state, ray, input.reducedMotion, events);
    }
    if (keep && ray.cursor < ray.cells.length) {
      activeRays.push(ray);
    }
  }
  state.rays = activeRays;

  const { consumedBuffer } = updatePlayer(state, dt, input, events);
  if (state.phase !== 'playing') {
    return { events, consumedBuffer };
  }

  updateEnemies(state, dt);

  // Fair circular hitbox collision check between player and enemies.
  const playerPos = entityVisualPos(state.player);
  for (const enemy of state.enemies) {
    const enemyPos = entityVisualPos(enemy);
    if (Math.hypot(playerPos.rx - enemyPos.rx, playerPos.ry - enemyPos.ry) < 0.56) {
      state.phase = 'lost';
      state.defeatedBy = enemy.kind;
      state.rays = [];
      if (!input.reducedMotion) {
        state.shakeTimer = 0.25;
      }
      events.push({ type: 'playerHit', by: enemy.kind });
      break;
    }
  }

  return { events, consumedBuffer };
}
