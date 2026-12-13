// Reading an enemy's next move out loud. Each creature's move is a list of ops; this turns that
// list into the intent bubble over its head — an icon, the real damage it will land (after its
// Might and Weak and your Vulnerable), and a short label — so a player can plan before the hit.

import { scaleDamage } from './statuses.js';

const ICONS = {
  attack: 'blade',
  attackdefend: 'bladeshield',
  attackdebuff: 'bladehex',
  defend: 'shield',
  buff: 'up',
  debuff: 'hex',
  heal: 'heart',
  unknown: 'question',
};

const COLORS = {
  attack: '#ff7b63',
  attackdefend: '#ffa45e',
  attackdebuff: '#ff8fb0',
  defend: '#6fd3ff',
  buff: '#ffd166',
  debuff: '#c08bff',
  heal: '#6ff0c0',
  unknown: '#9fb3c8',
};

/** The intent an enemy's lined-up move shows: what the player sees before they commit. */
export function describeIntent(move, enemy, player) {
  let damage = 0;
  let times = 1;
  let guards = false;
  let curses = false;
  let buffs = false;
  let heals = false;
  const labels = [];
  for (const op of move.ops) {
    if (op.op === 'strike') {
      damage += scaleDamage(op.amount, enemy, player);
      times = op.times || 1;
      labels.push(times > 1 ? `${move.name} ×${times}` : move.name);
    } else if (op.op === 'guard') {
      guards = true;
      labels.push(move.name);
    } else if (op.op === 'curse') {
      curses = true;
    } else if (op.op === 'empower') {
      buffs = true;
    } else if (op.op === 'mend') {
      heals = true;
    }
  }
  let kind = 'unknown';
  if (damage > 0 && curses) kind = 'attackdebuff';
  else if (damage > 0 && guards) kind = 'attackdefend';
  else if (damage > 0) kind = 'attack';
  else if (heals) kind = 'heal';
  else if (guards) kind = 'defend';
  else if (buffs) kind = 'buff';
  else if (curses) kind = 'debuff';
  return {
    kind,
    icon: ICONS[kind],
    color: COLORS[kind],
    damage,
    times,
    total: damage * times,
    move: move.name,
    text: intentText(kind, damage, times, move),
  };
}

/** The one-line reading under an intent icon, naming the move and what it does. */
function intentText(kind, damage, times, move) {
  if (kind === 'attack' || kind === 'attackdebuff' || kind === 'attackdefend') {
    const hit = times > 1 ? `${damage} × ${times}` : `${damage}`;
    const tail = kind === 'attackdebuff' ? ' + hex' : kind === 'attackdefend' ? ' + guard' : '';
    return `${move.name}: ${hit} damage${tail}`;
  }
  if (kind === 'defend') return `${move.name}: raises Block`;
  if (kind === 'buff') return `${move.name}: strengthens itself`;
  if (kind === 'debuff') return `${move.name}: weakens you`;
  if (kind === 'heal') return `${move.name}: knits its wounds`;
  return move.name;
}

/** Total unblocked damage every enemy intends this turn, for the "incoming" readout. */
export function incomingDamage(enemies) {
  let total = 0;
  for (const enemy of enemies) {
    if (enemy.hp <= 0 || !enemy.intent) continue;
    total += enemy.intent.total;
  }
  return total;
}
