/** Drawing units of the usual upright screen. Games may offer a wide view for phones held sideways. */
export const TALL = { w: 360, h: 480, wide: false };
export const STEP = 1 / 60;

/** Keeps the canvas sharp at any size and draws in the units of the view. */
export function createStage(canvas, view = TALL) {
  const context = canvas.getContext('2d');
  const resize = () => {
    const ratio = Math.min(devicePixelRatio || 1, 2.5);
    const width = Math.max(1, Math.round(canvas.clientWidth * ratio));
    const height = Math.round((width * view.h) / view.w);
    if (canvas.width !== width || canvas.height !== height) {
      canvas.width = width;
      canvas.height = height;
      return true;
    }
    return false;
  };
  resize();
  return {
    context,
    resize,
    render(draw) {
      const scale = canvas.width / view.w;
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
