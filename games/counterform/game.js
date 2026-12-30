import { Effects, TAU, clamp, disc, lerp, line, pickFrom, shape, text } from '../../shared/draw.js';
import { TALL } from '../../shared/stage.js';

const INK = '#16161a';
const PAPER = '#eceeed';
/** Every colour has its own figure, so the game never depends on telling colours apart. */
const PAINT = { r: '#d8321f', b: '#1f4fb8', y: '#f2b90f' };
const ROUND = 4;
const PRINTS = 70;

/** Each letter is a figure: r circle, b square, y triangle. Capitals are framed and need two hits. */
const PLATES = [
  ['..rrbb..', '.yyrrbb.', 'yybbrryy'],
  ['..R..B..', 'rrrbbyyy', 'yyrbbrrb', '.bb..yy.'],
  ['Y..bb..R', '.yybbrr.', 'rryybbrr', 'b.rr.yyb'],
  ['.BRYYRB.', 'bb.rr.yy', 'yybrrbyy', 'rrbyybrr'],
  ['R.Y..B.R', 'bbyrrybb', 'ryybbyyr', 'yrrbbrry', '.b.yy.b.'],
];
const FREE = ['rrrrrrrr', 'bbbbbbbb', 'yyyyyyyy', 'rrrrbbbb'];

const songs = {
  bpm: 124,
  lead: [62, 0, 0, 65, 0, 0, 69, 0, 62, 0, 0, 65, 0, 72, 69, 0, 60, 0, 0, 64, 0, 0, 67, 0, 60, 0, 0, 64, 0, 71, 67, 0],
  bass: [
    38, 38, 0, 38, 0, 38, 50, 0, 38, 38, 0, 38, 0, 50, 38, 0, 36, 36, 0, 36, 0, 36, 48, 0, 36, 36, 0, 36, 0, 48, 36, 0,
  ],
  wave: 'square',
};

/** Fills the figure of a colour, centred on the origin. */
function figure(ctx, colour, size, fill) {
  if (colour === 'r') {
    disc(ctx, 0, 0, size, fill);
  } else if (colour === 'b') {
    ctx.fillStyle = fill;
    ctx.fillRect(-size * 0.88, -size * 0.88, size * 1.76, size * 1.76);
  } else {
    shape(ctx, [0, -size * 1.1, size * 1.12, size * 0.85, -size * 1.12, size * 0.85], fill);
  }
}

function drawForm(ctx, form, x, y) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(form.turn);
  if (form.framed) {
    figure(ctx, form.colour, 17, INK);
    figure(ctx, form.colour, 13.6, PAPER);
    figure(ctx, form.colour, 10, PAINT[form.colour]);
  } else {
    figure(ctx, form.colour, 12, PAINT[form.colour]);
    if (form.swift) {
      // Half in shadow: these go straight for you
      ctx.beginPath();
      ctx.rect(0, -20, 20, 40);
      ctx.clip();
      figure(ctx, form.colour, 12, INK);
    } else {
      disc(ctx, 0, form.colour === 'y' ? 2 : 0, 3.6, PAPER);
    }
  }
  ctx.restore();
}

/** The player: a black bowl that balances the discs it is about to throw. */
function drawBowl(ctx, x, y, { lean = 0, triple = false, lift = 0 } = {}) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(lean);
  ctx.fillStyle = INK;
  ctx.beginPath();
  ctx.arc(0, -2, 20, 0, Math.PI);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = PAPER;
  ctx.beginPath();
  ctx.arc(0, -2, 9, 0, Math.PI);
  ctx.closePath();
  ctx.fill();
  line(ctx, [-25, -2, 25, -2], INK, 2.6);
  for (const [offset, colour] of triple
    ? [
        [-14, PAINT.b],
        [14, PAINT.y],
        [0, PAINT.r],
      ]
    : [[0, PAINT.r]]) {
    disc(ctx, offset, -11 - lift * (offset ? 4 : 7), offset ? 5.5 : 7, colour);
  }
  ctx.restore();
}

