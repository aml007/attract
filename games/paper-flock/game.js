import { Effects, box, clamp, disc, lerp, line, pickFrom, shape, text } from '../../shared/draw.js';

const PAPERS = {
  r: { base: '#e4422e', dark: '#ac2a22', light: '#ff8370', drop: '#e4422e' },
  g: { base: '#12a182', dark: '#0b6f5d', light: '#5fd6b8', drop: '#12a182' },
  y: { base: '#f3b01c', dark: '#c07c08', light: '#ffdc7a', drop: '#e79c06' },
};
const INK = '#23308f';
const NIB_Y = 436;

/** Each letter is a sheet of that colour; capitals are cranes, which need two hits. */
const WAVES = [
  ['..rrgg..', '.yyrrgg.', 'yyggrryy'],
  ['..R..G..', 'rrrggyyy', 'yyrggrrg', '.gg..yy.'],
  ['Y..gg..R', '.yyggrr.', 'rryyggrr', 'g.rr.yyg'],
  ['.GRYYRG.', 'gg.rr.yy', 'yygrrgyy', 'rrgyygrr'],
  ['R.Y..G.R', 'ggyrrygg', 'ryyggyyr', 'yrrggrry', '.g.yy.g.'],
];

const songs = {
  bpm: 140,
  lead: [
    76, 0, 0, 79, 0, 76, 74, 0, 72, 0, 0, 74, 0, 72, 69, 0, 71, 0, 0, 74, 0, 77, 76, 0, 74, 0, 72, 71, 72, 0, 0, 0,
  ],
  bass: [
    48, 0, 60, 0, 48, 0, 60, 0, 45, 0, 57, 0, 45, 0, 57, 0, 50, 0, 62, 0, 50, 0, 62, 0, 43, 0, 55, 0, 48, 0, 43, 0,
  ],
};

function drawPaper(ctx, kind, colour, x, y, angle, flap, scale = 1) {
  const paper = PAPERS[colour];
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.scale(scale, scale);
  if (kind === 'crane') {
    shape(ctx, [-3, -2, -20, -9 * flap - 3, -6, 6], paper.base);
    shape(ctx, [3, -2, 20, -9 * flap - 3, 6, 6], paper.light);
    shape(ctx, [0, -6, 6, 4, 0, 12, -6, 4], paper.dark);
    shape(ctx, [0, -6, 6, 4, 0, 5], paper.base);
    shape(ctx, [0, 8, 3, 17, 8, 15, 4, 15], paper.dark);
  } else if (kind === 'dart') {
    shape(ctx, [0, 13, -11, -9, -2, -5], paper.base);
    shape(ctx, [0, 13, 11, -9, 2, -5], paper.light);
    shape(ctx, [0, 13, -2, -5, 0, -10, 2, -5], paper.dark);
  } else {
    // Pajarita: beak, breast, wings and tail out of one square
    shape(ctx, [-13, -7 - flap * 2, -3, -7, -6, 2], paper.light);
    shape(ctx, [-3, -7, 5, 2, -6, 2], paper.base);
    shape(ctx, [5, 2, 14, -8 - flap * 3, 12, 4], paper.light);
    shape(ctx, [-6, 2, 5, 2, 12, 4, 3, 11], paper.dark);
    shape(ctx, [-6, 2, 3, 11, -7, 11], paper.base);
  }
  ctx.restore();
}

function drawNib(ctx, x, y, tilt, loaded) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(tilt);
  box(ctx, -9, 14, 18, 24, 3, loaded ? '#e4422e' : INK);
  box(ctx, -9, 14, 6, 24, 3, 'rgba(255,255,255,.25)');
  box(ctx, -10, 12, 20, 5, 2, '#f3c14b');
  ctx.fillStyle = '#c9cede';
  ctx.beginPath();
  ctx.moveTo(0, -18);
  ctx.quadraticCurveTo(12, 0, 8, 12);
  ctx.lineTo(-8, 12);
  ctx.quadraticCurveTo(-12, 0, 0, -18);
  ctx.fill();
  ctx.fillStyle = '#f4f5fa';
  ctx.beginPath();
  ctx.moveTo(0, -18);
  ctx.quadraticCurveTo(-12, 0, -8, 12);
  ctx.lineTo(-1, 12);
  ctx.closePath();
  ctx.fill();
  line(ctx, [0, -16, 0, 0], INK, 1.4);
  disc(ctx, 0, 2, 2.4, INK);
  ctx.restore();
}

