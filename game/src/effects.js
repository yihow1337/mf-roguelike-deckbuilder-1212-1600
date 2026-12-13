// Hit feel: floating damage numbers, spore motes, screen shake and the white flash a killing blow
// leaves. Everything here is seeded from the run's rng, so a screenshot frame is reproducible.

import { makeRng } from './rng.js';

export function createEffects(seed) {
  const rng = makeRng((seed ^ 0x51ed2701) >>> 0);
  const numbers = [];
  const motes = [];
  const rings = [];
  let shake = 0;
  let flash = 0;

  return {
    /** A number that pops off a hit: damage in red, block in blue, healing in green. */
    number(x, y, text, color, size) {
      numbers.push({
        x: x + rng.int(-10, 10),
        y,
        text: String(text),
        color: color || '#ffd9c9',
        size: size || 34,
        life: 0,
        span: 0.95,
        rise: 46 + rng.int(0, 18),
        tilt: (rng.float() - 0.5) * 10,
      });
    },

    /** A burst of drifting spore motes where something landed. */
    burst(x, y, color, count) {
      for (let i = 0; i < (count || 10); i++) {
        const angle = rng.float() * Math.PI * 2;
        const speed = 40 + rng.float() * 150;
        motes.push({
          x, y,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed - 40,
          r: 1.6 + rng.float() * 3.2,
          color: color || '#9bff8a',
          life: 0,
          span: 0.5 + rng.float() * 0.5,
        });
      }
    },

    /** An expanding ring: a card landing, a power coming online. */
    ring(x, y, color, radius) {
      rings.push({ x, y, color: color || '#8ef0ff', radius: radius || 70, life: 0, span: 0.45 });
    },

    /** Knock the whole screen for a moment. */
    shake(amount) {
      shake = Math.min(26, shake + amount);
    },

    /** Wash the screen white for an instant. */
    flash(amount) {
      flash = Math.min(0.85, flash + amount);
    },

    /** How far the camera is pushed this frame. */
    offset() {
      if (shake <= 0.05) return { x: 0, y: 0 };
      return {
        x: (rng.float() - 0.5) * shake,
        y: (rng.float() - 0.5) * shake,
      };
    },

    /** Current white-out, 0 to 1. */
    flashLevel() {
      return flash;
    },

    update(dt) {
      shake *= Math.pow(0.0016, dt);
      flash = Math.max(0, flash - dt * 2.4);
      for (let i = numbers.length - 1; i >= 0; i--) {
        const n = numbers[i];
        n.life += dt;
        if (n.life >= n.span) numbers.splice(i, 1);
      }
      for (let i = motes.length - 1; i >= 0; i--) {
        const m = motes[i];
        m.life += dt;
        m.x += m.vx * dt;
        m.y += m.vy * dt;
        m.vy += 150 * dt;
        m.vx *= 0.96;
        if (m.life >= m.span) motes.splice(i, 1);
      }
      for (let i = rings.length - 1; i >= 0; i--) {
        const r = rings[i];
        r.life += dt;
        if (r.life >= r.span) rings.splice(i, 1);
      }
    },

    draw(ctx) {
      for (const m of motes) {
        const t = m.life / m.span;
        ctx.globalAlpha = Math.max(0, 1 - t);
        ctx.fillStyle = m.color;
        ctx.beginPath();
        ctx.arc(m.x, m.y, m.r * (1 - t * 0.4), 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
      for (const r of rings) {
        const t = r.life / r.span;
        ctx.globalAlpha = Math.max(0, 0.75 - t * 0.75);
        ctx.strokeStyle = r.color;
        ctx.lineWidth = 4 * (1 - t) + 1;
        ctx.beginPath();
        ctx.arc(r.x, r.y, r.radius * (0.35 + t * 0.9), 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
      for (const n of numbers) {
        const t = n.life / n.span;
        const y = n.y - n.rise * Math.pow(t, 0.6);
        const pop = t < 0.14 ? 1.25 - t : 1.02 - t * 0.12;
        ctx.save();
        ctx.translate(n.x + n.tilt * t, y);
        ctx.scale(pop, pop);
        ctx.globalAlpha = t > 0.7 ? Math.max(0, 1 - (t - 0.7) / 0.3) : 1;
        ctx.font = `800 ${n.size}px "Barlow", "Trebuchet MS", sans-serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.lineWidth = 6;
        ctx.strokeStyle = 'rgba(6,10,16,0.92)';
        ctx.strokeText(n.text, 0, 0);
        ctx.fillStyle = n.color;
        ctx.fillText(n.text, 0, 0);
        ctx.restore();
      }
      ctx.globalAlpha = 1;
    },

    /** Drops everything on screen: used when a scene changes. */
    clear() {
      numbers.length = 0;
      motes.length = 0;
      rings.length = 0;
      shake = 0;
      flash = 0;
    },
  };
}
