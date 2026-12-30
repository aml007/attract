import { Effects, TAU, box, clamp, disc, lerp, line, pickFrom, shape, text } from '../../shared/draw.js';
import { TALL } from '../../shared/stage.js';

const INK = '#0d1020';
const BONE = '#ece5d3';
/** Each squadron has its own colours and its own hull, so they can be told apart by shape alone. */
const SQUADRONS = {
  c: { hull: '#e2654a', shade: '#97352c', trim: '#ffd0b0' },
  t: { hull: '#3f9c9b', shade: '#1f5a62', trim: '#c4f0e6' },
  s: { hull: '#d8b36a', shade: '#8a6833', trim: '#fff0c8' },
};
const SKIES = [
  ['#0f1226', '#2a1e40', '#6d2f45'],
  ['#0b1a26', '#17384a', '#5e4152'],
  ['#170f26', '#3b1c46', '#7c3140'],
  ['#0e1420', '#28304a', '#74463f'],
];
const CYCLE = 5;
const FLYPAST = 3;

/** Letters are ships of a squadron; capitals are escorts with a shield, which need two hits. */
const WAVES = [
  ['..cctt..', '.ssccts.', 'ssttccss'],
  ['..C..T..', 'ccctt.ss', 'ssc.ttcc', '.tt..ss.'],
  ['S..tt..C', '.ssttcc.', 'ccssttcc', 't.cc.sst'],
  ['.TCSSCT.', 'tt.cc.ss', 'ssTccTss', 'cctsstcc'],
  ['C.S..T.C', 'ttsccstt', 'ccssttsc', 'sccttccs', '.t.ss.t.'],
];
const PARADE = ['cccccccc', 'tttttttt', 'ssssssss', 'cccctttt'];

const songs = {
  bpm: 134,
  lead: [64, 0, 71, 0, 67, 0, 74, 0, 0, 71, 0, 67, 0, 0, 66, 0, 60, 0, 67, 0, 64, 0, 71, 0, 0, 69, 0, 66, 0, 63, 0, 0],
  bass: [
    40, 0, 40, 52, 0, 40, 0, 40, 40, 0, 40, 52, 0, 40, 47, 0, 36, 0, 36, 48, 0, 36, 0, 36, 38, 0, 38, 50, 35, 0, 47, 0,
  ],
  wave: 'sawtooth',
};

function glow(ctx, x, y, size, colour, strength = 0.5) {
  const light = ctx.createRadialGradient(x, y, 0, x, y, size);
  light.addColorStop(0, colour);
  light.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  ctx.globalAlpha *= strength;
  ctx.fillStyle = light;
  ctx.fillRect(x - size, y - size, size * 2, size * 2);
  ctx.restore();
}

function flame(ctx, x, y, width, length, outer, inner) {
  shape(ctx, [x - width, y, x + width, y, x, y + length], outer);
  shape(ctx, [x - width * 0.5, y, x + width * 0.5, y, x, y + length * 0.55], inner);
}

/** Squadron ships, drawn nose down. Light always falls from the left. */
function drawShip(ctx, ship, x, y, time) {
  const { hull, shade, trim } = SQUADRONS[ship.squad];
  const bank = clamp(ship.bank ?? 0, -1, 1);
  const thrust = -9 - Math.abs(Math.sin(time * 34 + ship.phase)) * 5;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(ship.course);
  ctx.scale((ship.escort ? 1.22 : 1) * (1 - Math.abs(bank) * 0.35), ship.escort ? 1.22 : 1);
  if (ship.squad === 'c') {
    // Swept dart
    flame(ctx, -3, -11, 2, thrust, '#ff8a3c', '#fff0c8');
    flame(ctx, 3, -11, 2, thrust, '#ff8a3c', '#fff0c8');
    shape(ctx, [0, 15, -4, 3, -15, -7, -14, -12, -4, -7, -3.4, -12, 0, -12], hull);
    shape(ctx, [0, 15, 4, 3, 15, -7, 14, -12, 4, -7, 3.4, -12, 0, -12], shade);
    line(ctx, [-14, -9, -5, -2.5], trim, 1.2);
    line(ctx, [14, -9, 5, -2.5], hull, 1.2);
    shape(ctx, [0, 8, -1.9, 1, 0, -4, 1.9, 1], INK);
  } else if (ship.squad === 't') {
    // Twin hull joined by a bridge
    for (const side of [-1, 1]) {
      flame(ctx, side * 9, -10, 2, thrust, '#ff8a3c', '#fff0c8');
      shape(ctx, [side * 9, 13, side * 12.4, 3, side * 12, -11, side * 9, -11], side < 0 ? hull : shade);
      shape(ctx, [side * 9, 13, side * 6, 3, side * 6.6, -11, side * 9, -11], side < 0 ? trim : hull);
    }
    shape(ctx, [-7, 0, 0, 5, 7, 0, 7, -6, 0, -3, -7, -6], shade);
    shape(ctx, [-7, 0, 0, 5, 0, -3, -7, -6], hull);
    disc(ctx, 0, 0.6, 3, INK);
    disc(ctx, -0.8, -0.2, 1, trim);
  } else {
    // Needle through a ring wing
    flame(ctx, 0, -12, 2.4, thrust, '#ff8a3c', '#fff0c8');
    ctx.strokeStyle = shade;
    ctx.lineWidth = 3.4;
    ctx.beginPath();
    ctx.ellipse(0, -3, 13, 5.4, 0, Math.PI, TAU);
    ctx.stroke();
    shape(ctx, [0, 17, -3.4, 4, -2.8, -12, 0, -12], hull);
    shape(ctx, [0, 17, 3.4, 4, 2.8, -12, 0, -12], shade);
    ctx.strokeStyle = trim;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.ellipse(0, -3, 13, 5.4, 0, 0, Math.PI);
    ctx.stroke();
    disc(ctx, 0, 5, 1.5, INK);
  }
  if (ship.swift) {
    // Interceptors carry a white chevron
    line(ctx, [-3.4, -5, 0, -1.6, 3.4, -5], '#fff', 1.5);
  }
  if (ship.escort && ship.hits > 1) {
    ctx.strokeStyle = trim;
    ctx.globalAlpha = 0.55 + Math.sin(time * 6 + ship.phase) * 0.25;
    ctx.lineWidth = 1.4;
    for (let i = 0; i < 6; i++) {
      ctx.beginPath();
      ctx.arc(0, 0, 18.5, (i / 6) * TAU + time, (i / 6) * TAU + time + 0.75);
      ctx.stroke();
    }
  }
  ctx.restore();
}

