// Canvas primitives every screen shares: rounded panels, labelled text, bars and pills. Keeping
// them here is what makes the game look like one object instead of six screens.

import { COLORS, font } from './theme.js';

/** Traces a rounded rectangle; the caller fills or strokes it. */
export function roundRect(ctx, x, y, w, h, r) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.lineTo(x + w - radius, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + radius);
  ctx.lineTo(x + w, y + h - radius);
  ctx.quadraticCurveTo(x + w, y + h, x + w - radius, y + h);
  ctx.lineTo(x + radius, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - radius);
  ctx.lineTo(x, y + radius);
  ctx.quadraticCurveTo(x, y, x + radius, y);
  ctx.closePath();
}

/** A framed panel: the standard surface behind every group of information. */
export function panel(ctx, x, y, w, h, options) {
  const o = options || {};
  ctx.save();
  if (o.glow) {
    ctx.shadowColor = o.glow;
    ctx.shadowBlur = o.glowSize || 26;
  }
  roundRect(ctx, x, y, w, h, o.radius === undefined ? 14 : o.radius);
  ctx.fillStyle = o.fill || COLORS.panel;
  ctx.fill();
  ctx.shadowBlur = 0;
  if (o.stroke !== null) {
    ctx.strokeStyle = o.stroke || COLORS.edge;
    ctx.lineWidth = o.lineWidth || 2;
    ctx.stroke();
  }
  ctx.restore();
}

/** A vertical gradient fill, as a style. */
export function vgrad(ctx, x, y, h, from, to) {
  const g = ctx.createLinearGradient(x, y, x, y + h);
  g.addColorStop(0, from);
  g.addColorStop(1, to);
  return g;
}

/** Draws one line of text. Options: size, weight, color, align, baseline, title, shadow, alpha. */
export function text(ctx, string, x, y, options) {
  const o = options || {};
  ctx.save();
  ctx.font = font(o.weight || 600, o.size || 18, o.title);
  ctx.fillStyle = o.color || COLORS.text;
  ctx.textAlign = o.align || 'left';
  ctx.textBaseline = o.baseline || 'alphabetic';
  if (o.alpha !== undefined) ctx.globalAlpha = o.alpha;
  if (o.letterSpacing !== undefined && 'letterSpacing' in ctx) ctx.letterSpacing = `${o.letterSpacing}px`;
  if (o.shadow) {
    ctx.shadowColor = o.shadow;
    ctx.shadowBlur = o.shadowSize || 10;
  }
  if (o.outline) {
    ctx.lineWidth = o.outlineWidth || 5;
    ctx.strokeStyle = o.outline;
    ctx.lineJoin = 'round';
    ctx.strokeText(string, x, y);
  }
  ctx.fillText(string, x, y, o.maxWidth);
  ctx.restore();
}

/** Wraps a string to `width`, returning the height it used. */
export function paragraph(ctx, string, x, y, width, options) {
  const o = options || {};
  const size = o.size || 16;
  const lineHeight = o.lineHeight || size * 1.25;
  ctx.save();
  ctx.font = font(o.weight || 500, size, o.title);
  const words = String(string).split(/\s+/);
  const lines = [];
  let line = '';
  for (const word of words) {
    const candidate = line === '' ? word : `${line} ${word}`;
    if (ctx.measureText(candidate).width > width && line !== '') {
      lines.push(line);
      line = word;
    } else {
      line = candidate;
    }
  }
  if (line !== '') lines.push(line);
  ctx.restore();
  // x is the left edge of the text box, so a centred or right-set paragraph has to be laid out
  // against the far side of that box rather than against the edge itself
  const anchor = o.align === 'center' ? x + width / 2 : o.align === 'right' ? x + width : x;
  lines.forEach((entry, index) => {
    text(ctx, entry, anchor, y + index * lineHeight, Object.assign({}, o, { size }));
  });
  return lines.length * lineHeight;
}

/** The width one line of text would take with these options. */
export function measure(ctx, string, options) {
  const o = options || {};
  ctx.save();
  ctx.font = font(o.weight || 600, o.size || 18, o.title);
  const width = ctx.measureText(string).width;
  ctx.restore();
  return width;
}

/** A value bar (HP, experience): track, fill, and the number over it. */
export function bar(ctx, x, y, w, h, value, max, options) {
  const o = options || {};
  const ratio = max <= 0 ? 0 : Math.max(0, Math.min(1, value / max));
  roundRect(ctx, x, y, w, h, h / 2);
  ctx.fillStyle = o.track || 'rgba(6,11,19,0.85)';
  ctx.fill();
  ctx.strokeStyle = o.stroke || 'rgba(120,150,185,0.5)';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  if (ratio > 0) {
    ctx.save();
    roundRect(ctx, x, y, w, h, h / 2);
    ctx.clip();
    ctx.fillStyle = vgrad(ctx, x, y, h, o.from || '#ff6b7f', o.to || '#b32b44');
    ctx.fillRect(x, y, w * ratio, h);
    ctx.fillStyle = 'rgba(255,255,255,0.18)';
    ctx.fillRect(x, y, w * ratio, h * 0.42);
    ctx.restore();
  }
  if (o.label !== false) {
    text(ctx, o.label || `${value}/${max}`, x + w / 2, y + h / 2 + 1, {
      size: o.labelSize || Math.round(h * 0.72),
      weight: 800,
      align: 'center',
      baseline: 'middle',
      color: '#ffffff',
      outline: 'rgba(5,9,15,0.85)',
      outlineWidth: 4,
    });
  }
}

/** A small rounded tag: a status pip, a cost, a keyword. */
export function pill(ctx, x, y, w, h, label, options) {
  const o = options || {};
  roundRect(ctx, x, y, w, h, o.radius === undefined ? h / 2 : o.radius);
  ctx.fillStyle = o.fill || 'rgba(10,16,26,0.9)';
  ctx.fill();
  if (o.stroke !== null) {
    ctx.strokeStyle = o.stroke || COLORS.edge;
    ctx.lineWidth = o.lineWidth || 1.6;
    ctx.stroke();
  }
  if (label !== undefined && label !== null) {
    text(ctx, label, x + w / 2, y + h / 2 + 0.5, {
      size: o.size || Math.round(h * 0.6),
      weight: o.weight || 800,
      align: 'center',
      baseline: 'middle',
      color: o.color || COLORS.text,
      title: o.title,
    });
  }
}

/** A soft radial bloom, used behind the lantern, the energy orb and boss art. */
export function glow(ctx, x, y, radius, color, strength) {
  const g = ctx.createRadialGradient(x, y, 0, x, y, radius);
  g.addColorStop(0, color);
  g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.save();
  ctx.globalAlpha = strength === undefined ? 0.5 : strength;
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

/** Whether a point is inside a rectangle `{ x, y, w, h }`. */
export function inside(rect, px, py) {
  return !!rect && px >= rect.x && px <= rect.x + rect.w && py >= rect.y && py <= rect.y + rect.h;
}
