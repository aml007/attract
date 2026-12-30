import { Effects, TAU, box, clamp, disc, lerp, line, pickFrom, shape, text } from '../../shared/draw.js';
import { TALL } from '../../shared/stage.js';

const COLOURS = {
  p: { base: '#ff8fb8', dark: '#d95a8d', light: '#ffd3e3' },
  m: { base: '#74dcc6', dark: '#35a794', light: '#d3fbf2' },
  y: { base: '#ffd262', dark: '#d99a1e', light: '#fff1c4' },
};
const INK = '#2a1746';
const ROUND = 4;

/** Each letter is a cloud of that colour; capitals are storm clouds, which need two rockets. */
const SKIES = [
  ['..ppmm..', '.yyppmm.', 'yymmppyy'],
  ['..P..M..', 'pppmmyyy', 'yypmmppm', '.mm..yy.'],
  ['Y..mm..P', '.yymmpp.', 'ppyymmpp', 'm.pp.yym'],
  ['.MPYYPM.', 'mm.pp.yy', 'yymppmyy', 'ppmyympp'],
  ['P.Y..M.P', 'mmyppymm', 'pyymmyyp', 'yppmmppy', '.m.yy.m.'],
];
const PARADE = ['pppppppp', 'mmmmmmmm', 'yyyyyyyy', 'ppppmmmm'];

const songs = {
  bpm: 144,
  lead: [
    69, 0, 69, 71, 73, 0, 76, 0, 74, 73, 71, 0, 74, 0, 71, 0, 68, 0, 68, 69, 71, 0, 74, 0, 73, 71, 69, 0, 73, 76, 81, 0,
  ],
  bass: [
    45, 0, 57, 57, 45, 0, 57, 0, 47, 0, 59, 59, 47, 0, 59, 0, 40, 0, 56, 56, 40, 0, 56, 0, 45, 0, 57, 57, 45, 52, 45, 0,
  ],
  wave: 'triangle',
};

function drawCloud(ctx, cloud, x, y, time, scale = 1) {
  const paint = COLOURS[cloud.colour];
  const storm = cloud.storm;
  const base = storm ? '#7a66b0' : paint.base;
  const dark = storm ? '#54418a' : paint.dark;
  const light = storm ? '#b3a3e0' : paint.light;
  const breath = Math.sin(time * 5 + cloud.phase) * 0.6;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(cloud.lean ?? 0);
  ctx.scale(scale, scale);
  for (const [cx, cy, radius] of [
    [-9, 3, 6.5],
    [9, 3, 6.5],
    [0, 4, 7.5],
  ]) {
    disc(ctx, cx, cy + 2, radius, dark);
  }
  disc(ctx, -9, 2, 6.5, base);
  disc(ctx, 9, 2, 6.5, base);
  disc(ctx, -3.5, -4 - breath, 7.5, base);
  disc(ctx, 5, -2.5 - breath, 6.5, base);
  box(ctx, -10, -1, 20, 9, 4, base);
  disc(ctx, -5.5, -7 - breath, 2.8, light);
  // Each colour also wears something of its own
  if (storm) {
    shape(ctx, [1, 9, 6, 9, 3, 14, 6, 14, -1, 21, 1, 15.5, -2, 15.5], '#ffe27a');
  } else if (cloud.colour === 'p') {
    shape(ctx, [-6, -10 - breath, 2, -11 - breath, -1, -19 - breath], '#fff');
    disc(ctx, -1, -19 - breath, 1.8, paint.dark);
  } else if (cloud.colour === 'm') {
    shape(ctx, [0, 8.5, -6, 5.5, -6, 11.5], '#fff');
    shape(ctx, [0, 8.5, 6, 5.5, 6, 11.5], '#fff');
  } else {
    line(ctx, [0, -10 - breath, 1, -14 - breath, 4, -14 - breath, 4, -11 - breath], paint.dark, 1.8);
  }
  const cross = storm || cloud.state === 'dive';
  disc(ctx, -4, 1, 1.7, INK);
  disc(ctx, 4, 1, 1.7, INK);
  if (cross) {
    line(ctx, [-6.6, -2.6, -2.4, -1], INK, 1.5);
    line(ctx, [6.6, -2.6, 2.4, -1], INK, 1.5);
  }
  line(ctx, cross ? [-1.8, 5, 0, 4.2, 1.8, 5] : [-1.8, 4.2, 0, 5.2, 1.8, 4.2], INK, 1.3);
  if (cloud.singed) {
    disc(ctx, 8, -4, 2.6, INK);
    disc(ctx, -9, 5, 2, INK);
  }
  ctx.restore();
}

