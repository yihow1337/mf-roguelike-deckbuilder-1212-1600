// Every creature, the Lanternwright and the emblem on each card, drawn with canvas paths. The
// game ships no image files: all of this art is code, so it scales cleanly and loads instantly.

import { drawIcon } from './icons.js';

const PALETTES = {
  tick: ['#7f9b4e', '#49632c', '#d8ff8a'],
  moth: ['#b89bd8', '#5e4a7a', '#ffe9b0'],
  choir: ['#c08a5a', '#6b4327', '#ffd9a0'],
  grub: ['#d1a05c', '#7a5527', '#ffe3a8'],
  bishop: ['#6f8fb5', '#36506e', '#bfe4ff'],
  hound: ['#9fd8e8', '#436a7d', '#e8ffff'],
  chorister: ['#8f7fb8', '#473a66', '#e0d4ff'],
  knight: ['#8a9aa8', '#3f4c58', '#d7f0ff'],
  lanternfoe: ['#d8d0a0', '#7a7240', '#fffbd0'],
  warden: ['#6fa36a', '#33522f', '#d4ff9e'],
  widow: ['#b06a8e', '#5c2f44', '#ffc2e0'],
  chanter: ['#e08a55', '#7d3d1d', '#ffd59a'],
  bloomboss: ['#ff7fa8', '#7a2b48', '#ffd6e6'],
  carillon: ['#c9b07a', '#6a5430', '#ffeec0'],
  hollowboss: ['#a06ad8', '#4a2470', '#e9c8ff'],
};

