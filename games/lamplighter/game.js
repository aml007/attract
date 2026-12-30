import { Effects, TAU, box, disc, line, pickFrom, shape, text } from '../../shared/draw.js';
import { OPPOSITE, VECTORS } from '../../shared/input.js';
import { TALL } from '../../shared/stage.js';
import { StreetGrid, Walker, swapAxes } from '../../shared/street-grid.js';

const TILE = 24;
const MAPS = [
  [
    { h: 3, w: [3, 5, 3] },
    { h: 2, w: [5, 7] },
    { h: 3, w: [2, 7, 2] },
    { h: 3, w: [6, 6] },
    { h: 3, w: [3, 5, 3] },
  ],
  [
    { h: 2, w: [6, 6] },
    { h: 4, w: [3, 3, 5] },
    { h: 2, w: [7, 5] },
    { h: 3, w: [2, 4, 5] },
    { h: 3, w: [5, 3, 3] },
  ],
  [
    { h: 3, w: [2, 2, 2, 4] },
    { h: 3, w: [6, 6] },
    { h: 2, w: [3, 5, 3] },
    { h: 4, w: [4, 3, 4] },
    { h: 2, w: [2, 7, 2] },
  ],
  [
    { h: 4, w: [5, 1, 5] },
    { h: 2, w: [3, 5, 3] },
    { h: 2, w: [6, 6] },
    { h: 2, w: [2, 7, 2] },
    { h: 4, w: [4, 3, 4] },
  ],
];
const ROOFS = ['#e8556d', '#2fb3a3', '#f08a3c', '#8d6be8', '#4c9be8'];
const DAZZLE = 5.5;
const START = [7, 19];

const songs = {
  bpm: 126,
  lead: [
    69, 0, 72, 76, 0, 74, 72, 0, 71, 0, 74, 77, 0, 76, 74, 0, 72, 0, 76, 79, 0, 77, 76, 74, 71, 0, 68, 71, 0, 0, 0, 0,
  ],
  bass: [
    45, 0, 52, 0, 45, 0, 52, 0, 50, 0, 57, 0, 50, 0, 57, 0, 48, 0, 55, 0, 53, 0, 57, 0, 52, 0, 56, 0, 52, 0, 47, 0,
  ],
  wave: 'triangle',
};

