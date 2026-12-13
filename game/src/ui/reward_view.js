// What a won fight pays out: glims, a relic when the room was an elite or a boss, and a choice of
// cards for the deck. One card goes in; the rest are left in the dark.

import { COLORS, RARITY_COLORS } from './theme.js';
import { inside, panel, pill, text, paragraph, glow } from './draw.js';
import { drawIcon } from './icons.js';
import { drawRelicGlyph } from './art.js';
import { resolveCard } from '../content/cards.js';
import { relicById } from '../content/relics.js';
import { drawCard, CARD_W, CARD_H } from './card_view.js';
import { drawHud, drawKeyHints, HUD_HEIGHT } from './hud.js';

/** Draws the reward screen; returns the card and button rectangles. */
export function drawReward(ctx, run, view) {
  const reward = run.reward;
  const regions = { cards: [], buttons: [] };
  backdrop(ctx, view.time);
  drawHud(ctx, run, view.pointer);

  const banner = reward.kind === 'boss' ? 'THE DEPTH IS YOURS' : reward.kind === 'elite' ? 'THE WARDEN FALLS' : 'THE HOLLOW CLEARS';
  text(ctx, banner, 640, HUD_HEIGHT + 50, {
    size: 38, weight: 800, align: 'center', color: COLORS.gold, title: true, letterSpacing: 4,
    shadow: 'rgba(255,193,77,0.45)', shadowSize: 22,
  });
  pill(ctx, 540, HUD_HEIGHT + 64, 200, 36, null, { fill: 'rgba(40,32,10,0.9)', stroke: COLORS.gold, radius: 10 });
  drawIcon(ctx, 'coin', 566, HUD_HEIGHT + 82, 20, COLORS.gold);
  text(ctx, `+${reward.gold} glims`, 584, HUD_HEIGHT + 83, {
    size: 19, weight: 800, baseline: 'middle', color: COLORS.gold, title: true,
  });

  text(ctx, reward.takenCard ? 'CARD TAKEN' : 'TAKE ONE CARD', 640, HUD_HEIGHT + 134, {
    size: 20, weight: 800, align: 'center', color: reward.takenCard ? COLORS.faint : COLORS.cyan, letterSpacing: 3, title: true,
  });

  const scale = reward.cards.length > 3 ? 1.18 : 1.34;
  const spacing = CARD_W * scale + 30;
  const startX = 640 - ((reward.cards.length - 1) * spacing) / 2;
  reward.cards.forEach((entry, index) => {
    const card = resolveCard(entry);
    const x = startX + index * spacing;
    const y = 376;
    const rect = {
      x: x - (CARD_W * scale) / 2,
      y: y - (CARD_H * scale) / 2,
      w: CARD_W * scale,
      h: CARD_H * scale,
    };
    const hovered = !reward.takenCard && inside(rect, view.pointer.x, view.pointer.y);
    if (hovered) glow(ctx, x, y, 200, 'rgba(110,231,255,0.2)', 1);
    drawCard(ctx, card, x, y - (hovered ? 12 : 0), {
      scale,
      hover: hovered,
      selected: hovered,
      alpha: reward.takenCard ? 0.4 : 1,
      time: view.time,
    });
    pill(ctx, x - 48, rect.y + rect.h + 6, 96, 28, `PRESS ${index + 1}`, {
      fill: 'rgba(8,13,21,0.95)', stroke: COLORS.cyan, color: COLORS.cyan, size: 14, radius: 8,
    });
    text(ctx, card.rarity.toUpperCase(), x, rect.y + rect.h + 54, {
      size: 12, weight: 800, align: 'center', color: RARITY_COLORS[card.rarity], letterSpacing: 1.8,
    });
    regions.cards.push({ rect, index });
  });

  if (reward.relic) {
    const relic = relicById(reward.relic);
    const x = 974;
    const y = 540;
    panel(ctx, x, y, 290, 108, { fill: 'rgba(28,22,8,0.94)', stroke: COLORS.gold, radius: 14, glow: 'rgba(255,193,77,0.3)' });
    text(ctx, 'RELIC FOUND', x + 16, y + 26, { size: 14, weight: 800, color: COLORS.gold, letterSpacing: 2, title: true });
    drawRelicGlyph(ctx, relic.art, x + 36, y + 62, 30, COLORS.gold);
    text(ctx, relic.name, x + 62, y + 56, { size: 19, weight: 800, color: COLORS.text, title: true });
    text(ctx, relic.text, x + 62, y + 78, { size: 13, weight: 600, color: COLORS.dim, maxWidth: 212 });
  }

  const nextLabel = reward.kind === 'boss' ? 'DESCEND' : 'BACK TO THE MAP';
  const rect = { x: 540, y: 598, w: 200, h: 52 };
  const hot = inside(rect, view.pointer.x, view.pointer.y);
  panel(ctx, rect.x, rect.y, rect.w, rect.h, {
    fill: hot ? 'rgba(110,231,255,0.2)' : 'rgba(18,28,44,0.95)',
    stroke: COLORS.cyan, radius: 12, lineWidth: hot ? 2.8 : 2,
  });
  text(ctx, nextLabel, rect.x + rect.w / 2, rect.y + 32, {
    size: 20, weight: 800, align: 'center', color: COLORS.cyan, title: true, letterSpacing: 1.6,
  });
  regions.buttons.push({ id: 'leave', rect });
  paragraph(ctx, 'A card taken now is a card drawn every fight after. A lean deck draws its plan more often.', 24, 612, 460, {
    size: 14, weight: 600, color: COLORS.faint, lineHeight: 19,
  });

  drawKeyHints(ctx, [
    { key: '1-4', label: 'take that card' },
    { key: 'ENTER', label: reward.kind === 'boss' ? 'descend' : 'back to map' },
    { key: 'D', label: 'deck' },
  ]);
  return regions;
}

function backdrop(ctx, time) {
  const g = ctx.createRadialGradient(640, 300, 60, 640, 360, 760);
  g.addColorStop(0, '#1b2538');
  g.addColorStop(0.6, '#0d1524');
  g.addColorStop(1, '#070a11');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 1280, 720);
  for (let i = 0; i < 40; i++) {
    const x = (i * 131 + Math.sin(time * 0.3 + i) * 30) % 1280;
    const y = (i * 71 + time * 9) % 700;
    ctx.fillStyle = `rgba(255,220,150,${0.05 + (i % 5) * 0.03})`;
    ctx.beginPath();
    ctx.arc(x, y, 1.6 + (i % 3) * 0.8, 0, Math.PI * 2);
    ctx.fill();
  }
}
