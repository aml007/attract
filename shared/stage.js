export const WIDTH = 360;
export const HEIGHT = 480;
export const STEP = 1 / 60;

/** Keeps the canvas sharp at any size and always draws in 360 × 480 units. */
export function createStage(canvas) {
  const context = canvas.getContext('2d');
  const resize = () => {
    const ratio = Math.min(devicePixelRatio || 1, 2.5);
    const width = Math.max(1, Math.round(canvas.clientWidth * ratio));
    if (canvas.width !== width) {
      canvas.width = width;
      canvas.height = Math.round((width * HEIGHT) / WIDTH);
      return true;
    }
    return false;
  };
  resize();
  return {
    context,
    resize,
    render(draw) {
      const scale = canvas.width / WIDTH;
      context.setTransform(scale, 0, 0, scale, 0, 0);
      context.lineJoin = 'round';
      context.lineCap = 'round';
      draw(context);
    },
  };
}

/** Fixed-step loop, so games run at the same speed on every screen. */
export function createLoop(update, render) {
  let frame = null;
  let last = 0;
  let debt = 0;
  const tick = (now) => {
    frame = requestAnimationFrame(tick);
    debt = Math.min(debt + (now - last) / 1000, 0.1);
    last = now;
    while (debt >= STEP) {
      update(STEP);
      debt -= STEP;
    }
    render();
  };
  return {
    start() {
      if (frame === null) {
        last = performance.now();
        debt = 0;
        frame = requestAnimationFrame(tick);
      }
    },
    stop() {
      cancelAnimationFrame(frame);
      frame = null;
    },
  };
}