/** The girl from the village band of rocketeers. Origin at her waist, feet at y = 17. */
function drawRocketeer(ctx, x, y, { run = 0, loaded = false, cheer = 0, time = 0 } = {}) {
  const moving = Math.min(1, Math.abs(run));
  const facing = run < -0.05 ? -1 : 1;
  const stride = Math.sin(time * 18) * 6 * moving;
  const bounce = Math.abs(Math.cos(time * 18)) * 2 * moving;
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = 'rgba(20,8,40,.4)';
  ctx.beginPath();
  ctx.ellipse(0, 18, 13, 3, 0, 0, TAU);
  ctx.fill();
  ctx.scale(facing, 1);
  ctx.translate(0, -bounce);
  // Basket on her back, full of rockets
  for (let i = 0; i < 3; i++) {
    const rx = -16 + i * 4.5;
    line(ctx, [rx + 1, -2, rx - 1, -17 - i * 1.5], '#fff1c4', 1.4);
    box(ctx, rx - 3.2, -19 - i * 1.5, 4.6, 8, 1, ['#74dcc6', '#ffd262', '#ff8fb8'][i]);
    shape(ctx, [rx - 3.8, -19 - i * 1.5, rx + 2, -19 - i * 1.5, rx - 0.9, -23.5 - i * 1.5], '#fff');
  }
  shape(ctx, [-18, -6, -4, -6, -5, 7, -16, 7], '#c98a4b');
  line(ctx, [-17, -2, -4.5, -2], '#8f5a2a', 1.4);
  line(ctx, [-16.5, 2.5, -5, 2.5], '#8f5a2a', 1.4);
  // Legs and espadrilles
  for (const [hip, swing] of [
    [-3, stride],
    [3, -stride],
  ]) {
    line(ctx, [hip, 8, hip + swing, 15], '#a8663f', 3.4);
    line(ctx, [hip + swing - 1, 16, hip + swing + 3, 16], '#fff', 3.4);
  }
  // Dress with a flounce
  shape(ctx, [-5, -9, 5, -9, 10, 9, -10, 9], '#12a182');
  shape(ctx, [-9, 4, 9, 4, 11.5, 10, -11.5, 10], '#ffd262');
  line(ctx, [-6.6, -1, 6.6, -1], '#e4422e', 3);
  // Head, bun and flower
  disc(ctx, -5, -23, 4, INK);
  disc(ctx, 0, -17.5, 8.6, INK);
  disc(ctx, 1.4, -15.6, 7.4, '#a8663f');
  shape(ctx, [-7, -17, 8, -21, 8.4, -18, 0, -18.5], INK);
  disc(ctx, -5.4, -19.5, 2.8, '#ff8fb8');
  disc(ctx, -5.4, -19.5, 1.1, '#ffd262');
  disc(ctx, 1.6, -15, 1.2, INK);
  disc(ctx, 6.2, -15, 1.2, INK);
  line(ctx, [2.4, -11.4, 4.2, -10.4, 6, -11.4], INK, 1.3);
  // Near arm forward, other arm up with the rocket about to go
  line(ctx, [-4, -6, -8, 1 + stride * 0.3], '#a8663f', 3.2);
  const reach = -24 - cheer * 5;
  line(ctx, [5, -6, 12, -13, 12, reach + 6], '#a8663f', 3.4);
  for (const lean of loaded ? [-0.5, 0.5, 0] : [0]) {
    ctx.save();
    ctx.translate(12, reach + 4);
    ctx.rotate(lean);
    line(ctx, [0, 4, 0, -6], '#fff1c4', 1.6);
    box(ctx, -3, -14, 6, 9, 1.5, '#e4422e');
    shape(ctx, [-4, -14, 4, -14, 0, -20], '#ffd262');
    ctx.restore();
  }
  disc(ctx, 12, reach + 5, 2.4, '#a8663f');
  const glint = 2 + Math.sin(time * 30) * 1.2;
  disc(ctx, 12, reach + 10, glint, '#fff1c4');
  ctx.restore();
}

