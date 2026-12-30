import { OPPOSITE, VECTORS } from './input.js';

const SWAPPED = { left: 'up', up: 'left', right: 'down', down: 'right' };

/** A wide view draws the same map with rows and columns swapped, so directions swap too. */
export const swapAxes = (dir) => SWAPPED[dir] ?? dir;

export const DIRECTIONS = Object.keys(VECTORS);

/**
 * A network of one-tile streets around rectangular blocks.
 * Bands go from top to bottom: { h: rows, w: [block widths] }. Every street joins another, so there are no dead ends.
 */
export class StreetGrid {
  constructor(columns, rows, bands) {
    this.columns = columns;
    this.rows = rows;
    this.blocks = [];
    this.blockAt = new Array(columns * rows).fill(-1);
    let y = 1;
    for (const { h, w } of bands) {
      let x = 1;
      for (const width of w) {
        const id = this.blocks.length;
        this.blocks.push({ id, x, y, w: width, h });
        for (let row = y; row < y + h; row++) {
          this.blockAt.fill(id, this.index(x, row), this.index(x + width, row));
        }
        x += width + 1;
      }
      y += h + 1;
    }
    this.streets = this.blockAt.flatMap((block, i) => (block < 0 ? [i] : []));
    for (const block of this.blocks) {
      block.edge = this.streets.filter((i) => {
        const [cx, cy] = this.cell(i);
        return cx >= block.x - 1 && cx <= block.x + block.w && cy >= block.y - 1 && cy <= block.y + block.h;
      });
    }
  }

  index(x, y) {
    return y * this.columns + x;
  }

  cell(i) {
    return [i % this.columns, Math.floor(i / this.columns)];
  }

  isStreet(x, y) {
    return x >= 0 && y >= 0 && x < this.columns && y < this.rows && this.blockAt[this.index(x, y)] < 0;
  }

  exits(x, y) {
    return DIRECTIONS.filter((dir) => this.isStreet(x + VECTORS[dir][0], y + VECTORS[dir][1]));
  }

  /** First direction of the shortest way to a goal. With noReverse, a vehicle can only carry on or turn. */
  route(x, y, isGoal, { avoid = () => false, facing = null, noReverse = false } = {}) {
    const queue = [];
    const seen = new Set();
    const expand = (cx, cy, heading, first, depth) => {
      for (const dir of this.exits(cx, cy)) {
        if (noReverse && heading && dir === OPPOSITE[heading]) {
          continue;
        }
        const nx = cx + VECTORS[dir][0];
        const ny = cy + VECTORS[dir][1];
        const key = noReverse ? `${nx},${ny},${dir}` : this.index(nx, ny);
        if (!seen.has(key) && !avoid(nx, ny, depth + 1)) {
          seen.add(key);
          queue.push({ x: nx, y: ny, dir, first: first ?? dir, depth: depth + 1 });
        }
      }
    };
    expand(x, y, facing, null, 0);
    for (let i = 0; i < queue.length; i++) {
      const at = queue[i];
      if (isGoal(at.x, at.y)) {
        return at.first;
      }
      expand(at.x, at.y, at.dir, at.first, at.depth);
    }
    return null;
  }
}

/** Something that moves from the middle of one tile to the middle of the next. */
export class Walker {
  constructor(x, y, dir = null) {
    this.x = x;
    this.y = y;
    this.dir = dir;
    this.progress = 0;
  }

  get px() {
    return this.x + (this.dir ? VECTORS[this.dir][0] * this.progress : 0);
  }

  get py() {
    return this.y + (this.dir ? VECTORS[this.dir][1] * this.progress : 0);
  }

  turnBack() {
    if (this.dir) {
      this.x += VECTORS[this.dir][0];
      this.y += VECTORS[this.dir][1];
      this.progress = 1 - this.progress;
      this.dir = OPPOSITE[this.dir];
    }
  }

  /** choose() runs at each tile and returns the next direction, or null to stop. */
  advance(distance, choose) {
    if (!this.dir) {
      this.dir = choose(this);
      this.progress = 0;
    }
    if (!this.dir) {
      return;
    }
    this.progress += distance;
    while (this.dir && this.progress >= 1) {
      this.x += VECTORS[this.dir][0];
      this.y += VECTORS[this.dir][1];
      this.progress -= 1;
      this.dir = choose(this);
    }
    if (!this.dir) {
      this.progress = 0;
    }
  }
}
