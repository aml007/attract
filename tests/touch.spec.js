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

for (const game of ['lamplighter', 'last-tram', 'belfry', 'fireworks', 'carry-on']) {
  test(`${game}: the sideways layout is large and nothing overlaps the screen`, async ({ page }) => {
    await page.setViewportSize({ width: 740, height: 340 });
    await page.goto(`/games/${game}/index.html`);
    await page.locator('#start').click();
    const screen = await page.locator('#screen').boundingBox();
    expect(screen.width).toBeGreaterThan(420);
    expect(screen.y + screen.height).toBeLessThanOrEqual(340);
    const area = await page.locator('.zone, .strip').boundingBox();
    expect(area.x).toBeGreaterThanOrEqual(screen.x + screen.width);
    if (game === 'belfry') {
      const jump = await page.locator('#jump').boundingBox();
      expect(jump.x + jump.width).toBeLessThanOrEqual(screen.x);
    }
  });
}

test('the tram can change direction with and without coaches', async ({ page }) => {
  await page.goto('/index.html');
  const problems = await page.evaluate(async () => {
    const { default: definition } = await import('/games/last-tram/game.js');
    const { createInput } = await import('/shared/input.js');
    const opposite = { left: 'right', right: 'left', up: 'down', down: 'up' };
    const canvas = document.createElement('canvas').getContext('2d');
    const failures = [];
    for (let round = 0; round < 12; round++) {
      const view = round % 2 ? { w: 480, h: 360, wide: true } : { w: 360, h: 480, wide: false };
      const play = definition.createGame({ sfx() {}, view });
      const input = createInput();
      try {
        for (let step = 0; step < 60 * 90 && !play.over; step++) {
          play.think(input);
          if (step % 97 === 0 && input.dir) {
            input.taps.push(opposite[input.dir]);
          }
          play.update(1 / 60, input);
          input.endStep();
          if (step % 30 === 0) {
            play.draw(canvas);
          }
        }
      } catch (error) {
        failures.push(error.message);
      }
    }
    return failures;
  });
  expect(problems).toEqual([]);
});