function eyes(ctx, x, y, spread, radius, color, glowColor) {
  ctx.save();
  ctx.shadowColor = glowColor || color;
  ctx.shadowBlur = radius * 4;
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(x - spread, y, radius, 0, Math.PI * 2);
  ctx.arc(x + spread, y, radius, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

/** A hex colour mixed toward white (amount > 0) or toward the dark of the spire (amount < 0). */
function shift(hex, amount) {
  const value = parseInt(hex.slice(1), 16);
  const mix = (channel) => {
    const target = amount > 0 ? 255 : 18;
    return Math.round(channel + (target - channel) * Math.abs(amount));
  };
  return `rgb(${mix((value >> 16) & 255)},${mix((value >> 8) & 255)},${mix(value & 255)})`;
}

/** A silhouette fill, lit from above: the spire's light falls from the Lanternwright's lamp. */
function bodyFill(ctx, fill) {
  const g = ctx.createLinearGradient(0, -96, 0, 84);
  g.addColorStop(0, shift(fill, 0.22));
  g.addColorStop(0.5, fill);
  g.addColorStop(1, shift(fill, -0.32));
  return g;
}

/** A body part. The fill is shaded from an upper-left highlight so the shape reads as round. */
function blob(ctx, x, y, rx, ry, fill) {
  const reach = Math.max(rx, ry);
  const g = ctx.createRadialGradient(x - rx * 0.32, y - ry * 0.4, reach * 0.1, x, y, reach * 1.25);
  g.addColorStop(0, shift(fill, 0.26));
  g.addColorStop(0.55, fill);
  g.addColorStop(1, shift(fill, -0.34));
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();
}

function legs(ctx, x, y, count, spread, length, color, sway) {
  ctx.strokeStyle = color;
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  for (let i = 0; i < count; i++) {
    const t = count === 1 ? 0 : i / (count - 1) - 0.5;
    ctx.beginPath();
    ctx.moveTo(x + t * spread * 0.5, y);
    ctx.quadraticCurveTo(x + t * spread, y + length * 0.55, x + t * spread * 1.35 + Math.sin(sway + i) * 3, y + length);
    ctx.stroke();
  }
}

/** One creature, centred on (x, y): art key chooses the shape, `time` drives its idle sway. */
export function drawCreature(ctx, art, x, y, scale, time, hurt) {
  const [skin, shade, light] = PALETTES[art] || PALETTES.tick;
  const sway = Math.sin(time * 1.4) * 4 * scale;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  // the shadow stays on the floor while the body sways above it, which is what sells the hover
  ctx.save();
  ctx.fillStyle = 'rgba(0,0,0,0.38)';
  ctx.beginPath();
  ctx.ellipse(0, 62, 46 - sway * 0.6, 11, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  ctx.translate(0, sway / scale);
  if (hurt > 0) {
    ctx.shadowColor = 'rgba(255,90,90,0.9)';
    ctx.shadowBlur = 28 * hurt;
  }
  switch (art) {
    case 'tick': {
      blob(ctx, 0, 6, 44, 34, shade);
      blob(ctx, 0, -2, 38, 28, skin);
      legs(ctx, 0, 24, 6, 90, 34, shade, time * 3);
      eyes(ctx, 0, -8, 13, 6, light);
      break;
    }
    case 'moth': {
      ctx.fillStyle = bodyFill(ctx, shade);
      ctx.beginPath();
      ctx.ellipse(-34, -10, 32, 44, -0.5 + Math.sin(time * 5) * 0.18, 0, Math.PI * 2);
      ctx.ellipse(34, -10, 32, 44, 0.5 - Math.sin(time * 5) * 0.18, 0, Math.PI * 2);
      ctx.fill();
      blob(ctx, 0, 0, 14, 40, skin);
      eyes(ctx, 0, -26, 8, 5, light);
      break;
    }
    case 'choir': {
      ctx.fillStyle = bodyFill(ctx, shade);
      ctx.beginPath();
      ctx.moveTo(-40, 46);
      ctx.lineTo(-24, -44);
      ctx.lineTo(24, -44);
      ctx.lineTo(40, 46);
      ctx.closePath();
      ctx.fill();
      blob(ctx, 0, -50, 22, 22, skin);
      ctx.strokeStyle = light;
      ctx.lineWidth = 2;
      for (let i = -1; i <= 1; i++) {
        ctx.beginPath();
        ctx.arc(0, -50, 30 + i * 8 + Math.sin(time * 3 + i) * 3, Math.PI * 1.15, Math.PI * 1.85);
        ctx.stroke();
      }
      eyes(ctx, 0, -52, 7, 4, light);
      break;
    }
    case 'grub': {
      for (let i = 0; i < 4; i++) {
        blob(ctx, -30 + i * 20, 10 - i * 4 + Math.sin(time * 2 + i) * 3, 22 - i * 2, 20 - i, i % 2 ? shade : skin);
      }
      eyes(ctx, 36, 0, 8, 5, light);
      break;
    }
    case 'bishop': {
      ctx.fillStyle = bodyFill(ctx, shade);
      ctx.beginPath();
      ctx.moveTo(-36, 52);
      ctx.quadraticCurveTo(-30, -40, 0, -62);
      ctx.quadraticCurveTo(30, -40, 36, 52);
      ctx.closePath();
      ctx.fill();
      blob(ctx, 0, -56, 18, 24, skin);
      ctx.strokeStyle = light;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(26, -10);
      ctx.lineTo(42, 36);
      ctx.stroke();
      blob(ctx, 44, 40, 9, 9, light);
      eyes(ctx, 0, -58, 7, 4, '#0a0f18');
      break;
    }
    case 'hound': {
      blob(ctx, 0, 6, 46, 26, shade);
      ctx.fillStyle = bodyFill(ctx, skin);
      ctx.beginPath();
      ctx.moveTo(26, -8);
      ctx.lineTo(62, 2);
      ctx.lineTo(26, 22);
      ctx.closePath();
      ctx.fill();
      legs(ctx, 0, 28, 4, 70, 28, shade, time * 4);
      for (let i = 0; i < 5; i++) {
        ctx.fillStyle = light;
        ctx.beginPath();
        ctx.moveTo(-30 + i * 14, -18);
        ctx.lineTo(-24 + i * 14, -42 - (i % 2) * 10);
        ctx.lineTo(-18 + i * 14, -18);
        ctx.closePath();
        ctx.fill();
      }
      eyes(ctx, 40, 2, 6, 4, '#ffffff');
      break;
    }
    case 'chorister': {
      ctx.fillStyle = bodyFill(ctx, shade);
      ctx.beginPath();
      ctx.moveTo(-44, 56);
      ctx.lineTo(-20, -56);
      ctx.lineTo(20, -56);
      ctx.lineTo(44, 56);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = bodyFill(ctx, skin);
      ctx.beginPath();
      ctx.arc(0, -56, 26, Math.PI, 0);
      ctx.fill();
      ctx.strokeStyle = light;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(0, -40, 46 + Math.sin(time * 4) * 4, Math.PI * 1.1, Math.PI * 1.9);
      ctx.stroke();
      eyes(ctx, 0, -58, 10, 5, light);
      break;
    }
    case 'knight': {
      ctx.fillStyle = bodyFill(ctx, shade);
      ctx.fillRect(-34, -34, 68, 86);
      ctx.fillStyle = bodyFill(ctx, skin);
      ctx.beginPath();
      ctx.moveTo(-34, -34);
      ctx.lineTo(0, -62);
      ctx.lineTo(34, -34);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = light;
      ctx.fillRect(-20, -26, 40, 7);
      ctx.strokeStyle = skin;
      ctx.lineWidth = 7;
      ctx.beginPath();
      ctx.moveTo(38, -46);
      ctx.lineTo(60, 44);
      ctx.stroke();
      eyes(ctx, 0, -24, 11, 4, '#ff8f6a');
      break;
    }
    case 'lanternfoe': {
      ctx.strokeStyle = shade;
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(0, -62);
      ctx.lineTo(0, -34);
      ctx.stroke();
      ctx.fillStyle = 'rgba(255,250,200,0.22)';
      ctx.beginPath();
      ctx.arc(0, 4, 48, 0, Math.PI * 2);
      ctx.fill();
      blob(ctx, 0, 4, 32, 38, skin);
      blob(ctx, 0, 4, 16, 20, light);
      legs(ctx, 0, 40, 3, 50, 26, shade, time * 2);
      eyes(ctx, 0, 0, 11, 5, '#5b4a1f');
      break;
    }
    case 'warden': {
      blob(ctx, 0, 10, 50, 46, shade);
      ctx.strokeStyle = skin;
      ctx.lineWidth = 6;
      for (let i = 0; i < 7; i++) {
        const a = -Math.PI * 0.9 + (i / 6) * Math.PI * 0.8;
        ctx.beginPath();
        ctx.moveTo(Math.cos(a) * 36, Math.sin(a) * 34 + 6);
        ctx.lineTo(Math.cos(a) * 68, Math.sin(a) * 62 + 6);
        ctx.stroke();
      }
      blob(ctx, 0, 2, 34, 30, skin);
      eyes(ctx, 0, -2, 14, 7, light);
      break;
    }
    case 'widow': {
      legs(ctx, 0, -6, 4, 150, 58, shade, time * 2);
      legs(ctx, 0, 6, 4, 130, -52, shade, time * 2 + 1);
      blob(ctx, 0, 10, 40, 36, shade);
      blob(ctx, 0, -22, 24, 20, skin);
      eyes(ctx, 0, -24, 11, 5, light);
      eyes(ctx, 0, -14, 18, 3, light);
      break;
    }
    case 'chanter': {
      ctx.fillStyle = bodyFill(ctx, shade);
      ctx.beginPath();
      ctx.moveTo(-46, 58);
      ctx.quadraticCurveTo(-20, -30, 0, -66);
      ctx.quadraticCurveTo(20, -30, 46, 58);
      ctx.closePath();
      ctx.fill();
      for (let i = 0; i < 3; i++) {
        ctx.fillStyle = light;
        ctx.globalAlpha = 0.5 + Math.sin(time * 5 + i) * 0.3;
        ctx.beginPath();
        ctx.arc(-24 + i * 24, -26 - i * 10, 7, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
      blob(ctx, 0, -62, 20, 18, skin);
      eyes(ctx, 0, -62, 8, 5, '#fff2d0');
      break;
    }
    case 'bloomboss': {
      ctx.fillStyle = bodyFill(ctx, shade);
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2 + time * 0.3;
        ctx.save();
        ctx.rotate(a);
        ctx.beginPath();
        ctx.ellipse(0, -76, 26, 54, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
      blob(ctx, 0, 0, 58, 58, skin);
      blob(ctx, 0, 0, 34, 34, light);
      eyes(ctx, 0, -4, 18, 8, '#4a0f24');
      legs(ctx, 0, 48, 5, 130, 46, shade, time * 1.5);
      break;
    }
    case 'carillon': {
      ctx.fillStyle = bodyFill(ctx, shade);
      ctx.beginPath();
      ctx.moveTo(-64, 70);
      ctx.quadraticCurveTo(-54, -54, 0, -86);
      ctx.quadraticCurveTo(54, -54, 64, 70);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = light;
      ctx.lineWidth = 3;
      for (let i = -2; i <= 2; i++) {
        ctx.beginPath();
        ctx.moveTo(i * 22, -40);
        ctx.lineTo(i * 26, 62);
        ctx.stroke();
      }
      blob(ctx, 0, 74, 20, 14, light);
      blob(ctx, 0, -92, 22, 18, skin);
      eyes(ctx, 0, -92, 9, 5, '#2a1d05');
      break;
    }
    case 'hollowboss': {
      ctx.fillStyle = bodyFill(ctx, shade);
      ctx.beginPath();
      ctx.moveTo(-86, 86);
      ctx.quadraticCurveTo(-70, -60, 0, -104);
      ctx.quadraticCurveTo(70, -60, 86, 86);
      ctx.closePath();
      ctx.fill();
      for (let i = 0; i < 6; i++) {
        const a = -Math.PI * 0.85 + (i / 5) * Math.PI * 0.7;
        ctx.strokeStyle = skin;
        ctx.lineWidth = 8;
        ctx.beginPath();
        ctx.moveTo(Math.cos(a) * 40, Math.sin(a) * 40 - 20);
        ctx.quadraticCurveTo(Math.cos(a) * 96, Math.sin(a) * 110 - 30, Math.cos(a) * 118 + Math.sin(time * 2 + i) * 6, Math.sin(a) * 96 - 10);
        ctx.stroke();
      }
      blob(ctx, 0, -14, 56, 60, skin);
      blob(ctx, 0, -14, 30, 34, light);
      eyes(ctx, 0, -18, 20, 9, '#2b0a44');
      break;
    }
    default:
      blob(ctx, 0, 0, 40, 36, skin);
      eyes(ctx, 0, -6, 12, 6, light);
  }
  ctx.restore();
}

/** The Lanternwright: a hooded figure whose lamp is the only honest light in the spire. */
export function drawHero(ctx, x, y, scale, time, hurt) {
  ctx.save();
  ctx.translate(x, y + Math.sin(time * 1.1) * 3);
  ctx.scale(scale, scale);
  if (hurt > 0) {
    ctx.shadowColor = 'rgba(255,100,100,0.9)';
    ctx.shadowBlur = 30 * hurt;
  }
  // robe: a wide A, lit from the lantern side so the silhouette reads against the cavern
  const robe = ctx.createLinearGradient(-44, -40, 44, 78);
  robe.addColorStop(0, '#3a5c89');
  robe.addColorStop(0.5, '#24395a');
  robe.addColorStop(1, '#141f33');
  ctx.fillStyle = robe;
  ctx.beginPath();
  ctx.moveTo(-62, 78);
  ctx.quadraticCurveTo(-48, -6, -38, -30);
  ctx.lineTo(38, -30);
  ctx.quadraticCurveTo(48, -6, 62, 78);
  ctx.quadraticCurveTo(0, 88, -62, 78);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(155,255,138,0.45)';
  ctx.lineWidth = 2.2;
  ctx.stroke();
  // a strip of lighter cloth down the middle, and the belt
  ctx.fillStyle = 'rgba(126,172,220,0.32)';
  ctx.beginPath();
  ctx.moveTo(-13, -28);
  ctx.lineTo(13, -28);
  ctx.quadraticCurveTo(18, 30, 24, 76);
  ctx.lineTo(-24, 76);
  ctx.quadraticCurveTo(-18, 30, -13, -28);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#6f8aa8';
  ctx.fillRect(-30, 2, 60, 8);
  // cowl and hood
  ctx.fillStyle = '#1a2942';
  ctx.beginPath();
  ctx.moveTo(-40, -22);
  ctx.quadraticCurveTo(-34, -70, 0, -78);
  ctx.quadraticCurveTo(34, -70, 40, -22);
  ctx.quadraticCurveTo(0, -10, -40, -22);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(160,210,255,0.45)';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = '#0a1120';
  ctx.beginPath();
  ctx.ellipse(0, -46, 19, 21, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.save();
  ctx.shadowColor = '#9bff8a';
  ctx.shadowBlur = 18;
  ctx.fillStyle = '#d4ffc6';
  ctx.beginPath();
  ctx.ellipse(-7, -48, 5, 3.4, 0, 0, Math.PI * 2);
  ctx.ellipse(7, -48, 5, 3.4, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  // the arm and the lantern it carries: the light source of every screen
  ctx.strokeStyle = '#2d4766';
  ctx.lineWidth = 13;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(26, -18);
  ctx.quadraticCurveTo(58, -16, 72, -6);
  ctx.stroke();
  ctx.strokeStyle = '#8aa3bf';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.arc(78, 4, 10, Math.PI * 1.08, Math.PI * 1.92);
  ctx.stroke();
  const pulse = 0.74 + Math.sin(time * 2.4) * 0.18;
  const lamp = ctx.createRadialGradient(78, 28, 2, 78, 28, 70);
  lamp.addColorStop(0, `rgba(205,255,185,${pulse})`);
  lamp.addColorStop(0.3, 'rgba(120,230,140,0.4)');
  lamp.addColorStop(1, 'rgba(60,160,110,0)');
  ctx.fillStyle = lamp;
  ctx.beginPath();
  ctx.arc(78, 28, 70, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#16233a';
  ctx.beginPath();
  ctx.moveTo(62, 12);
  ctx.lineTo(94, 12);
  ctx.lineTo(89, 48);
  ctx.lineTo(67, 48);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#90a7c2';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.save();
  ctx.shadowColor = '#c6ff9a';
  ctx.shadowBlur = 22;
  ctx.fillStyle = '#e8ffd6';
  ctx.beginPath();
  ctx.ellipse(78, 30, 9, 13, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  ctx.restore();
}

/** The emblem in a card's art window. */
export function drawCardArt(ctx, key, x, y, size, color) {
  ctx.save();
  ctx.translate(x, y);
  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  ctx.lineWidth = Math.max(2, size * 0.075);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  const s = size / 2;
  switch (key) {
    case 'slash':
    case 'jab':
      ctx.beginPath();
      ctx.moveTo(-s * 0.8, s * 0.7);
      ctx.quadraticCurveTo(0, -s * 0.2, s * 0.85, -s * 0.8);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(-s * 0.4, s * 0.85);
      ctx.quadraticCurveTo(s * 0.2, s * 0.1, s * 0.9, -s * 0.35);
      ctx.stroke();
      break;
    case 'fangs':
      for (const dir of [-1, 1]) {
        ctx.beginPath();
        ctx.moveTo(dir * s * 0.5, -s * 0.8);
        ctx.lineTo(dir * s * 0.2, s * 0.8);
        ctx.lineTo(dir * s * 0.78, -s * 0.1);
        ctx.closePath();
        ctx.fill();
      }
      break;
    case 'burst':
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2;
        ctx.beginPath();
        ctx.moveTo(Math.cos(a) * s * 0.26, Math.sin(a) * s * 0.26);
        ctx.lineTo(Math.cos(a) * s * 0.92, Math.sin(a) * s * 0.92);
        ctx.stroke();
      }
      ctx.beginPath();
      ctx.arc(0, 0, s * 0.22, 0, Math.PI * 2);
      ctx.fill();
      break;
    case 'claw':
      for (let i = -1; i <= 1; i++) {
        ctx.beginPath();
        ctx.moveTo(i * s * 0.42 - s * 0.1, -s * 0.85);
        ctx.quadraticCurveTo(i * s * 0.62, s * 0.2, i * s * 0.3, s * 0.85);
        ctx.stroke();
      }
      break;
    case 'wings':
      ctx.beginPath();
      ctx.ellipse(-s * 0.45, 0, s * 0.42, s * 0.8, -0.4, 0, Math.PI * 2);
      ctx.ellipse(s * 0.45, 0, s * 0.42, s * 0.8, 0.4, 0, Math.PI * 2);
      ctx.stroke();
      break;
    case 'spike':
      ctx.beginPath();
      ctx.moveTo(0, -s * 0.95);
      ctx.lineTo(s * 0.4, s * 0.85);
      ctx.lineTo(0, s * 0.45);
      ctx.lineTo(-s * 0.4, s * 0.85);
      ctx.closePath();
      ctx.fill();
      break;
    case 'tether':
      ctx.beginPath();
      ctx.arc(0, 0, s * 0.66, 0.4, Math.PI * 1.7);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(s * 0.55, s * 0.4);
      ctx.lineTo(s * 0.95, s * 0.9);
      ctx.stroke();
      break;
    case 'brand':
      ctx.beginPath();
      ctx.moveTo(-s * 0.7, s * 0.8);
      ctx.lineTo(s * 0.1, -s * 0.9);
      ctx.lineTo(s * 0.8, s * 0.8);
      ctx.closePath();
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(-s * 0.3, s * 0.2);
      ctx.lineTo(s * 0.45, s * 0.2);
      ctx.stroke();
      break;
    case 'hammer':
      ctx.fillRect(-s * 0.72, -s * 0.9, s * 1.44, s * 0.62);
      ctx.fillRect(-s * 0.16, -s * 0.3, s * 0.32, s * 1.2);
      break;
    case 'veil':
      for (let i = 0; i < 3; i++) {
        ctx.beginPath();
        ctx.arc(0, s * 0.5 - i * s * 0.1, s * (0.9 - i * 0.22), Math.PI * 1.08, Math.PI * 1.92);
        ctx.stroke();
      }
      break;
    case 'step':
      ctx.beginPath();
      ctx.moveTo(-s * 0.8, s * 0.7);
      ctx.lineTo(-s * 0.1, s * 0.7);
      ctx.lineTo(-s * 0.1, 0);
      ctx.lineTo(s * 0.72, 0);
      ctx.lineTo(s * 0.72, -s * 0.7);
      ctx.stroke();
      break;
    case 'spark':
      drawIcon(ctx, 'star', 0, 0, size * 0.95, color);
      break;
    case 'lantern':
      drawIcon(ctx, 'lamp', 0, 0, size * 0.95, color);
      break;
    case 'leaf':
      ctx.beginPath();
      ctx.moveTo(0, s * 0.9);
      ctx.quadraticCurveTo(-s * 0.95, -s * 0.1, 0, -s * 0.95);
      ctx.quadraticCurveTo(s * 0.95, -s * 0.1, 0, s * 0.9);
      ctx.closePath();
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(0, s * 0.8);
      ctx.lineTo(0, -s * 0.8);
      ctx.stroke();
      break;
    case 'lance':
      ctx.beginPath();
      ctx.moveTo(-s * 0.85, s * 0.85);
      ctx.lineTo(s * 0.85, -s * 0.85);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(s * 0.3, -s * 0.9);
      ctx.lineTo(s * 0.9, -s * 0.9);
      ctx.lineTo(s * 0.9, -s * 0.3);
      ctx.closePath();
      ctx.fill();
      break;
    case 'bark':
      for (let i = -1; i <= 1; i++) {
        ctx.beginPath();
        ctx.moveTo(i * s * 0.5, -s * 0.9);
        ctx.quadraticCurveTo(i * s * 0.5 + s * 0.2, 0, i * s * 0.5, s * 0.9);
        ctx.stroke();
      }
      break;
    case 'crown':
      drawIcon(ctx, 'crown', 0, 0, size * 0.95, color);
      break;
    case 'wave':
      for (let i = 0; i < 2; i++) {
        ctx.beginPath();
        ctx.moveTo(-s * 0.9, -s * 0.2 + i * s * 0.55);
        ctx.quadraticCurveTo(-s * 0.3, -s * 0.75 + i * s * 0.55, 0, -s * 0.2 + i * s * 0.55);
        ctx.quadraticCurveTo(s * 0.3, s * 0.35 + i * s * 0.55, s * 0.9, -s * 0.2 + i * s * 0.55);
        ctx.stroke();
      }
      break;
    case 'whip':
      ctx.beginPath();
      ctx.moveTo(-s * 0.9, -s * 0.8);
      ctx.bezierCurveTo(s * 0.4, -s * 0.5, -s * 0.5, s * 0.4, s * 0.9, s * 0.85);
      ctx.stroke();
      break;
    case 'horn':
      ctx.beginPath();
      ctx.moveTo(-s * 0.85, s * 0.5);
      ctx.quadraticCurveTo(0, -s * 0.95, s * 0.85, -s * 0.2);
      ctx.quadraticCurveTo(s * 0.1, -s * 0.1, -s * 0.85, s * 0.5);
      ctx.closePath();
      ctx.stroke();
      break;
    case 'book':
      ctx.strokeRect(-s * 0.8, -s * 0.65, s * 1.6, s * 1.3);
      ctx.beginPath();
      ctx.moveTo(0, -s * 0.65);
      ctx.lineTo(0, s * 0.65);
      ctx.stroke();
      break;
    case 'shield':
      drawIcon(ctx, 'shield', 0, 0, size * 0.95, color);
      break;
    default:
      ctx.beginPath();
      ctx.arc(0, 0, s * 0.6, 0, Math.PI * 2);
      ctx.stroke();
  }
  ctx.restore();
}

/** A relic's little sigil, drawn in its slot on the top bar. */
export function drawRelicGlyph(ctx, art, x, y, size, color) {
  const map = {
    lens: 'coin', shell: 'shield', coal: 'flame', coin: 'coin', heart: 'heart', map: 'spiral',
    fang: 'blade', ring: 'coin', jar: 'drop', seed: 'star', bell: 'lamp', wing: 'up',
    oil: 'drop', prism: 'star', crown: 'crown', key: 'bolt',
  };
  drawIcon(ctx, map[art] || 'star', x, y, size, color);
}
