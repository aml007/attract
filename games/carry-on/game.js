import { Camera, Effects, box, clamp, disc, lerp, line, pickFrom, shape, text } from '../../shared/draw.js';
import { TALL } from '../../shared/stage.js';
import { VECTORS } from '../../shared/input.js';

const CELL = 30;
const TOP_GATE = 1;
const MEDIAN = 7;
const BOTTOM_GATE = 14;
const GATES = [1, 4, 7, 10];
const FLIGHTS = 5;
const INK = '#10242a';
const STICKERS = ['#c9a24a', '#54807f', '#8a5a4a'];

const songs = {
  bpm: 160,
  lead: [
    72, 0, 76, 0, 79, 77, 76, 0, 74, 0, 77, 0, 81, 79, 77, 0, 79, 0, 76, 72, 74, 0, 71, 67, 69, 71, 72, 74, 72, 0, 0, 0,
  ],
  bass: [
    48, 52, 55, 52, 48, 52, 55, 52, 50, 53, 57, 53, 50, 53, 57, 53, 52, 55, 60, 55, 43, 47, 50, 47, 45, 48, 43, 47, 48,
    43, 48, 0,
  ],
};

/** The traveller: a hard-shell case with short legs and very little patience. */
function drawCase(ctx, x, y, { lift = 0, squash = 1, look = 0, blink = false, late = false } = {}) {
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = 'rgba(8,20,24,.35)';
  ctx.beginPath();
  ctx.ellipse(0, 14, 10 - lift * 0.2, 3, 0, 0, 7);
  ctx.fill();
  ctx.translate(0, -lift);
  ctx.rotate(look * 0.12);
  ctx.scale(2 - squash, squash);
  // Legs kick out in the air
  const kick = Math.min(4, lift * 0.45);
  for (const side of [-1, 1]) {
    line(ctx, [side * 4.6, 8, side * (4.6 + kick), 13], INK, 2.6);
    line(ctx, [side * (4.6 + kick), 13, side * (4.6 + kick) + 2.4, 13], INK, 2.8);
  }
  line(ctx, [-4, -12, -4, -17.5, 4, -17.5, 4, -12], '#c4ccce', 1.8);
  line(ctx, [-3, -17.5, 3, -17.5], INK, 2.8);
  box(ctx, -11, -13, 22, 23, 4, '#b8322a');
  box(ctx, 6, -13, 5, 23, 3, '#8c231e');
  for (const rib of [-7, -2.5, 2]) {
    line(ctx, [rib, 3.4, rib, 7.4], '#d65a4c', 1.1);
  }
  box(ctx, -11, 1, 22, 1.5, 0, '#6f1a16');
  // Heavy-lidded eyes; they open wide when time runs out
  for (const side of [-1, 1]) {
    const ex = side * 4 - 0.4;
    if (blink) {
      line(ctx, [ex - 2.4, -5, ex + 2.4, -5], INK, 1.5);
      continue;
    }
    disc(ctx, ex, -5, 3.3, '#f3efe4');
    disc(ctx, ex + look * 1.3, -4.4, 1.5, INK);
    if (late) {
      line(ctx, [ex - 2.6, -10 - side * 0.6, ex + 2.6, -10 + side * 0.6], INK, 1.5);
    } else {
      ctx.fillStyle = '#8c231e';
      ctx.beginPath();
      ctx.arc(ex, -5, 3.6, Math.PI, Math.PI * 2);
      ctx.closePath();
      ctx.fill();
      ctx.fillRect(ex - 3.6, -5.4, 7.2, 0.9);
    }
  }
  line(ctx, late ? [-1.6, -0.6, 1.2, -0.6] : [-2, -0.4, 1.8, -0.9], INK, 1.3);
  // Airline tag
  line(ctx, [4, -14, 9, -10.5], '#ece6d6', 1.2);
  box(ctx, 8, -10.5, 4, 6.4, 0.6, '#ece6d6');
  line(ctx, [9, -8.4, 11, -8.4], INK, 0.8);
  line(ctx, [9, -6.6, 11, -6.6], INK, 0.8);
  ctx.restore();
}

