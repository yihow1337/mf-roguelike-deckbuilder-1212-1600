// The map screen: the whole depth at once, the mouth of the spire at the bottom and its boss at
// the top, with every branch drawn so the road ahead is obvious before you commit to it.

import { COLORS } from './theme.js';
import { bar, inside, measure, panel, pill, paragraph, text } from './draw.js';
import { drawIcon } from './icons.js';
import { drawRelicGlyph } from './art.js';
import { relicById } from '../content/relics.js';
import { ROOM_TYPES } from '../map.js';
import { upgradeCount } from '../deck.js';
import { drawHud, drawKeyHints, HUD_HEIGHT } from './hud.js';

const TOP = 172;
const BOTTOM = 652;
const LANE_X = (lane) => 626 + (lane - 2) * 112;

/** Draws the map and returns the clickable node rectangles. */
export function drawMap(ctx, run, view) {
  const map = run.map;
  const regions = { nodes: [], buttons: [] };
  drawCavern(ctx, view.time);
  drawHud(ctx, run, view.pointer);

  text(ctx, `DEPTH ${map.depth} — ${map.name.toUpperCase()}`, 640, HUD_HEIGHT + 44, {
    size: 34, weight: 800, align: 'center', color: COLORS.text, title: true, letterSpacing: 4,
    shadow: 'rgba(110,231,255,0.5)', shadowSize: 18,
  });
  text(ctx, 'Choose the next room. The boss waits at the top of the depth.', 640, HUD_HEIGHT + 68, {
    size: 16, weight: 600, align: 'center', color: COLORS.dim,
  });

  const rows = map.rows;
  const step = (BOTTOM - TOP) / (rows.length - 1);
  const position = (node) => ({ x: LANE_X(node.lane), y: BOTTOM - node.row * step });
  const openNow = map.open;
  const isOpen = (row, index) => openNow.some((o) => o.row === row && o.index === index);

  // links first, so nodes sit on top of them
  for (let r = 0; r < rows.length - 1; r++) {
    for (const node of rows[r]) {
      const from = position(node);
      for (const linkIndex of node.links) {
        const target = rows[r + 1][linkIndex];
        if (!target) continue;
        const to = position(target);
        const live = map.current && map.current.row === r && map.current.index === node.index;
        const walked = node.visited && target.visited;
        ctx.save();
        ctx.strokeStyle = live || walked ? 'rgba(255,255,255,0.9)' : 'rgba(128,165,208,0.55)';
        ctx.lineWidth = live || walked ? 3.6 : 2.4;
        if (!live && !walked) ctx.setLineDash([6, 6]);
        ctx.beginPath();
        ctx.moveTo(from.x, from.y);
        ctx.lineTo(to.x, to.y);
        ctx.stroke();
        ctx.restore();
      }
    }
  }

  rows.forEach((row, r) => {
    row.forEach((node, index) => {
      const at = position(node);
      const type = ROOM_TYPES[node.type];
      const open = isOpen(r, index);
      const here = map.current && map.current.row === r && map.current.index === index;
      const radius = node.type === 'boss' ? 38 : open ? 31 : 26;
      const hovered = inside({ x: at.x - radius, y: at.y - radius, w: radius * 2, h: radius * 2 }, view.pointer.x, view.pointer.y);
      const chosen = view.mapCursor === r * 10 + index;
      ctx.save();
      if (open) {
        ctx.shadowColor = type.color;
        ctx.shadowBlur = 26 + Math.sin(view.time * 3) * 8;
      }
      ctx.beginPath();
      ctx.arc(at.x, at.y, radius, 0, Math.PI * 2);
      // each room is washed in its own colour, so the road reads as colour before it reads as icons
      ctx.fillStyle = here ? 'rgba(255,255,255,0.95)'
        : open ? tint(type.color, 0.3)
          : node.visited ? 'rgba(14,21,33,0.95)' : tint(type.color, 0.13);
      ctx.fill();
      ctx.strokeStyle = here ? '#ffffff' : open || chosen ? type.color : tint(type.color, 0.6);
      ctx.lineWidth = open || chosen ? 3.6 : 2.2;
      ctx.stroke();
      ctx.restore();
      ctx.save();
      ctx.globalAlpha = open || here || node.visited ? 1 : 0.85;
      drawIcon(ctx, type.glyph, at.x, at.y, radius * 1.1, here ? '#14202f' : type.color);
      ctx.restore();
      if (chosen || (open && hovered)) {
        ctx.save();
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 2.4;
        ctx.setLineDash([9, 7]);
        ctx.beginPath();
        ctx.arc(at.x, at.y, radius + 11, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }
      if (node.type === 'boss' || open) {
        // The rooms sit closer together than a caption is wide, so the name rides on its own
        // opaque plate under the node: it stays readable whatever it crosses.
        const label = type.name.toUpperCase();
        const size = node.type === 'boss' ? 16 : 13;
        const width = measure(ctx, label, { size, weight: 800, title: true }) + 22;
        pill(ctx, at.x - width / 2, at.y + radius + 4, width, size + 11, label, {
          fill: 'rgba(6,10,17,0.96)', stroke: type.color, color: type.color,
          size, radius: 7, lineWidth: 1.6, title: true,
        });
      }
      regions.nodes.push({ rect: { x: at.x - radius - 6, y: at.y - radius - 6, w: radius * 2 + 12, h: radius * 2 + 12 }, row: r, index, open });
    });
  });

  if (map.current) {
    const standing = rows[map.current.row][map.current.index];
    const side = standing.lane <= 2 ? -1 : 1;
    text(ctx, 'YOU ARE HERE', LANE_X(standing.lane) + side * 40, BOTTOM - map.current.row * step + 5, {
      size: 13, weight: 800, align: side < 0 ? 'right' : 'left', color: '#ffffff', letterSpacing: 1.6,
    });
  } else {
    text(ctx, 'THE MOUTH OF THE SPIRE — PICK A ROOM', 640, BOTTOM + 36, {
      size: 14, weight: 800, align: 'center', color: COLORS.faint, letterSpacing: 1.6,
    });
  }

  drawLegend(ctx, run);
  drawCarried(ctx, run);
  drawKeyHints(ctx, [
    { key: '←→', label: 'choose room' },
    { key: 'ENTER', label: 'enter room' },
    { key: 'D', label: 'view deck' },
    { key: 'H', label: 'help' },
  ]);
  return regions;
}

/** A hex colour at an alpha, for the colour wash inside a room node. */
function tint(hex, alpha) {
  const value = parseInt(hex.slice(1), 16);
  return `rgba(${(value >> 16) & 255},${(value >> 8) & 255},${value & 255},${alpha})`;
}

/** Depth background: a shaft of rock with drifting spores. */
function drawCavern(ctx, time) {
  const g = ctx.createLinearGradient(0, 0, 0, 720);
  g.addColorStop(0, '#0d1626');
  g.addColorStop(0.6, '#0a1220');
  g.addColorStop(1, '#070a11');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 1280, 720);
  ctx.save();
  ctx.globalAlpha = 0.5;
  ctx.strokeStyle = 'rgba(70,110,150,0.25)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 8; i++) {
    ctx.beginPath();
    ctx.moveTo(90 + i * 150, 120);
    for (let y = 120; y < 700; y += 40) {
      ctx.lineTo(90 + i * 150 + Math.sin(y * 0.02 + i) * 22, y);
    }
    ctx.stroke();
  }
  ctx.restore();
  for (let i = 0; i < 26; i++) {
    const x = (i * 97 + Math.sin(time * 0.4 + i) * 40) % 1280;
    const y = (i * 53 + time * 12) % 640 + 70;
    ctx.fillStyle = `rgba(155,255,138,${0.1 + (i % 4) * 0.06})`;
    ctx.beginPath();
    ctx.arc(x, y, 1.8 + (i % 3), 0, Math.PI * 2);
    ctx.fill();
  }
}