function drawLantern(ctx, x, y, time) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(Math.sin(time * 3) * 0.12);
  disc(ctx, 0, 0, 20, 'rgba(255,226,140,.25)');
  ctx.fillStyle = '#ff7a4d';
  ctx.beginPath();
  ctx.ellipse(0, 0, 10, 12, 0, 0, TAU);
  ctx.fill();
  ctx.fillStyle = '#ffd262';
  ctx.beginPath();
  ctx.ellipse(0, 0, 4, 12, 0, 0, TAU);
  ctx.fill();
  box(ctx, -5, -14, 10, 3, 1, INK);
  box(ctx, -5, 11, 10, 3, 1, INK);
  line(ctx, [0, 14, 0, 20], '#ffd262', 2);
  ctx.restore();
}

/** A firework: rays that open, slow down and droop. */
function drawBloom(ctx, bloom) {
  const age = 1 - bloom.life / bloom.total;
  const reach = bloom.size * (1 - (1 - age) ** 3);
  const paint = COLOURS[bloom.colour];
  ctx.globalAlpha = Math.min(1, (1 - age) * 1.6);
  const rays = bloom.size > 50 ? 16 : 10;
  for (let i = 0; i < rays; i++) {
    const a = (i / rays) * TAU + bloom.spin;
    const inner = reach * (0.25 + age * 0.55);
    const droop = age * age * 16;
    const x = bloom.x + Math.cos(a) * reach;
    const y = bloom.y + Math.sin(a) * reach + droop;
    line(
      ctx,
      [bloom.x + Math.cos(a) * inner, bloom.y + Math.sin(a) * inner + droop * 0.4, x, y],
      i % 2 ? paint.base : paint.light,
      2.6 * (1 - age) + 0.8,
    );
    disc(ctx, x, y, 2.4 * (1 - age) + 0.6, '#fff');
  }
  if (age < 0.25) {
    disc(ctx, bloom.x, bloom.y, bloom.size * 0.3 * (1 - age * 4), paint.light);
  }
  ctx.globalAlpha = 1;
}

