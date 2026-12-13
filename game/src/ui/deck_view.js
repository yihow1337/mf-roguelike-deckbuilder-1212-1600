// Two overlays: the deck, laid out as a grid of real cards (and used as the picker when a card
// must be forged or cut), and the help sheet that spells out the keys and the status effects.

import { COLORS } from './theme.js';
import { inside, panel, pill, text, paragraph } from './draw.js';
import { sortedDeck, upgradeCount } from '../deck.js';
import { STATUSES } from '../statuses.js';
import { CARD_H, CARD_W, drawCard } from './card_view.js';
import { drawKeyHints } from './hud.js';

const COLUMNS = 7;
const PER_PAGE = COLUMNS * 3;
const SCALE = 0.76;

/** The deck grid. In picker mode every card is clickable and the title says what for. */
export function drawDeck(ctx, run, view) {
  const regions = { cards: [], buttons: [] };
  // the fight behind this sheet must not compete with it: almost opaque, but not flat black
  ctx.fillStyle = 'rgba(5,8,14,0.975)';
  ctx.fillRect(0, 0, 1280, 720);
  const picking = run.scene === 'select';
  const rows = sortedDeck(run.deck);
  const page = Math.max(0, Math.min(view.deckPage || 0, Math.ceil(rows.length / PER_PAGE) - 1));
  const shown = rows.slice(page * PER_PAGE, page * PER_PAGE + PER_PAGE);

  const title = picking ? run.select.title.toUpperCase() : `THE DECK — ${run.deck.length} CARDS`;
  text(ctx, title, 640, 56, {
    size: 32, weight: 800, align: 'center', color: picking ? COLORS.gold : COLORS.cyan, title: true, letterSpacing: 3,
    shadow: picking ? 'rgba(255,193,77,0.4)' : 'rgba(110,231,255,0.35)', shadowSize: 18,
  });
  text(ctx, picking ? 'Click a card, or press its number. ESC to step back.' : `${upgradeCount(run.deck)} forged  ·  ${run.relics.length} relics  ·  ${run.gold} glims`, 640, 82, {
    size: 16, weight: 600, align: 'center', color: COLORS.dim,
  });

  shown.forEach((row, index) => {
    const column = index % COLUMNS;
    const line = Math.floor(index / COLUMNS);
    const x = 640 + (column - (COLUMNS - 1) / 2) * (CARD_W * SCALE + 10);
    const y = 220 + line * (CARD_H * SCALE + 18);
    const rect = { x: x - (CARD_W * SCALE) / 2, y: y - (CARD_H * SCALE) / 2, w: CARD_W * SCALE, h: CARD_H * SCALE };
    const hovered = inside(rect, view.pointer.x, view.pointer.y);
    const forgeable = !picking || run.select.mode !== 'forge' || !row.entry.upgraded;
    drawCard(ctx, row.card, x, y - (hovered && picking ? 10 : 0), {
      scale: SCALE,
      hover: hovered,
      selected: hovered && picking && forgeable,
      disabled: picking && !forgeable,
      time: view.time,
    });
    if (picking && forgeable) regions.cards.push({ rect, index: row.index });
  });

  const pages = Math.ceil(rows.length / PER_PAGE);
  if (pages > 1) {
    text(ctx, `page ${page + 1} / ${pages}  —  ←→ to turn`, 640, 690, {
      size: 15, weight: 700, align: 'center', color: COLORS.faint,
    });
  }
  drawKeyHints(ctx, picking
    ? [{ key: '←→', label: 'turn pages' }, { key: 'ESC', label: 'step back' }]
    : [{ key: '←→', label: 'turn pages' }, { key: 'D / ESC', label: 'close' }]);
  return regions;
}

