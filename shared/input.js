const KEYS = {
  ArrowLeft: 'left',
  ArrowRight: 'right',
  ArrowUp: 'up',
  ArrowDown: 'down',
  KeyA: 'left',
  KeyD: 'right',
  KeyW: 'up',
  KeyS: 'down',
  Space: 'action',
};

export const VECTORS = { left: [-1, 0], right: [1, 0], up: [0, -1], down: [0, 1] };
export const OPPOSITE = { left: 'right', right: 'left', up: 'down', down: 'up' };

/**
 * State the games read on every step.
 * held: what is down now. taps: presses since the last step. dir: last direction asked for. drag: sideways travel.
 */
export function createInput() {
  return {
    held: {},
    taps: [],
    dir: null,
    drag: 0,
    press(name) {
      if (!this.held[name]) {
        this.taps.push(name);
      }
      this.held[name] = true;
      if (name in VECTORS) {
        this.dir = name;
      }
    },
    release(name) {
      this.held[name] = false;
    },
    tap(name) {
      this.taps.push(name);
      if (name in VECTORS) {
        this.dir = name;
      }
    },
    endStep() {
      this.taps.length = 0;
      this.drag = 0;
    },
    reset() {
      this.held = {};
      this.dir = null;
      this.endStep();
    },
  };
}

export function bindKeyboard(input, isActive) {
  addEventListener('keydown', (event) => {
    const name = KEYS[event.code];
    if (!name || !isActive() || event.ctrlKey || event.metaKey || event.altKey) {
      return;
    }
    event.preventDefault();
    if (!event.repeat) {
      input.press(name);
    }
  });
  addEventListener('keyup', (event) => KEYS[event.code] && input.release(KEYS[event.code]));
  addEventListener('blur', () => input.reset());
}

/** A pad that can be slid across without lifting the thumb. */
export function bindPad(pad, input) {
  let pointer = null;
  let current = null;
  const set = (name) => {
    if (name === current) {
      return;
    }
    if (current) {
      input.release(current);
    }
    current = name;
    pad.dataset.dir = name ?? '';
    if (name) {
      input.press(name);
      navigator.vibrate?.(8);
    }
  };
  const read = (event) => {
    const box = pad.getBoundingClientRect();
    const x = event.clientX - box.left - box.width / 2;
    const y = event.clientY - box.top - box.height / 2;
    if (Math.hypot(x, y) < box.width * 0.1) {
      return;
    }
    set(Math.abs(x) > Math.abs(y) ? (x < 0 ? 'left' : 'right') : y < 0 ? 'up' : 'down');
  };
  pad.addEventListener('pointerdown', (event) => {
    event.preventDefault();
    pointer = event.pointerId;
    pad.setPointerCapture(pointer);
    read(event);
  });
  pad.addEventListener('pointermove', (event) => event.pointerId === pointer && read(event));
  for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) {
    pad.addEventListener(type, (event) => {
      if (event.pointerId === pointer) {
        pointer = null;
        set(null);
      }
    });
  }
}

export function bindButton(button, input, name) {
  button.addEventListener('pointerdown', (event) => {
    event.preventDefault();
    button.setPointerCapture(event.pointerId);
    input.press(name);
    navigator.vibrate?.(8);
  });
  for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) {
    button.addEventListener(type, () => input.release(name));
  }
}

export function bindSwipe(surface, input) {
  let start = null;
  surface.addEventListener('pointerdown', (event) => {
    start = { id: event.pointerId, x: event.clientX, y: event.clientY };
  });
  surface.addEventListener('pointermove', (event) => {
    if (start?.id !== event.pointerId) {
      return;
    }
    const x = event.clientX - start.x;
    const y = event.clientY - start.y;
    if (Math.max(Math.abs(x), Math.abs(y)) > 22) {
      input.tap(Math.abs(x) > Math.abs(y) ? (x < 0 ? 'left' : 'right') : y < 0 ? 'up' : 'down');
      start.x = event.clientX;
      start.y = event.clientY;
    }
  });
  for (const type of ['pointerup', 'pointercancel']) {
    surface.addEventListener(type, () => (start = null));
  }
}

/** Relative dragging that fires while the finger is down. */
export function bindDrag(surface, input, unitsPerPixel) {
  let last = null;
  surface.addEventListener('pointerdown', (event) => {
    event.preventDefault();
    surface.setPointerCapture(event.pointerId);
    last = { id: event.pointerId, x: event.clientX };
    input.press('action');
  });
  surface.addEventListener('pointermove', (event) => {
    if (last?.id === event.pointerId) {
      input.drag += (event.clientX - last.x) * unitsPerPixel();
      last.x = event.clientX;
    }
  });
  for (const type of ['pointerup', 'pointercancel']) {
    surface.addEventListener(type, () => {
      last = null;
      input.release('action');
    });
  }
}