function drawTug(ctx, x, y, w, dir, colour, time) {
  ctx.save();
  ctx.translate(x + w / 2, y);
  ctx.scale(dir, 1);
  const half = w / 2;
  box(ctx, -half + 1, -9, w, 22, 5, 'rgba(10,30,36,.2)');
  for (let car = -half + 2; car < half - 34; car += 30) {
    line(ctx, [car + 24, 1, car + 32, 1], INK, 2.4);
    box(ctx, car, -10, 26, 20, 3, INK);
    box(ctx, car + 2, -8, 11, 9, 2, STICKERS[Math.abs(Math.round(car)) % 3]);
    box(ctx, car + 14, -7, 10, 14, 2, '#c5d9d6');
    box(ctx, car + 3, 2, 10, 6, 1, '#6a6f73');
  }
  box(ctx, half - 30, -11, 28, 22, 5, colour);
  box(ctx, half - 20, -8, 9, 16, 2, '#d9f4f1');
  disc(ctx, half - 26, 0, 2.6, Math.sin(time * 9) > 0 ? '#fff3a8' : '#e4422e');
  disc(ctx, half - 3, -6, 2, '#fff3a8');
  disc(ctx, half - 3, 6, 2, '#fff3a8');
  ctx.restore();
}

function drawPolisher(ctx, x, y, w, dir, time) {
  ctx.save();
  ctx.translate(x + w / 2, y);
  ctx.scale(dir, 1);
  box(ctx, -w / 2 + 2, -11, w - 8, 22, 4, '#8b9697');
  box(ctx, -w / 2 + 6, -7, 14, 14, 2, '#dfe4e2');
  ctx.translate(w / 2 - 12, 0);
  disc(ctx, 0, 0, 11.5, INK);
  ctx.rotate(time * 9);
  for (let i = 0; i < 6; i++) {
    ctx.rotate(Math.PI / 3);
    line(ctx, [3, 0, 10, 0], '#c5d9d6', 2.4);
  }
  ctx.restore();
}

