import { Camera, Effects, TAU, box, clamp, disc, line, shape, text } from '../../shared/draw.js';
import { TALL } from '../../shared/stage.js';

const FLOOR_Y = [450, 380, 310, 240, 170, 100];
const LEFT = 24;
const RIGHT = 336;
const NIGHT = 90;

/**
 * floors: standing spans from bottom to top. ladders: [x, floor they start from]. weights and carriages: [x..., floor].
 * swings: pendulums hanging over a floor. shafts: columns where a cog drops on every strike.
 */
const TOWERS = [
  {
    floors: [
      [[24, 336]],
      [[24, 336]],
      [
        [24, 160],
        [194, 336],
      ],
      [[24, 336]],
      [
        [24, 230],
        [264, 336],
      ],
      [[80, 280]],
    ],
    ladders: [
      [300, 0],
      [60, 1],
      [250, 1],
      [110, 2],
      [310, 2],
      [206, 3],
      [50, 3],
      [120, 4],
    ],
    weights: [
      [44, 1],
      [318, 3],
      [312, 4],
    ],
    carriages: [
      [90, 270, 1, 42],
      [40, 150, 3, 38],
    ],
    swings: [[232, 3, 3.2]],
    shafts: [[180, 9, 4]],
  },
  {
    floors: [
      [[24, 336]],
      [
        [24, 130],
        [166, 336],
      ],
      [[24, 336]],
      [
        [24, 200],
        [236, 336],
      ],
      [[24, 336]],
      [[80, 280]],
    ],
    ladders: [
      [50, 0],
      [210, 0],
      [310, 1],
      [90, 1],
      [170, 2],
      [300, 2],
      [40, 3],
      [320, 3],
      [240, 4],
    ],
    weights: [
      [320, 0],
      [40, 2],
      [180, 4],
    ],
    carriages: [
      [120, 280, 0, 50],
      [120, 290, 2, 46],
      [70, 200, 4, 44],
    ],
    swings: [
      [250, 1, 3],
      [110, 3, 2.8],
    ],
    shafts: [
      [140, 8, 3],
      [270, 8, 7],
    ],
  },
  {
    floors: [
      [[24, 336]],
      [
        [24, 110],
        [146, 230],
        [266, 336],
      ],
      [[24, 336]],
      [
        [24, 150],
        [186, 336],
      ],
      [
        [24, 110],
        [146, 336],
      ],
      [[80, 280]],
    ],
    ladders: [
      [66, 0],
      [320, 0],
      [44, 1],
      [300, 1],
      [120, 2],
      [230, 2],
      [50, 3],
      [310, 3],
      [170, 4],
    ],
    weights: [
      [40, 0],
      [322, 2],
      [42, 4],
    ],
    carriages: [
      [60, 290, 0, 54],
      [80, 260, 2, 56],
      [200, 300, 3, 40],
    ],
    swings: [
      [188, 1, 2.6],
      [180, 2, 3],
      [240, 4, 2.6],
    ],
    shafts: [
      [90, 7.5, 3],
      [286, 7.5, 6],
    ],
  },
  {
    floors: [
      [[24, 336]],
      [[24, 336]],
      [
        [24, 90],
        [124, 236],
        [270, 336],
      ],
      [[24, 336]],
      [
        [24, 160],
        [196, 336],
      ],
      [[80, 280]],
    ],
    ladders: [
      [40, 0],
      [180, 1],
      [320, 1],
      [50, 2],
      [300, 2],
      [180, 3],
      [40, 3],
      [260, 4],
      [100, 4],
    ],
    weights: [
      [322, 1],
      [40, 3],
      [322, 4],
    ],
    carriages: [
      [80, 300, 0, 60],
      [70, 300, 1, 58],
      [80, 270, 3, 60],
      [210, 300, 4, 40],
    ],
    swings: [
      [110, 1, 2.6],
      [250, 1, 2.6, 1.3],
      [230, 3, 2.4],
    ],
    shafts: [
      [70, 7, 3],
      [150, 7, 5],
      [236, 7, 6.5],
    ],
  },
  {
    floors: [
      [
        [24, 150],
        [186, 336],
      ],
      [[24, 336]],
      [
        [24, 200],
        [234, 336],
      ],
      [
        [24, 120],
        [154, 336],
      ],
      [[24, 336]],
      [[80, 280]],
    ],
    ladders: [
      [44, 0],
      [316, 0],
      [180, 1],
      [60, 1],
      [280, 2],
      [90, 2],
      [316, 3],
      [190, 3],
      [104, 4],
    ],
    weights: [
      [322, 2],
      [40, 3],
      [322, 4],
    ],
    carriages: [
      [70, 300, 1, 56],
      [170, 300, 3, 50],
      [130, 300, 4, 52],
    ],
    swings: [
      [120, 2, 2.6],
      [240, 1, 2.8],
    ],
    shafts: [
      [150, 7.5, 3],
      [250, 7.5, 6],
    ],
  },
  {
    floors: [
      [[24, 336]],
      [
        [24, 90],
        [124, 336],
      ],
      [[24, 336]],
      [
        [24, 220],
        [254, 336],
      ],
      [
        [24, 130],
        [164, 336],
      ],
      [[80, 280]],
    ],
    ladders: [
      [310, 0],
      [150, 0],
      [50, 1],
      [230, 1],
      [140, 2],
      [316, 2],
      [44, 3],
      [200, 3],
      [270, 4],
      [100, 4],
    ],
    weights: [
      [40, 1],
      [322, 3],
      [40, 4],
    ],
    carriages: [
      [60, 290, 0, 62],
      [150, 300, 1, 54],
      [70, 300, 2, 62],
      [180, 300, 4, 46],
    ],
    swings: [
      [190, 2, 2.4],
      [90, 3, 2.6],
    ],
    shafts: [
      [106, 7, 3],
      [180, 7, 5],
      [290, 7, 6.5],
    ],
  },
];

