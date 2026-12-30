import { expect, test } from '@playwright/test';

const GAMES = ['lamplighter', 'last-tram', 'belfry', 'counterform', 'carry-on'];

function collectErrors(page) {
  const errors = [];
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('response', (response) => response.status() >= 400 && errors.push(`${response.status()} ${response.url()}`));
  return errors;
}

test('the landing page shows five machines without sideways scroll', async ({ page }) => {
  const errors = collectErrors(page);
  await page.goto('/index.html');
  await expect(page.locator('.machine')).toHaveCount(GAMES.length);
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
  expect(overflow).toBeLessThanOrEqual(0);
  expect(errors).toEqual([]);
});

test('a click opens the machine', async ({ page }) => {
  await page.goto('/index.html');
  await page.waitForFunction(() => document.querySelector('.machine canvas').width !== 360);
  await page.locator('.machine').first().click();
  await expect(page).toHaveURL(/games\/lamplighter/);
});

for (const game of GAMES) {
  test(`${game}: starts, pauses, resumes and fits a phone`, async ({ page }) => {
    const errors = collectErrors(page);
    await page.goto(`/games/${game}/index.html`);
    await expect(page.locator('body')).toHaveAttribute('data-state', 'demo');
    await page.locator('#start').click();
    await expect(page.locator('#overlay')).toBeHidden();
    await page.keyboard.press('p');
    await expect(page.locator('#overlay-title')).toHaveText('En pausa');
    await page.keyboard.press('p');
    await expect(page.locator('#overlay')).toBeHidden();
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
    expect(overflow).toBeLessThanOrEqual(0);
    expect(errors).toEqual([]);
  });

  test(`${game}: the first level can be completed`, async ({ page }) => {
    await page.goto('/index.html');
    const best = await page.evaluate(async (slug) => {
      const { default: definition } = await import(`/games/${slug}/game.js`);
      const { createInput } = await import('/shared/input.js');
      let level = 1;
      for (let round = 0; round < 25 && level < 2; round++) {
        const play = definition.createGame({ sfx() {} });
        const input = createInput();
        for (let step = 0; step < 60 * 300 && !play.over && play.level < 2; step++) {
          play.think(input);
          play.update(1 / 60, input);
          input.endStep();
        }
        level = Math.max(level, play.level);
      }
      return level;
    }, game);
    expect(best).toBeGreaterThan(1);
  });
}
