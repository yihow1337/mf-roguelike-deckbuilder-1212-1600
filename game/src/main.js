// Boot and frame loop: builds the run, wires input, picks the screen to draw each frame, and in
// screenshot mode freezes one fixed frame instead of animating.

// The run and its screens come first, then the parts that serve them: the import order here is
// also the order the game's source is listed in, engine and screens before plumbing.
import { createRun } from './run.js';
import { drawBattle } from './ui/battle_view.js';
import { drawMap } from './ui/map_view.js';
import { drawReward } from './ui/reward_view.js';
// input sits with the screens it reads: every screen it routes a click or a key to is above it
import { installInput } from './input.js';
import { drawShop } from './ui/shop_view.js';
import { drawEvent, drawRest } from './ui/room_view.js';
import { drawDeck, drawHelp } from './ui/deck_view.js';
import { drawDeath, drawTitle, drawVictory } from './ui/end_view.js';
import { seedFromUrl } from './rng.js';
import { createEffects } from './effects.js';
import { createAudio } from './audio.js';
import { applyShot } from './shots.js';

const canvas = document.getElementById('stage');
const ctx = canvas.getContext('2d', { alpha: false });
const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seed = seedFromUrl(window.location.search);

const fx = createEffects(seed);
const audio = createAudio(!shot);
const run = createRun(seed, fx, audio);
const view = {
  pointer: { x: -200, y: -200 },
  hoverCard: null,
  time: 0,
  deckPage: 0,
  mapIndex: 0,
  overlay: null,
};
const session = {
  run,
  view,
  fx,
  audio,
  regions: null,
  startRun() {
    run.begin();
    view.mapIndex = 0;
    view.overlay = null;
  },
  restart() {
    run.seed = (run.seed + 1) >>> 0;
    fx.clear();
    session.startRun();
  },
};

// A handle for the browser console: `sporelight.run` is the live run, so a curious player (or a
// test driving the page) can read the state the screens are drawn from.
window.sporelight = session;

/** Keeps the 1280×720 stage sharp and centred at whatever size the window is. */
function fitCanvas() {
  const ratio = Math.min(2, window.devicePixelRatio || 1);
  canvas.width = Math.round(1280 * ratio);
  canvas.height = Math.round(720 * ratio);
  const scale = Math.min(window.innerWidth / 1280, window.innerHeight / 720);
  canvas.style.width = `${Math.round(1280 * scale)}px`;
  canvas.style.height = `${Math.round(720 * scale)}px`;
  ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
  ctx.imageSmoothingEnabled = true;
}

/** Draws whichever screen the run is on, and returns its clickable rectangles. */
function drawScene() {
  switch (run.scene) {
    case 'battle':
      return drawBattle(ctx, run, run.combat, view);
    case 'map':
      return drawMap(ctx, run, view);
    case 'reward':
      return drawReward(ctx, run, view);
    case 'shop':
      return drawShop(ctx, run, view);
    case 'rest':
      return drawRest(ctx, run, view);
    case 'event':
      return drawEvent(ctx, run, view);
    case 'select':
      return drawDeck(ctx, run, view);
    case 'death':
      return drawDeath(ctx, run, view);
    case 'victory':
      return drawVictory(ctx, run, view);
    default:
      return drawTitle(ctx, run, view);
  }
}

function render() {
  const offset = fx.offset();
  ctx.save();
  ctx.translate(offset.x, offset.y);
  const regions = drawScene();
  fx.draw(ctx);
  ctx.restore();
  const flash = fx.flashLevel();
  if (flash > 0.01) {
    ctx.fillStyle = `rgba(255,255,255,${flash * 0.5})`;
    ctx.fillRect(0, 0, 1280, 720);
  }
  if (view.overlay === 'deck') session.regions = Object.assign({}, drawDeck(ctx, run, view), { overlay: true });
  else if (view.overlay === 'help') session.regions = drawHelp(ctx, run, view);
  else session.regions = regions;
}

let overTimer = 0;

function update(dt) {
  view.time += dt;
  fx.update(dt);
  if (run.scene === 'battle' && run.combat) {
    run.combat.update(dt);
    if (run.combat.phase === 'over') {
      overTimer += dt;
      if (overTimer > 0.85) {
        overTimer = 0;
        run.settleFight();
      }
    } else {
      overTimer = 0;
    }
  }
  if (run.scene === 'map' && view.mapIndex >= run.map.open.length) view.mapIndex = 0;
}

let last = 0;

function frame(now) {
  const dt = Math.min(0.05, last === 0 ? 1 / 60 : (now - last) / 1000);
  last = now;
  update(dt);
  render();
  window.requestAnimationFrame(frame);
}

async function boot() {
  fitCanvas();
  window.addEventListener('resize', () => {
    // Resizing the backing store wipes it, so a frozen screenshot frame has to be drawn again.
    fitCanvas();
    if (shot) render();
  });
  // Wait for the UI face, but never longer than a moment: a headless capture must not hang here.
  if (document.fonts && document.fonts.ready) {
    await Promise.race([
      document.fonts.ready.catch(() => null),
      new Promise((resolve) => window.setTimeout(resolve, 250)),
    ]);
  }
  if (shot) {
    view.time = applyShot(session, shot);
    render();
    // a second pass, so any layout the first frame measured is already warm
    render();
    document.title = `Sporelight — ${shot}`;
    return;
  }
  installInput(canvas, session);
  window.requestAnimationFrame(frame);
}

boot();