const songs = {
  bpm: 112,
  lead: [74, 0, 70, 0, 72, 0, 65, 0, 0, 0, 65, 0, 72, 0, 74, 0, 77, 0, 74, 0, 75, 0, 72, 0, 70, 0, 69, 0, 70, 0, 0, 0],
  bass: [46, 0, 0, 58, 0, 0, 53, 0, 41, 0, 0, 53, 0, 0, 48, 0, 43, 0, 0, 55, 0, 0, 51, 0, 53, 0, 0, 41, 46, 0, 0, 0],
  wave: 'triangle',
};

function drawCog(ctx, x, y, radius, angle, fill, hub) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.fillStyle = fill;
  const teeth = Math.max(8, Math.round(radius / 3));
  ctx.beginPath();
  for (let i = 0; i < teeth * 4; i++) {
    const reach = i % 4 < 2 ? radius : radius * 0.8;
    const a = (i / (teeth * 4)) * TAU;
    ctx.lineTo(Math.cos(a) * reach, Math.sin(a) * reach);
  }
  ctx.closePath();
  ctx.fill();
  disc(ctx, 0, 0, radius * 0.52, hub);
  for (let i = 0; i < 4; i++) {
    ctx.rotate(TAU / 4);
    ctx.fillStyle = fill;
    ctx.fillRect(-radius * 0.09, 0, radius * 0.18, radius * 0.6);
  }
  disc(ctx, 0, 0, radius * 0.18, fill);
  ctx.restore();
}

