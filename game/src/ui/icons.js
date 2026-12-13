// Vector icons, drawn with paths so they stay sharp at any size and the game ships no images.
// They label intents (blade, shield, hex), rooms (flame, coin, crown) and resources (bolt, drop).

/** Draws icon `name` centred on (x, y), fitted to `size` pixels, in `color`. */
export function drawIcon(ctx, name, x, y, size, color) {
  const s = size / 2;
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = color;
  ctx.strokeStyle = color;
  ctx.lineWidth = Math.max(1.6, size * 0.11);
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  switch (name) {
    case 'blade':
      // a short sword: blade, crossguard, grip
      ctx.beginPath();
      ctx.moveTo(0, -s);
      ctx.lineTo(s * 0.3, -s * 0.62);
      ctx.lineTo(s * 0.26, s * 0.2);
      ctx.lineTo(-s * 0.26, s * 0.2);
      ctx.lineTo(-s * 0.3, -s * 0.62);
      ctx.closePath();
      ctx.fill();
      ctx.lineWidth = Math.max(2, size * 0.14);
      ctx.beginPath();
      ctx.moveTo(-s * 0.72, s * 0.3);
      ctx.lineTo(s * 0.72, s * 0.3);
      ctx.stroke();
      ctx.lineWidth = Math.max(2, size * 0.17);
      ctx.beginPath();
      ctx.moveTo(0, s * 0.36);
      ctx.lineTo(0, s * 0.92);
      ctx.stroke();
      break;
    case 'bladeshield':
      drawIcon(ctx, 'blade', -s * 0.3, 0, size * 0.78, color);
      drawIcon(ctx, 'shield', s * 0.55, s * 0.2, size * 0.62, color);
      break;
    case 'bladehex':
      drawIcon(ctx, 'blade', -s * 0.3, 0, size * 0.78, color);
      drawIcon(ctx, 'hex', s * 0.58, s * 0.26, size * 0.56, color);
      break;
    case 'shield':
      ctx.beginPath();
      ctx.moveTo(0, -s);
      ctx.lineTo(s * 0.86, -s * 0.58);
      ctx.lineTo(s * 0.72, s * 0.42);
      ctx.lineTo(0, s);
      ctx.lineTo(-s * 0.72, s * 0.42);
      ctx.lineTo(-s * 0.86, -s * 0.58);
      ctx.closePath();
      ctx.fill();
      break;
    case 'up':
      ctx.beginPath();
      ctx.moveTo(0, -s);
      ctx.lineTo(s * 0.9, 0);
      ctx.lineTo(s * 0.36, 0);
      ctx.lineTo(s * 0.36, s * 0.92);
      ctx.lineTo(-s * 0.36, s * 0.92);
      ctx.lineTo(-s * 0.36, 0);
      ctx.lineTo(-s * 0.9, 0);
      ctx.closePath();
      ctx.fill();
      break;
    case 'hex':
      ctx.beginPath();
      ctx.arc(0, 0, s * 0.82, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(-s * 0.45, -s * 0.45);
      ctx.lineTo(s * 0.45, s * 0.45);
      ctx.moveTo(s * 0.45, -s * 0.45);
      ctx.lineTo(-s * 0.45, s * 0.45);
      ctx.stroke();
      break;
    case 'heart':
      ctx.beginPath();
      ctx.moveTo(0, s * 0.9);
      ctx.bezierCurveTo(-s * 1.3, s * 0.05, -s * 0.62, -s, 0, -s * 0.38);
      ctx.bezierCurveTo(s * 0.62, -s, s * 1.3, s * 0.05, 0, s * 0.9);
      ctx.closePath();
      ctx.fill();
      break;
    case 'question':
      ctx.font = `800 ${size}px "Barlow", sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('?', 0, 1);
      break;
    case 'coin':
      ctx.beginPath();
      ctx.arc(0, 0, s * 0.9, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(0, 0, s * 0.42, 0, Math.PI * 2);
      ctx.fill();
      break;
    case 'flame':
      ctx.beginPath();
      ctx.moveTo(0, s);
      ctx.bezierCurveTo(-s * 1.05, s * 0.3, -s * 0.3, -s * 0.2, -s * 0.12, -s);
      ctx.bezierCurveTo(s * 0.4, -s * 0.35, s * 0.35, -s * 0.2, s * 0.5, -s * 0.55);
      ctx.bezierCurveTo(s * 1.15, s * 0.1, s * 0.75, s * 0.78, 0, s);
      ctx.closePath();
      ctx.fill();
      break;
    case 'skull':
      ctx.beginPath();
      ctx.arc(0, -s * 0.15, s * 0.82, Math.PI, 0);
      ctx.lineTo(s * 0.62, s * 0.42);
      ctx.lineTo(-s * 0.62, s * 0.42);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = 'rgba(8,12,20,0.9)';
      ctx.beginPath();
      ctx.arc(-s * 0.33, -s * 0.12, s * 0.22, 0, Math.PI * 2);
      ctx.arc(s * 0.33, -s * 0.12, s * 0.22, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = color;
      ctx.fillRect(-s * 0.5, s * 0.52, s, s * 0.3);
      break;
    case 'crown':
      ctx.beginPath();
      ctx.moveTo(-s, s * 0.6);
      ctx.lineTo(-s * 0.82, -s * 0.72);
      ctx.lineTo(-s * 0.3, s * 0.02);
      ctx.lineTo(0, -s * 0.92);
      ctx.lineTo(s * 0.3, s * 0.02);
      ctx.lineTo(s * 0.82, -s * 0.72);
      ctx.lineTo(s, s * 0.6);
      ctx.closePath();
      ctx.fill();
      break;
    case 'spiral':
      ctx.beginPath();
      for (let a = 0; a < Math.PI * 4; a += 0.18) {
        const r = s * 0.12 + (a / (Math.PI * 4)) * s * 0.88;
        const px = Math.cos(a) * r;
        const py = Math.sin(a) * r;
        if (a === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.stroke();
      break;
    case 'bolt':
      ctx.beginPath();
      ctx.moveTo(s * 0.28, -s);
      ctx.lineTo(-s * 0.62, s * 0.16);
      ctx.lineTo(-s * 0.04, s * 0.16);
      ctx.lineTo(-s * 0.3, s);
      ctx.lineTo(s * 0.66, -s * 0.22);
      ctx.lineTo(s * 0.06, -s * 0.22);
      ctx.closePath();
      ctx.fill();
      break;
    case 'drop':
      ctx.beginPath();
      ctx.moveTo(0, -s);
      ctx.bezierCurveTo(s * 0.9, -s * 0.1, s * 0.62, s, 0, s);
      ctx.bezierCurveTo(-s * 0.62, s, -s * 0.9, -s * 0.1, 0, -s);
      ctx.closePath();
      ctx.fill();
      break;
    case 'star':
      ctx.beginPath();
      for (let i = 0; i < 10; i++) {
        const a = (Math.PI / 5) * i - Math.PI / 2;
        const r = i % 2 === 0 ? s : s * 0.42;
        const px = Math.cos(a) * r;
        const py = Math.sin(a) * r;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fill();
      break;
    case 'plus':
      ctx.fillRect(-s * 0.26, -s, s * 0.52, s * 2);
      ctx.fillRect(-s, -s * 0.26, s * 2, s * 0.52);
      break;
    case 'lamp':
      ctx.beginPath();
      ctx.moveTo(-s * 0.1, -s);
      ctx.lineTo(s * 0.1, -s);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(0, s * 0.1, s * 0.66, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(0, s * 0.1, s * 0.3, 0, Math.PI * 2);
      ctx.fill();
      break;
    default:
      ctx.beginPath();
      ctx.arc(0, 0, s * 0.6, 0, Math.PI * 2);
      ctx.fill();
  }
  ctx.restore();
}
