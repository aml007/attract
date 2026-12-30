import { createInput } from './input.js';
import { silent } from './audio.js';
import { STEP, TALL } from './stage.js';

/** A game that plays itself, the way machines did while they waited for a player. */
export function createDemo(definition, warmUp = 8, view = TALL) {
  let game;
  let input;
  let rest;
  const restart = () => {
    game = definition.createGame({ sfx: silent, view });
    input = createInput();
    rest = 2;
  };
  const update = (dt) => {
    if (game.over && (rest -= dt) <= 0) {
      restart();
    }
    if (!game.over) {
      game.think(input);
    }
    game.update(dt, input);
    input.endStep();
  };
  restart();
  for (let t = 0; t < warmUp; t += STEP) {
    update(STEP);
  }
  return { update, draw: (ctx) => game.draw(ctx) };
}