function drawRinger(ctx, x, y, facing, pose, time) {
  const stride = pose === 'run' ? Math.sin(time * 16) * 5 : pose === 'air' ? 4 : 0;
  const climb = pose === 'climb' ? Math.sin(y * 0.35) * 3 : 0;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(facing, 1);
  line(ctx, [-1.6, -10, -1.6 - stride, -1 + climb * 0.4], '#11141c', 3.2);
  line(ctx, [1.6, -10, 1.6 + stride, -1 - climb * 0.4], '#11141c', 3.2);
  // Shirt, waistcoat and rolled sleeves
  shape(ctx, [-4.4, -21, 4.4, -21, 4, -9, -4, -9], '#e6dcc6');
  shape(ctx, [-4.4, -21, -0.6, -21, 0.6, -9, -4, -9], '#7d3a2c');
  shape(ctx, [4.4, -21, 2.4, -21, 1.6, -9, 4, -9], '#7d3a2c');
  if (pose === 'climb') {
    line(ctx, [-4, -19, -5.6, -26 + climb], '#e6dcc6', 2.8);
    line(ctx, [4, -19, 5.6, -26 - climb], '#e6dcc6', 2.8);
  } else {
    line(ctx, [-2, -19, -5 - stride * 0.4, -13], '#e6dcc6', 2.8);
    line(ctx, [2.4, -19, 6 + stride * 0.4, pose === 'air' ? -24 : -13], '#e6dcc6', 2.8);
  }
  disc(ctx, 0.4, -25.4, 3.9, '#c99a72');
  shape(ctx, [-3.8, -24.6, -4, -29, 0, -30.4, 4.4, -28.4, 3.6, -27, -1, -26.8], '#241d1c');
  ctx.restore();
}

function drawBell(ctx, x, y, tilt, bright) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(tilt);
  disc(ctx, 0, 27, 5, '#5f3d17');
  ctx.fillStyle = bright ? '#e9bd5b' : '#a87b30';
  ctx.beginPath();
  ctx.moveTo(-22, 26);
  ctx.quadraticCurveTo(-14, 18, -13, 6);
  ctx.quadraticCurveTo(-11, -8, 0, -8);
  ctx.quadraticCurveTo(11, -8, 13, 6);
  ctx.quadraticCurveTo(14, 18, 22, 26);
  ctx.closePath();
  ctx.fill();
  line(ctx, [-21, 25.5, 21, 25.5], '#5f3d17', 3);
  line(ctx, [-8, 0, -9, 15], 'rgba(255,255,255,.55)', 3);
  ctx.restore();
}

function drawWeight(ctx, x, y, time) {
  const bob = Math.sin(time * 4 + x) * 2;
  disc(ctx, x, y - 12 + bob, 11, 'rgba(255,214,92,.22)');
  line(ctx, [x, y - 22 + bob, x, y - 17 + bob], '#fff0c2', 2);
  box(ctx, x - 5, y - 18 + bob, 10, 14, 3, '#d6a445');
  box(ctx, x - 5, y - 18 + bob, 4, 14, 3, '#ffe39a');
}

/** Clockwork carriage: a low brass trolley with a turning balance wheel. */
function drawCarriage(ctx, x, y, facing, time) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(facing, 1);
  shape(ctx, [-10, -3, -10, -7, 5, -7, 11, -3], '#7a7f86');
  shape(ctx, [-10, -6, -10, -7.4, 5, -7.4, 7, -6], '#c9ced2');
  ctx.save();
  ctx.translate(-2, -9);
  ctx.rotate(time * 6);
  disc(ctx, 0, 0, 4.6, '#d6a445');
  disc(ctx, 0, 0, 3, '#1d222b');
  line(ctx, [-4, 0, 4, 0], '#d6a445', 1.4);
  ctx.restore();
  for (const wheel of [-6, 5]) {
    disc(ctx, wheel, -2.6, 2.7, '#11141c');
    disc(ctx, wheel, -2.6, 1, '#c9ced2');
  }
  disc(ctx, 9.4, -4, 1.4, Math.sin(time * 10) > 0 ? '#ff6b45' : '#8e2f1c');
  ctx.restore();
}

