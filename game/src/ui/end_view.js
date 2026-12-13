// The three screens that bookend a run: the title, the death that ends most descents, and the
// victory that ends a few. All three print the seed, so a good run can be played again.

import { COLORS } from './theme.js';
import { bar, glow, inside, panel, text } from './draw.js';
import { drawIcon } from './icons.js';
import { drawCreature, drawHero, drawRelicGlyph } from './art.js';
import { RELICS, relicById } from '../content/relics.js';
import { CARDS, resolveCard } from '../content/cards.js';
import { drawCard } from './card_view.js';
import { upgradeCount } from '../deck.js';
import { drawKeyHints } from './hud.js';

/** The title screen: the pitch, the controls and one button. */
export function drawTitle(ctx, run, view) {
  const regions = { buttons: [] };
  const g = ctx.createRadialGradient(640, 330, 60, 640, 380, 780);
  g.addColorStop(0, '#15243a');
  g.addColorStop(0.55, '#0b1220');
  g.addColorStop(1, '#05080e');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 1280, 720);
  for (let i = 0; i < 60; i++) {
    const x = (i * 211 + Math.sin(view.time * 0.3 + i) * 50) % 1280;
    const y = (i * 97 + view.time * 14) % 720;
    ctx.fillStyle = `rgba(155,255,138,${0.05 + (i % 6) * 0.03})`;
    ctx.beginPath();
    ctx.arc(x, y, 1.4 + (i % 3), 0, Math.PI * 2);
    ctx.fill();
  }

  glow(ctx, 640, 190, 300, 'rgba(155,255,138,0.16)', 1);
  text(ctx, 'SPORELIGHT', 640, 176, {
    size: 86, weight: 800, align: 'center', color: COLORS.text, title: true, letterSpacing: 12,
    shadow: 'rgba(155,255,138,0.55)', shadowSize: 34,
  });
  text(ctx, 'DESCENT OF THE HOLLOW BLOOM', 640, 214, {
    size: 22, weight: 800, align: 'center', color: COLORS.bloom, title: true, letterSpacing: 7,
  });
  // counted from the content tables, so the pitch cannot drift away from the game
  const pitch = `A roguelike deckbuilder: ${CARDS.length} cards, ${RELICS.length} relics, three depths of rooms and one lamp.`;
  text(ctx, pitch, 640, 250, {
    size: 17, weight: 600, align: 'center', color: COLORS.dim,
  });

  drawHero(ctx, 250, 450, 1.7, view.time, 0);
  drawCreature(ctx, 'bloomboss', 1040, 430, 1.1, view.time, 0);

  const cards = ['sporestrike', 'wardlight', 'kindle'].map((id) => resolveCard({ id, upgraded: false }));
  cards.forEach((card, index) => {
    drawCard(ctx, card, 520 + index * 124, 430, { scale: 0.92, angle: (index - 1) * 0.1, time: view.time });
  });

  const rect = { x: 500, y: 576, w: 280, h: 62 };
  const hot = inside(rect, view.pointer.x, view.pointer.y);
  panel(ctx, rect.x, rect.y, rect.w, rect.h, {
    fill: hot ? 'rgba(155,255,138,0.22)' : 'rgba(16,26,40,0.95)',
    stroke: COLORS.bloom, radius: 14, lineWidth: hot ? 3 : 2, glow: 'rgba(155,255,138,0.3)',
  });
  text(ctx, 'BEGIN THE DESCENT', rect.x + rect.w / 2, rect.y + 39, {
    size: 24, weight: 800, align: 'center', color: COLORS.bloom, title: true, letterSpacing: 2.4,
  });
  regions.buttons.push({ id: 'start', rect });
  text(ctx, `seed ${run.seed}  ·  keyboard and mouse  ·  press H for the rules`, 640, 662, {
    size: 15, weight: 600, align: 'center', color: COLORS.faint,
  });
  drawKeyHints(ctx, [{ key: 'ENTER', label: 'begin' }, { key: 'H', label: 'how to play' }]);
  return regions;
}

/** Death: the lamp goes out, and the run is summed up. */
export function drawDeath(ctx, run, view) {
  const regions = { buttons: [] };
  const g = ctx.createRadialGradient(640, 300, 40, 640, 360, 740);
  g.addColorStop(0, '#2a1018');
  g.addColorStop(0.55, '#10101c');
  g.addColorStop(1, '#05070c');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 1280, 720);
  text(ctx, 'THE LAMP GOES OUT', 640, 150, {
    size: 60, weight: 800, align: 'center', color: COLORS.danger, title: true, letterSpacing: 8,
    shadow: 'rgba(255,92,122,0.45)', shadowSize: 28,
  });
  const killer = run.combat && run.combat.enemies.find((enemy) => enemy.hp > 0);
  text(ctx, killer ? `${run.player.name} falls to ${killer.name} in ${run.map.name}.` : `${run.player.name} falls in ${run.map.name}.`, 640, 192, {
    size: 20, weight: 600, align: 'center', color: COLORS.dim,
  });
  if (killer) drawCreature(ctx, killer.art, 640, 330, 1.35, view.time, 0);
  drawSummary(ctx, run, 'death');
  regions.buttons.push(restartButton(ctx, view, 'NEW DESCENT'));
  drawKeyHints(ctx, [{ key: 'R / ENTER', label: 'new run' }]);
  return regions;
}

