import { Effects, box, disc, line, pickFrom, shape, text } from '../../shared/draw.js';
import { OPPOSITE, VECTORS } from '../../shared/input.js';
import { TALL } from '../../shared/stage.js';
import { StreetGrid, Walker, swapAxes } from '../../shared/street-grid.js';

const TILE = 30;
const COUPLING = 21;
const MAX_CARS = 6;
const MAPS = [
  [
    { h: 2, w: [3, 2, 3] },
    { h: 3, w: [4, 5] },
    { h: 2, w: [2, 5, 1] },
    { h: 2, w: [5, 4] },
    { h: 1, w: [3, 2, 3] },
  ],
  [
    { h: 3, w: [4, 5] },
    { h: 2, w: [2, 3, 3] },
    { h: 3, w: [6, 3] },
    { h: 3, w: [3, 3, 2] },
  ],
  [
    { h: 1, w: [5, 4] },
    { h: 3, w: [2, 4, 2] },
    { h: 2, w: [4, 5] },
    { h: 3, w: [3, 1, 4] },
    { h: 1, w: [6, 3] },
  ],
];
const LINES = [
  { name: 'circle', colour: '#2746d6' },
  { name: 'triangle', colour: '#ec5f9a' },
  { name: 'square', colour: '#f08a1d' },
];
const INK = '#1f2a2c';

const songs = {
  bpm: 152,
  lead: [
    67, 0, 71, 74, 0, 71, 67, 0, 69, 0, 72, 76, 0, 72, 69, 0, 71, 0, 74, 79, 0, 78, 76, 74, 72, 71, 69, 66, 67, 0, 0, 0,
  ],
  bass: [
    43, 55, 50, 55, 43, 55, 50, 55, 45, 57, 52, 57, 45, 57, 52, 57, 43, 55, 47, 55, 52, 59, 52, 59, 50, 57, 50, 54, 43,
    50, 43, 0,
  ],
};

function drawSymbol(ctx, kind, x, y, size, fill) {
  if (kind === 0) {
    disc(ctx, x, y, size, fill);
  } else if (kind === 1) {
    shape(ctx, [x, y - size * 1.15, x + size * 1.1, y + size * 0.85, x - size * 1.1, y + size * 0.85], fill);
  } else {
    box(ctx, x - size * 0.9, y - size * 0.9, size * 1.8, size * 1.8, 1, fill);
  }
}

function drawCar(ctx, x, y, angle, body, { cab = false, symbol = null, light = false } = {}) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  if (light) {
    const beam = ctx.createLinearGradient(8, 0, 52, 0);
    beam.addColorStop(0, 'rgba(255,240,170,.75)');
    beam.addColorStop(1, 'rgba(255,240,170,0)');
    shape(ctx, [8, -5, 52, -15, 52, 15, 8, 5], beam);
  }
  box(ctx, -9.5, -7, 21, 16, 4, 'rgba(20,50,45,.25)');
  box(ctx, -10, -8, 20, 16, 4, INK);
  box(ctx, -8.8, -6.8, 17.6, 13.6, 3, body);
  box(ctx, -6.5, -4, 12, 8, 2, 'rgba(255,255,255,.88)');
  if (cab) {
    box(ctx, 4.6, -5.6, 3.4, 11.2, 1.4, '#bfe9f2');
    disc(ctx, 9.4, -4.5, 1.5, '#fff3a8');
    disc(ctx, 9.4, 4.5, 1.5, '#fff3a8');
    line(ctx, [-3, -7, -3, 7], INK, 1.4);
  }
  if (symbol !== null) {
    ctx.rotate(-angle);
    drawSymbol(ctx, symbol, 0, 0, 3.6, LINES[symbol].colour);
  }
  ctx.restore();
}

function drawPassenger(ctx, x, y, kind, time, phase = 0) {
  const hop = Math.abs(Math.sin(time * 5 + phase)) * 3;
  const { colour } = LINES[kind];
  ctx.fillStyle = 'rgba(20,50,45,.22)';
  ctx.beginPath();
  ctx.ellipse(x, y + 9, 6, 2.2, 0, 0, 7);
  ctx.fill();
  line(ctx, [x - 2, y + 4 - hop, x - 2, y + 8 - hop * 0.6], INK, 2);
  line(ctx, [x + 2, y + 4 - hop, x + 2, y + 8 - hop * 0.6], INK, 2);
  shape(ctx, [x - 4, y - 4 - hop, x + 4, y - 4 - hop, x + 5.5, y + 5 - hop, x - 5.5, y + 5 - hop], colour);
  line(ctx, [x + 4, y - 2 - hop, x + 8, y - 8 - hop], colour, 2.2);
  disc(ctx, x, y - 7 - hop, 3.8, '#a8663f');
  box(ctx, x - 4, y - 11.5 - hop, 8, 3, 1.4, INK);
}

