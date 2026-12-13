// The fight screen: the Lanternwright on the left, the creatures and their intents on the right,
// a strip of the room map down the edge, and the hand, energy orb and both piles along the bottom.
// It draws and returns the rectangles the mouse can hit; it never changes the fight itself.

import { COLORS } from './theme.js';
import { bar, glow, inside, panel, pill, roundRect, text, measure } from './draw.js';
import { drawIcon } from './icons.js';
import { drawCreature, drawHero } from './art.js';
import { cardOf } from '../deck.js';
import { statusPips } from '../statuses.js';
import { incomingDamage } from '../intents.js';
import { CARD_H, cardRect, drawCard, layoutHand } from './card_view.js';
import { drawHud, drawKeyHints, drawRelicTooltip, HUD_HEIGHT } from './hud.js';
import { ROOM_TYPES } from '../map.js';

const ENEMY_X = [[772], [676, 936], [600, 812, 1024]];
const ENEMY_Y = 262;
const PLAYER = { x: 206, y: 262 };
const ENERGY = { x: 94, y: 536, r: 44 };
const BLOOM_PILL = { x: 16, y: 430, w: 156, h: 34 };

/** Draws the whole battle screen and returns everything the mouse can click. */
export function drawBattle(ctx, run, combat, view) {
  const time = view.time;
  const regions = { cards: [], enemies: [], buttons: [] };
  drawBackdrop(ctx, time);

  const relicSlots = drawHud(ctx, run, view.pointer);
  drawTurnStrip(ctx, run, combat);
  drawMapStrip(ctx, run);

  // the Lanternwright
  glow(ctx, PLAYER.x + 46, PLAYER.y - 50, 240, 'rgba(120,230,150,0.2)', 0.9);
  drawHero(ctx, PLAYER.x, PLAYER.y, 1.25, time, run.player.hurt || 0);
  combat.anchors.player = { x: PLAYER.x, y: PLAYER.y };
  drawFighterPlate(ctx, run.player, PLAYER.x, 360, 'Lanternwright', 230, false);

  // the creatures
  const alive = combat.enemies;
  const spots = ENEMY_X[Math.min(alive.length, 3) - 1] || ENEMY_X[0];
  combat.anchors.enemies = [];
  alive.forEach((enemy, index) => {
    const x = spots[Math.min(index, spots.length - 1)];
    const scale = enemy.tier === 'boss' ? 1.25 : enemy.tier === 'elite' ? 1.08 : 0.94;
    combat.anchors.enemies[index] = { x, y: ENEMY_Y };
    if (enemy.hp <= 0) {
      ctx.save();
      ctx.globalAlpha = 0.18;
      drawCreature(ctx, enemy.art, x, ENEMY_Y + 24, scale * 0.8, time, 0);
      ctx.restore();
      text(ctx, 'crumbled', x, ENEMY_Y + 96, { size: 15, weight: 700, align: 'center', color: COLORS.faint });
      return;
    }
    const targeted = combat.target === index && combat.phase === 'player';
    if (targeted) drawTargetRing(ctx, x, ENEMY_Y + 72, time);
    if (enemy.acting > 0) glow(ctx, x, ENEMY_Y, 150, 'rgba(255,120,90,0.4)', enemy.acting * 2);
    drawCreature(ctx, enemy.art, x, ENEMY_Y, scale, time + index, enemy.hurt || 0);
    const plate = drawFighterPlate(ctx, enemy, x, ENEMY_Y + 94, enemy.name, enemy.tier === 'boss' ? 236 : 198, targeted);
    if (enemy.intent) drawIntent(ctx, enemy.intent, x, ENEMY_Y - (enemy.tier === 'boss' ? 164 : 126), time, targeted);
    regions.enemies.push({ rect: { x: x - 92, y: ENEMY_Y - 150, w: 184, h: 310 }, index, plate });
  });

  drawEnergy(ctx, run.player, time);
  drawPiles(ctx, combat, regions);
  drawEndTurn(ctx, combat, view, regions);
  drawHand(ctx, run, combat, view, regions);

  if (combat.phase === 'enemy') {
    const label = 'ENEMY TURN';
    const w = measure(ctx, label, { size: 30, weight: 800, title: true }) + 56;
    panel(ctx, 640 - w / 2, 404, w, 44, { fill: 'rgba(16,9,14,0.9)', stroke: COLORS.danger, glow: 'rgba(255,92,122,0.4)' });
    text(ctx, label, 640, 434, { size: 30, weight: 800, align: 'center', color: COLORS.danger, title: true, letterSpacing: 3 });
  }

  drawKeyHints(ctx, [
    { key: '1-9', label: 'play card' },
    { key: '←→', label: 'pick target' },
    { key: 'ENTER', label: 'confirm' },
    { key: 'E', label: 'end turn' },
    { key: 'D', label: 'deck' },
    { key: 'M', label: 'map' },
    { key: 'H', label: 'help' },
  ]);

  const hovered = relicSlots.find((slot) => inside(slot, view.pointer.x, view.pointer.y));
  if (hovered) drawRelicTooltip(ctx, hovered);
  return regions;
}