function createGame({ sfx, view = TALL, level = 1 }) {
  const fx = new Effects(view);
  const game = { score: 0, lives: 3, level, over: false };
  let { w: width, h: height } = view;
  let forms;
  let strokes;
  let rings;
  let chains;
  let prints = [];
  let shards = [];
  let links = [];
  let waves = [];
  let prize;
  let axis;
  let x = width / 2;
  let lean = 0;
  let lift = 0;
  let time = 0;
  let clock = 0;
  let pause = 0;
  let safe = 0;
  let reload = 0;
  let triple = 0;
  let nextDive = 0;
  let nextAxis = 0;
  let free = false;
  let caught = 0;

  const ground = () => height - 30;

  /** The formation moves like a machine: a step, a rest, another step. */
  function march() {
    const beat = clock * 1.6;
    const places = [0, 1, 0, -1];
    const from = places[Math.floor(beat) % 4];
    const to = places[(Math.floor(beat) + 1) % 4];
    const t = clamp((beat % 1) * 2.6 - 1.6, 0, 1);
    return lerp(from, to, t * t * (3 - 2 * t)) * 20;
  }

  const home = (form) => [
    width / 2 + (form.column - 3.5) * (view.wide ? 42 : 37) + march(),
    40 + form.row * (view.wide ? 31 : 36),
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
    free = game.level % ROUND === 0;
    forms = [];
    strokes = [];
    rings = [];
    chains = [];
    prints = [];
    prize = null;
    axis = null;
    caught = 0;
    clock = 0;
    pause = 1.1;
    nextDive = 3;
    nextAxis = 9;
    const rows = free ? FREE : PLATES[(game.level - 1 - Math.floor(game.level / ROUND)) % PLATES.length];
    rows.forEach((letters, row) =>
      [...letters].forEach((letter, column) => {
        if (letter === '.') {
          return;
        }
        const colour = letter.toLowerCase();
        const framed = letter !== colour;
        forms.push({
          colour,
          framed,
          swift: !framed && row % 2 === 1,
          hits: framed ? 2 : 1,
          row,
          column,
          state: 'enter',
          style: free ? row + 2 : (row + game.level) % 6,
          delay: free ? row * 2.6 + column * 0.17 : row + column * 0.11,
          t: 0,
          x: -50,
          y: -50,
          turn: 0,
          phase: row * 8 + column,
        });
      }),
    );
  }

  /** Breaks a figure into smaller versions of itself. */
  function shatter(form) {
    const count = form.framed ? 7 : 5;
    for (let i = 0; i < count; i++) {
      const a = (i / count) * TAU + Math.random() * 0.5;
      const pace = 70 + Math.random() * 90;
      shards.push({
        x: form.x,
        y: form.y,
        vx: Math.cos(a) * pace,
        vy: Math.sin(a) * pace,
        turn: a,
        spin: (Math.random() - 0.5) * 12,
        size: 3 + Math.random() * 3.5,
        colour: form.colour,
        dark: i % 3 === 0,
        life: 0.7,
      });
    }
  }

  function print(form, step) {
    prints.push({
      x: form.x,
      y: form.y,
      colour: form.colour,
      size: 12 + Math.min(step, 5) * 7 + Math.random() * 6,
      turn: form.colour === 'r' ? 0 : (Math.floor(Math.random() * 8) * Math.PI) / 4,
      hollow: Math.random() < 0.35,
    });
    if (prints.length > PRINTS) {
      prints.shift();
    }
  }

  function smash(form, step) {
    forms.splice(forms.indexOf(form), 1);
    const points = (form.framed ? 150 : 50) * step * (form.state === 'dive' ? 2 : 1);
    game.score += points;
    caught++;
    fx.label(`${points}`, form.x, form.y - 4, INK, PAPER);
    shatter(form);
    print(form, step);
    sfx('splash', step);
    chains.push({ x: form.x, y: form.y, colour: form.colour, step: step + 1, wait: 0.09 });
    if (step === 4) {
      waves.push({ x: form.x, y: form.y, life: 0.6, total: 0.6, size: 60, colour: form.colour });
      if (!prize && !triple) {
        prize = { x: form.x, y: form.y };
      }
    }
  }

  function strike(form, step) {
    form.hits--;
    if (form.hits <= 0) {
      smash(form, step);
    } else {
      form.framed = false;
      fx.burst(form.x, form.y, INK, 10, 110);
      sfx('step');
    }
  }

  function lose() {
    game.lives--;
    sfx('hurt');
    fx.shake = 9;
    fx.burst(x, ground(), INK, 30, 170);
    waves.push({ x, y: ground(), life: 0.8, total: 0.8, size: 120, colour: 'r' });
    rings = [];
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
    links = [];
    for (const thing of [...forms, ...strokes, ...rings, ...chains, ...prints, ...shards, ...waves, prize, axis]) {
      if (thing) {
        thing.x *= sx;
        thing.y *= sy;
      }
    }
    width = view.w;
    height = view.h;
  }

  function moveForm(form, dt, speed) {
    if (form.state === 'enter') {
      form.delay -= dt;
      if (form.delay > 0) {
        return;
      }
      form.turn += dt * 5;
      form.t += dt * (free ? 0.3 : 0.55) * speed;
      [form.x, form.y] = flight(form.style, Math.min(1, form.t));
      if (form.t >= 1) {
        form.state = free ? 'gone' : 'return';
      }
    } else if (form.state === 'dive') {
      form.t += dt;
      form.turn += dt * (form.swift ? 9 : 5);
      const aim = clamp(x - form.x, -1, 1) * (form.swift ? 115 : 70);
      const weave = Math.sin(form.t * 5 + form.phase) * (form.swift ? 30 : 130);
      form.vx = lerp(form.vx, aim + weave, dt * 2.4);
      form.vy = lerp(form.vy, (form.swift ? 225 : 170) * speed * (height / 480), dt * 2.2);
      form.x = clamp(form.x + form.vx * dt, 14, width - 14);
      form.y += form.vy * dt;
      if (form.shots > 0 && form.t > 0.45 && form.y < height * 0.68) {
        form.shots--;
        form.t = 0.1;
        rings.push({ x: form.x, y: form.y + 10, vx: clamp((x - form.x) * 0.35, -60, 60), vy: 180 * speed });
      }
      if (form.y > height + 24) {
        form.y = -24;
        form.state = 'return';
      }
    } else {
      const [hx, hy] = home(form);
      const pull = Math.min(1, (form.state === 'return' ? 3.4 : 30) * dt);
      form.x += (hx - form.x) * pull;
      form.y += (hy - form.y) * pull;
      const rest = Math.round(form.turn / TAU) * TAU;
      form.turn = lerp(form.turn, rest, Math.min(1, dt * 6));
      if (form.state === 'return' && Math.hypot(hx - form.x, hy - form.y) < 4) {
        form.state = 'home';
      }
    }
  }

  function sendDivers() {
    const ready = forms.filter((form) => form.state === 'home');
    if (!ready.length || free) {
      return;
    }
    const count = Math.min(ready.length, 1 + Math.floor(Math.random() * Math.min(3, 1 + game.level / 3)));
    const leader = pickFrom(ready);
    const distance = (form) => Math.hypot(form.x - leader.x, form.y - leader.y);
    ready
      .sort((a, b) => distance(a) - distance(b))
      .slice(0, count)
      .forEach((form) => {
        const away = form.x < width / 2 ? -150 : 150;
        Object.assign(form, { state: 'dive', t: 0, vx: away, vy: -90, shots: 1 + Math.floor(game.level / 2) });
      });
    nextDive = Math.max(0.6, 2.1 - game.level * 0.13) * (forms.length < 6 ? 0.6 : 1);
  }

  /** Concentric rings cross the sheet now and then. Hitting them breaks everything around. */
  function moveAxis(dt) {
    if (!axis) {
      nextAxis -= dt;
      if (nextAxis <= 0 && !free) {
        nextAxis = 15;
        const dir = Math.random() < 0.5 ? 1 : -1;
        axis = { x: dir > 0 ? -18 : width + 18, y: height * 0.52, dir };
      }
      return;
    }
    axis.x += axis.dir * 62 * dt;
    if (axis.x < -22 || axis.x > width + 22) {
      axis = null;
      return;
    }
    const hit = strokes.findIndex((s) => Math.hypot(s.x - axis.x, s.y - axis.y) < 19);
    if (hit >= 0) {
      strokes.splice(hit, 1);
      const { x: ax, y: ay } = axis;
      axis = null;
      game.score += 500;
      fx.label('500', ax, ay, INK, PAPER);
      fx.shake = 6;
      sfx('chime', 6);
      ['r', 'b', 'y'].forEach((colour, i) => {
        const total = 0.7 + i * 0.16;
        waves.push({ x: ax, y: ay, life: total, total, size: 140 - i * 30, colour });
      });
      rings = [];
      [...forms]
        .filter((form) => Math.hypot(form.x - ax, form.y - ay) < 130)
        .forEach((form) => {
          form.hits = 1;
          strike(form, 2);
        });
    }
  }

  function fade(dt) {
    for (const shard of shards) {
      shard.life -= dt;
      shard.x += shard.vx * dt;
      shard.y += shard.vy * dt;
      shard.turn += shard.spin * dt;
    }
    [...links, ...waves].forEach((thing) => (thing.life -= dt));
    shards = shards.filter((shard) => shard.life > 0);
    links = links.filter((link) => link.life > 0);
    waves = waves.filter((wave) => wave.life > 0);
  }

  function spread(dt) {
    for (const chain of [...chains]) {
      chain.wait -= dt;
      if (chain.wait > 0) {
        continue;
      }
      chains.splice(chains.indexOf(chain), 1);
      const near = forms.find((f) => f.colour === chain.colour && Math.hypot(f.x - chain.x, f.y - chain.y) < 45);
      if (near && chain.step <= 5) {
        links.push({ from: [chain.x, chain.y], to: [near.x, near.y], life: 0.45 });
        strike(near, chain.step);
      }
    }
  }

  function finishPlate() {
    let bonus = 300 * game.level;
    if (free) {
      bonus = caught * 100 + (caught >= 32 ? 5000 : 0);
    }
    game.score += bonus;
    fx.label(free ? `${caught} de 32   +${bonus}` : `+${bonus}`, width / 2, height * 0.8, INK, PAPER);
    sfx('level');
    rings = [];
    strokes = [];
    pause = 2.6;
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
    x += ((input.held.right ? 1 : 0) - (input.held.left ? 1 : 0)) * 240 * dt + input.drag;
    x = clamp(x, 20, width - 20);
    lean = lerp(lean, clamp((x - before) * 0.06, -0.3, 0.3), 0.2);
    lift = Math.max(0, lift - dt * 7);
    if (pause > 0) {
      pause -= dt;
      if (pause <= 0 && forms.length === 0) {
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
    if (firing && reload <= 0 && strokes.length < (triple ? 12 : 4)) {
      reload = 0.22;
      lift = 1;
      for (const slant of triple ? [-70, 0, 70] : [0]) {
        strokes.push({ x, y: ground() - 22, vx: slant });
      }
      sfx('shot');
    }
    strokes = strokes.filter((stroke) => {
      stroke.y -= 500 * dt;
      stroke.x += stroke.vx * dt;
      const form = forms.find((f) => f.y > -12 && Math.abs(f.x - stroke.x) < 16 && Math.abs(f.y - stroke.y) < 15);
      if (form) {
        strike(form, 1);
        return false;
      }
      return stroke.y > -14;
    });
    moveAxis(dt);
    spread(dt);

    const speed = 1 + Math.min(0.7, game.level * 0.06);
    for (const form of [...forms]) {
      moveForm(form, dt, speed);
      if (!safe && Math.abs(form.x - x) < 22 && Math.abs(form.y - ground()) < 18) {
        smash(form, 1);
        lose();
        return;
      }
    }
    forms = forms.filter((form) => form.state !== 'gone');
    nextDive -= dt;
    if (nextDive <= 0) {
      sendDivers();
    }

    rings = rings.filter((ring) => {
      ring.x += ring.vx * dt;
      ring.y += ring.vy * dt;
      return ring.y < height + 10;
    });
    if (!safe && rings.some((r) => Math.abs(r.x - x) < 17 && Math.abs(r.y - ground()) < 14)) {
      lose();
      return;
    }

    if (prize) {
      prize.y += 95 * dt;
      if (Math.abs(prize.x - x) < 28 && Math.abs(prize.y - ground()) < 26) {
        triple = 9;
        prize = null;
        game.score += 200;
        fx.label('Tríptico', x, ground() - 40, INK, PAPER);
        sfx('chime', 4);
      } else if (prize.y > height + 20) {
        prize = null;
      }
    }

    if (forms.length === 0 && chains.length === 0) {
      finishPlate();
    }
  };

  /** A sheet of paper with a few big, quiet shapes that change with every plate. */
  function drawSheet(ctx) {
    ctx.fillStyle = PAPER;
    ctx.fillRect(-12, -12, width + 24, height + 24);
    const n = game.level;
    const drift = Math.sin(time * 0.25) * 10;
    ctx.save();
    ctx.translate(width * (0.3 + ((n * 0.37) % 0.5)), height * 0.56);
    ctx.rotate(((n * 47) % 90) * (Math.PI / 180) - 0.6);
    ctx.fillStyle = '#e0e3e2';
    ctx.fillRect(-width, -46 + drift, width * 2, 58);
    ctx.fillStyle = '#d6dad9';
    ctx.fillRect(-width, 26 + drift, width * 2, 9);
    ctx.restore();
    ctx.strokeStyle = '#d6dad9';
    ctx.lineWidth = 22;
    ctx.beginPath();
    ctx.arc(width * ((n * 0.61) % 1), height * 0.42, height * 0.24, n + time * 0.06, n + time * 0.06 + Math.PI * 1.25);
    ctx.stroke();
    for (let i = 0; i < 25; i++) {
      disc(ctx, width - 74 + (i % 5) * 13, height * 0.62 + Math.floor(i / 5) * 13, 1.8, '#c6cbca');
    }
  }

  function drawPrints(ctx) {
    // Between plates the prints come forward and show the poster you have made
    const shown = forms.length === 0 ? clamp((2.6 - pause) * 2.5, 0, 1) : 0;
    ctx.globalCompositeOperation = 'multiply';
    for (const mark of prints) {
      ctx.save();
      ctx.globalAlpha = 0.13 + shown * 0.75;
      ctx.translate(mark.x, mark.y);
      ctx.rotate(mark.turn);
      figure(ctx, mark.colour, mark.size, PAINT[mark.colour]);
      if (mark.hollow) {
        ctx.globalCompositeOperation = 'source-over';
        figure(ctx, mark.colour, mark.size * 0.5, PAPER);
      }
      ctx.restore();
    }
    ctx.globalCompositeOperation = 'source-over';
    ctx.globalAlpha = 1;
  }

  game.draw = (ctx) => {
    ctx.save();
    fx.applyShake(ctx);
    drawSheet(ctx);
    drawPrints(ctx);
    line(ctx, [0, height - 8, width, height - 8], INK, 3);
    for (const wave of waves) {
      const age = 1 - wave.life / wave.total;
      ctx.globalAlpha = 1 - age;
      ctx.strokeStyle = PAINT[wave.colour];
      ctx.lineWidth = 14 * (1 - age) + 1;
      ctx.beginPath();
      ctx.arc(wave.x, wave.y, wave.size * (1 - (1 - age) ** 3), 0, TAU);
      ctx.stroke();
      ctx.globalAlpha = 1;
    }
    for (const link of links) {
      line(ctx, [...link.from, ...link.to], INK, link.life * 9);
    }
    if (axis) {
      [
        [17, INK],
        [13, PAPER],
        [9.5, PAINT.r],
        [5, PAPER],
        [2.4, INK],
      ].forEach(([size, fill]) => disc(ctx, axis.x, axis.y, size, fill));
    }
    forms.forEach((form) => drawForm(ctx, form, form.x, form.y));
    for (const shard of shards) {
      ctx.save();
      ctx.globalAlpha = Math.min(1, shard.life * 3);
      ctx.translate(shard.x, shard.y);
      ctx.rotate(shard.turn);
      figure(ctx, shard.colour, shard.size, shard.dark ? INK : PAINT[shard.colour]);
      ctx.restore();
    }
    for (const ring of rings) {
      disc(ctx, ring.x, ring.y, 6.4, INK);
      disc(ctx, ring.x, ring.y, 2.8, PAPER);
    }
    for (const stroke of strokes) {
      line(ctx, [stroke.x, stroke.y - 9, stroke.x - stroke.vx * 0.036, stroke.y + 9], INK, 4);
    }
    if (prize) {
      [PAINT.b, PAINT.r, PAINT.y].forEach((fill, i) => disc(ctx, prize.x + (i - 1) * 11, prize.y, 5.5, fill));
      line(ctx, [prize.x - 18, prize.y + 9, prize.x + 18, prize.y + 9], INK, 2.6);
    }
    if (!game.over && !(safe > 0 && Math.sin(time * 28) > 0.3)) {
      drawBowl(ctx, x, ground(), { lean, triple: triple > 0, lift });
    }
    fx.draw(ctx);
    if (pause > 0 && forms.length) {
      text(ctx, free ? 'Composición libre' : `Lámina ${game.level}`, width / 2, height / 2, free ? 25 : 30, INK, PAPER);
      if (free) {
        text(ctx, 'No atacan: alcanza las 32', width / 2, height / 2 + 28, 14, PAINT.r, PAPER);
      }
    }
    ctx.restore();
  };

  game.think = (input) => {
    input.held = { action: true };
    const threats = [
      ...rings.map((r) => ({ x: r.x + (r.vx * (ground() - r.y)) / r.vy, y: r.y, reach: 28 })),
      ...forms.filter((f) => f.state === 'dive').map((f) => ({ x: f.x, y: f.y, reach: 36 })),
    ].filter((t) => t.y > height * 0.6 && t.y < ground() + 26);
    const danger = (spot) => threats.reduce((sum, t) => sum + Math.max(0, t.reach - Math.abs(t.x - spot)), 0);
    const prey = forms
      .filter((f) => f.y > 0)
      .sort((a, b) => Math.abs(a.x - x) - Math.abs(b.x - x) - (a.y - b.y) * 0.2)[0];
    const lead = prize ?? prey;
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
  slug: 'counterform',
  title: 'Contraforma',
  controls: 'drag',
  wide: { w: 480, h: 360 },
  song: songs,
  createGame,
  portrait(ctx, time) {
    ctx.save();
    ctx.rotate(-0.5);
    ctx.fillStyle = INK;
    ctx.fillRect(-60, 9, 120, 5);
    ctx.restore();
    ctx.save();
    ctx.translate(-9, -6);
    ctx.scale(1.5, 1.5);
    drawForm(ctx, { colour: 'r', turn: time * 0.5, swift: true }, 0, 0);
    ctx.restore();
    drawForm(ctx, { colour: 'y', turn: Math.sin(time * 0.7) * 0.3 }, 17, -14);
    drawForm(ctx, { colour: 'b', turn: time * 0.4, framed: true }, 14, 17);
  },
};