function createGame({ sfx, view = TALL, level = 1 }) {
  const fx = new Effects(view);
  const game = { score: 0, lives: 3, level, over: false };
  const turn = (dir) => (view.wide ? swapAxes(dir) : dir);
  /** From map units to drawing units. */
  const at = (x, y) => (view.wide ? [y, x] : [x, y]);
  const lean = (angle) => (view.wide ? Math.PI / 2 - angle : angle);
  let grid;
  let tram;
  let trail;
  let cars;
  let rivals;
  let stations;
  let waiting;
  let delivered;
  let rest = 0;
  let pause;
  let time = 0;
  let safe = 0;

  const goal = () => 5 + game.level * 2;
  const middle = (value) => (value + 0.5) * TILE;

  /** Block tile next to a street, so people wait beside the track and not on it. */
  function kerbs() {
    const list = [];
    for (const i of grid.streets) {
      const [x, y] = grid.cell(i);
      for (const [dx, dy] of Object.values(VECTORS)) {
        const nx = x + dx;
        const ny = y + dy;
        if (nx > 0 && ny > 0 && nx < 11 && ny < 15 && !grid.isStreet(nx, ny)) {
          list.push({ x, y, sx: nx, sy: ny });
        }
      }
    }
    return list;
  }

  const taken = (spot) => [...stations, ...waiting].some((other) => other.sx === spot.sx && other.sy === spot.sy);

  function addPassenger() {
    const spots = kerbs().filter((spot) => !taken(spot) && Math.hypot(spot.x - tram.px, spot.y - tram.py) > 2);
    const carried = [...waiting.map((p) => p.kind), ...cars];
    const kind = [0, 1, 2].sort(
      (a, b) => carried.filter((k) => k === a).length - carried.filter((k) => k === b).length || Math.random() - 0.5,
    )[0];
    waiting.push({ ...pickFrom(spots), kind, phase: Math.random() * 6 });
  }

  function place() {
    tram = new Walker(5, 15, 'right');
    trail = Array.from({ length: 200 }, (_, i) => [middle(5) - i * 2, middle(15)]).map(([x, y]) => [
      Math.max(15, x),
      y,
    ]);
    cars = [];
    rest = 0;
    safe = 2;
    pause = 1;
    const spots = [
      [0, 0, 'right'],
      [11, 0, 'down'],
      [6, 0, 'left'],
      [0, 6, 'up'],
      [11, 7, 'up'],
    ];
    rivals = spots.slice(0, Math.min(5, 1 + Math.ceil(game.level / 1.5))).map(([x, y, dir]) => {
      const rival = new Walker(x, y, dir);
      rival.next = plan(rival, x + VECTORS[dir][0], y + VECTORS[dir][1], dir);
      rival.trail = [];
      return rival;
    });
  }

  function load() {
    grid = new StreetGrid(12, 16, MAPS[(game.level - 1) % MAPS.length]);
    delivered = 0;
    stations = [];
    waiting = [];
    const spots = kerbs();
    LINES.forEach((_, kind) => {
      const far = spots
        .filter((s) => !taken(s))
        .map((s) => ({ s, room: Math.min(99, ...stations.map((o) => Math.hypot(o.sx - s.sx, o.sy - s.sy))) }))
        .filter(({ room }) => room > 5);
      stations.push({ ...pickFrom(far.length ? far : spots.map((s) => ({ s }))).s, kind, glow: 0 });
    });
    place();
    for (let i = 0; i < 4; i++) {
      addPassenger();
    }
  }

  /** Rivals decide one junction ahead, so their indicator never lies. */
  function plan(rival, x, y, dir) {
    const exits = grid.exits(x, y).filter((exit) => exit !== OPPOSITE[dir]);
    if (Math.random() < Math.min(0.65, 0.2 + game.level * 0.07) && tram) {
      const gap = (exit) => Math.hypot(x + VECTORS[exit][0] - tram.px, y + VECTORS[exit][1] - tram.py);
      return exits.sort((a, b) => gap(a) - gap(b))[0];
    }
    return pickFrom(exits);
  }

  function arrive(walker) {
    for (const passenger of [...waiting]) {
      if (passenger.x === walker.x && passenger.y === walker.y && cars.length < MAX_CARS) {
        waiting.splice(waiting.indexOf(passenger), 1);
        cars.push(passenger.kind);
        game.score += 50;
        sfx('pick');
        fx.burst(...at(middle(passenger.sx), middle(passenger.sy)), LINES[passenger.kind].colour, 8);
        addPassenger();
      }
    }
    for (const station of stations) {
      const group = cars.filter((kind) => kind === station.kind).length;
      if (station.x === walker.x && station.y === walker.y && group) {
        const points = 100 * group * group;
        cars = cars.filter((kind) => kind !== station.kind);
        delivered += group;
        game.score += points;
        station.glow = 1;
        const [sx, sy] = at(middle(station.sx), middle(station.sy));
        fx.label(`${points}`, sx, sy - 14, '#fff', LINES[station.kind].colour);
        fx.burst(sx, sy, LINES[station.kind].colour, 10 + group * 5, 120);
        sfx('chime', group * 2);
      }
    }
  }

  function crash() {
    game.lives--;
    fx.shake = 11;
    fx.burst(...at(middle(tram.px), middle(tram.py)), '#e4422e', 26, 150);
    sfx('hurt');
    if (game.lives <= 0) {
      game.over = true;
    } else {
      place();
    }
  }

  function heading(points, at) {
    const a = points[Math.max(0, at - 3)];
    const b = points[Math.min(points.length - 1, at + 3)];
    return Math.atan2(a[1] - b[1], a[0] - b[0]);
  }

  function record(points, x, y) {
    const last = points[0];
    if (!last || Math.hypot(x - last[0], y - last[1]) >= 1) {
      points.unshift([x, y]);
      points.length = Math.min(points.length, 260);
    }
  }

  function carSpots(points, count) {
    const spots = [];
    let distance = 0;
    for (let i = 1; i < points.length && spots.length < count; i++) {
      distance += Math.hypot(points[i][0] - points[i - 1][0], points[i][1] - points[i - 1][1]);
      if (distance >= COUPLING * (spots.length + 1)) {
        spots.push({ at: i, x: points[i][0], y: points[i][1], angle: heading(points, i) });
      }
    }
    return spots;
  }

  /** Every coach, plus the cab at the back when there are any. */
  const trainSpots = () => carSpots(trail, cars.length && cars.length + 1);

  /** The driver walks to the cab at the other end: the tail becomes the head. */
  function changeEnds() {
    rest = 0.3;
    sfx('hop');
    const spots = trainSpots();
    if (!spots.length) {
      tram.turnBack();
      trail = [];
      return;
    }
    trail = trail.slice(0, spots.at(-1).at + 1).reverse();
    cars.reverse();
    const [x, y] = trail[0];
    const [bx, by] = trail[Math.min(5, trail.length - 1)];
    const dir = Math.abs(x - bx) > Math.abs(y - by) ? (x > bx ? 'right' : 'left') : y > by ? 'down' : 'up';
    const [dx, dy] = VECTORS[dir];
    const [tx, ty] = [x / TILE - 0.5, y / TILE - 0.5];
    const start = (value, step) =>
      step > 0 ? Math.floor(value + 0.04) : step < 0 ? Math.ceil(value - 0.04) : Math.round(value);
    const [cx, cy] = [start(tx, dx), start(ty, dy)];
    tram = new Walker(cx, cy, dir);
    if (grid.isStreet(cx + dx, cy + dy)) {
      tram.progress = Math.max(0, Math.abs(tx - cx) * Math.abs(dx) + Math.abs(ty - cy) * Math.abs(dy));
    } else {
      tram.dir = grid.exits(cx, cy).find((exit) => exit !== OPPOSITE[dir]);
    }
  }

  game.update = (dt, input) => {
    time += dt;
    fx.update(dt);
    stations.forEach((station) => (station.glow = Math.max(0, station.glow - dt)));
    if (game.over) {
      return;
    }
    if (pause > 0) {
      pause -= dt;
      if (pause <= 0 && delivered >= goal()) {
        game.level++;
        load();
      }
      return;
    }
    safe = Math.max(0, safe - dt);
    rest = Math.max(0, rest - dt);
    if (!rest && input.taps.some((name) => turn(name) === OPPOSITE[tram.dir])) {
      changeEnds();
      input.dir = turn(tram.dir);
    }
    const wanted = turn(input.dir);
    tram.advance((3.5 + game.level * 0.1) * dt, (walker) => {
      arrive(walker);
      const exits = grid.exits(walker.x, walker.y).filter((dir) => dir !== OPPOSITE[walker.dir]);
      return exits.includes(wanted) ? wanted : exits.includes(walker.dir) ? walker.dir : exits[0];
    });
    record(trail, middle(tram.px), middle(tram.py));
    if (delivered >= goal()) {
      game.score += 500 * game.level;
      fx.label('¡Línea completa!', view.w / 2, view.h / 2, '#fff');
      sfx('level');
      pause = 1.9;
      return;
    }
    const tail = trainSpots();
    for (const rival of rivals) {
      rival.advance(Math.min(4, 2.3 + game.level * 0.2) * dt, (walker) => {
        const dir = walker.next;
        walker.next = plan(walker, walker.x + VECTORS[dir][0], walker.y + VECTORS[dir][1], dir);
        return dir;
      });
      const x = middle(rival.px);
      const y = middle(rival.py);
      record(rival.trail, x, y);
      if (safe) {
        continue;
      }
      const bodies = [{ x, y }, ...carSpots(rival.trail, 1)];
      if (bodies.some((body) => Math.hypot(body.x - middle(tram.px), body.y - middle(tram.py)) < 15)) {
        crash();
        return;
      }
      const hit = tail.findIndex((car) => Math.hypot(car.x - x, car.y - y) < 14);
      if (hit >= 0 && cars.length) {
        const lost = cars.splice(Math.min(hit, cars.length - 1));
        const [hx, hy] = at(tail[hit].x, tail[hit].y);
        fx.label(`−${lost.length}`, hx, hy - 12, '#e4422e', '#fff');
        fx.burst(hx, hy, '#fff', 14);
        fx.shake = 5;
        sfx('hurt');
      }
    }
  };

  function drawBlock(ctx, source) {
    const block = view.wide ? { x: source.y, y: source.x, w: source.h, h: source.w } : source;
    const x = block.x * TILE;
    const y = block.y * TILE;
    const w = block.w * TILE;
    const h = block.h * TILE;
    box(ctx, x + 1, y + 1, w - 2, h - 2, 8, '#8fd3a6');
    const used = new Set([...stations, ...waiting].map((spot) => at(spot.sx, spot.sy).join()));
    for (let row = block.y; row < block.y + block.h; row++) {
      for (let column = block.x; column < block.x + block.w; column++) {
        const seed = (column * 7 + row * 13 + game.level) % 6;
        const cx = middle(column);
        const cy = middle(row);
        if (used.has(`${column},${row}`)) {
          continue;
        }
        if (seed < 2) {
          disc(ctx, cx + 2, cy + 3, 9, '#6bb88a');
          disc(ctx, cx, cy, 8.5, '#2f8f62');
          disc(ctx, cx - 2.5, cy - 2.5, 3.5, '#55b27f');
        } else if (seed < 4) {
          box(ctx, cx - 9, cy - 9, 21, 21, 2, '#6bb88a');
          box(ctx, cx - 11, cy - 11, 21, 21, 2, seed === 2 ? '#fff4e3' : '#ffd9c7');
          box(ctx, cx - 11, cy - 11, 21, 10, 2, seed === 2 ? '#f4694c' : '#d94a67');
        } else {
          disc(ctx, cx - 5, cy + 3, 1.8, '#fff');
          disc(ctx, cx + 5, cy - 4, 1.8, '#ffe27a');
        }
      }
    }
  }

  game.draw = (ctx) => {
    ctx.save();
    ctx.fillStyle = '#c9ead2';
    ctx.fillRect(0, 0, view.w, view.h);
    fx.applyShake(ctx);
    grid.blocks.forEach((block) => drawBlock(ctx, block));
    for (const [width, colour] of [
      [22, '#f3ead9'],
      [11, '#5f7a78'],
      [8, '#f3ead9'],
    ]) {
      ctx.strokeStyle = colour;
      ctx.lineWidth = width;
      ctx.beginPath();
      for (const i of grid.streets) {
        const [x, y] = grid.cell(i);
        for (const [dx, dy] of [
          [1, 0],
          [0, 1],
        ]) {
          if (grid.isStreet(x + dx, y + dy)) {
            ctx.moveTo(...at(middle(x), middle(y)));
            ctx.lineTo(...at(middle(x + dx), middle(y + dy)));
          }
        }
      }
      ctx.stroke();
    }
    for (const station of stations) {
      const { colour } = LINES[station.kind];
      const [x, y] = at(middle(station.sx), middle(station.sy));
      line(ctx, [x, y, ...at(middle(station.x), middle(station.y))], colour, 12);
      box(
        ctx,
        x - 13 - station.glow * 3,
        y - 13 - station.glow * 3,
        26 + station.glow * 6,
        26 + station.glow * 6,
        7,
        colour,
      );
      drawSymbol(ctx, station.kind, x, y, 7.5, '#fff');
    }
    waiting.forEach((p) => {
      const [x, y] = at(middle(p.sx), middle(p.sy));
      drawPassenger(ctx, x, y + 2, p.kind, time, p.phase);
    });
    for (const rival of rivals) {
      const [x, y] = at(middle(rival.px), middle(rival.py));
      if (rival.next !== rival.dir && Math.sin(time * 14) > -0.2) {
        const [dx, dy] = VECTORS[turn(rival.next)];
        const [jx, jy] = at(middle(rival.x + VECTORS[rival.dir][0]), middle(rival.y + VECTORS[rival.dir][1]));
        const [nx, ny] = [jx + dx * 9, jy + dy * 9];
        shape(ctx, [nx + dx * 8, ny + dy * 8, nx - dy * 6, ny + dx * 6, nx + dy * 6, ny - dx * 6], '#e4422e');
      }
      carSpots(rival.trail, 1).forEach((car) => drawCar(ctx, ...at(car.x, car.y), lean(car.angle), '#4c5b61'));
      const [dx, dy] = VECTORS[turn(rival.dir)];
      drawCar(ctx, x, y, Math.atan2(dy, dx), '#36434a', { cab: true, light: true });
    }
    if (!game.over && !(safe > 0 && pause <= 0 && Math.sin(time * 28) > 0.4)) {
      trainSpots().forEach((car, i) => {
        const [x, y] = at(car.x, car.y);
        if (i < cars.length) {
          drawCar(ctx, x, y, lean(car.angle), LINES[cars[i]].colour, { symbol: cars[i] });
        } else {
          drawCar(ctx, x, y, lean(car.angle) + Math.PI, '#b92d25', { cab: true });
        }
      });
      const [dx, dy] = VECTORS[turn(tram.dir)];
      drawCar(ctx, ...at(middle(tram.px), middle(tram.py)), Math.atan2(dy, dx), '#e4422e', { cab: true, light: true });
    }
    fx.draw(ctx);
    if (pause > 0 && delivered < goal()) {
      text(ctx, `Línea ${game.level}`, view.w / 2, view.h / 2 - 16, 30, '#e4422e', '#fff');
      text(ctx, `Lleva a ${goal()} viajeros`, view.w / 2, view.h / 2 + 14, 15, INK, '#fff');
    }
    ctx.restore();
  };

  Object.defineProperty(game, 'goalText', { get: () => `${Math.min(delivered, goal())}/${goal()}` });

  game.think = (input) => {
    const here = tram.dir ? [tram.x + VECTORS[tram.dir][0], tram.y + VECTORS[tram.dir][1]] : [tram.x, tram.y];
    const near = (x, y, depth) =>
      depth < 6 &&
      rivals.some(
        (rival) =>
          Math.hypot(rival.px - x, rival.py - y) < 1.9 ||
          Math.hypot(rival.x + VECTORS[rival.dir][0] - x, rival.y + VECTORS[rival.dir][1] - y) < 1.2,
      );
    const drop = stations.filter((s) => cars.includes(s.kind));
    const targets = cars.length >= 3 || (drop.length && waiting.length === 0) ? drop : [...drop, ...waiting];
    const isGoal = (x, y) => targets.some((spot) => spot.x === x && spot.y === y);
    const options = { facing: tram.dir, noReverse: true };
    input.dir = turn(
      grid.route(...here, isGoal, { ...options, avoid: near }) ??
        grid
          .exits(...here)
          .filter((dir) => dir !== OPPOSITE[tram.dir])
          .map((dir) => ({
            dir,
            room: Math.min(
              ...rivals.map((r) => Math.hypot(r.px - here[0] - VECTORS[dir][0], r.py - here[1] - VECTORS[dir][1])),
            ),
          }))
          .sort((a, b) => b.room - a.room)[0]?.dir,
    );
  };

  load();
  return game;
}

export default {
  slug: 'last-tram',
  title: 'Último tranvía',
  wide: { w: 480, h: 360 },
  swipe: true,
  song: songs,
  createGame,
  portrait(ctx, time) {
    drawCar(ctx, 12, 6, -0.12, '#e4422e', { cab: true });
    drawCar(ctx, -10, 8.6, -0.12, LINES[2].colour, { symbol: 2 });
    drawPassenger(ctx, -2, -14, 0, time * 0.6);
  },
};