/** What the run carries into the next room: the Lanternwright's health, glims and relics. */
function drawCarried(ctx, run) {
  const x = 22;
  const y = HUD_HEIGHT + 96;
  const w = 248;
  panel(ctx, x, y, w, 252, { fill: 'rgba(11,18,29,0.94)', stroke: COLORS.edge, radius: 14 });
  text(ctx, 'THE LANTERNWRIGHT', x + 18, y + 28, {
    size: 16, weight: 800, color: COLORS.bloom, letterSpacing: 1.8, title: true,
  });
  bar(ctx, x + 18, y + 40, w - 36, 24, run.player.hp, run.player.maxHp, { from: '#ff7a8c', to: '#a81f3c', labelSize: 16 });
  drawIcon(ctx, 'coin', x + 32, y + 86, 20, COLORS.gold);
  text(ctx, `${run.gold} glims`, x + 50, y + 92, { size: 18, weight: 800, color: COLORS.gold, title: true });
  text(ctx, 'RELICS', x + 18, y + 124, { size: 14, weight: 800, color: COLORS.gold, letterSpacing: 2, title: true });
  run.relics.slice(0, 5).forEach((id, index) => {
    const relic = relicById(id);
    if (!relic) return;
    const row = y + 148 + index * 22;
    drawRelicGlyph(ctx, relic.art, x + 30, row - 5, 16, COLORS.gold);
    text(ctx, relic.name, x + 48, row, { size: 14.5, weight: 700, color: COLORS.text });
  });
}

