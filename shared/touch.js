const DEAD_ZONE = 12;
const LEASH = 30;
const HOP = 24;

/**
 * Touch area under the screen. The finger can land anywhere: directions are measured from where it lands.
 * steer: the direction lasts while the finger is down, and a tap on one side also turns.
 * hop: every stroke or tap is one jump, and a long stroke gives several.
 */
export function bindZone(zone, input, mode) {
  let finger = null;
  let current = null;

  const show = (name) => (zone.dataset.dir = name ?? '');
  const buzz = () => navigator.vibrate?.(8);

  function hold(name) {
    if (name === current) {
      return;
    }
    if (current) {
      input.release(current);
    }
    current = name;
    show(name);
    if (name) {
      input.press(name);
      buzz();
    }
  }

  function tap(name) {
    input.tap(name);
    show(name);
    buzz();
  }

  /** The axis in use needs less travel to win, so a slightly crooked thumb does not change direction. */
  function direction(x, y) {
    const sideways = current === 'left' || current === 'right';
    const bias = !current ? 1 : sideways ? 1.35 : 1 / 1.35;
    if (Math.abs(x) * bias > Math.abs(y)) {
      return x < 0 ? 'left' : 'right';
    }
    return y < 0 ? 'up' : 'down';
  }

  zone.addEventListener('pointerdown', (event) => {
    event.preventDefault();
    if (finger) {
      return;
    }
    zone.setPointerCapture(event.pointerId);
    finger = { id: event.pointerId, x: event.clientX, y: event.clientY, moved: false };
    const box = zone.getBoundingClientRect();
    zone.style.setProperty('--x', `${event.clientX - box.left}px`);
    zone.style.setProperty('--y', `${event.clientY - box.top}px`);
    zone.classList.add('touched');
  });

  zone.addEventListener('pointermove', (event) => {
    if (finger?.id !== event.pointerId) {
      return;
    }
    const x = event.clientX - finger.x;
    const y = event.clientY - finger.y;
    const reach = Math.hypot(x, y);
    const box = zone.getBoundingClientRect();
    zone.style.setProperty('--x', `${event.clientX - box.left}px`);
    zone.style.setProperty('--y', `${event.clientY - box.top}px`);
    if (mode === 'hop') {
      if (reach > HOP) {
        tap(direction(x, y));
        Object.assign(finger, { x: event.clientX, y: event.clientY, moved: true });
      }
      return;
    }
    if (reach > DEAD_ZONE) {
      finger.moved = true;
      hold(direction(x, y));
    }
    // The centre trails behind the finger, so turning back never needs a long way.
    if (reach > LEASH) {
      finger.x += x * (1 - LEASH / reach);
      finger.y += y * (1 - LEASH / reach);
    }
  });

  for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) {
    zone.addEventListener(type, (event) => {
      if (finger?.id !== event.pointerId) {
        return;
      }
      if (type === 'pointerup' && !finger.moved) {
        const box = zone.getBoundingClientRect();
        tap(direction((event.clientX - box.left) / box.width - 0.5, (event.clientY - box.top) / box.height - 0.5));
      }
      finger = null;
      zone.classList.remove('touched');
      hold(null);
    });
  }
}

const RUN = 8;
const TRAIL = 14;
const FLICK = 18;
const EASE_BACK = 10;
const SETTLE = 260;

/**
 * One-thumb control for running and jumping. Sideways and up-down are read apart, so an upward flick
 * keeps the run going. Slow drifting is forgiven: only quick strokes count as up or down. A tap is a jump.
 */
export function bindRunner(zone, input) {
  let finger = null;
  let across = null;
  let along = null;

  function set(previous, name) {
    if (previous !== name) {
      if (previous) {
        input.release(previous);
      }
      if (name) {
        input.press(name);
        navigator.vibrate?.(8);
      }
    }
    return name;
  }

  function mark(x, y) {
    const box = zone.getBoundingClientRect();
    zone.style.setProperty('--x', `${x - box.left}px`);
    zone.style.setProperty('--y', `${y - box.top}px`);
    zone.dataset.dir = along ?? across ?? '';
  }

  function jump() {
    input.tap('action');
    navigator.vibrate?.(8);
  }

  zone.addEventListener('pointerdown', (event) => {
    event.preventDefault();
    if (finger) {
      jump();
      return;
    }
    const { pointerId: id, clientX: x, clientY: y, timeStamp: time } = event;
    zone.setPointerCapture(id);
    finger = { id, x, y, peak: y, time, start: time, moved: false };
    zone.classList.add('touched');
    mark(x, y);
  });

  zone.addEventListener('pointermove', (event) => {
    if (finger?.id !== event.pointerId) {
      return;
    }
    const { clientX: x, clientY: y, timeStamp: time } = event;
    const sideways = x - finger.x;
    if (Math.abs(sideways) > RUN) {
      finger.moved = true;
      across = set(across, sideways < 0 ? 'left' : 'right');
      // The centre stays close behind, so turning round takes a short stroke
      finger.x = x - Math.sign(sideways) * Math.min(Math.abs(sideways), TRAIL);
    }
    if (along) {
      // Stays up or down until the thumb clearly comes back
      const up = along === 'up';
      finger.peak = up ? Math.min(finger.peak, y) : Math.max(finger.peak, y);
      if (Math.abs(y - finger.peak) > EASE_BACK) {
        along = set(along, null);
        finger.y = y;
      }
    } else {
      finger.y += (y - finger.y) * Math.min(1, (time - finger.time) / SETTLE);
      if (Math.abs(y - finger.y) > FLICK) {
        finger.moved = true;
        finger.peak = y;
        along = set(along, y < finger.y ? 'up' : 'down');
      }
    }
    finger.time = time;
    mark(x, y);
  });

  for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) {
    zone.addEventListener(type, (event) => {
      if (finger?.id !== event.pointerId) {
        return;
      }
      if (type === 'pointerup' && !finger.moved && event.timeStamp - finger.start < 350) {
        jump();
      }
      finger = null;
      across = set(across, null);
      along = set(along, null);
      zone.classList.remove('touched');
      zone.dataset.dir = '';
    });
  }
}
