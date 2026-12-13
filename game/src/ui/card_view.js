// How a card looks and where the cards in a hand sit. One card is: a cost orb, a name band, an
// art window, a type line and its rules text — sized so the name and cost stay readable even when
// the whole screen is shrunk to a thumbnail.

import { COLORS, CARD_COLORS, RARITY_COLORS } from './theme.js';
import { paragraph, panel, roundRect, text } from './draw.js';
import { drawCardArt } from './art.js';

export const CARD_W = 156;
export const CARD_H = 208;

/** Where each card of a hand sits: a shallow fan, the hovered card lifted out of it. */
export function layoutHand(count, options) {
  const o = options || {};
  const centerX = o.centerX || 640;
  const baseY = o.baseY || 606;
  const spread = Math.min(CARD_W + 10, (o.maxWidth || 980) / Math.max(1, count));
  const slots = [];
  for (let i = 0; i < count; i++) {
    const t = count === 1 ? 0 : i / (count - 1) - 0.5;
    slots.push({
      x: centerX + t * spread * (count - 1),
      y: baseY + Math.abs(t) * 14,
      angle: t * 0.085 * Math.min(count, 6),
      index: i,
    });
  }
  return slots;
}

/** The hit rectangle of a card at a slot, used by the mouse. */
export function cardRect(slot, lifted) {
  const w = CARD_W;
  const h = CARD_H;
  return { x: slot.x - w / 2, y: slot.y - h / 2 - (lifted ? 34 : 0), w, h };
}

/**
 * Draws one card centred on (x, y).
 * state: hover, selected, disabled (not enough energy), scale, angle, time.
 */