/** The key to the room icons, plus what the run is carrying. */
function drawLegend(ctx, run) {
  const x = 1006;
  const y = HUD_HEIGHT + 96;
  const w = 258;
  panel(ctx, x, y, w, 300, { fill: 'rgba(11,18,29,0.94)', stroke: COLORS.edge, radius: 14 });
  text(ctx, 'ROOMS', x + 18, y + 28, { size: 17, weight: 800, color: COLORS.cyan, letterSpacing: 2.4, title: true });
  let row = y + 50;
  for (const key of ['combat', 'elite', 'rest', 'shop', 'event', 'boss']) {
    const type = ROOM_TYPES[key];
    drawIcon(ctx, type.glyph, x + 30, row + 12, 20, type.color);
    text(ctx, type.name, x + 50, row + 10, { size: 16, weight: 800, color: type.color, title: true });
    text(ctx, type.hint, x + 50, row + 26, { size: 11.5, weight: 600, color: COLORS.dim, maxWidth: w - 64 });
    row += 42;
  }
  const deckPanel = y + 314;
  panel(ctx, x, deckPanel, w, 118, { fill: 'rgba(11,18,29,0.94)', stroke: COLORS.edge, radius: 14 });
  text(ctx, 'THE DECK', x + 18, deckPanel + 28, { size: 17, weight: 800, color: COLORS.bloom, letterSpacing: 2.4, title: true });
  text(ctx, `${run.deck.length} cards`, x + 18, deckPanel + 56, { size: 22, weight: 800, color: COLORS.text, title: true });
  text(ctx, `${upgradeCount(run.deck)} forged  ·  ${run.relics.length} relics`, x + 18, deckPanel + 78, {
    size: 14, weight: 600, color: COLORS.dim,
  });
  pill(ctx, x + 18, deckPanel + 88, 86, 22, 'D: DECK', {
    fill: 'rgba(110,231,255,0.14)', stroke: 'rgba(110,231,255,0.5)', color: COLORS.cyan, size: 12, radius: 6,
  });
  if (run.message) {
    paragraph(ctx, run.message, 24, 690, 520, { size: 14, weight: 600, color: COLORS.faint });
  }
}
