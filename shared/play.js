import { createMusic, isMuted, play, setMuted, unlockAudio } from './audio.js';
import { createDemo } from './attract.js';
import { bindButton, bindDrag, bindKeyboard, bindSwipe, createInput } from './input.js';
import { bindZone } from './touch.js';
import { bestScore, formatScore, saveScore } from './scores.js';
import { TALL, createLoop, createStage } from './stage.js';

const $ = (id) => document.getElementById(id);
const slug = document.body.dataset.game;
const { default: definition } = await import(`../games/${slug}/game.js`);

const canvas = $('screen');
const view = { ...TALL };
const sideways = matchMedia('(hover: none) and (pointer: coarse) and (orientation: landscape) and (max-height: 560px)');
const fitView = () => Object.assign(view, sideways.matches ? { ...definition.wide, wide: true } : TALL);
fitView();
const stage = createStage(canvas, view);
const input = createInput();
const music = createMusic(definition.song);
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;

let state = 'demo';
let game = null;
const demo = createDemo(definition, 8, view);
const shown = {};

function show(id, value) {
  if (shown[id] !== value) {
    shown[id] = value;
    $(id).textContent = value;
  }
}

function refresh() {
  show('score', formatScore(game?.score ?? 0));
  show('best', formatScore(Math.max(bestScore(slug), game?.score ?? 0)));
  show('lives', String(game?.lives ?? 3));
  show('level', String(game?.level ?? 1));
  if (game?.goalText !== undefined) {
    show('goal', game.goalText);
  }
}

function setState(next) {
  state = next;
  document.body.dataset.state = next;
  $('overlay').hidden = next === 'playing';
  $('pause').disabled = next !== 'playing' && next !== 'paused';
  $('pause').setAttribute('aria-pressed', String(next === 'paused'));
  $('pause').setAttribute('aria-label', next === 'paused' ? 'Continuar' : 'Pausar');
  if (next === 'playing') {
    music.start();
  } else {
    music.stop();
  }
}

const FIRST_BONUS = 10000;
const NEXT_BONUS = 20000;
let bonusAt = FIRST_BONUS;

function sfx(name, value) {
  play(name, value);
  if (name === 'hurt') {
    navigator.vibrate?.(60);
  }
}

function rewardLife() {
  if (game.score >= bonusAt && !game.over) {
    bonusAt += NEXT_BONUS;
    game.lives++;
    play('chime', 6);
    $('lives').animate?.([{ scale: 1 }, { scale: 2 }, { scale: 1 }], { duration: 700, easing: 'ease-out' });
  }
}

function start(level = 1) {
  unlockAudio();
  play('start');
  game = definition.createGame({ sfx, view, level });
  bonusAt = FIRST_BONUS;
  input.reset();
  music.rewind();
  setState('playing');
  canvas.focus({ preventScroll: true });
}

function resume() {
  unlockAudio();
  input.reset();
  setState('playing');
  canvas.focus({ preventScroll: true });
}

function pause() {
  if (state === 'playing') {
    $('overlay-title').textContent = 'En pausa';
    $('overlay-text').textContent = `Llevas ${formatScore(game.score)} puntos.`;
    $('start').textContent = 'Continuar';
    $('restart').textContent = 'Empezar de nuevo';
    $('restart').hidden = false;
    setState('paused');
    $('start').focus({ preventScroll: true });
  }
}

let ending = 0;
function finish() {
  const record = saveScore(slug, game.score);
  play('over');
  $('overlay-title').textContent = record ? '¡Nuevo récord!' : 'Fin de la partida';
  $('overlay-text').textContent = `${formatScore(game.score)} puntos, nivel ${game.level}.`;
  $('start').textContent = 'Otra partida';
  $('restart').textContent = `Seguir en el nivel ${game.level}`;
  $('restart').hidden = game.level < 2;
  setState('over');
  $('start').focus({ preventScroll: true });
}

const loop = createLoop(
  (dt) => {
    if (state === 'playing') {
      game.update(dt, input);
      rewardLife();
      if (game.over && (ending += dt) > 1.1) {
        ending = 0;
        finish();
      }
    } else if (state === 'demo' && !still) {
      demo.update(dt);
    } else if (state === 'over') {
      game.update(dt, input);
    }
    input.endStep();
  },
  () => {
    stage.resize();
    stage.render((ctx) => (state === 'demo' ? demo : game).draw(ctx));
    if (state !== 'demo') {
      refresh();
    }
  },
);

$('start').addEventListener('click', () => (state === 'paused' ? resume() : start()));
$('restart').addEventListener('click', () => start(state === 'over' ? game.level : 1));
$('pause').addEventListener('click', () => (state === 'paused' ? resume() : pause()));

function paintSound() {
  $('sound').setAttribute('aria-pressed', String(!isMuted()));
  $('sound').setAttribute('aria-label', isMuted() ? 'Activar el sonido' : 'Quitar el sonido');
}
$('sound').addEventListener('click', () => {
  setMuted(!isMuted());
  unlockAudio();
  paintSound();
  if (state === 'playing') {
    canvas.focus({ preventScroll: true });
  }
});

bindKeyboard(input, () => state === 'playing');
addEventListener('keydown', (event) => {
  if (event.repeat || event.ctrlKey || event.metaKey) {
    return;
  }
  if (event.code === 'KeyP' || event.code === 'Escape') {
    if (state === 'paused') {
      resume();
    } else {
      pause();
    }
  } else if (event.code === 'KeyM') {
    $('sound').click();
  } else if (event.code === 'KeyR' && (state === 'paused' || state === 'over')) {
    start();
  }
});

if ($('zone')) {
  bindZone($('zone'), input, $('zone').dataset.mode);
}
if ($('jump')) {
  bindButton($('jump'), input, 'action');
}
if (definition.swipe) {
  bindSwipe(canvas, input);
}
if (definition.controls === 'drag') {
  const ratio = () => (view.w / canvas.clientWidth) * 1.25;
  bindDrag(canvas, input, ratio);
  bindDrag($('strip'), input, ratio);
}
sideways.addEventListener('change', () => {
  pause();
  fitView();
});

if (document.fullscreenEnabled) {
  $('full').hidden = false;
  $('full').addEventListener('click', () => {
    const change = document.fullscreenElement
      ? document.exitFullscreen()
      : document.documentElement.requestFullscreen({ navigationUI: 'hide' });
    change.catch(() => {});
  });
}
$('cabinet').addEventListener('contextmenu', (event) => event.preventDefault());

document.addEventListener('visibilitychange', () => {
  if (document.hidden) {
    pause();
    loop.stop();
  } else {
    loop.start();
  }
});
addEventListener('blur', pause);
addEventListener('pagehide', () => music.stop());

paintSound();
setState('demo');
refresh();
await document.fonts?.load('20px "Dela Gothic One"').catch(() => {});
loop.start();