/** The player's ship: a blended wing in bone and copper, nose up. */
function drawManta(ctx, x, y, { bank = 0, triple = false, time = 0, kick = 0 } = {}) {
  const roll = clamp(bank, -1, 1);
  const burn = 13 + Math.sin(time * 40) * 3;
  ctx.save();
  ctx.translate(x, y + kick * 1.5);
  ctx.rotate(roll * 0.12);
  glow(ctx, 0, 20, 26, '#58c8e8', 0.55);
  for (const nozzle of [-5.5, 5.5]) {
    flame(ctx, nozzle, 14, 2.8, burn, '#4fc3e6', '#effcff');
  }
  const left = 1 - Math.max(0, -roll) * 0.35;
  const right = 1 - Math.max(0, roll) * 0.35;
  // Wings: one curve from nose to tip, each side in its own light
  for (const [side, reach, fill, edge] of [
    [-1, left, '#ece5d3', '#d98a4e'],
    [1, right, '#b5aa93', '#9b5a30'],
  ]) {
    ctx.fillStyle = fill;
    ctx.beginPath();
    ctx.moveTo(0, -24);
    ctx.quadraticCurveTo(side * 6 * reach, -8, side * 24 * reach, 9);
    ctx.lineTo(side * 22 * reach, 14);
    ctx.quadraticCurveTo(side * 12 * reach, 8, side * 9, 15);
    ctx.lineTo(0, 13);
    ctx.fill();
    ctx.strokeStyle = edge;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(side * 7.5 * reach, -6);
    ctx.quadraticCurveTo(side * 12 * reach, 0, side * 24 * reach, 9.5);
    ctx.stroke();
    line(ctx, [side * 9 * reach, 3, side * 16 * reach, 8.4], 'rgba(13,16,32,.35)', 1);
  }
  // Spine, canopy and nozzles
  shape(ctx, [0, -24, -3.6, -4, -3, 15, 3, 15, 3.6, -4], '#c9bfa8');
  shape(ctx, [0, -24, -3.6, -4, -3, 15, 0, 15], '#f7f2e6');
  ctx.fillStyle = '#123243';
  ctx.beginPath();
  ctx.ellipse(0, -6, 2.5, 6.4, 0, 0, TAU);
  ctx.fill();
  line(ctx, [-0.9, -10, -1, -4.5], '#8fd6ea', 1.1);
  for (const nozzle of [-5.5, 5.5]) {
    box(ctx, nozzle - 2.8, 11, 5.6, 4, 1, INK);
  }
  if (triple) {
    for (const side of [-1, 1]) {
      box(ctx, side * 15 - 1.6, -3, 3.2, 12, 1.2, '#d98a4e');
      disc(ctx, side * 15, -4, 1.8, '#effcff');
    }
  }
  ctx.restore();
}

