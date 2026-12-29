import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  ARENA_COLS,
  ARENA_ROWS,
  CASCADE_STEP_SECONDS,
  cellIndex,
  createLevelState,
  DIR_DOWN,
  DIR_LEFT,
  DIR_RIGHT,
  DIR_UP,
  LEVELS,
  PLAYABLE_HEROES,
  resolveHeroByImage,
  stepArcadeState,
  triggerIceBreath,
} from '../src/lib/arcadeEngine';

describe('PROTENICE 60 FPS ice-maze arcade engine', () => {
  it('defines 3 valid 13x11 levels with 2 fruit waves each and 4 playable heroes', () => {
    assert.equal(LEVELS.length, 3);
    assert.deepEqual(
      PLAYABLE_HEROES.map((h) => h.name),
      ['Capuchino', 'Cookies & Cream', 'Chocolate Dubai', 'Menta granizada']
    );
    assert.equal(resolveHeroByImage('/imagenes/personaje-menta.png'), 'menta');
    assert.equal(resolveHeroByImage('/imagenes/personaje-frutilla.png'), 'choco');

    for (const [idx, level] of LEVELS.entries()) {
      assert.equal(level.rows.length, ARENA_ROWS, `level ${idx + 1} row count`);
      for (const row of level.rows) {
        assert.equal(row.length, ARENA_COLS, `level ${idx + 1} col count`);
      }

      const state = createLevelState(idx, 'playing');
      assert.equal(
        state.grid[cellIndex(level.playerSpawn.x, level.playerSpawn.y)],
        '.',
        `level ${idx + 1} player spawn walkable`
      );
      for (const enemy of level.enemies) {
        assert.equal(
          state.grid[cellIndex(enemy.x, enemy.y)],
          '.',
          `level ${idx + 1} enemy spawn walkable`
        );
      }
      assert.ok(level.wave1.length >= 6);
      assert.ok(level.wave2.length >= 6);
      for (const fruit of [...level.wave1, ...level.wave2]) {
        assert.notEqual(
          state.grid[cellIndex(fruit.x, fruit.y)],
          'S',
          `level ${idx + 1} fruit not inside pillar`
        );
      }
    }
  });

  it('supports smooth sub-tile movement, mid-tile reversal, and buffered turning', () => {
    const state = createLevelState(0, 'playing');
    state.enemies = [];
    // Player starts at (6, 5) on open row 5 (.#.........#.)
    stepArcadeState(state, 0.04, {
      heldDir: DIR_RIGHT,
      bufferedDir: null,
      reducedMotion: false,
    });
    assert.equal(state.player.gx, 6);
    assert.equal(state.player.tx, 7);
    assert.ok(state.player.progress > 0 && state.player.progress < 1);

    // Mid-tile reversal swaps origin and target smoothly without snapping
    const prevProgress = state.player.progress;
    stepArcadeState(state, 0.01, {
      heldDir: DIR_LEFT,
      bufferedDir: DIR_LEFT,
      reducedMotion: false,
    });
    assert.equal(state.player.gx, 7);
    assert.equal(state.player.tx, 6);
    assert.ok(state.player.progress > 1 - prevProgress);
  });

  it('cascades freeze and shatter rays domino-style (~35ms/cell) without losing frozen fruits', () => {
    const state = createLevelState(0, 'playing');
    state.enemies = [];
    // Place a cherry directly to the right of player (6,5) at (8,5)
    state.fruits = [{ x: 8, y: 5, kind: 'cherry', spawnAnim: 0 }];
    state.player.facing = DIR_RIGHT;

    // Trigger freeze breath rightward along row 5: (7,5), (8,5), (9,5), (10,5) up to '#' at (11,5)
    const initialEvents = triggerIceBreath(state, false);
    assert.equal(initialEvents[0]?.type, 'freeze');
    assert.equal(state.grid[cellIndex(7, 5)], '#');
    assert.equal(state.grid[cellIndex(8, 5)], '.');

    // Step 3 cascades of 35ms each to freeze (8,5), (9,5), (10,5)
    for (let i = 0; i < 3; i += 1) {
      stepArcadeState(state, CASCADE_STEP_SECONDS + 0.002, {
        heldDir: null,
        bufferedDir: null,
        reducedMotion: false,
      });
    }
    assert.equal(state.grid[cellIndex(8, 5)], '#');
    assert.equal(state.grid[cellIndex(10, 5)], '#');
    assert.equal(state.fruits.length, 1, 'fruit remains intact inside translucent ice');

    // Now shatter the entire line domino-style and respect reducedMotion for particles
    const shatterStart = triggerIceBreath(state, true);
    assert.equal(shatterStart[0]?.type, 'shatter');
    assert.equal(state.particles.length, 0, 'reducedMotion skips shard particles');

    for (let i = 0; i < 5; i += 1) {
      stepArcadeState(state, CASCADE_STEP_SECONDS + 0.002, {
        heldDir: null,
        bufferedDir: null,
        reducedMotion: false,
      });
    }
    assert.equal(state.grid[cellIndex(8, 5)], '.');
    assert.ok(state.particles.length > 0, 'standard motion spawns ice shards');
  });

  it('spawns Wave 2 upon clearing Wave 1, and advances levels after Wave 2', () => {
    const state = createLevelState(0, 'playing');
    state.enemies = [];
    state.fruits = [{ x: 7, y: 5, kind: 'cherry', spawnAnim: 0 }];

    // Walk onto (7, 5) to finish Wave 1
    let sawWave2 = false;
    for (let i = 0; i < 10; i += 1) {
      const { events } = stepArcadeState(state, 0.04, {
        heldDir: DIR_RIGHT,
        bufferedDir: null,
        reducedMotion: true,
      });
      if (events.some((e) => e.type === 'wave2')) {
        sawWave2 = true;
      }
    }
    assert.equal(sawWave2, true);
    assert.equal(state.wave, 2);
    assert.equal(state.bannerText, '¡OLEADA 2!');
    assert.equal(state.fruits.length, LEVELS[0].wave2.length);

    // Leave 1 Wave 2 fruit right next to player to verify levelClear transition
    const px = state.player.gx;
    const py = state.player.gy;
    state.player.tx = px;
    state.player.ty = py;
    state.player.progress = 0;
    state.fruits = [{ x: px + 1, y: py, kind: 'banana', spawnAnim: 0 }];

    let cleared = false;
    for (let i = 0; i < 10; i += 1) {
      const { events } = stepArcadeState(state, 0.04, {
        heldDir: DIR_RIGHT,
        bufferedDir: null,
        reducedMotion: true,
      });
      if (events.some((e) => e.type === 'levelClear')) {
        cleared = true;
      }
    }
    assert.equal(cleared, true);
    assert.equal(state.phase, 'levelClear');
  });

  it('makes El Antojo charge on unobstructed line-of-sight and awards +150 when blocked with ice', () => {
    const state = createLevelState(1, 'playing');
    // Put player at (8, 0) and El Antojo at (3, 0) along open top corridor row 0
    state.player.gx = 8;
    state.player.gy = 0;
    state.player.tx = 8;
    state.player.ty = 0;
    state.player.facing = DIR_LEFT;
    state.enemies = [
      {
        id: 1,
        kind: 'antojo',
        gx: 3,
        gy: 0,
        tx: 3,
        ty: 0,
        progress: 0,
        dir: DIR_UP,
        charging: false,
        stunTimer: 0,
        animPhase: 0,
      },
    ];

    stepArcadeState(state, 0.03, {
      heldDir: null,
      bufferedDir: null,
      reducedMotion: true,
    });
    assert.equal(state.enemies[0].charging, true);
    assert.deepEqual(state.enemies[0].dir, DIR_RIGHT);

    // Move Antojo right next to player's freeze ray target so freezing slams an ice wall in front of it
    state.enemies[0].gx = 5;
    state.enemies[0].gy = 0;
    state.enemies[0].tx = 6;
    state.enemies[0].ty = 0;
    state.enemies[0].progress = 0.1;

    const scoreBefore = state.score;
    triggerIceBreath(state, true);
    for (let i = 0; i < 4; i += 1) {
      stepArcadeState(state, CASCADE_STEP_SECONDS + 0.002, {
        heldDir: null,
        bufferedDir: null,
        reducedMotion: true,
      });
    }

    assert.equal(state.grid[cellIndex(6, 0)], '#');
    assert.equal(state.enemies[0].charging, false);
    assert.ok(state.enemies[0].stunTimer > 0);
    assert.equal(state.score, scoreBefore + 150);
  });
});