/** Victory: the spire's last bloom is cut. */
export function drawVictory(ctx, run, view) {
  const regions = { buttons: [] };
  const g = ctx.createRadialGradient(640, 300, 40, 640, 360, 760);
  g.addColorStop(0, '#13301f');
  g.addColorStop(0.5, '#0b1620');
  g.addColorStop(1, '#05080e');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 1280, 720);
  for (let i = 0; i < 70; i++) {
    const x = (i * 173 + Math.sin(view.time * 0.5 + i) * 60) % 1280;
    const y = (i * 61 + view.time * 20) % 720;
    ctx.fillStyle = `rgba(200,255,170,${0.06 + (i % 5) * 0.04})`;
    ctx.beginPath();
    ctx.arc(x, y, 1.6 + (i % 4), 0, Math.PI * 2);
    ctx.fill();
  }
  glow(ctx, 640, 300, 320, 'rgba(155,255,138,0.2)', 1);
  text(ctx, 'THE HOLLOW BLOOM IS CUT', 640, 146, {
    size: 54, weight: 800, align: 'center', color: COLORS.bloom, title: true, letterSpacing: 6,
    shadow: 'rgba(155,255,138,0.5)', shadowSize: 30,
  });
  text(ctx, 'Three depths, one lamp, and the spire finally dark. The descent is complete.', 640, 188, {
    size: 20, weight: 600, align: 'center', color: COLORS.dim,
  });
  drawHero(ctx, 640, 352, 1.5, view.time, 0);
  drawSummary(ctx, run, 'victory');
  regions.buttons.push(restartButton(ctx, view, 'DESCEND AGAIN'));
  drawKeyHints(ctx, [{ key: 'R / ENTER', label: 'new run' }]);
  return regions;
}

/** The run's numbers, the relics it ended with and its seed. */
function drawSummary(ctx, run, kind) {
  const x = 60;
  const y = 430;
  panel(ctx, x, y, 480, 206, { fill: 'rgba(10,16,26,0.95)', stroke: COLORS.edge, radius: 14 });
  text(ctx, 'THE RUN', x + 24, y + 32, { size: 18, weight: 800, color: COLORS.cyan, letterSpacing: 2.4, title: true });
  const stats = [
    ['Depth reached', `${run.stats.depthReached} / 3`],
    ['Rooms cleared', `${run.stats.rooms}`],
    ['Creatures felled', `${run.stats.kills}`],
    ['Wardens beaten', `${run.stats.elites}`],
    ['Turns taken', `${run.stats.turns}`],
    ['Deck at the end', `${run.deck.length} cards, ${upgradeCount(run.deck)} forged`],
  ];
  stats.forEach((pair, index) => {
    const row = y + 62 + index * 26;
    text(ctx, pair[0], x + 24, row, { size: 16, weight: 600, color: COLORS.dim });
    text(ctx, pair[1], x + 456, row, { size: 17, weight: 800, color: COLORS.text, align: 'right', title: true });
  });

  const rx = 740;
  panel(ctx, rx, y, 480, 206, { fill: 'rgba(10,16,26,0.95)', stroke: COLORS.edge, radius: 14 });
  text(ctx, 'RELICS CARRIED', rx + 24, y + 32, { size: 18, weight: 800, color: COLORS.gold, letterSpacing: 2.4, title: true });
  run.relics.slice(0, 6).forEach((id, index) => {
    const relic = relicById(id);
    if (!relic) return;
    const row = y + 56 + index * 25;
    drawRelicGlyph(ctx, relic.art, rx + 34, row - 1, 18, COLORS.gold);
    text(ctx, relic.name, rx + 54, row + 4, { size: 15, weight: 800, color: COLORS.text, title: true });
    text(ctx, relic.text, rx + 190, row + 4, { size: 12.5, weight: 600, color: COLORS.dim, maxWidth: 270 });
  });
  text(ctx, `HP ${Math.max(0, run.player.hp)}/${run.player.maxHp}  ·  ${run.gold} glims  ·  seed ${run.seed}`, rx + 24, y + 192, {
    size: 14, weight: 700, color: COLORS.faint,
  });
  bar(ctx, rx + 300, y + 180, 156, 14, Math.max(0, run.player.hp), run.player.maxHp, { label: false, from: kind === 'victory' ? '#8ef06a' : '#ff7a8c', to: kind === 'victory' ? '#3f8f3a' : '#9d1d38' });
  drawIcon(ctx, kind === 'victory' ? 'star' : 'skull', rx + 456, y + 32, 20, kind === 'victory' ? COLORS.bloom : COLORS.danger);
}

function restartButton(ctx, view, label) {
  const rect = { x: 500, y: 644, w: 280, h: 48 };
  const hot = inside(rect, view.pointer.x, view.pointer.y);
  panel(ctx, rect.x, rect.y, rect.w, rect.h, {
    fill: hot ? 'rgba(110,231,255,0.2)' : 'rgba(16,26,40,0.95)', stroke: COLORS.cyan, radius: 12, lineWidth: hot ? 2.8 : 2,
  });
  text(ctx, label, rect.x + rect.w / 2, rect.y + 31, {
    size: 21, weight: 800, align: 'center', color: COLORS.cyan, title: true, letterSpacing: 2,
  });
  return { id: 'restart', rect };
}