function drawBoss(ctx, boss, time) {
  const open = boss.pods.slice(0, 2).every((pod) => pod.hp <= 0);
  ctx.save();
  ctx.translate(boss.x, boss.y);
  for (const nozzle of [-70, -24, 24, 70]) {
    flame(ctx, nozzle, -30, 7, -16 - Math.abs(Math.sin(time * 30 + nozzle)) * 8, '#ff8a3c', '#fff0c8');
  }
  // Crescent hull in overlapping plates
  shape(ctx, [-112, 14, -92, -20, -40, -34, 0, -34, 0, 10, -44, 8, -78, 22, -104, 40], '#4a4f68');
  shape(ctx, [112, 14, 92, -20, 40, -34, 0, -34, 0, 10, 44, 8, 78, 22, 104, 40], '#30344a');
  shape(ctx, [-92, -16, -40, -30, -30, -14, -80, 2], '#6a7089');
  shape(ctx, [92, -16, 40, -30, 30, -14, 80, 2], '#474c65');
  shape(ctx, [-26, -34, 26, -34, 20, 20, 0, 36, -20, 20], '#565c77');
  shape(ctx, [0, -34, 26, -34, 20, 20, 0, 36], '#3a3f57');
  line(ctx, [-104, 34, -78, 17, -46, 3], '#e2654a', 2.4);
  line(ctx, [104, 34, 78, 17, 46, 3], '#97352c', 2.4);
  for (let i = 0; i < 7; i++) {
    const lit = Math.sin(time * 3 + i * 1.7) > -0.3;
    box(ctx, -36 + i * 11, -26, 5, 2.4, 0.6, lit ? '#ffe2a0' : '#23263a');
  }
  boss.pods.forEach((pod, i) => {
    const core = i === 2;
    if (pod.hp <= 0) {
      disc(ctx, pod.dx, pod.dy, pod.size, '#15182a');
      disc(ctx, pod.dx, pod.dy, pod.size * 0.55, '#3a1d1c');
      return;
    }
    const heat = 1 - pod.hp / pod.max;
    disc(ctx, pod.dx, pod.dy, pod.size + 3, INK);
    disc(ctx, pod.dx, pod.dy, pod.size, pod.flash > 0 ? '#fff' : core && !open ? '#4a4f68' : pod.colour);
    disc(
      ctx,
      pod.dx,
      pod.dy,
      pod.size * (0.4 + 0.15 * Math.sin(time * (5 + heat * 14))),
      core && !open ? '#23263a' : '#fff0c8',
    );
    if (core && !open) {
      line(ctx, [pod.dx - pod.size, pod.dy, pod.dx + pod.size, pod.dy], INK, 2.4);
    }
  });
  ctx.restore();
}

