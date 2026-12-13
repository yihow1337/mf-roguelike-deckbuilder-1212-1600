// The top bar every screen wears: the game's name, the Lanternwright's health, glims, the relics
// the run has collected and where in the spire you stand.

import { COLORS } from './theme.js';
import { bar, panel, pill, text, roundRect } from './draw.js';
import { drawIcon } from './icons.js';
import { drawRelicGlyph } from './art.js';
import { relicById } from '../content/relics.js';

export const HUD_HEIGHT = 56;

/** Draws the bar and returns the hit rectangles of the relic slots, for tooltips. */
export function drawHud(ctx, run, pointer) {
  const player = run.player;
  const head = run.headline();
  panel(ctx, 0, 0, 1280, HUD_HEIGHT, {
    radius: 0,
    fill: 'rgba(9,14,23,0.96)',
    stroke: null,
  });
  ctx.fillStyle = 'rgba(110,231,255,0.35)';
  ctx.fillRect(0, HUD_HEIGHT - 2, 1280, 2);

  drawIcon(ctx, 'lamp', 26, HUD_HEIGHT / 2, 26, COLORS.bloom);
  text(ctx, 'SPORELIGHT', 46, HUD_HEIGHT / 2 + 1, {
    size: 22, weight: 800, baseline: 'middle', color: COLORS.text, title: true, letterSpacing: 3,
  });

  drawIcon(ctx, 'heart', 204, HUD_HEIGHT / 2, 22, COLORS.blood);
  bar(ctx, 222, 16, 176, 24, player.hp, player.maxHp, {
    from: '#ff7a8c', to: '#a81f3c', labelSize: 17,
  });

  drawIcon(ctx, 'coin', 428, HUD_HEIGHT / 2, 22, COLORS.gold);
  text(ctx, `${run.gold}`, 446, HUD_HEIGHT / 2 + 1, {
    size: 21, weight: 800, baseline: 'middle', color: COLORS.gold, title: true,
  });
  text(ctx, 'glims', 446 + String(run.gold).length * 12 + 8, HUD_HEIGHT / 2 + 2, {
    size: 13, weight: 600, baseline: 'middle', color: COLORS.faint,
  });

  const slots = [];
  let x = 556;
  for (const id of run.relics) {
    const relic = relicById(id);
    if (!relic) continue;
    const rect = { x, y: 10, w: 36, h: 36, relic };
    ctx.save();
    ctx.beginPath();
    ctx.arc(x + 18, 28, 18, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(28,42,62,0.95)';
    ctx.fill();
    ctx.strokeStyle = pointer && hit(rect, pointer) ? '#ffffff' : 'rgba(140,175,215,0.6)';
    ctx.lineWidth = 1.8;
    ctx.stroke();
    ctx.restore();
    drawRelicGlyph(ctx, relic.art, x + 18, 28, 19, COLORS.gold);
    slots.push(rect);
    x += 42;
  }

  const where = `DEPTH ${head.depth}  ·  ${head.depthName.toUpperCase()}  ·  ROOM ${head.room}/${head.rooms}`;
  text(ctx, where, 1264, HUD_HEIGHT / 2 + 1, {
    size: 16, weight: 800, align: 'right', baseline: 'middle', color: COLORS.cyan, title: true, letterSpacing: 1.4,
  });
  return slots;
}

function hit(rect, pointer) {
  return pointer.x >= rect.x && pointer.x <= rect.x + rect.w && pointer.y >= rect.y && pointer.y <= rect.y + rect.h;
}

/** The hovered relic's name and text, as a small card under the bar. */
export function drawRelicTooltip(ctx, slot) {
  const relic = slot.relic;
  const w = 290;
  const h = 86;
  const x = Math.min(slot.x - 20, 1280 - w - 12);
  const y = HUD_HEIGHT + 8;
  panel(ctx, x, y, w, h, { fill: 'rgba(12,19,30,0.97)', stroke: COLORS.gold, glow: 'rgba(255,193,77,0.35)' });
  drawRelicGlyph(ctx, relic.art, x + 28, y + 30, 26, COLORS.gold);
  text(ctx, relic.name, x + 52, y + 28, { size: 18, weight: 800, color: COLORS.gold, title: true, baseline: 'middle' });
  text(ctx, relic.rarity.toUpperCase(), x + 52, y + 48, { size: 11, weight: 800, color: COLORS.faint, letterSpacing: 1.6 });
  text(ctx, relic.text, x + 14, y + 72, { size: 14, weight: 600, color: COLORS.text, maxWidth: w - 28 });
}

/** A footer strip of key hints: the proof that the whole game plays from the keyboard. */
export function drawKeyHints(ctx, hints) {
  const y = 720 - 22;
  ctx.save();
  roundRect(ctx, 0, y - 1, 1280, 23, 0);
  ctx.fillStyle = 'rgba(7,11,18,0.92)';
  ctx.fill();
  let x = 14;
  for (const hint of hints) {
    const keyWidth = 14 + hint.key.length * 8.5;
    pill(ctx, x, y + 2, keyWidth, 17, hint.key, {
      fill: 'rgba(110,231,255,0.16)', stroke: 'rgba(110,231,255,0.5)', color: COLORS.cyan, size: 12, radius: 5,
    });
    x += keyWidth + 6;
    text(ctx, hint.label, x, y + 15, { size: 13, weight: 600, color: COLORS.dim });
    x += 10 + hint.label.length * 6.6;
  }
  ctx.restore();
}
