// The Glimmarket: cards, relics and a knife for the deck, all priced in glims.

import { COLORS } from './theme.js';
import { inside, panel, pill, text } from './draw.js';
import { drawIcon } from './icons.js';
import { drawRelicGlyph } from './art.js';
import { resolveCard } from '../content/cards.js';
import { relicById } from '../content/relics.js';
import { CARD_H, CARD_W, drawCard } from './card_view.js';
import { drawHud, drawKeyHints, HUD_HEIGHT } from './hud.js';

/** Draws the shop; returns the rectangles for its cards, relics and buttons. */
export function drawShop(ctx, run, view) {
  const shop = run.shop;
  const regions = { cards: [], relics: [], buttons: [] };
  const g = ctx.createLinearGradient(0, 0, 0, 720);
  g.addColorStop(0, '#121d2a');
  g.addColorStop(1, '#080c14');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 1280, 720);
  drawHud(ctx, run, view.pointer);

  text(ctx, 'THE GLIMMARKET', 640, HUD_HEIGHT + 48, {
    size: 36, weight: 800, align: 'center', color: COLORS.mint, title: true, letterSpacing: 4,
    shadow: 'rgba(111,240,192,0.4)', shadowSize: 20,
  });
  text(ctx, 'A trader who never shows her face. The prices are fair; the light is not.', 640, HUD_HEIGHT + 72, {
    size: 15, weight: 600, align: 'center', color: COLORS.dim,
  });

  const scale = 0.96;
  const spacing = CARD_W * scale + 20;
  const startX = 640 - ((shop.cards.length - 1) * spacing) / 2;
  shop.cards.forEach((slot, index) => {
    const card = resolveCard(slot.entry);
    const x = startX + index * spacing;
    const y = 300;
    const rect = { x: x - (CARD_W * scale) / 2, y: y - (CARD_H * scale) / 2, w: CARD_W * scale, h: CARD_H * scale };
    const affordable = !slot.sold && run.gold >= slot.price;
    const hovered = inside(rect, view.pointer.x, view.pointer.y) && !slot.sold;
    drawCard(ctx, card, x, y - (hovered ? 10 : 0), {
      scale, hover: hovered, selected: hovered && affordable, disabled: !affordable, alpha: slot.sold ? 0.25 : 1, time: view.time,
    });
    pill(ctx, x - 44, rect.y + rect.h + 8, 88, 28, slot.sold ? 'SOLD' : `${slot.price} g`, {
      fill: slot.sold ? 'rgba(20,26,36,0.9)' : affordable ? 'rgba(40,34,8,0.95)' : 'rgba(34,14,20,0.95)',
      stroke: slot.sold ? COLORS.faint : affordable ? COLORS.gold : COLORS.danger,
      color: slot.sold ? COLORS.faint : affordable ? COLORS.gold : COLORS.danger,
      size: 15, radius: 8, title: true,
    });
    pill(ctx, x - 13, rect.y - 28, 26, 24, String(index + 1), {
      fill: 'rgba(8,13,21,0.95)', stroke: COLORS.cyan, color: COLORS.cyan, size: 14, radius: 7,
    });
    regions.cards.push({ rect, index });
  });

  // relics for sale
  shop.relics.forEach((slot, index) => {
    const relic = relicById(slot.id);
    const y = 470 + index * 92;
    const rect = { x: 60, y, w: 300, h: 80 };
    const affordable = !slot.sold && run.gold >= slot.price;
    const hovered = inside(rect, view.pointer.x, view.pointer.y) && !slot.sold;
    panel(ctx, rect.x, rect.y, rect.w, rect.h, {
      fill: hovered ? 'rgba(44,38,14,0.95)' : 'rgba(18,26,40,0.94)',
      stroke: slot.sold ? COLORS.faint : affordable ? COLORS.gold : COLORS.danger,
      radius: 12,
    });
    drawRelicGlyph(ctx, relic.art, rect.x + 34, y + 40, 28, slot.sold ? COLORS.faint : COLORS.gold);
    text(ctx, relic.name, rect.x + 60, y + 30, { size: 18, weight: 800, color: COLORS.text, title: true, maxWidth: 148 });
    text(ctx, relic.text, rect.x + 60, y + 54, { size: 12.5, weight: 600, color: COLORS.dim, maxWidth: rect.w - 76 });
    // the price sits beside the name, clear of the sentence that explains the relic
    pill(ctx, rect.x + rect.w - 78, y + 18, 68, 24, slot.sold ? 'SOLD' : `${slot.price} g`, {
      fill: 'rgba(10,16,26,0.9)', stroke: slot.sold ? COLORS.faint : COLORS.gold, color: slot.sold ? COLORS.faint : COLORS.gold, size: 14, radius: 7,
    });
    pill(ctx, rect.x - 2, y - 2, 26, 22, String(6 + index), {
      fill: 'rgba(8,13,21,0.95)', stroke: COLORS.cyan, color: COLORS.cyan, size: 13, radius: 6,
    });
    regions.relics.push({ rect, index });
  });

  // deck surgery
  const cut = { x: 920, y: 470, w: 300, h: 80 };
  const canCut = !shop.removed && run.gold >= shop.removePrice;
  const cutHover = inside(cut, view.pointer.x, view.pointer.y) && canCut;
  panel(ctx, cut.x, cut.y, cut.w, cut.h, {
    fill: cutHover ? 'rgba(48,20,28,0.95)' : 'rgba(18,26,40,0.94)',
    stroke: shop.removed ? COLORS.faint : canCut ? COLORS.danger : COLORS.faint,
    radius: 12,
  });
  drawIcon(ctx, 'blade', cut.x + 34, cut.y + 40, 26, shop.removed ? COLORS.faint : COLORS.danger);
  text(ctx, 'Cut a card', cut.x + 60, cut.y + 30, { size: 18, weight: 800, color: COLORS.text, title: true });
  text(ctx, 'Remove one card from the deck for good.', cut.x + 60, cut.y + 54, {
    size: 12.5, weight: 600, color: COLORS.dim, maxWidth: cut.w - 76,
  });
  // the price rides on the title line: the sentence below it needs the full width
  pill(ctx, cut.x + cut.w - 78, cut.y + 18, 68, 24, shop.removed ? 'USED' : `${shop.removePrice} g`, {
    fill: 'rgba(10,16,26,0.9)', stroke: shop.removed ? COLORS.faint : COLORS.danger, color: shop.removed ? COLORS.faint : COLORS.danger, size: 14, radius: 7,
  });
  pill(ctx, cut.x - 2, cut.y - 2, 26, 22, 'X', {
    fill: 'rgba(8,13,21,0.95)', stroke: COLORS.cyan, color: COLORS.cyan, size: 13, radius: 6,
  });
  regions.buttons.push({ id: 'cut', rect: cut });

  const leave = { x: 920, y: 570, w: 300, h: 56 };
  const leaveHot = inside(leave, view.pointer.x, view.pointer.y);
  panel(ctx, leave.x, leave.y, leave.w, leave.h, {
    fill: leaveHot ? 'rgba(110,231,255,0.2)' : 'rgba(18,28,44,0.95)', stroke: COLORS.cyan, radius: 12,
  });
  text(ctx, 'LEAVE THE MARKET', leave.x + leave.w / 2, leave.y + 35, {
    size: 20, weight: 800, align: 'center', color: COLORS.cyan, title: true, letterSpacing: 1.6,
  });
  regions.buttons.push({ id: 'leave', rect: leave });

  drawKeyHints(ctx, [
    { key: '1-5', label: 'buy card' },
    { key: '6-7', label: 'buy relic' },
    { key: 'X', label: 'cut a card' },
    { key: 'ENTER', label: 'leave' },
    { key: 'D', label: 'deck' },
  ]);
  return regions;
}
