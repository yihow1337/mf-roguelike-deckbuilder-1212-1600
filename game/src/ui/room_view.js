// The two quiet rooms: the Emberbed, where you mend or forge a card, and the Whisper rooms,
// where a short scene asks you to choose what it costs you.

import { COLORS } from './theme.js';
import { inside, panel, paragraph, pill, text, glow } from './draw.js';
import { drawIcon } from './icons.js';
import { drawHud, drawKeyHints, HUD_HEIGHT } from './hud.js';

/** The rest site: mend, or forge one card into its + form. */
export function drawRest(ctx, run, view) {
  const regions = { buttons: [] };
  emberBackdrop(ctx, view.time);
  drawHud(ctx, run, view.pointer);

  text(ctx, 'THE EMBERBED', 640, HUD_HEIGHT + 56, {
    size: 38, weight: 800, align: 'center', color: COLORS.gold, title: true, letterSpacing: 4,
    shadow: 'rgba(255,193,77,0.4)', shadowSize: 22,
  });
  text(ctx, 'Coals someone else banked, still warm. You have time for one thing only.', 640, HUD_HEIGHT + 84, {
    size: 16, weight: 600, align: 'center', color: COLORS.dim,
  });

  const heal = Math.round(run.player.maxHp * 0.3);
  const options = [
    { id: 'mend', key: '1', icon: 'heart', name: 'MEND', detail: `Recover ${heal} HP and sleep until the spire stirs.`, color: COLORS.mint },
    { id: 'forge', key: '2', icon: 'flame', name: 'FORGE', detail: 'Hold one card in the coals until it becomes its + form.', color: COLORS.gold },
  ];
  options.forEach((option, index) => {
    const rect = { x: 220 + index * 440, y: 250, w: 400, h: 240 };
    const hot = inside(rect, view.pointer.x, view.pointer.y);
    if (hot) glow(ctx, rect.x + rect.w / 2, rect.y + rect.h / 2, 240, 'rgba(255,193,77,0.18)', 1);
    panel(ctx, rect.x, rect.y, rect.w, rect.h, {
      fill: hot ? 'rgba(34,30,18,0.96)' : 'rgba(16,24,38,0.94)',
      stroke: option.color, radius: 16, lineWidth: hot ? 3 : 2,
    });
    drawIcon(ctx, option.icon, rect.x + rect.w / 2, rect.y + 72, 56, option.color);
    text(ctx, option.name, rect.x + rect.w / 2, rect.y + 142, {
      size: 30, weight: 800, align: 'center', color: option.color, title: true, letterSpacing: 3,
    });
    paragraph(ctx, option.detail, rect.x + 34, rect.y + 174, rect.w - 68, {
      size: 15, weight: 600, color: COLORS.text, lineHeight: 20, align: 'center',
    });
    pill(ctx, rect.x + 16, rect.y + 16, 30, 26, option.key, {
      fill: 'rgba(8,13,21,0.95)', stroke: COLORS.cyan, color: COLORS.cyan, size: 15, radius: 7,
    });
    regions.buttons.push({ id: option.id, rect });
  });

  text(ctx, `HP ${run.player.hp}/${run.player.maxHp}  ·  deck ${run.deck.length} cards`, 640, 548, {
    size: 18, weight: 700, align: 'center', color: COLORS.dim,
  });
  drawKeyHints(ctx, [
    { key: '1', label: 'mend' },
    { key: '2', label: 'forge a card' },
    { key: 'D', label: 'deck' },
  ]);
  return regions;
}