/** The help sheet: the keys, the two resources and every status the spire can put on you. */
export function drawHelp(ctx, run, view) {
  ctx.fillStyle = 'rgba(5,8,14,0.98)';
  ctx.fillRect(0, 0, 1280, 720);
  text(ctx, 'HOW SPORELIGHT IS PLAYED', 640, 62, {
    size: 32, weight: 800, align: 'center', color: COLORS.cyan, title: true, letterSpacing: 3,
    shadow: 'rgba(110,231,255,0.35)', shadowSize: 18,
  });

  panel(ctx, 60, 96, 560, 290, { fill: 'rgba(12,19,30,0.95)', stroke: COLORS.edge, radius: 14 });
  text(ctx, 'KEYS AND MOUSE', 86, 128, { size: 18, weight: 800, color: COLORS.cyan, letterSpacing: 2, title: true });
  const keys = [
    ['1 – 9', 'select or play the card in that slot'],
    ['← →', 'pick the enemy you are aiming at'],
    ['ENTER / SPACE', 'play the selected card'],
    ['E', 'end your turn'],
    ['D', 'look through the deck'],
    ['M', 'back to the map'],
    ['H / ?', 'this sheet'],
    ['mouse', 'hover a card, click it, click a creature'],
  ];
  keys.forEach((pair, index) => {
    const y = 158 + index * 28;
    pill(ctx, 86, y - 15, 120, 22, pair[0], {
      fill: 'rgba(110,231,255,0.14)', stroke: 'rgba(110,231,255,0.5)', color: COLORS.cyan, size: 13, radius: 6,
    });
    text(ctx, pair[1], 218, y + 1, { size: 15, weight: 600, color: COLORS.text });
  });

  panel(ctx, 660, 96, 560, 290, { fill: 'rgba(12,19,30,0.95)', stroke: COLORS.edge, radius: 14 });
  text(ctx, 'THE TWO RESOURCES', 686, 128, { size: 18, weight: 800, color: COLORS.bloom, letterSpacing: 2, title: true });
  paragraph(ctx, 'ENERGY refills to 3 every turn and pays for cards. Anything unspent is lost when the turn ends.', 686, 158, 510, {
    size: 15, weight: 600, color: COLORS.text, lineHeight: 21,
  });
  paragraph(ctx, 'BLOOM is spore-light your skills gather. It keeps across turns until a payoff card spends the whole pile: Bloomlance turns it into damage, Overgrowth into Block, Last Lantern doubles it.', 686, 222, 510, {
    size: 15, weight: 600, color: COLORS.bloom, lineHeight: 21,
  });
  paragraph(ctx, 'SPORES rot a creature from the inside: at the start of its turn it loses HP equal to its Spores, then one stack settles. Husktear doubles the pile and Sunderspore eats it for damage.', 686, 310, 510, {
    size: 15, weight: 600, color: COLORS.mint, lineHeight: 21,
  });

  panel(ctx, 60, 404, 1160, 272, { fill: 'rgba(12,19,30,0.95)', stroke: COLORS.edge, radius: 14 });
  text(ctx, 'STATUS EFFECTS', 86, 436, { size: 18, weight: 800, color: COLORS.violet, letterSpacing: 2, title: true });
  const ids = Object.keys(STATUSES);
  ids.forEach((id, index) => {
    const column = index % 2;
    const line = Math.floor(index / 2);
    const x = 86 + column * 570;
    const y = 468 + line * 42;
    const def = STATUSES[id];
    pill(ctx, x, y - 16, 34, 24, def.glyph, { fill: 'rgba(14,22,34,0.96)', stroke: def.color, color: def.color, size: 14, radius: 7 });
    text(ctx, def.name, x + 44, y + 2, { size: 16, weight: 800, color: def.color, title: true });
    text(ctx, def.text, x + 150, y + 2, { size: 13.5, weight: 600, color: COLORS.dim, maxWidth: 400 });
  });

  drawKeyHints(ctx, [{ key: 'H / ESC', label: 'back to the game' }]);
  if (view.time < 0) text(ctx, String(run.seed), 0, 0, {});
  return { buttons: [] };
}
