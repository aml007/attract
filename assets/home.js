import { isMuted, play, setMuted, unlockAudio } from '../shared/audio.js';
import { createDemo } from '../shared/attract.js';
import { bestScore, formatScore } from '../shared/scores.js';
import { STEP, createStage } from '../shared/stage.js';

const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
const machines = [...document.querySelectorAll('.machine')];
const visible = new Set();
const views = [];

const watcher = new IntersectionObserver((entries) => {
  for (const entry of entries) {
    visible[entry.isIntersecting ? 'add' : 'delete'](entry.target);
  }
});

function addView(canvas, update, draw) {
  views.push({ canvas, stage: createStage(canvas), update, draw });
  watcher.observe(canvas);
}

await Promise.all([
  document.fonts?.load('20px "Dela Gothic One"').catch(() => {}),
  ...machines.map(async (machine, i) => {
    const { default: definition } = await import(`../games/${machine.dataset.game}/game.js`);
    const demo = createDemo(definition, 7 + i * 1.5);
    addView(machine.querySelector('canvas'), demo.update, demo.draw);
    addView(
      document.querySelector(`#${machine.dataset.game} canvas`),
      () => {},
      (ctx, time) => {
        ctx.clearRect(0, 0, 360, 480);
        ctx.translate(180, 240);
        ctx.scale(5.2, 5.2);
        definition.portrait(ctx, time);
      },
    );
  }),
]);

for (const label of document.querySelectorAll('[data-best]')) {
  const best = bestScore(label.dataset.best);
  if (best) {
    label.textContent = `Tu récord: ${formatScore(best)}`;
    label.hidden = false;
  }
}

function render(time) {
  for (const view of views) {
    if (visible.has(view.canvas)) {
      view.stage.resize();
      view.stage.render((ctx) => view.draw(ctx, time));
    }
  }
}

let last = performance.now();
let debt = 0;
let odd = false;
function tick(now) {
  requestAnimationFrame(tick);
  debt = Math.min(debt + (now - last) / 1000, 0.1);
  last = now;
  while (debt >= STEP) {
    debt -= STEP;
    views.forEach((view) => visible.has(view.canvas) && view.update(STEP));
  }
  // Half the frames are plenty for a shop window and kinder to batteries.
  odd = !odd;
  if (odd) {
    render(now / 1000);
  }
}

if (still) {
  const paint = () => requestAnimationFrame(() => render(0.4));
  setTimeout(paint, 60);
  addEventListener('scroll', paint, { passive: true });
  addEventListener('resize', paint);
  document.querySelector('.row').addEventListener('scroll', paint, { passive: true });
} else {
  requestAnimationFrame(tick);
}

// A click sends a coin from the pointer to the slot, then opens the game.
for (const machine of machines) {
  machine.addEventListener('click', (event) => {
    if (still || event.ctrlKey || event.metaKey || event.shiftKey || event.button) {
      return;
    }
    event.preventDefault();
    unlockAudio();
    play('coin');
    const slot = machine.querySelector('.slot').getBoundingClientRect();
    const box = machine.getBoundingClientRect();
    const from = event.clientX
      ? { x: event.clientX, y: event.clientY }
      : { x: box.left + box.width / 2, y: box.top + box.height / 2 };
    const to = { x: slot.left + slot.width / 2, y: slot.top + slot.height / 2 };
    const coin = document.createElement('span');
    coin.className = 'coin';
    document.body.append(coin);
    const at = (x, y, rest) => `translate(${x}px, ${y}px) translate(-50%, -50%) ${rest}`;
    const flight = coin.animate(
      [
        { transform: at(from.x, from.y, 'scale(.4)'), easing: 'ease-out' },
        {
          transform: at((from.x + to.x) / 2, Math.min(from.y, to.y) - 46, 'scale(1.15) rotateY(200deg)'),
          easing: 'ease-in',
        },
        { transform: at(to.x, to.y, 'scale(.8) rotateY(360deg)'), offset: 0.82 },
        { transform: at(to.x, to.y, 'scale(.8) rotateY(450deg)') },
      ],
      { duration: 620, fill: 'forwards' },
    );
    machine.classList.add('paid');
    flight.finished.then(() => {
      coin.remove();
      location.href = machine.href;
    });
  });
}
addEventListener('pageshow', () => machines.forEach((machine) => machine.classList.remove('paid')));

const sound = document.getElementById('sound');
const paintSound = () => {
  sound.setAttribute('aria-pressed', String(!isMuted()));
  sound.setAttribute('aria-label', isMuted() ? 'Activar el sonido' : 'Quitar el sonido');
};
sound.addEventListener('click', () => {
  setMuted(!isMuted());
  unlockAudio();
  play('pick');
  paintSound();
});
paintSound();