function drawLamplighter(ctx, x, y, time, facing = 1, moving = true) {
  const step = moving ? Math.sin(time * 16) : 0;
  ctx.save();
  ctx.translate(x, y);
  const glow = ctx.createRadialGradient(9 * facing, -6, 1, 9 * facing, -6, 34);
  glow.addColorStop(0, 'rgba(255,226,140,.75)');
  glow.addColorStop(1, 'rgba(255,200,90,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(-40, -44, 80, 80);
  ctx.scale(facing, 1);
  line(ctx, [-2, 6, -3 - step * 2.5, 11], '#17132b', 3);
  line(ctx, [2, 6, 3 + step * 2.5, 11], '#17132b', 3);
  shape(ctx, [-4, -4, 4, -4, 7, 8, -7, 8], '#e4422e');
  shape(ctx, [-4, -4, 0, -4, -1, 8, -7, 8], '#b92d25');
  disc(ctx, 0.5, -7, 4.2, '#f6c79b');
  line(ctx, [-5.5, -9.5, 6.5, -9.5], '#17132b', 2.4);
  box(ctx, -3.4, -15, 7, 6, 1, '#17132b');
  line(ctx, [3, 0, 9, -2, 9, -14], '#c78b4a', 1.8);
  box(ctx, 6.4, -13, 5.2, 7, 1.4, '#fff3b8');
  line(ctx, [6, -13.4, 12, -13.4], '#17132b', 1.6);
  ctx.restore();
}

const MOTHS = {
  hunter: { wing: '#ff6f91', spot: '#ffd7e1' },
  drifter: { wing: '#59d3c8', spot: '#d9fffb' },
  snuffer: { wing: '#b8a6ff', spot: '#40327e' },
};

function drawMoth(ctx, moth, x, y, time) {
  const flap = 0.45 + 0.55 * Math.abs(Math.sin(time * 11 + moth.phase));
  const dazed = moth.dazed > 0;
  const blinking = dazed && moth.dazed < 1.6 && Math.sin(time * 22) > 0;
  const look = MOTHS[moth.kind];
  const wing = dazed && !blinking ? '#fff6cf' : look.wing;
  const spot = dazed && !blinking ? '#f0c04a' : look.spot;
  ctx.save();
  ctx.translate(x, y + Math.sin(time * 5 + moth.phase) * 2);
  ctx.rotate(dazed ? Math.sin(time * 9) * 0.5 : 0);
  for (const side of [-1, 1]) {
    ctx.save();
    ctx.scale(side * flap, 1);
    shape(ctx, [1, -3, 12, -10, 13, -1, 5, 2], wing);
    shape(ctx, [1, 0, 9, 2, 8, 10, 2, 6], wing);
    disc(ctx, 8.5, -4.5, 2.2, spot);
    ctx.restore();
    line(ctx, [side, -5, side * 4, -11], '#17132b', 1.2);
  }
  ctx.fillStyle = '#17132b';
  ctx.beginPath();
  ctx.ellipse(0, 1, 2.6, 7, 0, 0, TAU);
  ctx.fill();
  disc(ctx, -1.6, -3.5, 1.3, '#fff');
  disc(ctx, 1.6, -3.5, 1.3, '#fff');
  ctx.restore();
}

function drawOil(ctx, x, y, time) {
  const bob = Math.sin(time * 5) * 1.5;
  disc(ctx, x, y + bob, 11, 'rgba(120,255,190,.25)');
  box(ctx, x - 5, y - 4 + bob, 10, 12, 3, '#3fce8d');
  box(ctx, x - 5, y - 4 + bob, 4, 12, 3, '#a5f5cb');
  box(ctx, x - 2, y - 10 + bob, 4, 7, 1, '#3fce8d');
  box(ctx, x - 3, y - 11 + bob, 6, 3, 1, '#c78b4a');
}

function createGame({ sfx, view = TALL, level = 1 }) {
  const fx = new Effects(view);
  const game = { score: 0, lives: 3, level, over: false };
  const turn = (dir) => (view.wide ? swapAxes(dir) : dir);
  /** Middle of a tile, in drawing units. */
  const at = (x, y) => (view.wide ? [(y + 0.5) * TILE, (x + 0.5) * TILE] : [(x + 0.5) * TILE, (y + 0.5) * TILE]);
  let oil = null;
  let nextOil = 9;
  let boost = 0;
  let grid;
  let lit;
  let done;
  let player;
  let moths;
  let facing;
  let pause;
  let time = 0;
  let catches = 0;
  let safe = 0;

  const remaining = () => grid.streets.length - lit.size;

  function place() {
    player = new Walker(...START);
    facing = 1;
    safe = 1.5;
    const corners = [
      [0, 0],
      [14, 0],
      [7, 0],
      [0, 5],
      [14, 5],
    ];
    const kinds = ['hunter', 'drifter', 'snuffer', 'hunter', 'drifter'];
    const count = Math.min(5, 1 + game.level);
    moths = kinds.slice(0, count).map((kind, i) => {
      const [x, y] = grid.isStreet(...corners[i]) ? corners[i] : [corners[i][0], 0];
      const moth = new Walker(x, y);
      return Object.assign(moth, { kind, phase: i * 1.7, dazed: 0, away: i * 1.3 });
    });
    pause = 0.9;
    boost = 0;
    oil = null;
    nextOil = 9;
  }

  function load() {
    grid = new StreetGrid(15, 20, MAPS[(game.level - 1) % MAPS.length]);
    lit = new Set();
    done = new Map();
    place();
    lit.add(grid.index(...START));
  }

  function light(walker) {
    const tile = grid.index(walker.x, walker.y);
    if (lit.has(tile)) {
      return;
    }
    lit.add(tile);
    game.score += 10;
    sfx('light');
    let closed = 0;
    for (const block of grid.blocks) {
      if (!done.has(block.id) && block.edge.includes(tile) && block.edge.every((i) => lit.has(i))) {
        done.set(block.id, time);
        flash(block, ++closed);
      }
    }
  }

  function flash(block, step) {
    const cx = block.x + block.w / 2 - 0.5;
    const cy = block.y + block.h / 2 - 0.5;
    const [x, y] = at(cx, cy);
    const points = block.w * block.h * 20 * step;
    game.score += points;
    fx.label(`${points}`, x, y, '#ffe28c');
    fx.burst(x, y, '#ffe28c', 22, 150);
    sfx('chime', done.size);
    catches = 0;
    const reach = Math.max(block.w, block.h) / 2 + 5;
    for (const moth of moths) {
      if (Math.hypot(moth.px - cx, moth.py - cy) < reach) {
        if (!moth.dazed) {
          moth.turnBack();
        }
        moth.dazed = Math.max(2.5, DAZZLE - game.level * 0.3);
      }
    }
  }

  function steer(moth) {
    if (moth.kind === 'snuffer' && !moth.dazed && lit.size < grid.streets.length * 0.85) {
      const tile = grid.index(moth.x, moth.y);
      const enclosed = grid.blocks.some((block) => done.has(block.id) && block.edge.includes(tile));
      if (!enclosed && lit.delete(tile)) {
        fx.burst(...at(moth.x, moth.y), '#b8a6ff', 4, 40);
      }
    }
    const back = moth.dir && OPPOSITE[moth.dir];
    const exits = grid.exits(moth.x, moth.y).filter((dir) => dir !== back);
    if (moth.dazed || moth.kind === 'drifter' || Math.random() < 0.18) {
      return pickFrom(exits);
    }
    if (moth.kind === 'snuffer') {
      return grid.route(moth.x, moth.y, (x, y) => lit.has(grid.index(x, y)), { facing: moth.dir, noReverse: true });
    }
    const gap = (dir) => Math.hypot(moth.x + VECTORS[dir][0] - player.px, moth.y + VECTORS[dir][1] - player.py);
    return exits.sort((a, b) => gap(a) - gap(b))[0];
  }

  /** Now and then a bottle of oil turns up: the lamplighter walks faster for a while. */
  function supply(dt) {
    if (oil) {
      oil.life -= dt;
      if (Math.hypot(oil.x - player.px, oil.y - player.py) < 0.6) {
        boost = 6;
        game.score += 150;
        fx.label('¡Aceite!', ...at(oil.x, oil.y), '#a5f5cb');
        fx.burst(...at(oil.x, oil.y), '#3fce8d', 14);
        sfx('chime', 3);
        oil = null;
      } else if (oil.life <= 0) {
        oil = null;
      }
      return;
    }
    nextOil -= dt;
    if (nextOil <= 0) {
      nextOil = 14;
      const far = grid.streets
        .map((i) => grid.cell(i))
        .filter(([x, y]) => Math.hypot(x - player.px, y - player.py) > 5);
      const [x, y] = pickFrom(far);
      oil = { x, y, life: 8 };
    }
  }

  function lose() {
    game.lives--;
    sfx('hurt');
    fx.shake = 9;
    fx.burst(...at(player.px, player.py), '#e4422e', 24, 130);
    if (game.lives <= 0) {
      game.over = true;
    } else {
      place();
    }
  }

  game.update = (dt, input) => {
    time += dt;
    fx.update(dt);
    if (game.over) {
      return;
    }
    if (pause > 0) {
      pause -= dt;
      if (pause <= 0 && remaining() === 0) {
        game.level++;
        load();
      }
      return;
    }
    safe = Math.max(0, safe - dt);
    const wanted = turn(input.dir);
    if (wanted && player.dir && wanted === OPPOSITE[player.dir]) {
      player.turnBack();
    }
    boost = Math.max(0, boost - dt);
    supply(dt);
    player.advance((5.7 + Math.min(game.level, 6) * 0.12) * (boost ? 1.35 : 1) * dt, (walker) => {
      light(walker);
      const exits = grid.exits(walker.x, walker.y);
      return exits.includes(wanted) ? wanted : exits.includes(walker.dir) ? walker.dir : null;
    });
    const course = turn(player.dir);
    if (course === 'left' || course === 'right') {
      facing = course === 'left' ? -1 : 1;
    }
    if (remaining() === 0) {
      game.score += 500 * game.level;
      fx.label('¡Ciudad encendida!', view.w / 2, view.h / 2, '#ffe28c');
      sfx('level');
      pause = 1.9;
      return;
    }
    const pace = Math.min(5.4, 3.5 + game.level * 0.28);
    for (const moth of moths) {
      if (moth.away > 0) {
        moth.away -= dt;
        continue;
      }
      moth.dazed = Math.max(0, moth.dazed - dt);
      moth.advance((moth.dazed ? 2 : moth.kind === 'snuffer' ? pace * 0.85 : pace) * dt, steer);
      if (Math.hypot(moth.px - player.px, moth.py - player.py) < 0.62) {
        if (moth.dazed) {
          const points = 200 * 2 ** Math.min(catches++, 4);
          game.score += points;
          const [mx, my] = at(moth.px, moth.py);
          fx.label(`${points}`, mx, my - 12, '#fff');
          fx.burst(mx, my, MOTHS[moth.kind].wing, 14);
          sfx('pick');
          Object.assign(moth, { x: player.y > 10 ? 7 : 0, y: player.y > 10 ? 0 : 19, dir: null, progress: 0 });
          Object.assign(moth, { away: 4, dazed: 0 });
        } else if (!safe) {
          lose();
          return;
        }
      }
    }
  };

  function drawBlock(ctx, source) {
    const block = view.wide ? { id: source.id, x: source.y, y: source.x, w: source.h, h: source.w } : source;
    const x = block.x * TILE;
    const y = block.y * TILE;
    const w = block.w * TILE;
    const h = block.h * TILE;
    const on = done.has(block.id);
    const age = on ? Math.min(1, (time - done.get(block.id)) * 3) : 0;
    const roof = ROOFS[(block.id * 3 + game.level) % ROOFS.length];
    if (block.id % 4 === 2) {
      // Park
      box(ctx, x + 2, y + 2, w - 4, h - 4, 9, on ? '#2f9e6b' : '#1f3268');
      for (let i = 0; i < block.w * block.h - 1; i++) {
        const tx = x + 14 + ((i * 41) % (w - 26));
        const ty = y + 14 + ((i * 29) % (h - 26));
        disc(ctx, tx, ty + 2, 8, on ? '#1f7a55' : '#18264f');
        disc(ctx, tx - 1, ty - 1, 7, on ? '#57c987' : '#2a4183');
      }
      return;
    }
    box(ctx, x + 2, y + 2, w - 4, h - 4, 4, on ? '#ffd98a' : '#141a45');
    const houses = Math.max(1, Math.round(block.w / 2));
    const width = (w - 8) / houses;
    for (let i = 0; i < houses; i++) {
      const hx = x + 4 + i * width;
      box(ctx, hx + 1, y + 4, width - 2, h - 8, 3, on ? roof : '#2b3a80');
      box(ctx, hx + 1, y + 4, width - 2, (h - 8) * 0.42, 3, on ? 'rgba(255,255,255,.22)' : 'rgba(255,255,255,.05)');
      const rows = block.h - 1;
      for (let row = 0; row < rows; row++) {
        for (const column of [0.28, 0.72]) {
          const wx = hx + width * column - 3.5;
          const wy = y + h - 14 - row * 20;
          box(ctx, wx, wy, 7, 8, 1.5, on ? '#fff3b8' : '#1a2358');
        }
      }
    }
    if (age > 0 && age < 1) {
      ctx.globalAlpha = 1 - age;
      box(ctx, x - 6, y - 6, w + 12, h + 12, 10, '#fff6cf');
      ctx.globalAlpha = 1;
    }
  }

  function drawStreets(ctx, tiles, layers) {
    for (const [width, colour] of layers) {
      ctx.strokeStyle = colour;
      ctx.lineWidth = width;
      ctx.beginPath();
      for (const tile of tiles) {
        const [x, y] = grid.cell(tile);
        const [px, py] = at(x, y);
        ctx.moveTo(px, py);
        ctx.lineTo(px + 0.01, py);
        for (const [dx, dy] of [
          [1, 0],
          [0, 1],
        ]) {
          if (grid.isStreet(x + dx, y + dy) && tiles.has(grid.index(x + dx, y + dy))) {
            ctx.moveTo(px, py);
            ctx.lineTo(...at(x + dx, y + dy));
          }
        }
      }
      ctx.stroke();
    }
  }

  game.draw = (ctx) => {
    ctx.save();
    ctx.fillStyle = '#10143a';
    ctx.fillRect(0, 0, view.w, view.h);
    fx.applyShake(ctx);
    drawStreets(ctx, new Set(grid.streets), [
      [21, '#262f72'],
      [17, '#2f3a86'],
    ]);
    // Lit streets run together like a river of light.
    drawStreets(ctx, lit, [
      [22, '#b5642a'],
      [17, '#ffc857'],
      [6, '#ffe59a'],
    ]);
    grid.blocks.forEach((block) => drawBlock(ctx, block));
    if (oil && (oil.life > 2 || Math.sin(time * 20) > 0)) {
      drawOil(ctx, ...at(oil.x, oil.y), time);
    }
    if (!(safe > 0 && pause <= 0 && Math.sin(time * 30) > 0.3) && !game.over) {
      const [x, y] = at(player.px, player.py);
      if (boost > 0) {
        disc(ctx, x, y, 17 + Math.sin(time * 12) * 2, 'rgba(120,255,190,.35)');
      }
      drawLamplighter(ctx, x, y, time, facing, Boolean(player.dir));
    }
    for (const moth of moths) {
      ctx.globalAlpha = moth.away > 0 ? 0.35 : 1;
      drawMoth(ctx, moth, ...at(moth.px, moth.py), time);
      ctx.globalAlpha = 1;
    }
    fx.draw(ctx);
    if (pause > 0 && remaining() > 0) {
      text(ctx, `Noche ${game.level}`, view.w / 2, view.h / 2, 30, '#ffe28c', '#10143a');
    }
    ctx.restore();
  };

  game.think = (input) => {
    const danger = (x, y, depth) =>
      depth < 7 && moths.some((moth) => !moth.dazed && Math.hypot(moth.px - x, moth.py - y) < 2.6);
    const isDark = (x, y) => !lit.has(grid.index(x, y));
    const [dx, dy] = player.dir ? VECTORS[player.dir] : [0, 0];
    const [x, y] = [player.x + dx, player.y + dy];
    input.dir = turn(
      grid.route(x, y, isDark, { avoid: danger }) ??
        grid
          .exits(x, y)
          .map((dir) => ({
            dir,
            room: Math.min(
              ...moths.map((m) => (m.dazed ? 99 : Math.hypot(m.px - x - VECTORS[dir][0], m.py - y - VECTORS[dir][1]))),
            ),
          }))
          .sort((a, b) => b.room - a.room)[0]?.dir,
    );
  };

  load();
  return game;
}

export default {
  slug: 'lamplighter',
  title: 'Farolero',
  wide: { w: 480, h: 360 },
  swipe: true,
  song: songs,
  createGame,
  portrait(ctx, time) {
    drawLamplighter(ctx, 0, 2, time * 0.4, 1);
    drawMoth(ctx, { kind: 'hunter', phase: 0, dazed: 0 }, -19, -9, time * 0.5);
  },
};
