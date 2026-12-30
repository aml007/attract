# Attract

Five original arcade games in the spirit of the eighties, on one yellow wall. The machines play themselves until you pick one.

> _Attract mode_: what an arcade machine does while it waits for a player.

**Live:** https://aml007.github.io/attract/

| Game             | Genre               | Folder              | The twist                                                                  |
| ---------------- | ------------------- | ------------------- | -------------------------------------------------------------------------- |
| Candil           | Maze                | `games/lamplighter` | Walk around a whole block to light it and dazzle moths                     |
| Último tranvía   | Maze                | `games/last-tram`   | A cab at each end, and every passenger makes you longer                    |
| Campanario       | Climbing platformer | `games/belfry`      | Every hazard keeps time with the clock                                     |
| Perihelio        | Formation shooter   | `games/perihelion`  | Failing reactors overload their wingmen, and a mothership every five waves |
| Equipaje de mano | Lane crossing       | `games/carry-on`    | Each gate opens the next one on the opposite side                          |

Names, characters, levels, art and music are original. The interface is in Spanish; the code is in English.

## Stack

Plain HTML, CSS and JavaScript modules. No framework, no build step, no cookies, no tracking. Graphics are drawn on a canvas and sound is synthesised with the Web Audio API.

## Structure

```
index.html            Landing page
assets/               Styles, landing script, images and self-hosted fonts
shared/
  stage.js            Canvas and fixed-step loop
  input.js            Keyboard, swipes and dragging
  touch.js            Touch area under the screen
  audio.js            Sound effects and two-voice music
  draw.js             Drawing helpers and effects
  street-grid.js      Street networks, route finding and movement
  attract.js          Runs a game with its computer player
  play.js             Game page: states, score, pause and sound
  scores.js           High scores, kept in the browser
games/<game>/
  index.html          Game page
  game.js             Rules, drawing and computer player
tests/                Browser tests
```

Every game exports the same shape: `createGame({ sfx, view, level })` returns `update(dt, input)`, `draw(ctx)` and `think(input)`. `view` holds the drawing units, which turn wide on phones held sideways. `think` is the computer player used on the landing page and in the tests.

## Development

```sh
npm ci
npm start             # http://localhost:8080
npm run lint
npm run format:check
npx playwright install chromium
npm test
```

JavaScript modules need a server, so opening `index.html` directly from disk will not work.

## Deployment

The site is static and uses relative paths only. On GitHub: **Settings → Pages → Deploy from a branch → `main` / root**.

## Credits

Idea, direction and testing by Alberto M.L. Code written with Claude, by Anthropic.

Fonts are licensed under the SIL Open Font License; see `assets/fonts/licenses`.