/** A Whisper room: the scene, then two or three choices with their price printed. */
export function drawEvent(ctx, run, view) {
  const regions = { buttons: [] };
  const event = run.event.def;
  const result = run.event.result;
  whisperBackdrop(ctx, view.time);
  drawHud(ctx, run, view.pointer);

  text(ctx, event.name.toUpperCase(), 640, HUD_HEIGHT + 56, {
    size: 36, weight: 800, align: 'center', color: COLORS.violet, title: true, letterSpacing: 4,
    shadow: 'rgba(181,140,255,0.4)', shadowSize: 22,
  });
  paragraph(ctx, event.text, 340, HUD_HEIGHT + 96, 600, {
    size: 17, weight: 600, color: COLORS.text, lineHeight: 24, align: 'center',
  });

  if (!result) {
    event.choices.forEach((choice, index) => {
      const rect = { x: 300, y: 260 + index * 96, w: 680, h: 80 };
      const hot = inside(rect, view.pointer.x, view.pointer.y);
      panel(ctx, rect.x, rect.y, rect.w, rect.h, {
        fill: hot ? 'rgba(38,28,58,0.96)' : 'rgba(16,22,36,0.94)',
        stroke: hot ? COLORS.violet : COLORS.edge, radius: 14, lineWidth: hot ? 2.8 : 1.8,
      });
      pill(ctx, rect.x + 16, rect.y + 27, 30, 26, String(index + 1), {
        fill: 'rgba(8,13,21,0.95)', stroke: COLORS.cyan, color: COLORS.cyan, size: 15, radius: 7,
      });
      text(ctx, choice.label, rect.x + 60, rect.y + 34, { size: 21, weight: 800, color: COLORS.text, title: true });
      text(ctx, choice.detail, rect.x + 60, rect.y + 60, { size: 15, weight: 600, color: COLORS.dim });
      regions.buttons.push({ id: `choice${index}`, rect });
    });
  } else {
    panel(ctx, 380, 280, 520, 180, { fill: 'rgba(18,26,42,0.95)', stroke: COLORS.violet, radius: 16 });
    text(ctx, result.label, 640, 318, { size: 24, weight: 800, align: 'center', color: COLORS.violet, title: true });
    result.lines.forEach((line, index) => {
      text(ctx, line, 640, 356 + index * 28, { size: 18, weight: 600, align: 'center', color: COLORS.text });
    });
    const rect = { x: 540, y: 500, w: 200, h: 52 };
    const hot = inside(rect, view.pointer.x, view.pointer.y);
    panel(ctx, rect.x, rect.y, rect.w, rect.h, {
      fill: hot ? 'rgba(110,231,255,0.2)' : 'rgba(18,28,44,0.95)', stroke: COLORS.cyan, radius: 12,
    });
    text(ctx, 'WALK ON', rect.x + rect.w / 2, rect.y + 33, {
      size: 20, weight: 800, align: 'center', color: COLORS.cyan, title: true, letterSpacing: 2,
    });
    regions.buttons.push({ id: 'leave', rect });
  }

  drawKeyHints(ctx, [
    { key: '1-3', label: 'choose' },
    { key: 'ENTER', label: 'walk on' },
    { key: 'D', label: 'deck' },
  ]);
  return regions;
}

function emberBackdrop(ctx, time) {
  const g = ctx.createRadialGradient(640, 420, 40, 640, 420, 700);
  g.addColorStop(0, '#2a1d12');
  g.addColorStop(0.5, '#121523');
  g.addColorStop(1, '#070a11');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 1280, 720);
  for (let i = 0; i < 30; i++) {
    const x = 640 + Math.sin(i * 2.1 + time) * 260;
    const y = 660 - ((i * 37 + time * 55) % 520);
    ctx.fillStyle = `rgba(255,170,90,${0.08 + (i % 4) * 0.05})`;
    ctx.beginPath();
    ctx.arc(x, y, 2 + (i % 3), 0, Math.PI * 2);
    ctx.fill();
  }
}

function whisperBackdrop(ctx, time) {
  const g = ctx.createLinearGradient(0, 0, 0, 720);
  g.addColorStop(0, '#171029');
  g.addColorStop(0.6, '#0d1020');
  g.addColorStop(1, '#070711');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 1280, 720);
  ctx.save();
  ctx.strokeStyle = 'rgba(181,140,255,0.16)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 9; i++) {
    ctx.beginPath();
    for (let x = 0; x <= 1280; x += 24) {
      const y = 120 + i * 62 + Math.sin(x * 0.012 + time * 0.8 + i) * 16;
      if (x === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();
  }
  ctx.restore();
}
