import { expect, test } from '@playwright/test';

test.use({ hasTouch: true, isMobile: true, viewport: { width: 390, height: 700 } });

for (const mode of ['steer', 'hop']) {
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
    expect(seen.tapped).toBe('up');
  });
}

for (const game of ['lamplighter', 'last-tram', 'belfry', 'umbra', 'carry-on']) {
  test(`${game}: the sideways layout is large and nothing overlaps the screen`, async ({ page }) => {
    await page.setViewportSize({ width: 740, height: 340 });
    await page.goto(`/games/${game}/index.html`);
    await page.locator('#start').click();
    const screen = await page.locator('#screen').boundingBox();
    expect(screen.width).toBeGreaterThan(420);
    expect(screen.y + screen.height).toBeLessThanOrEqual(340);
    const area = await page.locator('.zone, .strip').boundingBox();
    expect(area.x).toBeGreaterThanOrEqual(screen.x + screen.width);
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

test('one thumb is enough to run, jump and stop', async ({ page }) => {
  await page.goto('/index.html');
  const seen = await page.evaluate(async () => {
    const { bindRunner } = await import('/shared/touch.js');
    const { createInput } = await import('/shared/input.js');
    const zone = document.createElement('div');
    zone.style.cssText = 'position:fixed;left:0;top:0;width:300px;height:200px';
    zone.setPointerCapture = () => {};
    document.body.append(zone);
    const input = createInput();
    bindRunner(zone, input);
    const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
    const send = (type, x, y) =>
      zone.dispatchEvent(new PointerEvent(type, { pointerId: 1, clientX: x, clientY: y, cancelable: true }));
    send('pointerdown', 100, 150);
    for (let i = 1; i <= 10; i++) {
      send('pointermove', 100 + i * 4, 150 - i * 2);
      await wait(40);
    }
    const running = { right: Boolean(input.held.right), up: Boolean(input.held.up) };
    for (let i = 1; i <= 6; i++) {
      send('pointermove', 140, 130 - i * 8);
      await wait(8);
    }
    const jumping = { right: Boolean(input.held.right), up: Boolean(input.held.up) };
    send('pointerup', 140, 82);
    const stopped = !Object.values(input.held).some(Boolean);
    input.endStep();
    send('pointerdown', 100, 100);
    send('pointerup', 100, 100);
    return { running, jumping, stopped, tap: [...input.taps] };
  });
  expect(seen.running).toEqual({ right: true, up: false });
  expect(seen.jumping).toEqual({ right: true, up: true });
  expect(seen.stopped).toBe(true);
  expect(seen.tap).toEqual(['action']);
});

test('Campanario can be cleared with one clumsy thumb', async ({ page }) => {
  await page.goto('/index.html');
  const cleared = await page.evaluate(async () => {
    const { default: definition } = await import('/games/belfry/game.js');
    const { createInput } = await import('/shared/input.js');
    let wins = 0;
    for (let round = 0; round < 12; round++) {
      const play = definition.createGame({ sfx() {} });
      const wish = createInput();
      const input = createInput();
      const queue = [];
      for (let step = 0; step < 60 * 240 && !play.over && play.level < 2; step++) {
        // The thumb reacts a tenth of a second late and never holds the jump
        play.think(wish);
        queue.push({ held: { ...wish.held }, tap: wish.taps.includes('action') });
        wish.endStep();
        const late = queue.length > 6 + (round % 3) ? queue.shift() : null;
        if (late) {
          for (const name of ['left', 'right', 'up', 'down']) {
            if (late.held[name] && !input.held[name]) {
              input.press(name);
            } else if (!late.held[name]) {
              input.release(name);
            }
          }
          if (late.tap) {
            input.tap('action');
          }
        }
        play.update(1 / 60, input);
        input.endStep();
      }
      wins += play.level > 1 ? 1 : 0;
    }
    return wins;
  });
  expect(cleared).toBeGreaterThanOrEqual(6);
});