function createGame({ sfx, view = TALL, level = 1 }) {
  const fx = new Effects(view);
  const game = { score: 0, lives: 3, level, over: false };
  let { w: width, h: height } = view;
  let clouds;
  let rockets;
  let drops;
  let chains;
  let blooms = [];
  let prize;
  let lantern;
  let x = width / 2;
  let run = 0;
  let cheer = 0;
  let time = 0;
  let clock = 0;
  let pause = 0;
  let safe = 0;
  let reload = 0;
  let triple = 0;
  let nextDive = 0;
  let nextLantern = 0;
  let parade = false;
  let caught = 0;

  const ground = () => height - 34;
  const home = (cloud) => [
    width / 2 + (cloud.column - 3.5) * (view.wide ? 42 : 37) + Math.sin(clock * 0.9) * 22,
    42 + cloud.row * (view.wide ? 31 : 35) + Math.sin(clock * 1.7 + cloud.column) * 4,
  ];

  /** Entry flights: a squadron follows the same curve, one behind another. */
  function flight(style, t) {
    const side = style % 2 ? -1 : 1;
    const curve = Math.floor(style / 2) % 3;
    let point;
    if (curve === 0) {
      point = [side * (0.6 - t * 0.95 + Math.sin(t * 6) * 0.16), 0.08 + Math.sin(t * Math.PI) * 0.58];
    } else if (curve === 1) {
      point = [side * Math.sin(t * 7.5) * 0.36, -0.06 + t * 0.68 - Math.max(0, t - 0.7) * 1.05];
    } else {
      const a = t * 8.4;
      point = [side * (0.56 * (1 - t) + Math.cos(a) * 0.2), 0.31 + Math.sin(a) * 0.18 - (1 - t) * 0.12];
    }
    return [width / 2 + point[0] * width, point[1] * height];
  }

  function load() {
    parade = game.level % ROUND === 0;
    clouds = [];
    rockets = [];
    drops = [];
    chains = [];
    prize = null;
    lantern = null;
    caught = 0;
    clock = 0;
    pause = 1.1;
    nextDive = 3;
    nextLantern = 9;
    const rows = parade ? PARADE : SKIES[(game.level - 1 - Math.floor(game.level / ROUND)) % SKIES.length];
    rows.forEach((letters, row) =>
      [...letters].forEach((letter, column) => {
        if (letter === '.') {
          return;
        }
        const colour = letter.toLowerCase();
        const storm = letter !== colour;
        clouds.push({
          colour,
          storm,
          swift: row % 2 === 1,
          hits: storm ? 2 : 1,
          row,
          column,
          state: 'enter',
          style: parade ? row + 2 : (row + game.level) % 6,
          delay: parade ? row * 2.6 + column * 0.17 : row + column * 0.11,
          t: 0,
          x: -50,
          y: -50,
          lean: 0,
          phase: row * 8 + column,
        });
      }),
    );
  }

  function bloom(at, colour, size) {
    const total = 0.75 + size / 160;
    blooms.push({ x: at.x, y: at.y, colour, size, life: total, total, spin: Math.random() * TAU });
  }

  function pop(cloud, step) {
    clouds.splice(clouds.indexOf(cloud), 1);
    const points = (cloud.storm ? 150 : 50) * step * (cloud.state === 'dive' ? 2 : 1);
    game.score += points;
    caught++;
    fx.label(`${points}`, cloud.x, cloud.y, '#fff', INK);
    bloom(cloud, cloud.colour, 26 + Math.min(step, 5) * 5);
    sfx('splash', step);
    chains.push({ x: cloud.x, y: cloud.y, colour: cloud.colour, step: step + 1, wait: 0.09 });
    if (step === 4) {
      fx.label('¡Traca!', cloud.x, cloud.y - 20, '#ffd262', INK);
      if (!prize && !triple) {
        prize = { x: cloud.x, y: cloud.y };
      }
    }
  }

  function strike(cloud, step) {
    cloud.hits--;
    if (cloud.hits <= 0) {
      pop(cloud, step);
    } else {
      cloud.singed = true;
      fx.burst(cloud.x, cloud.y, '#ffe27a', 8, 80);
      sfx('step');
    }
  }

  function lose() {
    game.lives--;
    sfx('hurt');
    fx.shake = 9;
    fx.burst(x, ground(), '#bfe6ff', 30, 160);
    fx.label('¡Remojón!', x, ground() - 40, '#fff', '#3a6fb0');
    drops = [];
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
    for (const thing of [...clouds, ...rockets, ...drops, ...chains, ...blooms, prize, lantern]) {
      if (thing) {
        thing.x *= sx;
        thing.y *= sy;
      }
    }
    width = view.w;
    height = view.h;
  }

  function moveCloud(cloud, dt, speed) {
    if (cloud.state === 'enter') {
      cloud.delay -= dt;
      if (cloud.delay > 0) {
        return;
      }
      cloud.t += dt * (parade ? 0.3 : 0.55) * speed;
      [cloud.x, cloud.y] = flight(cloud.style, Math.min(1, cloud.t));
      if (cloud.t >= 1) {
        cloud.state = parade ? 'gone' : 'return';
      }
    } else if (cloud.state === 'dive') {
      cloud.t += dt;
      const aim = clamp(x - cloud.x, -1, 1) * (cloud.swift ? 115 : 70);
      const weave = Math.sin(cloud.t * 5 + cloud.phase) * (cloud.swift ? 30 : 130);
      cloud.vx = lerp(cloud.vx, aim + weave, dt * 2.4);
      cloud.vy = lerp(cloud.vy, (cloud.swift ? 225 : 170) * speed * (height / 480), dt * 2.2);
      cloud.x = clamp(cloud.x + cloud.vx * dt, 14, width - 14);
      cloud.y += cloud.vy * dt;
      if (cloud.rain > 0 && cloud.t > 0.45 && cloud.y < height * 0.68) {
        cloud.rain--;
        cloud.t = 0.1;
        drops.push({ x: cloud.x, y: cloud.y + 10, vx: clamp((x - cloud.x) * 0.35, -60, 60), vy: 180 * speed });
      }
      if (cloud.y > height + 24) {
        cloud.y = -24;
        cloud.state = 'return';
      }
    } else {
      const [hx, hy] = home(cloud);
      const pull = Math.min(1, (cloud.state === 'return' ? 3.4 : 30) * dt);
      cloud.x += (hx - cloud.x) * pull;
      cloud.y += (hy - cloud.y) * pull;
      if (cloud.state === 'return' && Math.hypot(hx - cloud.x, hy - cloud.y) < 4) {
        cloud.state = 'home';
      }
    }
  }

  function sendDivers() {
    const ready = clouds.filter((cloud) => cloud.state === 'home');
    if (!ready.length || parade) {
      return;
    }
    const count = Math.min(ready.length, 1 + Math.floor(Math.random() * Math.min(3, 1 + game.level / 3)));
    const leader = pickFrom(ready);
    const distance = (cloud) => Math.hypot(cloud.x - leader.x, cloud.y - leader.y);
    ready
      .sort((a, b) => distance(a) - distance(b))
      .slice(0, count)
      .forEach((cloud) => {
        const away = cloud.x < width / 2 ? -150 : 150;
        Object.assign(cloud, { state: 'dive', t: 0, vx: away, vy: -90, rain: 1 + Math.floor(game.level / 2) });
      });
    nextDive = Math.max(0.6, 2.1 - game.level * 0.13) * (clouds.length < 6 ? 0.6 : 1);
  }

  /** A paper lantern crosses the sky now and then. Lighting it sets off everything around. */
  function moveLantern(dt) {
    if (!lantern) {
      nextLantern -= dt;
      if (nextLantern <= 0 && !parade) {
        nextLantern = 15;
        const dir = Math.random() < 0.5 ? 1 : -1;
        lantern = { x: dir > 0 ? -16 : width + 16, y: height * 0.5, dir };
      }
      return;
    }
    lantern.x += lantern.dir * 62 * dt;
    if (lantern.x < -20 || lantern.x > width + 20) {
      lantern = null;
      return;
    }
    const hit = rockets.findIndex((r) => Math.hypot(r.x - lantern.x, r.y - lantern.y) < 18);
    if (hit >= 0) {
      rockets.splice(hit, 1);
      const { x: lx, y: ly } = lantern;
      lantern = null;
      game.score += 500;
      fx.label('¡Palmera!', lx, ly, '#ffd262', INK);
      fx.shake = 6;
      sfx('chime', 6);
      ['y', 'p', 'm'].forEach((colour, i) => bloom({ x: lx, y: ly }, colour, 130 - i * 32));
      drops = [];
      [...clouds]
        .filter((cloud) => Math.hypot(cloud.x - lx, cloud.y - ly) < 125)
        .forEach((cloud) => {
          cloud.hits = 1;
          strike(cloud, 2);
        });
    }
  }

  game.update = (dt, input) => {
    if (view.w !== width) {
      refit();
    }
    time += dt;
    fx.update(dt);
    blooms = blooms.filter((b) => (b.life -= dt) > 0);
    if (game.over) {
      return;
    }
    const before = x;
    x += ((input.held.right ? 1 : 0) - (input.held.left ? 1 : 0)) * 240 * dt + input.drag;
    x = clamp(x, 16, width - 16);
    run = lerp(run, clamp((x - before) * 0.6, -1, 1), 0.25);
    cheer = Math.max(0, cheer - dt * 7);
    if (pause > 0) {
      pause -= dt;
      if (pause <= 0 && clouds.length === 0) {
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
    if (firing && reload <= 0 && rockets.length < (triple ? 12 : 4)) {
      reload = 0.22;
      for (const spread of triple ? [-70, 0, 70] : [0]) {
        rockets.push({ x: x + (run < -0.05 ? -12 : 12), y: ground() - 34, vx: spread });
      }
      cheer = 1;
      sfx('shot');
    }
    rockets = rockets.filter((rocket) => {
      rocket.y -= 500 * dt;
      rocket.x += rocket.vx * dt;
      const cloud = clouds.find((c) => c.y > -12 && Math.abs(c.x - rocket.x) < 17 && Math.abs(c.y - rocket.y) < 14);
      if (cloud) {
        strike(cloud, 1);
        return false;
      }
      return rocket.y > -10;
    });
    moveLantern(dt);
    for (const chain of [...chains]) {
      chain.wait -= dt;
      if (chain.wait <= 0) {
        chains.splice(chains.indexOf(chain), 1);
        const near = clouds.find((c) => c.colour === chain.colour && Math.hypot(c.x - chain.x, c.y - chain.y) < 45);
        if (near && chain.step <= 5) {
          strike(near, chain.step);
        }
      }
    }

    const speed = 1 + Math.min(0.7, game.level * 0.06);
    for (const cloud of [...clouds]) {
      const px = cloud.x;
      moveCloud(cloud, dt, speed);
      cloud.lean = lerp(cloud.lean, clamp((cloud.x - px) * 0.12, -0.4, 0.4), Math.min(1, dt * 8));
      if (!safe && Math.abs(cloud.x - x) < 20 && Math.abs(cloud.y - ground()) < 20) {
        pop(cloud, 1);
        lose();
        return;
      }
    }
    clouds = clouds.filter((cloud) => cloud.state !== 'gone');
    nextDive -= dt;
    if (nextDive <= 0) {
      sendDivers();
    }

    drops = drops.filter((drop) => {
      drop.x += drop.vx * dt;
      drop.y += drop.vy * dt;
      return drop.y < height + 10;
    });
    if (!safe && drops.some((d) => Math.abs(d.x - x) < 12 && Math.abs(d.y - ground()) < 18)) {
      lose();
      return;
    }

    if (prize) {
      prize.y += 95 * dt;
      if (Math.abs(prize.x - x) < 24 && Math.abs(prize.y - ground()) < 26) {
        triple = 9;
        prize = null;
        game.score += 200;
        fx.label('¡Triple cohete!', x, ground() - 40, '#fff', '#e4422e');
        sfx('chime', 4);
      } else if (prize.y > height + 20) {
        prize = null;
      }
    }

    if (clouds.length === 0 && chains.length === 0) {
      let bonus = 300 * game.level;
      if (parade) {
        bonus = caught * 100 + (caught >= 32 ? 5000 : 0);
        fx.label(`${caught} de 32`, width / 2, height * 0.42, '#fff', INK);
      }
      game.score += bonus;
      fx.label(`+${bonus}`, width / 2, height * 0.5, '#ffd262', INK);
      ['p', 'm', 'y', 'p', 'm'].forEach((colour, i) =>
        bloom({ x: width * (0.12 + i * 0.19), y: height * (0.2 + (i % 2) * 0.14) }, colour, 60),
      );
      sfx('level');
      drops = [];
      pause = 2;
    }
  };

  function drawVillage(ctx) {
    const sky = ctx.createLinearGradient(0, 0, 0, height);
    sky.addColorStop(0, '#3b2270');
    sky.addColorStop(0.55, '#8d3f86');
    sky.addColorStop(0.86, '#ee7a5e');
    ctx.fillStyle = sky;
    ctx.fillRect(-12, -12, width + 24, height + 24);
    for (let i = 0; i < 26; i++) {
      const glint = 0.5 + 0.5 * Math.sin(time * 2 + i * 1.9);
      disc(ctx, (i * 137) % width, (i * 53) % (height * 0.5), 0.7 + glint * 0.7, 'rgba(255,241,196,.7)');
    }
    // Rooftops, church and lit windows
    const base = height - 16;
    for (let i = 0; i * 34 < width + 34; i++) {
      const tall = 30 + ((i * 29) % 30);
      const left = i * 34 - 6;
      shape(
        ctx,
        [left, base, left, base - tall, left + 16, base - tall - 12, left + 32, base - tall, left + 32, base],
        '#5b2a63',
      );
      box(ctx, left + 7, base - tall + 7, 6, 8, 1, i % 3 ? '#ffd262' : '#7a3f7c');
      box(ctx, left + 19, base - tall + 7, 6, 8, 1, i % 2 ? '#ffd262' : '#7a3f7c');
    }
    const church = width * 0.74;
    shape(
      ctx,
      [church, base, church, base - 78, church + 13, base - 104, church + 26, base - 78, church + 26, base],
      '#4a2057',
    );
    disc(ctx, church + 13, base - 66, 6, '#ffd262');
    // Strings of flags
    for (const [from, to, sag] of [
      [0, width * 0.5, 16],
      [width * 0.5, width, 16],
    ]) {
      const top = height - 78;
      ctx.strokeStyle = '#ffe9c9';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(from, top);
      ctx.quadraticCurveTo((from + to) / 2, top + sag * 2, to, top);
      ctx.stroke();
      const flags = Math.round((to - from) / 18);
      for (let i = 1; i < flags; i++) {
        const t = i / flags;
        const fx0 = lerp(from, to, t);
        const fy = top + sag * 4 * t * (1 - t);
        shape(ctx, [fx0 - 5, fy, fx0 + 5, fy, fx0, fy + 9], ['#ff8fb8', '#74dcc6', '#ffd262'][i % 3]);
      }
    }
    ctx.fillStyle = '#2f1a4c';
    ctx.fillRect(-12, height - 17, width + 24, 40);
  }

  game.draw = (ctx) => {
    ctx.save();
    fx.applyShake(ctx);
    drawVillage(ctx);
    blooms.forEach((b) => drawBloom(ctx, b));
    if (lantern) {
      drawLantern(ctx, lantern.x, lantern.y + Math.sin(time * 2.4) * 5, time);
    }
    clouds.forEach((cloud) => drawCloud(ctx, cloud, cloud.x, cloud.y, time));
    for (const drop of drops) {
      shape(ctx, [drop.x, drop.y - 9, drop.x + 4, drop.y + 1, drop.x - 4, drop.y + 1], '#eaf7ff');
      disc(ctx, drop.x, drop.y + 2, 4.3, '#8fd0ff');
      disc(ctx, drop.x - 1.4, drop.y + 1.5, 1.3, '#fff');
    }
    for (const rocket of rockets) {
      line(ctx, [rocket.x, rocket.y + 5, rocket.x - rocket.vx * 0.04, rocket.y + 20], 'rgba(255,226,140,.8)', 2.5);
      shape(ctx, [rocket.x, rocket.y - 8, rocket.x + 3.4, rocket.y - 2, rocket.x - 3.4, rocket.y - 2], '#ffd262');
      box(ctx, rocket.x - 2.6, rocket.y - 2, 5.2, 8, 1, '#e4422e');
    }
    if (prize) {
      for (let i = -1; i <= 1; i++) {
        box(ctx, prize.x + i * 7 - 3, prize.y - 8, 6, 16, 2, '#e4422e');
        box(ctx, prize.x + i * 7 - 3, prize.y - 8, 6, 3, 1, '#ffd262');
      }
      line(ctx, [prize.x - 9, prize.y - 9, prize.x, prize.y - 14, prize.x + 9, prize.y - 9], '#fff1c4', 1.6);
    }
    if (!game.over && !(safe > 0 && Math.sin(time * 28) > 0.3)) {
      drawRocketeer(ctx, x, ground(), { run, loaded: triple > 0, cheer, time });
    }
    fx.draw(ctx);
    if (pause > 0 && clouds.length) {
      text(
        ctx,
        parade ? 'Traca final' : `Noche de verbena ${game.level}`,
        width / 2,
        height / 2,
        parade ? 28 : 22,
        '#ffd262',
        INK,
      );
      if (parade) {
        text(ctx, 'No llueve: alcanza las 32', width / 2, height / 2 + 28, 14, '#fff', INK);
      }
    }
    ctx.restore();
  };

  game.think = (input) => {
    input.held = { action: true };
    const threats = [
      ...drops.map((d) => ({ x: d.x + (d.vx * (ground() - d.y)) / d.vy, y: d.y, reach: 24 })),
      ...clouds.filter((c) => c.state === 'dive').map((c) => ({ x: c.x, y: c.y, reach: 34 })),
    ].filter((t) => t.y > height * 0.6 && t.y < ground() + 26);
    const danger = (spot) => threats.reduce((sum, t) => sum + Math.max(0, t.reach - Math.abs(t.x - spot)), 0);
    const prey = clouds
      .filter((c) => c.y > 0)
      .sort((a, b) => Math.abs(a.x - x) - Math.abs(b.x - x) - (a.y - b.y) * 0.2)[0];
    // Aim with the hand that holds the rocket
    const lead = prize ?? (prey && { x: prey.x - (run < -0.05 ? -12 : 12) });
    let best = x;
    let value = Infinity;
    for (let spot = 20; spot <= width - 20; spot += 10) {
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
  slug: 'fireworks',
  title: 'Verbena',
  controls: 'drag',
  wide: { w: 480, h: 360 },
  song: songs,
  createGame,
  portrait(ctx, time) {
    const beat = (time * 0.5) % 1;
    drawBloom(ctx, { x: 14, y: -21, colour: 'y', size: 11, total: 1, life: 1 - beat, spin: 0.2 });
    drawCloud(ctx, { colour: 'p', phase: 0, lean: 0 }, -15, -17 + Math.sin(time * 2) * 1.5, time, 0.85);
    ctx.save();
    ctx.translate(-1, 12);
    ctx.scale(0.85, 0.85);
    drawRocketeer(ctx, 0, 0, { run: 0.4, cheer: beat < 0.2 ? 1 : 0, time: time * 0.5 });
    ctx.restore();
  },
};