function createGame({ sfx, view = TALL, level = 1 }) {
  const fx = new Effects();
  const camera = new Camera(view, TALL.h);
  const game = { score: 0, lives: 3, level, over: false };
  let stamps = 0;
  let lanes;
  let traveller;
  let gate;
  let flights;
  let clock;
  let stamp;
  let time = 0;
  let pause = 0;
  let turnover = 0;
  let progress;

  const allowance = () => Math.max(17, 27 - game.level);
  const span = (lane) => lane.count * (lane.length + lane.gap);

  function load() {
    const quick = 1 + Math.min(0.9, (game.level - 1) * 0.12);
    const make = (row, kind, dir, speed, length, gap) => {
      const count = Math.ceil((360 + length + 20) / (length + gap));
      return { row, kind, dir, speed: speed * quick, length, gap, count, offset: Math.random() * 300, flip: 0 };
    };
    const squeeze = Math.min(18, game.level * 3);
    lanes = new Map(
      [
        make(2, 'tray', 1, 42, 92, 62 + squeeze),
        make(3, 'tray', -1, 54, 84, 60 + squeeze),
        make(4, 'tray', 1, 36, 116, 72 + squeeze),
        make(5, 'tray', -1, 62, 86, 58 + squeeze),
        make(6, 'tray', 1, 48, 98, 66 + squeeze),
        make(8, 'tug', -1, 58, 88, 122 - squeeze),
        make(9, 'polisher', 1, 44, 44, 112 - squeeze),
        make(10, 'tug', 1, 78, 58, 140 - squeeze),
        make(11, 'polisher', -1, 66, 44, 104 - squeeze),
        make(12, 'tug', 1, 50, 118, 128 - squeeze),
      ].map((lane) => [lane.row, lane]),
    );
    flights = 0;
    turnover = 8;
    stamp = null;
    place(BOTTOM_GATE - 1);
    call(TOP_GATE);
    pause = 1.1;
  }

  function place(row) {
    traveller = { x: 165, row, from: null, t: 1, look: 0, squash: 1 };
    progress = row;
  }

  function call(row) {
    gate = { row, column: pickFrom(GATES.filter((g) => g !== gate?.column)) };
    clock = allowance();
    if (Math.random() < 0.6) {
      stamp = { x: 15 + CELL * Math.floor(Math.random() * 12), row: pickFrom([MEDIAN, 8, 10, 12]) };
    }
  }

  function* pieces(lane) {
    const total = span(lane);
    for (let i = 0; i < lane.count; i++) {
      const at = i * (lane.length + lane.gap) + lane.offset;
      yield (((at % total) + total) % total) - lane.length;
    }
  }

  const under = (lane, x, slack) => {
    for (const left of pieces(lane)) {
      if (x > left - slack && x < left + lane.length + slack) {
        return true;
      }
    }
    return false;
  };

  function hop(name) {
    const [dx, dy] = VECTORS[name];
    const row = traveller.row + dy;
    let x = traveller.x + dx * CELL;
    if (row < TOP_GATE || row > BOTTOM_GATE) {
      return;
    }
    if (row === TOP_GATE || row === BOTTOM_GATE) {
      const door = gate.column * CELL + CELL / 2;
      if (row !== gate.row || Math.abs(x - door) > 17) {
        traveller.squash = 0.8;
        sfx('step');
        return;
      }
      x = door;
    }
    if (lanes.get(row)?.kind !== 'tray') {
      x = Math.round((x - 15) / CELL) * CELL + 15;
      if (x < 0 || x > 360) {
        return;
      }
    }
    Object.assign(traveller, { from: { x: traveller.x, row: traveller.row }, x, row, t: 0, look: dx * 1.2 });
    sfx('hop');
    const towards = gate.row === TOP_GATE ? row < progress : row > progress;
    if (towards) {
      progress = row;
      game.score += 10;
    }
  }

  function board() {
    const bonus = Math.ceil(clock) * 10;
    game.score += 200 + bonus;
    flights++;
    const x = gate.column * CELL + 15;
    fx.label(`${200 + bonus}`, x, gate.row * CELL + (gate.row === TOP_GATE ? 34 : -6), '#e8b83c', INK);
    fx.burst(x, gate.row * CELL + 15, '#e8b83c', 20, 130);
    if (flights >= FLIGHTS) {
      game.score += 500 * game.level;
      sfx('level');
      fx.label('Embarque completo', 180, 235, '#fff', INK);
      pause = 1.9;
      return;
    }
    sfx('chime', flights);
    progress = gate.row;
    call(gate.row === TOP_GATE ? BOTTOM_GATE : TOP_GATE);
  }

  function lose(reason) {
    game.lives--;
    sfx('hurt');
    fx.shake = 9;
    fx.label(reason, traveller.x, traveller.row * CELL, '#fff', '#e4422e');
    const y = traveller.row * CELL + 15;
    ['#e4422e', ...STICKERS].forEach((colour) => fx.burst(traveller.x, y, colour, 8, 150));
    if (game.lives <= 0) {
      game.over = true;
      return;
    }
    place(gate.row === TOP_GATE ? BOTTOM_GATE - 1 : TOP_GATE + 1);
    if (gate.row === BOTTOM_GATE) {
      // Coming back from upstairs restarts at the median, on firm ground.
      place(MEDIAN);
    }
    clock = allowance();
    pause = 0.7;
  }

  game.update = (dt, input) => {
    time += dt;
    fx.update(dt);
    // Look a little ahead, towards the open gate
    camera.follow(traveller.row * CELL + 15 + (gate.row === TOP_GATE ? -45 : 45), dt);
    for (const lane of lanes.values()) {
      lane.offset += lane.dir * lane.speed * dt;
      if (lane.flip > 0) {
        lane.flip -= dt;
        if (lane.flip <= 0) {
          lane.dir *= -1;
          lane.flip = 0;
        }
      }
    }
    if (game.over) {
      return;
    }
    if (pause > 0) {
      pause -= dt;
      if (pause <= 0 && flights >= FLIGHTS) {
        game.level++;
        load();
      }
      return;
    }
    traveller.squash = lerp(traveller.squash, 1, Math.min(1, dt * 12));
    if (traveller.t < 1) {
      traveller.t = Math.min(1, traveller.t + dt / 0.11);
      if (traveller.t === 1) {
        traveller.squash = 0.82;
      }
    }
    const wanted = input.taps.findLast((name) => name in VECTORS) ?? traveller.queued;
    if (wanted && traveller.t > 0.7) {
      traveller.queued = null;
      hop(wanted);
    } else if (wanted) {
      traveller.queued = wanted;
    }
    clock -= dt;
    if (clock <= 0) {
      lose('Vuelo cerrado');
      return;
    }
    if (game.level > 1) {
      turnover -= dt;
      if (turnover <= 0) {
        turnover = Math.max(4, 9 - game.level * 0.6);
        pickFrom([...lanes.values()].filter((lane) => lane.kind === 'tray' && !lane.flip)).flip = 1.6;
        sfx('warn');
      }
    }
    const lane = lanes.get(traveller.row);
    if (lane?.kind === 'tray') {
      traveller.x += lane.dir * lane.speed * dt;
      if (traveller.from) {
        traveller.from.x += lane.dir * lane.speed * dt;
      }
      if (traveller.x < 4 || traveller.x > 356) {
        lose('Extraviada');
        return;
      }
      if (traveller.t === 1 && !under(lane, traveller.x, 6)) {
        lose('Al foso');
        return;
      }
    } else if (lane && traveller.t > 0.45 && under(lane, traveller.x, 6)) {
      lose('Choque');
      return;
    }
    if (stamp && stamp.row === traveller.row && Math.abs(stamp.x - traveller.x) < 18) {
      game.score += 250;
      stamps++;
      if (stamps % 4 === 0) {
        game.lives++;
        fx.label('Vida extra', stamp.x, stamp.row * CELL, '#fff', '#e4422e');
        sfx('chime', 6);
      } else {
        fx.label(`Sello ${stamps % 4}/4`, stamp.x, stamp.row * CELL, '#e8b83c', INK);
        sfx('pick');
      }
      stamp = null;
    }
    if (traveller.t === 1 && traveller.row === gate.row) {
      board();
    }
  };

  function drawGates(ctx, row) {
    const top = row === TOP_GATE;
    ctx.fillStyle = INK;
    ctx.fillRect(0, top ? 0 : 420, 360, 60);
    GATES.forEach((column, i) => {
      const x = column * CELL;
      const open = gate.row === row && gate.column === column;
      const glow = open && Math.sin(time * 9) > -0.3;
      box(ctx, x - 5, top ? 27 : 419, 40, 34, 4, open ? '#e8b83c' : '#2d4a52');
      box(ctx, x, top ? 30 : 420, 30, 30, 2, open ? '#fff6d6' : '#1b333a');
      if (open) {
        const y = top ? 45 : 435;
        const tip = top ? -8 : 8;
        const slide = Math.sin(time * 7) * 2;
        shape(ctx, [x + 15, y + tip + slide, x + 23, y + slide, x + 7, y + slide], '#e4422e');
      } else {
        line(ctx, [x + 15, top ? 31 : 421, x + 15, top ? 59 : 449], '#2d4a52', 2);
      }
      text(ctx, `${top ? 'A' : 'B'}${i + 1}`, x + 15, top ? 14 : 465, 13, glow ? '#e8b83c' : '#77919a');
    });
  }

  game.draw = (ctx) => {
    ctx.save();
    ctx.save();
    ctx.translate(0, -camera.y);
    ctx.fillStyle = '#b9c4c2';
    ctx.fillRect(0, 0, 360, 480);
    fx.applyShake(ctx);
    // Sorting pit
    ctx.fillStyle = '#16292f';
    ctx.fillRect(0, 60, 360, 150);
    // Hall floor
    for (let row = MEDIAN; row <= 13; row++) {
      for (let column = 0; column < 12; column++) {
        ctx.fillStyle = (row + column) % 2 ? '#b9c4c2' : '#aeb9b7';
        ctx.fillRect(column * CELL, row * CELL, CELL, CELL);
      }
    }
    ctx.fillStyle = '#e8b83c';
    ctx.fillRect(0, 210, 360, 4);
    for (const row of [8, 9, 10, 11, 12, 13]) {
      ctx.setLineDash([10, 12]);
      line(ctx, [0, row * CELL, 360, row * CELL], '#929e9c', 1.6);
      ctx.setLineDash([]);
    }
    for (const lane of lanes.values()) {
      const y = lane.row * CELL + 15;
      if (lane.kind === 'tray') {
        const warn = lane.flip > 0 && Math.sin(time * 24) > 0;
        line(ctx, [0, y - 9, 360, y - 9], warn ? '#e8b83c' : '#33525b', 2);
        line(ctx, [0, y + 9, 360, y + 9], warn ? '#e8b83c' : '#33525b', 2);
      }
      for (const left of pieces(lane)) {
        if (left > 360) {
          continue;
        }
        if (lane.kind === 'tray') {
          box(ctx, left, y - 11, lane.length, 25, 6, '#0b1a1e');
          box(ctx, left, y - 13, lane.length, 25, 6, '#e6e9e6');
          box(ctx, left + 4, y - 9, lane.length - 8, 17, 4, '#aebbba');
          for (let i = 0; i < 3; i++) {
            const cx = left + lane.length / 2 + (i - 1) * 14;
            line(ctx, [cx - 3 * lane.dir, y - 5, cx + 2 * lane.dir, y - 0.5, cx - 3 * lane.dir, y + 4], '#e6e9e6', 2.4);
          }
        } else if (lane.kind === 'tug') {
          drawTug(ctx, left, y, lane.length, lane.dir, lane.row === 10 ? '#4d6a8a' : '#c98a35', time);
        } else {
          drawPolisher(ctx, left, y, lane.length, lane.dir, time);
        }
      }
    }
    if (stamp) {
      const y = stamp.row * CELL + 15 + Math.sin(time * 5) * 2;
      box(ctx, stamp.x - 8, y - 9, 16, 18, 2, '#fff');
      box(ctx, stamp.x - 6, y - 7, 12, 14, 1, '#4d6a8a');
      text(ctx, '★', stamp.x, y, 9, '#e8b83c');
    }
    drawGates(ctx, TOP_GATE);
    drawGates(ctx, BOTTOM_GATE);
    if (!game.over) {
      const { t, from } = traveller;
      const x = from ? lerp(from.x, traveller.x, t) : traveller.x;
      const y = (from ? lerp(from.row, traveller.row, t) : traveller.row) * CELL + 15;
      drawCase(ctx, x, y, {
        lift: Math.sin(t * Math.PI) * 9,
        squash: traveller.squash,
        look: traveller.look * (1 - t * 0.6),
        blink: time % 3.4 < 0.12,
        late: clock < allowance() * 0.3,
      });
    }
    fx.draw(ctx);
    ctx.restore();
    // Time to departure
    const share = clamp(clock / allowance(), 0, 1);
    const bar = clamp((gate.row === TOP_GATE ? 61 : 415) - camera.y, 0, view.h - 5);
    box(ctx, 0, bar, 360 * share, 5, 0, share < 0.3 ? '#e4422e' : '#e8b83c');
    camera.point(ctx, gate.column * CELL + 15, gate.row * CELL + 15, '#e8b83c', INK);
    if (pause > 0 && flights === 0 && game.lives > 0) {
      text(ctx, `Terminal ${game.level}`, 180, view.h / 2 - 14, 30, '#fff', INK);
      text(ctx, 'Ve a la puerta iluminada', 180, view.h / 2 + 16, 15, '#e8b83c', INK);
    }
    ctx.restore();
  };

  Object.defineProperty(game, 'goalText', { get: () => `${Math.min(flights, FLIGHTS)}/${FLIGHTS}` });

  let wait = 0;
  game.think = (input) => {
    wait -= 1 / 60;
    if (wait > 0 || traveller.t < 1 || pause > 0) {
      return;
    }
    const door = gate.column * CELL + 15;
    const way = gate.row === TOP_GATE ? -1 : 1;
    /** Is this spot safe for the next moment? */
    const fine = (row, x, span = 0.4) => {
      const lane = lanes.get(row);
      if (!lane) {
        return true;
      }
      if (lane.kind === 'tray') {
        return x > 24 && x < 336 && under(lane, x, -9);
      }
      for (let t = 0; t <= span; t += 0.05) {
        if (under(lane, x - lane.dir * lane.speed * t, 12)) {
          return false;
        }
      }
      return true;
    };
    const { x, row } = traveller;
    const here = lanes.get(row);
    const next = row + way;
    const go = (name) => {
      input.taps.push(name);
      wait = 0.14;
    };
    const sideways = door < x ? 'left' : 'right';
    const ahead = way < 0 ? 'up' : 'down';
    if (next === gate.row) {
      if (Math.abs(x - door) < 15) {
        go(ahead);
        return;
      }
      const sx = x + (door < x ? -CELL : CELL);
      const drifting = here?.kind === 'tray' && Math.sign(door - x) === here.dir;
      if (!drifting && fine(row, sx)) {
        go(sideways);
        return;
      }
      if (here?.kind === 'tray' && !drifting && fine(row - way, x)) {
        go(way < 0 ? 'down' : 'up');
        wait = 0.5;
        return;
      }
    } else if (fine(next, x, 0.55)) {
      go(ahead);
      return;
    }
    const drift = here?.kind === 'tray' ? here.dir * here.speed * 0.3 : 0;
    if (!fine(row, x, 0.3) || x + drift < 24 || x + drift > 336) {
      const escape = [
        ['left', x - CELL, row],
        ['right', x + CELL, row],
        [ahead, x, next],
        [way < 0 ? 'down' : 'up', x, row - way],
      ].find(([, ex, er]) => er > TOP_GATE && er < BOTTOM_GATE && ex > 10 && ex < 350 && fine(er, ex));
      if (escape) {
        go(escape[0]);
      }
    } else if (!here && Math.abs(door - x) > 40 && row === MEDIAN) {
      go(sideways);
      wait = 0.3;
    }
  };

  load();
  return game;
}

export default {
  slug: 'carry-on',
  title: 'Equipaje de mano',
  wide: { w: 360, h: 270 },
  swipe: true,
  song: songs,
  createGame,
  portrait(ctx, time) {
    const beat = (time * 0.7) % 1;
    ctx.save();
    ctx.scale(1.5, 1.5);
    drawCase(ctx, 0, 0, {
      lift: Math.sin(Math.min(1, beat * 2) * Math.PI) * 5,
      look: Math.sin(time * 0.6) * 0.8,
      blink: beat > 0.94,
    });
    ctx.restore();
  },
};