function createGame({ sfx, view = TALL, level = 1 }) {
  const fx = new Effects();
  const camera = new Camera(view, TALL.h);
  const game = { score: 0, lives: 3, level, over: false };
  let tower;
  let pace;
  let body;
  let weights;
  let clock;
  let time = 0;
  let pause = 0;
  let safe = 0;
  let ringing = 0;
  let facing = 1;
  let jumped = new Set();
  let buffered = 0;
  let spent = false;
  let springy = false;
  let checkpoint = null;
  let lastStrike = 0;

  const spawn = () => ({ x: 180, y: FLOOR_Y[0], ...checkpoint, vx: 0, vy: 0, ground: true, ladder: null, coyote: 0 });

  function load() {
    tower = TOWERS[(game.level - 1) % TOWERS.length];
    // The first towers run slow, then the clock picks up speed
    pace = Math.min(1.5, 0.78 + (game.level - 1) * 0.07);
    checkpoint = null;
    weights = tower.weights.map(([x, floor]) => ({ x, y: FLOOR_Y[floor], floor, taken: false }));
    clock = 0;
    revive();
  }

  function revive() {
    body = spawn();
    pause = 1;
    safe = 2.4;
    ringing = 0;
    buffered = 0;
    jumped = new Set();
  }

  // Every hazard is a function of the clock, so its rhythm can be learned.
  function hazards(at) {
    const t = at * pace;
    const list = [];
    tower.carriages.forEach(([from, to, floor, speed], i) => {
      const span = to - from;
      const travel = (t * speed + i * 60) % (span * 2);
      const forward = travel < span;
      list.push({
        kind: 'carriage',
        x: from + (forward ? travel : span * 2 - travel),
        y: FLOOR_Y[floor],
        facing: forward ? 1 : -1,
        rx: 8,
        ry: 5,
        cy: -5,
        id: i,
      });
    });
    tower.swings.forEach(([x, floor, period, phase = 0]) => {
      const angle = Math.sin(((t + phase) / period) * TAU) * 1.12;
      const pivot = FLOOR_Y[floor] - 66;
      list.push({
        kind: 'swing',
        px: x,
        py: pivot,
        x: x + Math.sin(angle) * 46,
        y: pivot + Math.cos(angle) * 46,
        rx: 8,
        ry: 8,
        cy: 0,
      });
    });
    tower.shafts.forEach(([x, period, offset]) => {
      const phase = (t + period - offset) % period;
      if (phase < 2.4) {
        const falling = phase - 0.9;
        list.push({
          kind: 'cog',
          warn: falling < 0,
          x,
          y: falling < 0 ? 30 : 30 + falling * 320,
          rx: falling < 0 ? -99 : 10,
          ry: 10,
          cy: 0,
        });
      }
    });
    return list;
  }

  const touches = (who, hazard) =>
    Math.abs(who.x - hazard.x) < 3 + hazard.rx && Math.abs(who.y - 12 - (hazard.y + hazard.cy)) < 8 + hazard.ry;

  const spanUnder = (x, y) => {
    const floor = FLOOR_Y.indexOf(y);
    return floor >= 0 && tower.floors[floor].some(([from, to]) => x > from - 4 && x < to + 4);
  };

  const ladderFor = (who, up) =>
    tower.ladders.find(
      ([x, floor]) =>
        Math.abs(who.x - x) < (Math.abs(who.vx) > 50 ? 17 : 23) &&
        (up
          ? who.y > FLOOR_Y[floor + 1] + 3 && who.y <= FLOOR_Y[floor] + 1
          : who.ground && Math.abs(who.y - FLOOR_Y[floor + 1]) < 1),
    );

  /** Moves a body one step. The computer player uses it too, to look ahead. */
  function move(who, pad, dt) {
    if (who.ladder) {
      const [x, floor] = who.ladder;
      who.x += (x - who.x) * Math.min(1, dt * 16);
      who.y += ((pad.down ? 1 : 0) - (pad.up ? 1 : 0)) * 82 * dt;
      if (who.y <= FLOOR_Y[floor + 1] || who.y >= FLOOR_Y[floor]) {
        who.y = clamp(who.y, FLOOR_Y[floor + 1], FLOOR_Y[floor]);
        who.ladder = null;
        who.ground = true;
        who.landed = true;
      }
      who.vy = 0;
      return;
    }
    const target = ((pad.right ? 1 : 0) - (pad.left ? 1 : 0)) * 96;
    who.vx += (target - who.vx) * Math.min(1, dt * (who.ground ? 22 : 14));
    who.x = clamp(who.x + who.vx * dt, LEFT + 6, RIGHT - 6);
    who.coyote = who.ground ? 0.13 : who.coyote - dt;
    if (pad.up || pad.down) {
      const ladder = ladderFor(who, pad.up);
      if (ladder) {
        Object.assign(who, { ladder, vx: 0, vy: 0, ground: false });
        return;
      }
    }
    // Running off an edge hops over the gap by itself
    const ahead = Math.sign(target);
    const edge = who.ground && ahead && !spanUnder(who.x + ahead * 5, who.y) && spanUnder(who.x + ahead * 46, who.y);
    if ((pad.jump || edge) && who.coyote > 0) {
      Object.assign(who, { vy: -236, ground: false, coyote: 0, leapt: true });
    }
    if (who.ground && !spanUnder(who.x, who.y)) {
      who.ground = false;
    }
    if (!who.ground) {
      const before = who.y;
      who.vy = Math.min(who.vy + 690 * dt, 420);
      who.y += who.vy * dt;
      const landing = who.vy > 0 && FLOOR_Y.find((y) => before <= y && who.y >= y && spanUnder(who.x, y));
      if (landing) {
        Object.assign(who, { y: landing, vy: 0, ground: true });
      }
    }
  }

  function lose() {
    game.lives--;
    sfx('hurt');
    fx.shake = 10;
    fx.burst(body.x, body.y - 12, '#e6dcc6', 22, 140);
    if (game.lives <= 0) {
      game.over = true;
    } else {
      revive();
      clock = Math.min(clock, NIGHT * 0.5);
    }
  }

  game.update = (dt, input) => {
    fx.update(dt);
    camera.follow(ringing > 0 ? 60 : body.y - 30, dt);
    if (game.over) {
      time += dt;
      return;
    }
    if (pause > 0) {
      pause -= dt;
      return;
    }
    time += dt;
    if (ringing > 0) {
      ringing -= dt;
      if (ringing <= 0) {
        game.level++;
        load();
      }
      return;
    }
    safe = Math.max(0, safe - dt);
    clock += dt;
    buffered = input.taps.includes('action') ? 0.18 : buffered - dt;
    const wasGround = body.ground;
    // Up climbs when there is a ladder at hand and jumps everywhere else
    if (input.taps.includes('up') && !body.ladder && !ladderFor(body, true)) {
      buffered = 0.18;
      spent = true;
    }
    spent &&= Boolean(input.held.up);
    move(body, { ...input.held, up: input.held.up && !spent, jump: buffered > 0 }, dt);
    if (body.landed) {
      // A fall later on brings you back here, not to the ground floor
      body.landed = false;
      checkpoint = { x: body.x, y: body.y };
    }
    // Letting go early makes a shorter jump
    if (springy && body.vy < -110 && !body.ground && !input.held.action) {
      body.vy = -110;
    }
    if (body.leapt) {
      body.leapt = false;
      springy = Boolean(input.held.action && buffered > 0);
      buffered = 0;
      sfx('jump');
    }
    if (body.ground && !wasGround) {
      jumped.clear();
    }
    if (Math.abs(body.vx) > 20) {
      facing = Math.sign(body.vx);
    }
    for (const weight of weights) {
      if (!weight.taken && Math.abs(weight.x - body.x) < 13 && Math.abs(weight.y - body.y) < 26) {
        weight.taken = true;
        game.score += 300;
        fx.label('300', weight.x, weight.y - 26, '#e9bd5b');
        fx.burst(weight.x, weight.y - 12, '#e9bd5b', 14);
        sfx('chime', weights.filter((w) => w.taken).length * 2);
      }
    }
    const list = hazards(time);
    const strike = list.some((hazard) => hazard.warn);
    if (strike && time - lastStrike > 2) {
      lastStrike = time;
      sfx('warn');
    }
    for (const hazard of list) {
      const over = hazard.kind === 'carriage' && !body.ground && !body.ladder && Math.abs(hazard.x - body.x) < 9;
      if (over && body.y < hazard.y - 11 && body.y > hazard.y - 50 && !jumped.has(hazard.id)) {
        jumped.add(hazard.id);
        game.score += 100;
        fx.label('100', body.x, body.y - 32);
        sfx('pick');
      }
      if (!safe && touches(body, hazard)) {
        lose();
        return;
      }
    }
    if (clock >= NIGHT) {
      fx.label('Medianoche', 180, 230, '#e9bd5b');
      lose();
      return;
    }
    if (weights.every((w) => w.taken) && body.ground && body.y === FLOOR_Y[5] && Math.abs(body.x - 180) < 14) {
      const bonus = Math.round(NIGHT - clock) * 20;
      game.score += 1000 + bonus;
      fx.label(`${1000 + bonus}`, 180, 120, '#e9bd5b');
      fx.burst(180, 50, '#e9bd5b', 34, 170);
      fx.shake = 7;
      ringing = 2.2;
      sfx('bell');
      sfx('level');
    }
  };

  function drawTower(ctx) {
    ctx.fillStyle = '#1d222b';
    ctx.fillRect(0, 0, 360, 480);
    // The dial seen from inside, with the time that is left
    disc(ctx, 180, 262, 148, '#262d38');
    disc(ctx, 180, 262, 136, '#303946');
    for (let hour = 0; hour < 12; hour++) {
      const a = (hour / 12) * TAU;
      line(
        ctx,
        [180 + Math.sin(a) * 116, 262 - Math.cos(a) * 116, 180 + Math.sin(a) * 128, 262 - Math.cos(a) * 128],
        '#5e6b7b',
        hour % 3 ? 4 : 9,
      );
    }
    const share = Math.min(1, clock / NIGHT);
    const minute = share * TAU;
    const late = share > 0.8;
    line(ctx, [180, 262, 180 + Math.sin(minute) * 108, 262 - Math.cos(minute) * 108], late ? '#e4422e' : '#8492a3', 7);
    const hour = ((11 + share) / 12) * TAU;
    line(ctx, [180, 262, 180 + Math.sin(hour) * 70, 262 - Math.cos(hour) * 70], late ? '#e4422e' : '#8492a3', 11);
    drawCog(ctx, 62, 420, 46, time * 0.4, '#2a313d', '#1d222b');
    drawCog(ctx, 306, 196, 38, -time * 0.5, '#2a313d', '#1d222b');
    ctx.fillStyle = '#8b8577';
    ctx.fillRect(0, 0, 18, 480);
    ctx.fillRect(342, 0, 18, 480);
    for (let y = 0; y < 480; y += 24) {
      const shift = (y / 24) % 2 ? 0 : 9;
      ctx.fillStyle = '#6d685d';
      ctx.fillRect(0, y, 18, 2);
      ctx.fillRect(342, y, 18, 2);
      ctx.fillRect(shift, y, 2, 24);
      ctx.fillRect(342 + shift, y, 2, 24);
    }
  }

  game.draw = (ctx) => {
    ctx.save();
    ctx.save();
    ctx.translate(0, -camera.y);
    drawTower(ctx);
    fx.applyShake(ctx);
    const ready = weights.every((w) => w.taken);
    const list = hazards(time);
    for (const [x] of tower.shafts) {
      ctx.setLineDash([3, 6]);
      line(
        ctx,
        [x, 0, x, 450],
        list.some((h) => h.warn && h.x === x) && Math.sin(time * 26) > 0 ? '#ff8a5c' : '#46505e',
        2,
      );
      ctx.setLineDash([]);
    }
    for (const [x, floor] of tower.ladders) {
      const top = FLOOR_Y[floor + 1];
      line(ctx, [x - 7, top, x - 7, FLOOR_Y[floor]], '#a3957d', 2.6);
      line(ctx, [x + 7, top, x + 7, FLOOR_Y[floor]], '#a3957d', 2.6);
      for (let y = top + 8; y < FLOOR_Y[floor]; y += 10) {
        line(ctx, [x - 7, y, x + 7, y], '#a3957d', 2.2);
      }
    }
    const near = body.ground && !ringing && (ladderFor(body, true) ?? ladderFor(body, false));
    if (near) {
      // Shows which ladder answers now, and which way it goes
      const up = FLOOR_Y[near[1]] === body.y;
      const tip = (up ? body.y - 44 : body.y + 26) + Math.sin(time * 7) * 2;
      const way = up ? 1 : -1;
      line(ctx, [near[0] - 7, FLOOR_Y[near[1] + 1], near[0] - 7, FLOOR_Y[near[1]]], '#e9bd5b', 2.6);
      line(ctx, [near[0] + 7, FLOOR_Y[near[1] + 1], near[0] + 7, FLOOR_Y[near[1]]], '#e9bd5b', 2.6);
      line(ctx, [near[0] - 5, tip + 5 * way, near[0], tip, near[0] + 5, tip + 5 * way], '#fff0c2', 2.6);
    }
    tower.floors.forEach((spans, floor) => {
      for (const [from, to] of spans) {
        const x = from === LEFT ? 18 : from;
        const w = (to === RIGHT ? 342 : to) - x;
        box(ctx, x, FLOOR_Y[floor], w, 9, 2, '#4f3a2c');
        box(ctx, x, FLOOR_Y[floor], w, 4, 2, '#a87b4f');
        for (let nail = x + 12; nail < x + w - 4; nail += 28) {
          disc(ctx, nail, FLOOR_Y[floor] + 6.4, 1.1, '#2a1e17');
        }
      }
    });
    ctx.fillStyle = '#11141c';
    ctx.fillRect(18, 459, 324, 21);
    // Bell and rope
    line(ctx, [120, 14, 240, 14], '#4f3a2c', 9);
    const tilt = ringing > 0 ? Math.sin(time * 13) * 0.45 : 0;
    drawBell(ctx, 180, 27, tilt, ready);
    line(ctx, [180, 58, 180 + Math.sin(time * 2) * 2, 88], ready ? '#fff0c2' : '#5e6b7b', 2.5);
    if (ready && !ringing) {
      disc(ctx, 180, 90, 4 + Math.sin(time * 8), '#e9bd5b');
    }
    for (const weight of weights) {
      if (!weight.taken) {
        drawWeight(ctx, weight.x, weight.y, time);
      }
    }
    for (const hazard of list) {
      if (hazard.kind === 'carriage') {
        drawCarriage(ctx, hazard.x, hazard.y, hazard.facing, time);
      } else if (hazard.kind === 'swing') {
        line(ctx, [hazard.px, hazard.py, hazard.x, hazard.y], '#fff0c2', 2);
        disc(ctx, hazard.px, hazard.py, 3, '#d6a445');
        disc(ctx, hazard.x, hazard.y, 10, '#5f3d17');
        disc(ctx, hazard.x, hazard.y, 8.4, '#d6a445');
        disc(ctx, hazard.x - 2.5, hazard.y - 2.5, 3, '#fff0c2');
      } else {
        drawCog(ctx, hazard.x, hazard.warn ? 14 + Math.sin(time * 40) : hazard.y, 12, time * 5, '#ff8a5c', '#1d222b');
      }
    }
    if (!game.over && !(safe > 0 && pause <= 0 && Math.sin(time * 30) > 0.4)) {
      const pose = body.ladder ? 'climb' : !body.ground ? 'air' : Math.abs(body.vx) > 14 ? 'run' : 'idle';
      drawRinger(ctx, body.x, body.y, facing, pose, time);
    }
    fx.draw(ctx);
    ctx.restore();
    for (const weight of weights) {
      if (!weight.taken) {
        camera.point(ctx, weight.x, weight.y - 12, '#e9bd5b', '#11141c');
      }
    }
    if (ready && !ringing) {
      camera.point(ctx, 180, 60, '#fff0c2', '#11141c');
    }
    if (pause > 0) {
      text(ctx, `Torre ${game.level}`, 180, view.h / 2 - 14, 30, '#e9bd5b', '#11141c');
      text(ctx, 'Tres pesas y a la campana', 180, view.h / 2 + 16, 15, '#fff', '#11141c');
    }
    ctx.restore();
  };

  Object.defineProperty(game, 'goalText', { get: () => `${Math.max(0, Math.ceil(NIGHT - clock))} s` });

  // Computer player: choose the way with the fewest steps, then try a few moves ahead of time.
  function waypoint(who) {
    const goals = weights.filter((w) => !w.taken).map((w) => ({ x: w.x, floor: w.floor }));
    if (!goals.length) {
      goals.push({ x: 180, floor: 5 });
    }
    const start = FLOOR_Y.findIndex((y) => who.y >= y - 1);
    const nodes = [{ x: who.x, floor: start, cost: 0, first: null }];
    const visited = new Set();
    while (nodes.length) {
      nodes.sort((a, b) => a.cost - b.cost);
      const node = nodes.shift();
      if (node.goal) {
        return node.first ?? { x: node.x };
      }
      const key = `${node.x},${node.floor}`;
      if (visited.has(key)) {
        continue;
      }
      visited.add(key);
      for (const goal of goals) {
        if (goal.floor === node.floor) {
          nodes.push({ ...goal, cost: node.cost + Math.abs(goal.x - node.x), first: node.first, goal: true });
        }
      }
      for (const [x, floor] of tower.ladders) {
        if (floor === node.floor || floor + 1 === node.floor) {
          const up = floor === node.floor;
          nodes.push({
            x,
            floor: up ? floor + 1 : floor,
            cost: node.cost + Math.abs(x - node.x) + 80,
            first: node.first ?? { x, climb: up ? 'up' : 'down' },
          });
        }
      }
    }
    return { x: who.x };
  }

  function padFor(who, plan, target) {
    if (who.ladder) {
      const way = target.climb ?? who.way ?? 'up';
      return plan === 'back' ? { [way === 'up' ? 'down' : 'up']: true } : plan === 'wait' ? {} : { [way]: true };
    }
    const gap = target.x - who.x;
    if (plan === 'go' && target.climb && Math.abs(gap) < 5 && who.ground) {
      return { [target.climb]: true };
    }
    const sign =
      plan === 'back'
        ? -Math.sign(gap || 1)
        : plan === 'wait' || plan === 'hop'
          ? 0
          : Math.abs(gap) < 2
            ? 0
            : Math.sign(gap);
    const edge = who.ground && sign && !spanUnder(who.x + sign * 9, who.y) && Math.abs(gap) > 12;
    return { left: sign < 0, right: sign > 0, jump: Boolean(edge) };
  }

  let mind = { plan: 'go', until: 0, target: null };
  game.think = (input) => {
    input.held = {};
    if (time >= mind.until || !mind.target) {
      const target = !body.ground && mind.target ? mind.target : waypoint(body);
      let best = null;
      for (const plan of ['go', 'leap', 'wait', 'hop', 'back']) {
        const ghost = { ...body, way: mind.target?.climb };
        let survived = 0;
        for (let t = 0; t < 1.2; t += 1 / 40) {
          const pad = padFor(ghost, plan, target);
          pad.jump ||= t === 0 && (plan === 'leap' || plan === 'hop');
          move(ghost, pad, 1 / 40);
          if (hazards(time + t).some((hazard) => touches(ghost, { ...hazard, rx: hazard.rx + 3 }))) {
            break;
          }
          survived = t;
        }
        const value = Math.min(survived, 1.1) * 100 - ['go', 'leap', 'wait', 'hop', 'back'].indexOf(plan) * 2;
        if (!best || value > best.value) {
          best = { plan, value };
        }
      }
      mind = { plan: best.plan, until: time + 0.1, target, jump: best.plan === 'leap' || best.plan === 'hop' };
    }
    const pad = padFor(body, mind.plan, mind.target);
    Object.assign(input.held, pad);
    input.held.action = true;
    if (pad.jump || mind.jump) {
      input.taps.push('action');
      mind.jump = false;
    }
  };

  load();
  return game;
}

export default {
  slug: 'belfry',
  title: 'Campanario',
  wide: { w: 360, h: 270 },
  song: songs,
  createGame,
  portrait(ctx, time) {
    drawBell(ctx, 13, -20, Math.sin(time * 2) * 0.15, true);
    drawRinger(ctx, -9, 17, 1, 'run', time * 0.4);
    drawCarriage(ctx, 20, 17, -1, time * 0.4);
  },
};