export function drawCard(ctx, card, x, y, state) {
  const s = state || {};
  const scale = s.scale || 1;
  const w = CARD_W;
  const h = CARD_H;
  const look = CARD_COLORS[card.type] || CARD_COLORS.skill;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(s.angle || 0);
  ctx.scale(scale, scale);
  ctx.globalAlpha = s.alpha === undefined ? 1 : s.alpha;

  // body
  ctx.save();
  ctx.shadowColor = s.selected ? look.glow : 'rgba(0,0,0,0.65)';
  ctx.shadowBlur = s.selected ? 34 : s.hover ? 24 : 14;
  ctx.shadowOffsetY = s.selected ? 0 : 8;
  roundRect(ctx, -w / 2, -h / 2, w, h, 13);
  const body = ctx.createLinearGradient(0, -h / 2, 0, h / 2);
  body.addColorStop(0, '#16202f');
  body.addColorStop(0.55, look.wash);
  body.addColorStop(1, '#0d141f');
  ctx.fillStyle = body;
  ctx.fill();
  ctx.restore();

  // frame
  roundRect(ctx, -w / 2, -h / 2, w, h, 13);
  ctx.strokeStyle = s.disabled ? 'rgba(120,140,165,0.45)' : s.selected ? '#ffffff' : RARITY_COLORS[card.rarity] || COLORS.edge;
  ctx.lineWidth = s.selected ? 3.2 : 2;
  ctx.stroke();

  // name band
  roundRect(ctx, -w / 2 + 6, -h / 2 + 6, w - 12, 34, 9);
  ctx.fillStyle = look.band;
  ctx.globalAlpha = (s.alpha === undefined ? 1 : s.alpha) * 0.92;
  ctx.fill();
  ctx.globalAlpha = s.alpha === undefined ? 1 : s.alpha;
  text(ctx, card.name, 6, -h / 2 + 29, {
    size: card.name.length > 13 ? 17 : 19,
    weight: 800,
    align: 'center',
    color: '#0c121c',
    title: true,
    maxWidth: w - 40,
  });

  // art window
  const artTop = -h / 2 + 44;
  roundRect(ctx, -w / 2 + 10, artTop, w - 20, 64, 9);
  const wash = ctx.createLinearGradient(0, artTop, 0, artTop + 64);
  wash.addColorStop(0, 'rgba(10,16,26,0.95)');
  wash.addColorStop(1, 'rgba(26,40,58,0.95)');
  ctx.fillStyle = wash;
  ctx.fill();
  ctx.strokeStyle = 'rgba(120,150,185,0.35)';
  ctx.lineWidth = 1.4;
  ctx.stroke();
  ctx.save();
  roundRect(ctx, -w / 2 + 10, artTop, w - 20, 64, 9);
  ctx.clip();
  ctx.globalAlpha = 0.3;
  ctx.fillStyle = look.band;
  ctx.beginPath();
  ctx.arc(0, artTop + 36, 40, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 1;
  drawCardArt(ctx, card.art, 0, artTop + 31, 50, look.band);
  ctx.restore();

  // type line
  text(ctx, card.type.toUpperCase(), 0, artTop + 82, {
    size: 12,
    weight: 800,
    align: 'center',
    color: look.band,
    letterSpacing: 2,
  });

  // rules text
  paragraph(ctx, card.text, -w / 2 + 11, artTop + 102, w - 22, {
    size: card.text.length > 62 ? 12.5 : 14,
    weight: 600,
    color: COLORS.text,
    lineHeight: 16,
    align: 'left',
  });

  // cost orb
  const orbX = -w / 2 + 2;
  const orbY = -h / 2 + 2;
  ctx.save();
  ctx.shadowColor = look.glow;
  ctx.shadowBlur = 16;
  ctx.beginPath();
  ctx.arc(orbX, orbY, 21, 0, Math.PI * 2);
  const orb = ctx.createRadialGradient(orbX - 5, orbY - 6, 2, orbX, orbY, 22);
  orb.addColorStop(0, '#f7fbff');
  orb.addColorStop(0.45, look.band);
  orb.addColorStop(1, '#101828');
  ctx.fillStyle = orb;
  ctx.fill();
  ctx.restore();
  ctx.strokeStyle = 'rgba(255,255,255,0.65)';
  ctx.lineWidth = 1.6;
  ctx.stroke();
  text(ctx, String(card.cost), orbX, orbY + 1, {
    size: 23,
    weight: 800,
    align: 'center',
    baseline: 'middle',
    color: '#0a1018',
  });

  if (card.upgraded) {
    text(ctx, '✦', w / 2 - 16, -h / 2 + 29, { size: 18, weight: 800, align: 'center', color: '#0c121c' });
  }
  if (card.keywords && card.keywords.indexOf('exhaust') >= 0) {
    text(ctx, 'EXHAUST', 0, h / 2 - 10, { size: 11, weight: 800, align: 'center', color: '#ffb199', letterSpacing: 1.6 });
  }
  if (s.disabled) {
    roundRect(ctx, -w / 2, -h / 2, w, h, 13);
    ctx.fillStyle = 'rgba(6,10,17,0.52)';
    ctx.fill();
  }
  ctx.restore();
}

/** A compact row for deck lists and shops: cost, name, type dot and text. */
export function drawCardRow(ctx, card, x, y, w, h, state) {
  const s = state || {};
  const look = CARD_COLORS[card.type] || CARD_COLORS.skill;
  panel(ctx, x, y, w, h, {
    radius: 10,
    fill: s.hover ? 'rgba(38,56,82,0.96)' : 'rgba(18,27,42,0.94)',
    stroke: s.selected ? '#ffffff' : RARITY_COLORS[card.rarity] || COLORS.edge,
    lineWidth: s.selected ? 2.6 : 1.6,
  });
  ctx.save();
  ctx.beginPath();
  ctx.arc(x + 26, y + h / 2, 15, 0, Math.PI * 2);
  ctx.fillStyle = look.band;
  ctx.fill();
  text(ctx, String(card.cost), x + 26, y + h / 2 + 1, {
    size: 17, weight: 800, align: 'center', baseline: 'middle', color: '#0b111b',
  });
  text(ctx, card.name, x + 50, y + 22, { size: 17, weight: 800, color: card.upgraded ? COLORS.gold : COLORS.text, title: true });
  text(ctx, card.text, x + 50, y + h - 12, { size: 13, weight: 500, color: COLORS.dim, maxWidth: w - 64 });
  ctx.restore();
}
