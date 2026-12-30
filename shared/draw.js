import { TALL } from './stage.js';

export const DISPLAY = '"Dela Gothic One", "Arial Black", sans-serif';
export const TAU = Math.PI * 2;

export const clamp = (value, low, high) => Math.max(low, Math.min(high, value));
export const lerp = (a, b, t) => a + (b - a) * t;
export const pickFrom = (list, random = Math.random) => list[Math.floor(random() * list.length)];

export function box(ctx, x, y, w, h, radius, fill) {
  ctx.fillStyle = fill;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, radius);
  ctx.fill();
}

export function disc(ctx, x, y, radius, fill) {
  ctx.fillStyle = fill;
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, TAU);
  ctx.fill();
}

export function shape(ctx, points, fill) {
  ctx.fillStyle = fill;
  ctx.beginPath();
  for (let i = 0; i < points.length; i += 2) {
    ctx.lineTo(points[i], points[i + 1]);
  }
  ctx.closePath();
  ctx.fill();
}

export function line(ctx, points, stroke, width) {
  ctx.strokeStyle = stroke;
  ctx.lineWidth = width;
  ctx.beginPath();
  for (let i = 0; i < points.length; i += 2) {
    ctx.lineTo(points[i], points[i + 1]);
  }
  ctx.stroke();
}

export function text(ctx, value, x, y, size, fill, outline = null) {
  ctx.font = `${size}px ${DISPLAY}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  if (outline) {
    ctx.strokeStyle = outline;
    ctx.lineWidth = size * 0.3;
    ctx.strokeText(value, x, y);
  }
  ctx.fillStyle = fill;
  ctx.fillText(value, x, y);
}

/** Follows a player through a level taller than the view. */
export class Camera {
  y = 0;

  constructor(view, height) {
    this.view = view;
    this.height = height;
  }

  follow(focus, dt) {
    const goal = clamp(focus - this.view.h / 2, 0, this.height - this.view.h);
    this.y = clamp(lerp(this.y, goal, Math.min(1, dt * 5)), 0, this.height - this.view.h);
  }

  /** Little arrow at the edge for something that is out of sight. */
  point(ctx, x, y, fill, outline) {
    const above = y < this.y;
    if (!above && y <= this.y + this.view.h) {
      return;
    }
    const edge = above ? 6 : this.view.h - 6;
    const way = above ? 1 : -1;
    ctx.strokeStyle = outline;
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(x, edge);
    ctx.lineTo(x + 11, edge + 13 * way);
    ctx.lineTo(x - 11, edge + 13 * way);
    ctx.closePath();
    ctx.stroke();
    ctx.fillStyle = fill;
    ctx.fill();
  }
}

/** Bits that fly off things, floating scores and screen shake. */
export class Effects {
  bits = [];
  labels = [];
  shake = 0;

  constructor(view = TALL) {
    this.view = view;
  }

  burst(x, y, colour, count = 10, speed = 90) {
    for (let i = 0; i < count; i++) {
      const angle = Math.random() * TAU;
      const pace = speed * (0.3 + Math.random() * 0.7);
      const life = 0.3 + Math.random() * 0.4;
      this.bits.push({ x, y, vx: Math.cos(angle) * pace, vy: Math.sin(angle) * pace, life, total: life, colour });
    }
  }

  label(value, x, y, colour = '#fff', outline = '#17132b') {
    this.labels.push({
      value,
      x: clamp(x, 30, this.view.w - 30),
      y: clamp(y, 20, this.view.h - 15),
      colour,
      outline,
      life: 0.9,
    });
  }

  update(dt) {
    this.shake = Math.max(0, this.shake - dt * 18);
    for (const bit of this.bits) {
      bit.life -= dt;
      bit.x += bit.vx * dt;
      bit.y += bit.vy * dt;
      bit.vy += 160 * dt;
    }
    for (const label of this.labels) {
      label.life -= dt;
      label.y -= 26 * dt;
    }
    this.bits = this.bits.filter((bit) => bit.life > 0);
    this.labels = this.labels.filter((label) => label.life > 0);
  }

  applyShake(ctx) {
    if (this.shake > 0) {
      ctx.translate((Math.random() - 0.5) * this.shake, (Math.random() - 0.5) * this.shake);
    }
  }

  draw(ctx) {
    for (const bit of this.bits) {
      const size = 1.5 + 4 * (bit.life / bit.total);
      ctx.fillStyle = bit.colour;
      ctx.fillRect(bit.x - size / 2, bit.y - size / 2, size, size);
    }
    for (const label of this.labels) {
      ctx.globalAlpha = Math.min(1, label.life * 3);
      text(ctx, label.value, label.x, label.y, 15, label.colour, label.outline);
      ctx.globalAlpha = 1;
    }
  }
}