function createGame({ sfx }) {
  const fx = new Effects();
  const game = { score: 0, lives: 3, level: 1, over: false };
  let papers;
  let shots;
  let staples;
  let blots = [];
  let chains;
  let cartridge;
  let x = 180;
  let tilt = 0;
  let time = 0;
  let clock = 0;
  let pause = 0;
  let safe = 0;
  let reload = 0;
  let triple = 0;
  let nextDive = 0;
  let nextLife = 10000;
  let parade = false;
  let caught = 0;

  const slot = (paper) => [
    paper.home[0] + Math.sin(clock * 0.9) * 22,
    paper.home[1] + Math.sin(clock * 1.7 + paper.home[0] * 0.03) * 4,
  ];

  /** Entry flights: a squadron follows the same curve, one behind another. */
  function flight(style, t) {
    const side = style % 2 ? -1 : 1;
    const curve = Math.floor(style / 2) % 3;
    if (curve === 0) {
      return [180 + side * (210 - t * 330 + Math.sin(t * 6) * 60), 40 + Math.sin(t * Math.PI) * 300];
    }
    if (curve === 1) {
      return [180 + side * Math.sin(t * 7.5) * 130, -30 + t * 330 - Math.max(0, t - 0.7) * 500];
    }
    const a = t * 8.4;
    return [180 + side * (200 * (1 - t) + Math.cos(a) * 70), 150 + Math.sin(a) * 90 - (1 - t) * 60];
  }

  function load() {
    parade = game.level % 4 === 0;
    papers = [];
    shots = [];
    staples = [];
    chains = [];
    cartridge = null;
    caught = 0;
    clock = 0;
    pause = 1.1;
    nextDive = 3;
    const rows = parade
      ? ['rrrrrrrr', 'gggggggg', 'yyyyyyyy', 'rrrrgggg']
      : WAVES[(game.level - 1 - Math.floor(game.level / 4)) % WAVES.length];
    let order = 0;
    rows.forEach((row, r) =>
      [...row].forEach((letter, c) => {
        if (letter === '.') {
          return;
        }
        const colour = letter.toLowerCase();
        papers.push({
          colour,
          kind: letter !== colour ? 'crane' : r % 2 ? 'dart' : 'bird',
          hits: letter !== colour ? 2 : 1,
          home: [180 + (c - 3.5) * 37, 46 + r * 34],
          state: 'enter',
          style: parade ? r + 2 : (r + game.level) % 6,
          delay: parade ? r * 2.6 + c * 0.17 : r * 1.0 + c * 0.11,
          t: 0,
          x: -50,
          y: -50,
          angle: 0,
          phase: order++,
        });
      }),
    );
  }

  function remove(paper, step) {
    papers.splice(papers.indexOf(paper), 1);
    const points = (paper.kind === 'crane' ? 150 : 50) * step * (paper.state === 'dive' ? 2 : 1);
    game.score += points;
    caught++;
    fx.label(`${points}`, paper.x, paper.y, '#fff', PAPERS[paper.colour].dark);
    fx.burst(paper.x, paper.y, PAPERS[paper.colour].base, 9, 110);
    blots.push({ x: paper.x, y: paper.y, size: 9 + Math.random() * 7, life: 1.6, colour: PAPERS[paper.colour].light });
    sfx('splash', step);
    chains.push({ x: paper.x, y: paper.y, colour: paper.colour, step: step + 1, wait: 0.09 });
    if (step === 4 && !cartridge && !triple) {
      cartridge = { x: paper.x, y: paper.y };
    }
    if (game.score >= nextLife) {
      nextLife += 20000;
      game.lives++;
      fx.label('+1 plumín', x, NIB_Y - 40, '#fff', INK);
      sfx('chime', 5);
    }
  }

  function lose() {
    game.lives--;
    sfx('hurt');
    fx.shake = 10;
    fx.burst(x, NIB_Y, INK, 28, 160);
    blots.push({ x, y: NIB_Y, size: 34, life: 2.2, colour: '#8f9be0' });
    staples = [];
    triple = 0;
    x = 180;
    safe = 2.4;
    if (game.lives <= 0) {
      game.over = true;
    }
  }

  game.update = (dt, input) => {
    time += dt;
    fx.update(dt);
    blots = blots.filter((blot) => (blot.life -= dt) > 0);
    if (game.over) {
      return;
    }
    const before = x;
    x += ((input.held.right ? 1 : 0) - (input.held.left ? 1 : 0)) * 235 * dt + input.drag;
    x = clamp(x, 16, 344);
    tilt = lerp(tilt, clamp((x - before) * 0.07, -0.3, 0.3), 0.2);
    if (pause > 0) {
      pause -= dt;
      if (pause <= 0 && papers.length === 0) {
        game.level++;
        load();
      }
      return;
    }
    clock += dt;
    safe = Math.max(0, safe - dt);
    triple = Math.max(0, triple - dt);
    reload -= dt;
    if ((input.held.action || input.taps.includes('action')) && reload <= 0 && shots.length < (triple ? 9 : 3)) {
      reload = 0.24;
      for (const spread of triple ? [-70, 0, 70] : [0]) {
        shots.push({ x, y: NIB_Y - 20, vx: spread });
      }
      sfx('shot');
    }
    shots = shots.filter((shot) => {
      shot.y -= 520 * dt;
      shot.x += shot.vx * dt;
      const paper = papers.find((p) => p.y > -12 && Math.abs(p.x - shot.x) < 15 && Math.abs(p.y - shot.y) < 14);
      if (paper) {
        paper.hits--;
        if (paper.hits <= 0) {
          remove(paper, 1);
        } else {
          paper.kind = 'crane';
          paper.stained = true;
          fx.burst(paper.x, paper.y, INK, 6, 70);
          sfx('step');
        }
        return false;
      }
      return shot.y > -10;
    });

    for (const chain of [...chains]) {
      chain.wait -= dt;
      if (chain.wait <= 0) {
        chains.splice(chains.indexOf(chain), 1);
        const near = papers.find((p) => p.colour === chain.colour && Math.hypot(p.x - chain.x, p.y - chain.y) < 40);
        if (near && chain.step <= 5) {
          near.hits--;
          if (near.hits <= 0) {
            remove(near, chain.step);
          } else {
            near.stained = true;
          }
        }
      }
    }

    const speed = 1 + Math.min(0.7, game.level * 0.06);
    for (const paper of [...papers]) {
      const px = paper.x;
      const py = paper.y;
      if (paper.state === 'enter') {
        paper.delay -= dt;
        if (paper.delay > 0) {
          continue;
        }
        paper.t += dt * (parade ? 0.3 : 0.55) * speed;
        [paper.x, paper.y] = flight(paper.style, Math.min(1, paper.t));
        if (paper.t >= 1) {
          if (parade) {
            papers.splice(papers.indexOf(paper), 1);
            continue;
          }
          paper.state = 'return';
        }
      } else if (paper.state === 'dive') {
        paper.t += dt;
        const aim = clamp(x - paper.x, -1, 1) * (paper.kind === 'dart' ? 120 : 70);
        paper.vx = lerp(
          paper.vx,
          aim + Math.sin(paper.t * 5 + paper.phase) * (paper.kind === 'dart' ? 30 : 130),
          dt * 2.4,
        );
        paper.vy = lerp(paper.vy, (paper.kind === 'dart' ? 235 : 175) * speed, dt * 2.2);
        paper.x = clamp(paper.x + paper.vx * dt, 14, 346);
        paper.y += paper.vy * dt;
        if (paper.fire > 0 && paper.t > 0.45 && paper.y < 340) {
          paper.fire--;
          paper.t = 0.1;
          staples.push({ x: paper.x, y: paper.y + 8, vx: clamp((x - paper.x) * 0.35, -60, 60), vy: 185 * speed });
        }
        if (paper.y > 500) {
          paper.y = -24;
          paper.state = 'return';
        }
      } else {
        const [hx, hy] = slot(paper);
        const pull = paper.state === 'return' ? 3.4 : 30;
        paper.x += (hx - paper.x) * Math.min(1, pull * dt);
        paper.y += (hy - paper.y) * Math.min(1, pull * dt);
        if (paper.state === 'return' && Math.hypot(hx - paper.x, hy - paper.y) < 4) {
          paper.state = 'home';
        }
      }
      const dx = paper.x - px;
      const dy = paper.y - py;
      const course = paper.state === 'home' || Math.hypot(dx, dy) < 0.4 ? 0 : Math.atan2(dy, dx) - Math.PI / 2;
      paper.angle += Math.atan2(Math.sin(course - paper.angle), Math.cos(course - paper.angle)) * Math.min(1, dt * 9);
      if (!safe && Math.abs(paper.x - x) < 17 && Math.abs(paper.y - NIB_Y) < 20) {
        remove(paper, 1);
        lose();
        return;
      }
    }

    nextDive -= dt;
    const ready = papers.filter((p) => p.state === 'home');
    if (nextDive <= 0 && ready.length && !parade) {
      const count = Math.min(ready.length, 1 + Math.floor(Math.random() * Math.min(3, 1 + game.level / 3)));
      const leader = pickFrom(ready);
      ready
        .sort((a, b) => Math.hypot(a.x - leader.x, a.y - leader.y) - Math.hypot(b.x - leader.x, b.y - leader.y))
        .slice(0, count)
        .forEach((paper) =>
          Object.assign(paper, {
            state: 'dive',
            t: 0,
            vx: paper.x < 180 ? -150 : 150,
            vy: -90,
            fire: 1 + Math.floor(game.level / 2),
          }),
        );
      nextDive = Math.max(0.6, 2 - game.level * 0.14) * (papers.length < 6 ? 0.6 : 1);
    }

    staples = staples.filter((staple) => {
      staple.x += staple.vx * dt;
      staple.y += staple.vy * dt;
      return staple.y < 490;
    });
    if (!safe && staples.some((s) => Math.abs(s.x - x) < 10 && Math.abs(s.y - NIB_Y) < 18)) {
      lose();
      return;
    }

    if (cartridge) {
      cartridge.y += 95 * dt;
      if (Math.abs(cartridge.x - x) < 22 && Math.abs(cartridge.y - NIB_Y) < 26) {
        triple = 9;
        cartridge = null;
        game.score += 200;
        fx.label('¡Triple trazo!', x, NIB_Y - 40, '#fff', '#e4422e');
        sfx('chime', 4);
      } else if (cartridge.y > 500) {
        cartridge = null;
      }
    }

    if (papers.length === 0 && chains.length === 0) {
      let bonus = 300 * game.level;
      if (parade) {
        bonus = caught * 100 + (caught >= 32 ? 5000 : 0);
        fx.label(`${caught} de 32`, 180, 190, '#fff', INK);
      }
      game.score += bonus;
      fx.label(`+${bonus}`, 180, 222, '#fff', INK);
      sfx('level');
      staples = [];
      pause = 1.8;
    }
  };

  game.draw = (ctx) => {
    ctx.save();
    ctx.fillStyle = '#eef4fb';
    ctx.fillRect(0, 0, 360, 480);
    ctx.strokeStyle = '#bcd6ec';
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (let gx = 15; gx < 360; gx += 15) {
      ctx.moveTo(gx, 0);
      ctx.lineTo(gx, 480);
    }
    const slide = (time * 14) % 15;
    for (let gy = slide - 15; gy < 480; gy += 15) {
      ctx.moveTo(0, gy);
      ctx.lineTo(360, gy);
    }
    ctx.stroke();
    line(ctx, [30, 0, 30, 480], '#f2a0a8', 1.5);
    fx.applyShake(ctx);
    for (const blot of blots) {
      ctx.globalAlpha = Math.min(0.75, blot.life * 0.6);
      disc(ctx, blot.x, blot.y, blot.size, blot.colour);
      disc(ctx, blot.x + blot.size, blot.y - blot.size * 0.6, blot.size * 0.3, blot.colour);
      disc(ctx, blot.x - blot.size * 0.8, blot.y + blot.size, blot.size * 0.38, blot.colour);
      ctx.globalAlpha = 1;
    }
    for (const paper of papers) {
      const flap = Math.sin(time * 9 + paper.phase);
      ctx.globalAlpha = 0.13;
      ctx.fillStyle = '#23308f';
      ctx.beginPath();
      ctx.ellipse(paper.x + 6, paper.y + 14, 11, 5, 0, 0, 7);
      ctx.fill();
      ctx.globalAlpha = 1;
      drawPaper(ctx, paper.kind, paper.colour, paper.x, paper.y, paper.angle, flap);
      if (paper.stained) {
        disc(ctx, paper.x - 5, paper.y, 3.4, INK);
        disc(ctx, paper.x + 5, paper.y + 4, 2.3, INK);
      }
    }
    for (const staple of staples) {
      line(
        ctx,
        [
          staple.x - 4,
          staple.y + 5,
          staple.x - 4,
          staple.y - 3,
          staple.x + 4,
          staple.y - 3,
          staple.x + 4,
          staple.y + 5,
        ],
        '#4d5568',
        2.4,
      );
    }
    for (const shot of shots) {
      shape(ctx, [shot.x, shot.y - 9, shot.x + 3.4, shot.y + 1, shot.x - 3.4, shot.y + 1], INK);
      disc(ctx, shot.x, shot.y + 2, 3.5, INK);
    }
    if (cartridge) {
      box(ctx, cartridge.x - 6, cartridge.y - 13, 12, 26, 4, '#e4422e');
      box(ctx, cartridge.x - 6, cartridge.y - 13, 4, 26, 3, '#ff8370');
      box(ctx, cartridge.x - 4, cartridge.y - 17, 8, 5, 1, '#f3c14b');
    }
    if (!game.over && !(safe > 0 && Math.sin(time * 28) > 0.3)) {
      drawNib(ctx, x, NIB_Y, tilt, triple > 0);
    }
    fx.draw(ctx);
    if (pause > 0 && papers.length) {
      text(ctx, parade ? 'Vuelo libre' : `Bandada ${game.level}`, 180, 250, 28, INK, '#fff');
      if (parade) {
        text(ctx, 'No disparan: caza las 32', 180, 280, 15, '#e4422e', '#fff');
      }
    }
    ctx.restore();
  };

  game.think = (input) => {
    input.held = { action: true };
    const threats = [
      ...staples.map((s) => ({ x: s.x + (s.vx * (NIB_Y - s.y)) / s.vy, y: s.y, reach: 20 })),
      ...papers.filter((p) => p.state === 'dive').map((p) => ({ x: p.x, y: p.y, reach: 30 })),
    ].filter((t) => t.y > 290 && t.y < 462);
    const danger = (at) => threats.reduce((sum, t) => sum + Math.max(0, t.reach - Math.abs(t.x - at)), 0);
    const prey = papers
      .filter((p) => p.y > 0)
      .sort((a, b) => Math.abs(a.x - x) - Math.abs(b.x - x) - (a.y - b.y) * 0.2)[0];
    const lead = cartridge ?? prey;
    let best = x;
    let value = Infinity;
    for (let at = 20; at <= 340; at += 10) {
      const cost = danger(at) * 30 + Math.abs(at - x) * 0.35 + (lead ? Math.abs(at - lead.x) : 0);
      if (cost < value) {
        value = cost;
        best = at;
      }
    }
    input.held.left = best < x - 5;
    input.held.right = best > x + 5;
  };

  load();
  return game;
}

export default {
  slug: 'paper-flock',
  title: 'Pajaritas',
  controls: 'drag',
  song: songs,
  createGame,
  portrait(ctx, time) {
    drawPaper(ctx, 'bird', 'r', -13, -12 + Math.sin(time * 2) * 2, 0, Math.sin(time * 5), 1.15);
    drawPaper(ctx, 'crane', 'y', 14, -8 + Math.sin(time * 2 + 2) * 2, 0.15, Math.sin(time * 5 + 1), 0.95);
    ctx.save();
    ctx.translate(0, 15);
    ctx.scale(0.62, 0.62);
    drawNib(ctx, 0, 0, 0, false);
    ctx.restore();
  },
};
