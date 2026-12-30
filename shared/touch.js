const DEAD_ZONE = 12;
const LEASH = 30;
const HOP = 24;

/**
 * Touch area under the screen. The finger can land anywhere: directions are measured from where it lands.
 * hold: the direction lasts while the finger is down. steer: the same, and a tap on one side also turns.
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
      if (type === 'pointerup' && !finger.moved && mode !== 'hold') {
        const box = zone.getBoundingClientRect();
        tap(direction((event.clientX - box.left) / box.width - 0.5, (event.clientY - box.top) / box.height - 0.5));
      }
      finger = null;
      zone.classList.remove('touched');
      hold(null);
    });
  }
}
