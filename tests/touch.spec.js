import { expect, test } from '@playwright/test';

test.use({ hasTouch: true, isMobile: true, viewport: { width: 390, height: 700 } });

for (const mode of ['steer', 'hold', 'hop']) {
  test(`touch area: ${mode}`, async ({ page }) => {
    await page.goto('/index.html');
    const seen = await page.evaluate(async (kind) => {
      const { bindZone } = await import('/shared/touch.js');
      const { createInput } = await import('/shared/input.js');
      const zone = document.createElement('div');
      zone.style.cssText = 'position:fixed;left:0;top:0;width:300px;height:200px';
      zone.setPointerCapture = () => {};
      document.body.append(zone);
      const input = createInput();
      bindZone(zone, input, kind);
      const send = (type, x, y) =>
        zone.dispatchEvent(new PointerEvent(type, { pointerId: 1, clientX: x, clientY: y, cancelable: true }));
      send('pointerdown', 150, 100);
      for (let x = 150; x <= 210; x += 5) {
        send('pointermove', x, 100);
      }
      const right = { dir: input.dir, held: Boolean(input.held.right), taps: input.taps.length };
      for (let x = 210; x >= 155; x -= 5) {
        send('pointermove', x, 100);
      }
      const back = input.dir;
      send('pointerup', 155, 100);
      const released = !Object.values(input.held).some(Boolean);
      input.dir = null;
      send('pointerdown', 150, 20);
      send('pointerup', 150, 20);
      return { right, back, released, tapped: input.dir };
    }, mode);
    expect(seen.right.dir).toBe('right');
    expect(seen.right.held).toBe(mode !== 'hop');
    expect(seen.right.taps).toBe(mode === 'hop' ? 2 : 1);
    expect(seen.back).toBe('left');
    expect(seen.released).toBe(true);
    expect(seen.tapped).toBe(mode === 'hold' ? null : 'up');
  });
}