function createGame({ sfx, view = TALL, level = 1 }) {
  const fx = new Effects(view);
  const game = { score: 0, lives: 3, level, over: false };
  let { w: width, h: height } = view;
  let ships;
  let bolts;
  let plasma;
  let chains;
  let boss;
  let blasts = [];
  let debris = [];
  let arcs = [];
  let prize;
  let beacon;
  let x = width / 2;
  let bank = 0;
  let kick = 0;
  let time = 0;
  let clock = 0;
  let pause = 0;
  let safe = 0;
  let reload = 0;
  let triple = 0;
  let nextDive = 0;
  let nextBeacon = 0;
  let mode = 'wave';
  let downed = 0;
  let cleared = false;

  const deck = () => height - 58;
  const home = (ship) => {
    const open = 1 + Math.sin(clock * 0.8) * 0.07;
    return [
      width / 2 + (ship.column - 3.5) * (view.wide ? 42 : 37) * open + Math.sin(clock * 0.55) * 16,
      42 + ship.row * (view.wide ? 31 : 36) * open + Math.sin(clock * 1.5 + ship.column * 0.7) * 3,
    ];
  };

  /** Entry flights: a squadron follows the same curve, one behind another. */
  function flight(style, t) {
    const side = style % 2 ? -1 : 1;
    const curve = Math.floor(style / 2) % 3;
    let point;
    if (curve === 0) {
      point = [side * (0.6 - t * 0.95 + Math.sin(t * 6) * 0.16), 0.08 + Math.sin(t * Math.PI) * 0.54];
    } else if (curve === 1) {
      point = [side * Math.sin(t * 7.5) * 0.36, -0.06 + t * 0.66 - Math.max(0, t - 0.7) * 1.05];
    } else {
      const a = t * 8.4;
      point = [side * (0.56 * (1 - t) + Math.cos(a) * 0.2), 0.3 + Math.sin(a) * 0.17 - (1 - t) * 0.12];
    }
    return [width / 2 + point[0] * width, point[1] * height];
  }

  function load() {
    const turn = game.level % CYCLE;
    mode = turn === 0 ? 'boss' : turn === FLYPAST ? 'flypast' : 'wave';
    ships = [];
    bolts = [];
    plasma = [];
    chains = [];
    boss = null;
    prize = null;
    beacon = null;
    downed = 0;
    cleared = false;
    clock = 0;
    pause = 1.1;
    nextDive = 3;
    nextBeacon = 9;
    if (mode === 'boss') {
      const tough = 1 + (Math.floor(game.level / CYCLE) - 1) * 0.25;
      const pod = (dx, dy, size, hp, colour) => ({ dx, dy, size, hp: hp * tough, max: hp * tough, colour, flash: 0 });
      boss = { x: width / 2, y: -60, fire: 2, fan: 0, dying: 0 };
      boss.pods = [pod(-74, 12, 11, 12, '#e2654a'), pod(74, 12, 11, 12, '#3f9c9b'), pod(0, 12, 13, 18, '#d8b36a')];
      return;
    }
    const passed = game.level - 1 - Math.floor(game.level / CYCLE) - Math.floor((game.level + CYCLE - FLYPAST) / CYCLE);
    const rows = mode === 'flypast' ? PARADE : WAVES[Math.max(0, passed) % WAVES.length];
    rows.forEach((letters, row) =>
      [...letters].forEach((letter, column) => {
        if (letter === '.') {
          return;
        }
        const squad = letter.toLowerCase();
        const escort = letter !== squad;
        ships.push({
          squad,
          escort,
          swift: !escort && row % 2 === 1,
          hits: escort ? 2 : 1,
          row,
          column,
          state: 'enter',
          style: mode === 'flypast' ? row + 2 : (row + game.level) % 6,
          delay: mode === 'flypast' ? row * 2.6 + column * 0.17 : row + column * 0.11,
          t: 0,
          x: -50,
          y: -50,
          course: 0,
          bank: 0,
          phase: row * 8 + column,
        });
      }),
    );
  }

  function explode(at, colours, size = 1) {
    blasts.push({ x: at.x, y: at.y, size: 26 * size, life: 0.5, total: 0.5, colour: colours.hull });
    const count = Math.round(6 * size);
    for (let i = 0; i < count; i++) {
      const a = (i / count) * TAU + Math.random();
      const pace = (50 + Math.random() * 110) * Math.sqrt(size);
      debris.push({
        x: at.x,
        y: at.y,
        vx: Math.cos(a) * pace,
        vy: Math.sin(a) * pace,
        turn: a,
        spin: (Math.random() - 0.5) * 16,
        size: 2.5 + Math.random() * 4 * Math.sqrt(size),
        colour: [colours.hull, colours.shade, colours.trim][i % 3],
        life: 0.5 + Math.random() * 0.5,
      });
    }
    fx.burst(at.x, at.y, '#ffd9a0', Math.round(8 * size), 150);
  }

  function destroy(ship, step) {
    ships.splice(ships.indexOf(ship), 1);
    const points = (ship.escort ? 150 : 50) * step * (ship.state === 'dive' ? 2 : 1);
    game.score += points;
    downed++;
    fx.label(`${points}`, ship.x, ship.y - 4, '#fff', INK);
    explode(ship, SQUADRONS[ship.squad], ship.escort ? 1.5 : 1);
    sfx('splash', step);
    chains.push({ x: ship.x, y: ship.y, squad: ship.squad, step: step + 1, wait: 0.09 });
    if (step === 4 && !prize && !triple) {
      prize = { x: ship.x, y: ship.y };
    }
  }

  function strike(ship, step) {
    ship.hits--;
    if (ship.hits <= 0) {
      destroy(ship, step);
    } else {
      blasts.push({ x: ship.x, y: ship.y, size: 24, life: 0.3, total: 0.3, colour: SQUADRONS[ship.squad].trim });
      sfx('step');
    }
  }

  function lose() {
    game.lives--;
    sfx('hurt');
    fx.shake = 11;
    explode({ x, y: deck() }, { hull: BONE, shade: '#d98a4e', trim: '#8fd6ea' }, 2.4);
    plasma = [];
    triple = 0;
    x = width / 2;
    safe = 2.4;
    if (game.lives <= 0) {
      game.over = true;
    }
  }

  /** The view can change in the middle of a game, when the phone is turned. */
  function refit() {
    const sx = view.w / width;
    const sy = view.h / height;
    x *= sx;
    arcs = [];
    for (const thing of [...ships, ...bolts, ...plasma, ...chains, ...debris, ...blasts, prize, beacon, boss]) {
      if (thing) {
        thing.x *= sx;
        thing.y *= sy;
      }
    }
    width = view.w;
    height = view.h;
  }

  function moveShip(ship, dt, speed) {
    const [px, py] = [ship.x, ship.y];
    if (ship.state === 'enter') {
      ship.delay -= dt;
      if (ship.delay > 0) {
        return;
      }
      ship.t += dt * (mode === 'flypast' ? 0.3 : 0.55) * speed;
      [ship.x, ship.y] = flight(ship.style, Math.min(1, ship.t));
      if (ship.t >= 1) {
        ship.state = mode === 'flypast' ? 'gone' : 'return';
      }
    } else if (ship.state === 'dive') {
      ship.t += dt;
      const aim = clamp(x - ship.x, -1, 1) * (ship.swift ? 115 : 70);
      const weave = Math.sin(ship.t * 5 + ship.phase) * (ship.swift ? 30 : 130);
      ship.vx = lerp(ship.vx, aim + weave, dt * 2.4);
      ship.vy = lerp(ship.vy, (ship.swift ? 225 : 170) * speed * (height / 480), dt * 2.2);
      ship.x = clamp(ship.x + ship.vx * dt, 14, width - 14);
      ship.y += ship.vy * dt;
      if (ship.shots > 0 && ship.t > 0.45 && ship.y < height * 0.62) {
        ship.shots--;
        ship.t = 0.1;
        plasma.push({ x: ship.x, y: ship.y + 12, vx: clamp((x - ship.x) * 0.35, -60, 60), vy: 180 * speed });
      }
      if (ship.y > height + 24) {
        ship.y = -24;
        ship.state = 'return';
      }
    } else {
      const [hx, hy] = home(ship);
      const pull = Math.min(1, (ship.state === 'return' ? 3.4 : 30) * dt);
      ship.x += (hx - ship.x) * pull;
      ship.y += (hy - ship.y) * pull;
      if (ship.state === 'return' && Math.hypot(hx - ship.x, hy - ship.y) < 4) {
        ship.state = 'home';
      }
    }
    const [dx, dy] = [ship.x - px, ship.y - py];
    const course = ship.state === 'home' || Math.hypot(dx, dy) < 0.4 ? 0 : Math.atan2(dy, dx) - Math.PI / 2;
    const swing = Math.atan2(Math.sin(course - ship.course), Math.cos(course - ship.course));
    ship.course += swing * Math.min(1, dt * 9);
    ship.bank = lerp(ship.bank, clamp(swing * 1.6, -1, 1), Math.min(1, dt * 8));
  }

  function sendDivers() {
    const ready = ships.filter((ship) => ship.state === 'home');
    if (!ready.length || mode !== 'wave') {
      return;
    }
    const count = Math.min(ready.length, 1 + Math.floor(Math.random() * Math.min(3, 1 + game.level / 3)));
    const leader = pickFrom(ready);
    const distance = (ship) => Math.hypot(ship.x - leader.x, ship.y - leader.y);
    ready
      .sort((a, b) => distance(a) - distance(b))
      .slice(0, count)
      .forEach((ship) => {
        const away = ship.x < width / 2 ? -150 : 150;
        Object.assign(ship, { state: 'dive', t: 0, vx: away, vy: -90, shots: 1 + Math.floor(game.level / 2) });
      });
    nextDive = Math.max(0.6, 2.1 - game.level * 0.13) * (ships.length < 6 ? 0.6 : 1);
  }

  /** A solar probe crosses the field now and then. Its cell sets off everything around. */
  function moveBeacon(dt) {
    if (!beacon) {
      nextBeacon -= dt;
      if (nextBeacon <= 0 && mode === 'wave') {
        nextBeacon = 15;
        const dir = Math.random() < 0.5 ? 1 : -1;
        beacon = { x: dir > 0 ? -18 : width + 18, y: height * 0.5, dir };
      }
      return;
    }
    beacon.x += beacon.dir * 62 * dt;
    if (beacon.x < -22 || beacon.x > width + 22) {
      beacon = null;
      return;
    }
    const hit = bolts.findIndex((b) => Math.hypot(b.x - beacon.x, b.y - beacon.y) < 19);
    if (hit >= 0) {
      bolts.splice(hit, 1);
      const at = { x: beacon.x, y: beacon.y };
      beacon = null;
      game.score += 500;
      fx.label('500', at.x, at.y, '#ffe2a0', INK);
      fx.shake = 8;
      sfx('chime', 6);
      [150, 110, 70].forEach((size, i) =>
        blasts.push({
          ...at,
          size,
          life: 0.6 + i * 0.15,
          total: 0.6 + i * 0.15,
          colour: ['#ff8a3c', '#ffe2a0', '#fff'][i],
        }),
      );
      plasma = [];
      [...ships]
        .filter((ship) => Math.hypot(ship.x - at.x, ship.y - at.y) < 130)
        .forEach((ship) => {
          ship.hits = 1;
          strike(ship, 2);
        });
    }
  }

  function moveBoss(dt) {
    if (boss.dying > 0) {
      boss.dying -= dt;
      boss.y += 10 * dt;
      if (Math.random() < dt * 12) {
        const at = { x: boss.x + (Math.random() - 0.5) * 190, y: boss.y + (Math.random() - 0.5) * 50 };
        explode(at, pickFrom(Object.values(SQUADRONS)), 1.6);
        fx.shake = 6;
        sfx('splash', 3);
      }
      if (boss.dying <= 0) {
        explode(boss, SQUADRONS.s, 5);
        boss = null;
      }
      return;
    }
    const berth = view.wide ? 74 : 92;
    boss.y = lerp(boss.y, berth + Math.sin(clock * 0.9) * 8, Math.min(1, dt * 1.6));
    boss.x = width / 2 + Math.sin(clock * 0.6) * (width / 2 - 122);
    boss.pods.forEach((pod) => (pod.flash = Math.max(0, pod.flash - dt)));
    const open = boss.pods[0].hp <= 0 && boss.pods[1].hp <= 0;
    boss.fire -= dt;
    if (boss.fire <= 0 && clock > 2) {
      boss.fan++;
      const pace = 150 + Math.min(60, game.level * 3);
      if (open) {
        // Core exposed: fans with a gap that shifts from one to the next
        const shift = (boss.fan % 2) * 0.17;
        for (let i = -2; i <= 2; i++) {
          const a = i * 0.34 + shift - 0.08;
          plasma.push({ x: boss.x, y: boss.y + 26, vx: Math.sin(a) * pace, vy: Math.cos(a) * pace });
        }
        boss.fire = 1.35;
      } else {
        for (const pod of boss.pods.slice(0, 2).filter((p) => p.hp > 0)) {
          const px = boss.x + pod.dx;
          plasma.push({ x: px, y: boss.y + pod.dy + 14, vx: clamp((x - px) * 0.4, -80, 80), vy: pace });
        }
        boss.fire = 0.95;
      }
    }
  }

  /** Returns true when a bolt is stopped by the mothership. */
  function hitBoss(bolt) {
    if (!boss || boss.dying > 0) {
      return false;
    }
    const open = boss.pods[0].hp <= 0 && boss.pods[1].hp <= 0;
    const pod = boss.pods.find(
      (p) => p.hp > 0 && Math.hypot(boss.x + p.dx - bolt.x, boss.y + p.dy - bolt.y) < p.size + 6,
    );
    if (pod && (open || pod !== boss.pods[2])) {
      pod.hp--;
      pod.flash = 0.06;
      game.score += 20;
      sfx('step');
      if (pod.hp <= 0) {
        const at = { x: boss.x + pod.dx, y: boss.y + pod.dy };
        game.score += 1000;
        fx.label('1000', at.x, at.y, '#ffe2a0', INK);
        explode(at, SQUADRONS.c, 2.6);
        fx.shake = 9;
        sfx('chime', 5);
        if (pod === boss.pods[2]) {
          boss.dying = 1.9;
          plasma = [];
          sfx('bell');
        }
      }
      return true;
    }
    const reach = Math.abs(bolt.x - boss.x);
    if (reach < 106 && bolt.y < boss.y + 8 + reach * 0.2) {
      fx.burst(bolt.x, bolt.y, '#8f96b3', 3, 60);
      return true;
    }
    return false;
  }

  function fade(dt) {
    for (const bit of debris) {
      bit.life -= dt;
      bit.x += bit.vx * dt;
      bit.y += bit.vy * dt;
      bit.turn += bit.spin * dt;
    }
    [...arcs, ...blasts].forEach((thing) => (thing.life -= dt));
    debris = debris.filter((bit) => bit.life > 0);
    arcs = arcs.filter((arc) => arc.life > 0);
    blasts = blasts.filter((blast) => blast.life > 0);
  }

  /** A failing reactor overloads the nearest wingman of its squadron. */
  function spread(dt) {
    for (const chain of [...chains]) {
      chain.wait -= dt;
      if (chain.wait > 0) {
        continue;
      }
      chains.splice(chains.indexOf(chain), 1);
      const near = ships.find((s) => s.squad === chain.squad && Math.hypot(s.x - chain.x, s.y - chain.y) < 46);
      if (near && chain.step <= 5) {
        arcs.push({ from: [chain.x, chain.y], to: [near.x, near.y], life: 0.35 });
        strike(near, chain.step);
      }
    }
  }

  function finishWave() {
    cleared = true;
    let bonus = 300 * game.level;
    if (mode === 'flypast') {
      bonus = downed * 100 + (downed >= 32 ? 5000 : 0);
    } else if (mode === 'boss') {
      bonus = 5000;
    }
    game.score += bonus;
    fx.label(
      mode === 'flypast' ? `${downed} de 32   +${bonus}` : `+${bonus}`,
      width / 2,
      height * 0.46,
      '#ffe2a0',
      INK,
    );
    sfx('level');
    plasma = [];
    pause = 1.9;
  }

  game.update = (dt, input) => {
    if (view.w !== width) {
      refit();
    }
    time += dt;
    fx.update(dt);
    fade(dt);
    if (game.over) {
      return;
    }
    const before = x;
    x += ((input.held.right ? 1 : 0) - (input.held.left ? 1 : 0)) * 245 * dt + input.drag;
    x = clamp(x, 22, width - 22);
    bank = lerp(bank, clamp((x - before) * 0.3, -1, 1), 0.18);
    kick = Math.max(0, kick - dt * 9);
    if (pause > 0) {
      pause -= dt;
      if (pause <= 0 && cleared) {
        game.level++;
        load();
      }
      return;
    }
    clock += dt;
    safe = Math.max(0, safe - dt);
    triple = Math.max(0, triple - dt);
    reload -= dt;
    const firing = input.held.action || input.taps.includes('action');
    if (firing && reload <= 0 && bolts.length < (triple ? 12 : 4)) {
      reload = 0.2;
      kick = 1;
      for (const slant of triple ? [-70, 0, 70] : [0]) {
        bolts.push({ x: x + Math.sign(slant) * 15, y: deck() - (slant ? 8 : 26), vx: slant });
      }
      sfx('shot');
    }
    bolts = bolts.filter((bolt) => {
      bolt.y -= 540 * dt;
      bolt.x += bolt.vx * dt;
      const ship = ships.find((s) => s.y > -12 && Math.abs(s.x - bolt.x) < 16 && Math.abs(s.y - bolt.y) < 15);
      if (ship) {
        strike(ship, 1);
        return false;
      }
      return !hitBoss(bolt) && bolt.y > -16;
    });
    moveBeacon(dt);
    spread(dt);
    if (boss) {
      moveBoss(dt);
    }

    const speed = 1 + Math.min(0.7, game.level * 0.05);
    for (const ship of [...ships]) {
      moveShip(ship, dt, speed);
      if (!safe && Math.abs(ship.x - x) < 22 && Math.abs(ship.y - deck()) < 22) {
        destroy(ship, 1);
        lose();
        return;
      }
    }
    ships = ships.filter((ship) => ship.state !== 'gone');
    nextDive -= dt;
    if (nextDive <= 0) {
      sendDivers();
    }

    plasma = plasma.filter((shot) => {
      shot.x += shot.vx * dt;
      shot.y += shot.vy * dt;
      return shot.y < height + 10;
    });
    if (!safe && plasma.some((s) => Math.abs(s.x - x) < 12 && Math.abs(s.y - deck()) < 15)) {
      lose();
      return;
    }

    if (prize) {
      prize.y += 95 * dt;
      if (Math.abs(prize.x - x) < 28 && Math.abs(prize.y - deck()) < 28) {
        triple = 9;
        prize = null;
        game.score += 200;
        fx.label('Triple haz', x, deck() - 44, '#8fd6ea', INK);
        sfx('chime', 4);
      } else if (prize.y > height + 20) {
        prize = null;
      }
    }

    if (!ships.length && !chains.length && !boss) {
      finishWave();
    }
  };

  /** Space above, the edge of a star below. */
  function drawField(ctx) {
    const sky = ctx.createLinearGradient(0, 0, 0, height);
    SKIES[(game.level - 1) % SKIES.length].forEach((colour, i) => sky.addColorStop(i * 0.48, colour));
    ctx.fillStyle = sky;
    ctx.fillRect(-14, -14, width + 28, height + 28);
    // A distant planet, different every wave
    const n = game.level;
    const size = 30 + ((n * 17) % 34);
    const [px, py] = [width * (0.18 + ((n * 0.41) % 0.64)), height * (0.3 + ((n * 0.13) % 0.2))];
    ctx.globalAlpha = 0.5;
    disc(ctx, px, py, size, '#4d3f5e');
    ctx.save();
    ctx.beginPath();
    ctx.arc(px, py, size, 0, TAU);
    ctx.clip();
    disc(ctx, px - size * 0.3, py - size * 0.42, size, '#1b1a30');
    ctx.restore();
    ctx.strokeStyle = '#8c6f7c';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.ellipse(px, py, size * 1.7, size * 0.34, -0.35, 0.15, Math.PI - 0.15);
    ctx.stroke();
    ctx.globalAlpha = 1;
    for (let i = 0; i < 54; i++) {
      const depth = 1 + (i % 3);
      const sy = (i * 71 + time * depth * 16) % (height + 10);
      const streak = depth === 3 ? 5 : 0;
      ctx.fillStyle = `rgba(255,240,220,${0.2 + depth * 0.18})`;
      ctx.fillRect((i * 97.3) % width, sy, depth * 0.55, depth * 0.55 + streak);
    }
    // The star
    const radius = width * 1.15;
    const cy = height - 24 + radius;
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (const [extra, colour] of [
      [54, 'rgba(255,110,50,.09)'],
      [32, 'rgba(255,120,60,.13)'],
      [14, 'rgba(255,150,80,.2)'],
    ]) {
      disc(ctx, width / 2, cy, radius + extra + Math.sin(time * 1.3 + extra) * 2, colour);
    }
    ctx.restore();
    for (let i = 0; i < 3; i++) {
      const a = -Math.PI / 2 + (i - 1) * 0.3 + Math.sin(time * 0.2 + i) * 0.03;
      const [lx, ly] = [width / 2 + Math.cos(a) * radius, cy + Math.sin(a) * radius];
      ctx.strokeStyle = 'rgba(255,150,80,.65)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(lx, ly + 3, 11 + i * 4, 13 + Math.sin(time + i * 2) * 5, 0, Math.PI, TAU);
      ctx.stroke();
    }
    disc(ctx, width / 2, cy, radius, '#e5672f');
    disc(ctx, width / 2, cy + 6, radius, '#f79a45');
    disc(ctx, width / 2, cy + 15, radius, '#ffd486');
  }

  game.draw = (ctx) => {
    ctx.save();
    fx.applyShake(ctx);
    drawField(ctx);
    if (boss) {
      drawBoss(ctx, boss, time);
    }
    if (beacon) {
      ctx.save();
      ctx.translate(beacon.x, beacon.y);
      glow(ctx, 0, 0, 30, '#ffb45a', 0.7);
      ctx.rotate(Math.sin(time) * 0.2);
      box(ctx, -19, -4, 11, 8, 1, '#4c7fa8');
      box(ctx, 8, -4, 11, 8, 1, '#35597a');
      line(ctx, [-13.5, -4, -13.5, 4], INK, 1);
      line(ctx, [13.5, -4, 13.5, 4], INK, 1);
      line(ctx, [-8, 0, 8, 0], BONE, 2);
      disc(ctx, 0, 0, 6.5, BONE);
      disc(ctx, 0, 0, 4 + Math.sin(time * 9) * 0.8, '#ffb45a');
      ctx.restore();
    }
    ships.forEach((ship) => drawShip(ctx, ship, ship.x, ship.y, time));
    for (const arc of arcs) {
      // Jagged discharge between reactors
      const [ax, ay] = arc.from;
      const [bx, by] = arc.to;
      const points = [ax, ay];
      for (let i = 1; i < 5; i++) {
        const t = i / 5;
        points.push(lerp(ax, bx, t) + (Math.random() - 0.5) * 11, lerp(ay, by, t) + (Math.random() - 0.5) * 11);
      }
      points.push(bx, by);
      line(ctx, points, 'rgba(143,214,234,.45)', 5);
      line(ctx, points, '#f2fdff', 1.6);
    }
    for (const bit of debris) {
      ctx.save();
      ctx.globalAlpha = Math.min(1, bit.life * 2.5);
      ctx.translate(bit.x, bit.y);
      ctx.rotate(bit.turn);
      shape(ctx, [-bit.size, -bit.size * 0.5, bit.size, 0, -bit.size * 0.4, bit.size * 0.8], bit.colour);
      ctx.restore();
    }
    for (const blast of blasts) {
      const age = 1 - blast.life / blast.total;
      ctx.globalAlpha = 1 - age;
      if (age < 0.45) {
        glow(ctx, blast.x, blast.y, blast.size * 1.5, '#ffc070', 0.9);
        disc(ctx, blast.x, blast.y, blast.size * 0.36 * (1 - age * 2), '#fff6e0');
      }
      ctx.strokeStyle = blast.colour;
      ctx.lineWidth = 4 * (1 - age) + 0.6;
      ctx.beginPath();
      ctx.arc(blast.x, blast.y, blast.size * (1 - (1 - age) ** 3), 0, TAU);
      ctx.stroke();
      ctx.globalAlpha = 1;
    }
    for (const bolt of bolts) {
      const tail = bolt.x - bolt.vx * 0.035;
      line(ctx, [bolt.x, bolt.y - 9, tail, bolt.y + 9], 'rgba(88,200,232,.45)', 6);
      line(ctx, [bolt.x, bolt.y - 9, tail, bolt.y + 9], '#f2fdff', 2.2);
    }
    for (const shot of plasma) {
      disc(ctx, shot.x, shot.y, 7.4, 'rgba(255,79,110,.35)');
      disc(ctx, shot.x, shot.y, 4.8, '#ff4f6e');
      disc(ctx, shot.x, shot.y, 2.2, '#fff');
    }
    if (prize) {
      ctx.save();
      ctx.translate(prize.x, prize.y);
      glow(ctx, 0, 0, 26, '#58c8e8', 0.7);
      ctx.rotate(time * 1.5);
      box(ctx, -8, -8, 16, 16, 3, BONE);
      box(ctx, -6, -6, 12, 12, 2, '#123243');
      ctx.rotate(-time * 1.5);
      [-3.6, 0, 3.6].forEach((dx) => line(ctx, [dx, -3.4, dx, 3.4], '#8fd6ea', 1.7));
      ctx.restore();
    }
    if (!game.over && !(safe > 0 && Math.sin(time * 28) > 0.3)) {
      drawManta(ctx, x, deck(), { bank, triple: triple > 0, time, kick });
    }
    fx.draw(ctx);
    if (pause > 0 && !cleared) {
      const [title, hint] = {
        wave: [`Oleada ${game.level}`, ''],
        flypast: ['Tránsito', 'No atacan: derriba las 32'],
        boss: ['Nodriza', 'Destruye los reactores y luego el núcleo'],
      }[mode];
      text(ctx, title, width / 2, height / 2, 30, BONE, INK);
      text(ctx, hint, width / 2, height / 2 + 28, 13, '#ffb45a', INK);
    }
    ctx.restore();
  };

  game.think = (input) => {
    input.held = { action: true };
    const threats = [
      ...plasma.map((s) => ({ x: s.x + (s.vx * (deck() - s.y)) / s.vy, y: s.y, reach: 26 })),
      ...ships.filter((s) => s.state === 'dive').map((s) => ({ x: s.x, y: s.y, reach: 36 })),
    ].filter((t) => t.y > height * 0.5 && t.y < deck() + 26);
    const danger = (spot) => threats.reduce((sum, t) => sum + Math.max(0, t.reach - Math.abs(t.x - spot)), 0);
    const pod = boss?.pods.find((p) => p.hp > 0);
    const prey = ships
      .filter((s) => s.y > 0)
      .sort((a, b) => Math.abs(a.x - x) - Math.abs(b.x - x) - (a.y - b.y) * 0.2)[0];
    const lead = prize ?? (pod ? { x: boss.x + pod.dx } : prey);
    let best = x;
    let value = Infinity;
    for (let spot = 22; spot <= width - 22; spot += 10) {
      const cost = danger(spot) * 30 + Math.abs(spot - x) * 0.35 + (lead ? Math.abs(spot - lead.x) : 0);
      if (cost < value) {
        value = cost;
        best = spot;
      }
    }
    input.held.left = best < x - 5;
    input.held.right = best > x + 5;
  };

  load();
  return game;
}

export default {
  slug: 'perihelion',
  title: 'Perihelio',
  controls: 'drag',
  wide: { w: 480, h: 360 },
  song: songs,
  createGame,
  portrait(ctx, time) {
    disc(ctx, 0, 74, 52, '#e5672f');
    disc(ctx, 0, 77, 52, '#f79a45');
    disc(ctx, 0, 82, 52, '#ffd486');
    drawShip(ctx, { squad: 't', phase: 0, course: 0.35 }, -21, -20 + Math.sin(time) * 1.5, time);
    drawShip(ctx, { squad: 'c', phase: 2, course: -0.35 }, 21, -21 + Math.sin(time + 1) * 1.5, time);
    drawManta(ctx, 0, 4 + Math.sin(time * 1.4), { bank: Math.sin(time * 0.9) * 0.5, time });
  },
};