/** The cavern behind the fight: layered rock, drifting spores, a shaft of lamp light. */
function drawBackdrop(ctx, time) {
  const sky = ctx.createLinearGradient(0, 0, 0, 720);
  sky.addColorStop(0, '#0b1422');
  sky.addColorStop(0.55, '#111c2c');
  sky.addColorStop(1, '#070b12');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, 1280, 720);
  ctx.save();
  ctx.globalAlpha = 0.5;
  for (let layer = 0; layer < 3; layer++) {
    ctx.fillStyle = ['#13203200', '#16243a', '#1b2b43'][layer] || '#16243a';
    ctx.globalAlpha = 0.35 + layer * 0.16;
    ctx.beginPath();
    ctx.moveTo(0, 470 - layer * 30);
    for (let x = 0; x <= 1280; x += 64) {
      const h = 470 - layer * 30 - Math.sin((x / 1280) * Math.PI * (2 + layer) + layer) * (26 + layer * 10);
      ctx.lineTo(x, h);
    }
    ctx.lineTo(1280, 720);
    ctx.lineTo(0, 720);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
  // hanging spore lights
  for (let i = 0; i < 14; i++) {
    const x = 60 + i * 88;
    const y = 90 + Math.sin(i * 1.7 + time * 0.6) * 22 + (i % 3) * 26;
    glow(ctx, x, y, 34, 'rgba(155,255,138,0.22)', 0.8);
    ctx.fillStyle = 'rgba(200,255,180,0.75)';
    ctx.beginPath();
    ctx.arc(x, y, 2.4, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = 'rgba(6,10,17,0.55)';
  ctx.fillRect(0, 470, 1280, 250);
}

/** Turn number and the damage that is coming if nothing is blocked. */
function drawTurnStrip(ctx, run, combat) {
  pill(ctx, 16, HUD_HEIGHT + 12, 108, 32, `TURN ${combat.turn}`, {
    fill: 'rgba(16,26,40,0.94)', stroke: COLORS.edgeBright, color: COLORS.text, size: 17, radius: 8, title: true,
  });
  const incoming = incomingDamage(combat.enemies);
  const net = Math.max(0, incoming - run.player.block);
  pill(ctx, 132, HUD_HEIGHT + 12, 186, 32, null, {
    fill: net > 0 ? 'rgba(48,14,24,0.94)' : 'rgba(14,32,30,0.94)',
    stroke: net > 0 ? COLORS.danger : COLORS.mint,
    radius: 8,
  });
  drawIcon(ctx, net > 0 ? 'blade' : 'shield', 152, HUD_HEIGHT + 28, 18, net > 0 ? COLORS.danger : COLORS.mint);
  text(ctx, net > 0 ? `INCOMING ${net}` : 'FULLY BLOCKED', 168, HUD_HEIGHT + 29, {
    size: 16, weight: 800, baseline: 'middle', color: net > 0 ? COLORS.danger : COLORS.mint, title: true,
  });
}

/** The road ahead, as a slim column on the right: every room of this depth, boss on top. */
function drawMapStrip(ctx, run) {
  const x = 1150;
  const y = HUD_HEIGHT + 12;
  const w = 118;
  const h = 372;
  panel(ctx, x, y, w, h, { fill: 'rgba(11,18,29,0.9)', stroke: COLORS.edge, radius: 12 });
  text(ctx, 'THE MAP', x + w / 2, y + 22, {
    size: 14, weight: 800, align: 'center', color: COLORS.cyan, letterSpacing: 2.2, title: true,
  });
  const rows = run.map.rows;
  // the stack stops short of the bottom edge so the ring around "you are here" clears the caption
  const step = (h - 76) / rows.length;
  const here = run.map.current ? run.map.current.row : -1;
  const nodeX = (row, i) => x + w / 2 + (row.length === 1 ? 0 : (i / (row.length - 1) - 0.5) * 62);
  const rowY = (r) => y + h - 34 - r * step;
  ctx.save();
  ctx.strokeStyle = 'rgba(110,150,195,0.35)';
  ctx.lineWidth = 1.4;
  for (let r = 0; r < rows.length - 1; r++) {
    for (const node of rows[r]) {
      for (const link of node.links) {
        if (!rows[r + 1][link]) continue;
        ctx.beginPath();
        ctx.moveTo(nodeX(rows[r], node.index), rowY(r));
        ctx.lineTo(nodeX(rows[r + 1], link), rowY(r + 1));
        ctx.stroke();
      }
    }
  }
  ctx.restore();
  for (let r = 0; r < rows.length; r++) {
    const room = rows[r];
    for (let i = 0; i < room.length; i++) {
      const type = ROOM_TYPES[room[i].type];
      const isHere = r === here && run.map.current.index === i;
      const passed = r < here;
      ctx.save();
      ctx.globalAlpha = isHere ? 1 : passed ? 0.45 : 0.82;
      ctx.beginPath();
      ctx.arc(nodeX(room, i), rowY(r), isHere ? 9 : 5.5, 0, Math.PI * 2);
      ctx.fillStyle = isHere ? '#ffffff' : type.color;
      ctx.fill();
      if (isHere) {
        ctx.strokeStyle = type.color;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(nodeX(room, i), rowY(r), 14, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.restore();
    }
    if (r === rows.length - 1) {
      drawIcon(ctx, 'crown', x + w / 2, rowY(r) - 20, 16, ROOM_TYPES.boss.color);
    }
  }
  text(ctx, `ROOM ${run.map.cleared}/${rows.length}`, x + w / 2, y + h - 8, {
    size: 12, weight: 800, align: 'center', color: COLORS.faint, letterSpacing: 1.2,
  });
}

/** The name plate under a fighter: HP bar, Block badge and status pips. */
function drawFighterPlate(ctx, fighter, centerX, top, name, width, highlight) {
  const x = centerX - width / 2;
  panel(ctx, x, top, width, 62, {
    fill: 'rgba(10,16,26,0.92)',
    stroke: highlight ? '#ffffff' : COLORS.edge,
    lineWidth: highlight ? 2.4 : 1.6,
    radius: 10,
  });
  text(ctx, name, centerX, top + 21, {
    size: 17, weight: 800, align: 'center', color: highlight ? '#ffffff' : COLORS.text, title: true, maxWidth: width - 16,
  });
  bar(ctx, x + 10, top + 32, width - 20, 21, fighter.hp, fighter.maxHp, {
    from: '#ff7a8c', to: '#9d1d38', labelSize: 15,
  });
  if (fighter.block > 0) {
    ctx.save();
    ctx.shadowColor = 'rgba(127,216,255,0.8)';
    ctx.shadowBlur = 14;
    ctx.beginPath();
    ctx.arc(x - 2, top + 20, 20, 0, Math.PI * 2);
    ctx.fillStyle = '#12304a';
    ctx.fill();
    ctx.restore();
    drawIcon(ctx, 'shield', x - 2, top + 20, 32, 'rgba(127,216,255,0.6)');
    text(ctx, String(fighter.block), x - 2, top + 21, {
      size: 18, weight: 800, align: 'center', baseline: 'middle', color: '#ffffff', outline: 'rgba(6,12,20,0.9)', outlineWidth: 4,
    });
  }
  const pips = statusPips(fighter);
  let px = centerX - (pips.length * 42) / 2;
  for (const pip of pips) {
    pill(ctx, px, top + 54, 38, 22, null, { fill: 'rgba(14,22,34,0.96)', stroke: pip.def.color, radius: 6 });
    text(ctx, pip.def.glyph, px + 11, top + 66, { size: 13, weight: 800, align: 'center', color: pip.def.color });
    text(ctx, String(pip.stacks), px + 27, top + 66, { size: 14, weight: 800, align: 'center', color: COLORS.text });
    px += 42;
  }
  return { x, y: top, w: width, h: 62 };
}

/** A creature's intent: the icon, the damage it will land, and the move's name. */
function drawIntent(ctx, intent, centerX, y, time, highlight) {
  const label = intent.times > 1 ? `${intent.damage}×${intent.times}` : intent.damage > 0 ? `${intent.damage}` : '';
  const nameWidth = measure(ctx, intent.move, { size: 14, weight: 700 });
  const w = Math.max(132, nameWidth + 40);
  const h = 62;
  const x = centerX - w / 2;
  const pulse = 0.55 + Math.sin(time * 3) * 0.2;
  ctx.save();
  ctx.shadowColor = intent.color;
  ctx.shadowBlur = highlight ? 26 : 14 * pulse;
  panel(ctx, x, y, w, h, { fill: 'rgba(9,14,23,0.95)', stroke: intent.color, lineWidth: 2.2, radius: 12 });
  ctx.restore();
  // little tail pointing at the creature
  ctx.beginPath();
  ctx.moveTo(centerX - 9, y + h - 1);
  ctx.lineTo(centerX + 9, y + h - 1);
  ctx.lineTo(centerX, y + h + 12);
  ctx.closePath();
  ctx.fillStyle = 'rgba(9,14,23,0.95)';
  ctx.fill();
  ctx.strokeStyle = intent.color;
  ctx.lineWidth = 2;
  ctx.stroke();

  drawIcon(ctx, intent.icon, x + 28, y + 26, 30, intent.color);
  if (label !== '') {
    text(ctx, label, x + 52, y + 27, {
      size: 30, weight: 800, baseline: 'middle', color: '#ffffff', title: true, outline: 'rgba(5,9,15,0.9)', outlineWidth: 4,
    });
  } else {
    text(ctx, intent.kind.toUpperCase(), x + 52, y + 27, {
      size: 17, weight: 800, baseline: 'middle', color: '#ffffff', title: true,
    });
  }
  text(ctx, intent.move, centerX, y + 51, {
    size: 14, weight: 700, align: 'center', color: intent.color, maxWidth: w - 16,
  });
}

/** A rotating ring under the creature the keyboard is aimed at. */
function drawTargetRing(ctx, x, y, time) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(1, 0.34);
  ctx.rotate(time);
  ctx.strokeStyle = 'rgba(255,255,255,0.85)';
  ctx.lineWidth = 4;
  ctx.setLineDash([16, 12]);
  ctx.beginPath();
  ctx.arc(0, 0, 62, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
}

/** The energy orb and the Bloom counter above it. */
function drawEnergy(ctx, player, time) {
  glow(ctx, ENERGY.x, ENERGY.y, 120, 'rgba(110,231,255,0.22)', 0.9);
  const g = ctx.createRadialGradient(ENERGY.x - 14, ENERGY.y - 18, 4, ENERGY.x, ENERGY.y, ENERGY.r);
  g.addColorStop(0, '#dffaff');
  g.addColorStop(0.42, '#49c7f5');
  g.addColorStop(1, '#0d2740');
  ctx.beginPath();
  ctx.arc(ENERGY.x, ENERGY.y, ENERGY.r, 0, Math.PI * 2);
  ctx.fillStyle = g;
  ctx.fill();
  ctx.strokeStyle = 'rgba(223,250,255,0.9)';
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.save();
  ctx.strokeStyle = 'rgba(110,231,255,0.45)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(ENERGY.x, ENERGY.y, ENERGY.r + 9 + Math.sin(time * 2) * 2, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
  text(ctx, `${player.energy}/${player.maxEnergy}`, ENERGY.x, ENERGY.y + 2, {
    size: 34, weight: 800, align: 'center', baseline: 'middle', color: '#06131d', title: true,
  });
  text(ctx, 'ENERGY', ENERGY.x, ENERGY.y - ENERGY.r - 12, {
    size: 15, weight: 800, align: 'center', color: COLORS.cyan, letterSpacing: 2.4, title: true,
  });
  pill(ctx, BLOOM_PILL.x, BLOOM_PILL.y, BLOOM_PILL.w, BLOOM_PILL.h, null, {
    fill: 'rgba(16,34,20,0.95)', stroke: COLORS.bloom, radius: 9,
  });
  drawIcon(ctx, 'star', BLOOM_PILL.x + 22, BLOOM_PILL.y + 17, 18, COLORS.bloom);
  text(ctx, `BLOOM ${player.bloom}`, BLOOM_PILL.x + 84, BLOOM_PILL.y + 18, {
    size: 18, weight: 800, align: 'center', baseline: 'middle', color: COLORS.bloom, title: true,
  });
}

/** Draw pile and discard pile, the two halves of the deck. */
function drawPiles(ctx, combat, regions) {
  const piles = [
    { label: 'DRAW PILE', count: combat.piles.draw.length, x: 50, y: 636, color: COLORS.cyan },
    { label: 'DISCARD', count: combat.piles.discard.length, x: 1230, y: 636, color: COLORS.violet },
  ];
  for (const pile of piles) {
    ctx.save();
    for (let i = 2; i >= 0; i--) {
      roundRect(ctx, pile.x - 26 + i * 3, pile.y - 32 + i * 3, 52, 64, 7);
      ctx.fillStyle = i === 0 ? 'rgba(24,38,58,0.98)' : 'rgba(14,22,36,0.9)';
      ctx.fill();
      ctx.strokeStyle = i === 0 ? pile.color : 'rgba(90,120,155,0.5)';
      ctx.lineWidth = 1.6;
      ctx.stroke();
    }
    ctx.restore();
    text(ctx, String(pile.count), pile.x, pile.y + 2, {
      size: 26, weight: 800, align: 'center', baseline: 'middle', color: '#ffffff', title: true,
      outline: 'rgba(6,10,17,0.9)', outlineWidth: 4,
    });
    text(ctx, pile.label, pile.x, pile.y + 52, {
      size: 12, weight: 800, align: 'center', color: pile.color, letterSpacing: 1.6,
    });
  }
  if (combat.piles.exhaust.length > 0) {
    text(ctx, `EXHAUST ${combat.piles.exhaust.length}`, 1230, 694, {
      size: 11, weight: 700, align: 'center', color: COLORS.faint,
    });
  }
  regions.buttons.push({ id: 'draw', rect: { x: 24, y: 608, w: 52, h: 64 } });
  regions.buttons.push({ id: 'discard', rect: { x: 1204, y: 608, w: 52, h: 64 } });
}

/** The End Turn button, which is also what the E key presses. */
function drawEndTurn(ctx, combat, view, regions) {
  const rect = { x: 1090, y: 466, w: 174, h: 58 };
  const hot = inside(rect, view.pointer.x, view.pointer.y) && combat.phase === 'player';
  const ready = combat.phase === 'player';
  panel(ctx, rect.x, rect.y, rect.w, rect.h, {
    fill: hot ? 'rgba(255,193,77,0.22)' : 'rgba(20,30,46,0.95)',
    stroke: ready ? COLORS.gold : COLORS.faint,
    lineWidth: hot ? 2.8 : 2,
    radius: 12,
    glow: ready ? 'rgba(255,193,77,0.32)' : null,
  });
  text(ctx, 'END TURN', rect.x + rect.w / 2, rect.y + 26, {
    size: 22, weight: 800, align: 'center', color: ready ? COLORS.gold : COLORS.faint, title: true, letterSpacing: 1.6,
  });
  text(ctx, 'press E', rect.x + rect.w / 2, rect.y + 46, {
    size: 13, weight: 700, align: 'center', color: COLORS.faint,
  });
  regions.buttons.push({ id: 'endTurn', rect });
}

/** The hand: a shallow fan of cards, the hovered one lifted and the selected one ringed. */
function drawHand(ctx, run, combat, view, regions) {
  const hand = combat.piles.hand;
  const slots = layoutHand(hand.length, { centerX: 640, baseY: 578, maxWidth: 940 });
  const hoverIndex = view.hoverCard;
  hand.forEach((instance, index) => {
    const card = cardOf(instance);
    const slot = slots[index];
    const selected = combat.selected === instance.uid;
    const lifted = hoverIndex === index || selected;
    const rect = cardRect(slot, lifted);
    regions.cards.push({ rect, index, instance, uid: instance.uid });
    const disabled = !combat.playable(card);
    const playing = combat.playing && combat.playing.uid === instance.uid;
    drawCard(ctx, card, slot.x, slot.y - (lifted ? 34 : 0) - (playing ? 30 : 0), {
      angle: lifted ? 0 : slot.angle,
      scale: lifted ? 1.1 : 1,
      hover: lifted,
      selected,
      disabled,
      time: view.time,
    });
    pill(ctx, slot.x - 13, slot.y + CARD_H / 2 - (lifted ? 34 : 0) - 12, 26, 24, String(index + 1), {
      fill: 'rgba(8,13,21,0.95)', stroke: COLORS.cyan, color: COLORS.cyan, size: 15, radius: 7,
    });
  });
  if (hand.length === 0 && combat.phase === 'player') {
    text(ctx, 'hand empty — press E to end the turn', 640, 578, {
      size: 20, weight: 700, align: 'center', color: COLORS.faint,
    });
  }
  if (combat.selected) {
    const instance = hand.find((entry) => entry.uid === combat.selected);
    if (instance) {
      const card = cardOf(instance);
      const aim = combat.enemies[combat.target];
      const line = card.target === 'enemy' && aim ? `${card.name} → ${aim.name}   (ENTER to play, ←→ to switch)` : `${card.name}   (ENTER to play)`;
      const w = measure(ctx, line, { size: 18, weight: 700 }) + 40;
      panel(ctx, 640 - w / 2, HUD_HEIGHT + 12, w, 34, { fill: 'rgba(10,18,28,0.95)', stroke: COLORS.cyan, radius: 9 });
      text(ctx, line, 640, HUD_HEIGHT + 34, { size: 18, weight: 700, align: 'center', color: COLORS.cyan });
    }
  }
}
