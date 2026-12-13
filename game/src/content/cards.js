// The card library of the Lanternwright: 49 cards, each a plain record of declarative ops that
// combat.js resolves. Two resources tie them together:
//   Bloom   — spore-light your skills gather; payoff cards spend all of it at once.
//   Spores  — a stacking rot on an enemy that bites at the end of its turn; some cards double
//             or consume the pile instead of adding to it.
// Every card carries an `up` patch: the fields its upgraded (+) version replaces.

/** op shorthands, so a card reads as the sentence it prints. */
const hit = (amount, extra) => Object.assign({ op: 'damage', amount }, extra);
const hitAll = (amount, extra) => Object.assign({ op: 'damage', amount, toAll: true }, extra);
const block = (amount) => ({ op: 'block', amount });
const give = (id, stacks) => ({ op: 'status', id, stacks, to: 'target' });
const giveAll = (id, stacks) => ({ op: 'status', id, stacks, to: 'allEnemies' });
const self = (id, stacks) => ({ op: 'status', id, stacks, to: 'self' });
const draw = (n) => ({ op: 'draw', n });
const bloom = (n) => ({ op: 'bloom', n });
const engine = (key, n) => ({ op: 'engine', key, n });

export const CARDS = [
  // ---- starting deck -------------------------------------------------------------------
  {
    id: 'sporestrike', name: 'Sporestrike', cost: 1, type: 'attack', rarity: 'starter', target: 'enemy',
    art: 'slash', text: 'Deal 6 damage.', ops: [hit(6)],
    up: { text: 'Deal 9 damage.', ops: [hit(9)] },
  },
  {
    id: 'wardlight', name: 'Wardlight', cost: 1, type: 'skill', rarity: 'starter', target: 'self',
    art: 'shield', text: 'Gain 6 Block.', ops: [block(6)],
    up: { text: 'Gain 9 Block.', ops: [block(9)] },
  },
  {
    id: 'kindle', name: 'Kindle', cost: 0, type: 'skill', rarity: 'starter', target: 'self',
    art: 'spark', text: 'Gain 2 Bloom. Draw 1 card.', ops: [bloom(2), draw(1)],
    up: { text: 'Gain 3 Bloom. Draw 1 card.', ops: [bloom(3), draw(1)] },
  },

  // ---- common attacks ------------------------------------------------------------------
  {
    id: 'emberlash', name: 'Emberlash', cost: 1, type: 'attack', rarity: 'common', target: 'enemy',
    art: 'slash', text: 'Deal 8 damage.', ops: [hit(8)],
    up: { text: 'Deal 11 damage.', ops: [hit(11)] },
  },
  {
    id: 'twinfang', name: 'Twinfang', cost: 1, type: 'attack', rarity: 'common', target: 'enemy',
    art: 'fangs', text: 'Deal 4 damage twice.', ops: [hit(4, { times: 2 })],
    up: { text: 'Deal 5 damage twice.', ops: [hit(5, { times: 2 })] },
  },
  {
    id: 'sporeburst', name: 'Sporeburst', cost: 1, type: 'attack', rarity: 'common', target: 'enemy',
    art: 'burst', text: 'Deal 5 damage. Apply 3 Spores.', ops: [hit(5), give('spores', 3)],
    up: { text: 'Deal 6 damage. Apply 4 Spores.', ops: [hit(6), give('spores', 4)] },
  },
  {
    id: 'hollowjab', name: 'Hollow Jab', cost: 0, type: 'attack', rarity: 'common', target: 'enemy',
    art: 'jab', text: 'Deal 4 damage.', ops: [hit(4)],
    up: { text: 'Deal 6 damage.', ops: [hit(6)] },
  },
  {
    id: 'clawrake', name: 'Clawrake', cost: 2, type: 'attack', rarity: 'common', target: 'enemy',
    art: 'claw', text: 'Deal 14 damage.', ops: [hit(14)],
    up: { text: 'Deal 18 damage.', ops: [hit(18)] },
  },
  {
    id: 'mothcut', name: 'Mothcut', cost: 1, type: 'attack', rarity: 'common', target: 'all',
    art: 'wings', text: 'Deal 6 damage to ALL enemies.', ops: [hitAll(6)],
    up: { text: 'Deal 9 damage to ALL enemies.', ops: [hitAll(9)] },
  },
  {
    id: 'gloamspike', name: 'Gloamspike', cost: 1, type: 'attack', rarity: 'common', target: 'enemy',
    art: 'spike', text: 'Deal 6 damage. Apply 1 Vulnerable.', ops: [hit(6), give('vulnerable', 1)],
    up: { text: 'Deal 6 damage. Apply 2 Vulnerable.', ops: [hit(6), give('vulnerable', 2)] },
  },
  {
    id: 'tetherstrike', name: 'Tetherstrike', cost: 1, type: 'attack', rarity: 'common', target: 'enemy',
    art: 'tether', text: 'Deal 7 damage. Gain 3 Block.', ops: [hit(7), block(3)],
    up: { text: 'Deal 9 damage. Gain 5 Block.', ops: [hit(9), block(5)] },
  },
  {
    id: 'brittlebrand', name: 'Brittlebrand', cost: 1, type: 'attack', rarity: 'common', target: 'enemy',
    art: 'brand', text: 'Deal 6 damage. Apply 2 Frail.', ops: [hit(6), give('frail', 2)],
    up: { text: 'Deal 8 damage. Apply 3 Frail.', ops: [hit(8), give('frail', 3)] },
  },
  {
    id: 'nightbite', name: 'Nightbite', cost: 1, type: 'attack', rarity: 'common', target: 'enemy',
    art: 'fangs', text: 'Deal 5 damage. Heal 3 HP.', ops: [hit(5), { op: 'heal', n: 3 }],
    up: { text: 'Deal 7 damage. Heal 4 HP.', ops: [hit(7), { op: 'heal', n: 4 }] },
  },
  {
    id: 'heavylumen', name: 'Heavy Lumen', cost: 2, type: 'attack', rarity: 'common', target: 'enemy',
    art: 'hammer', text: 'Deal 10 damage. Apply 2 Weak.', ops: [hit(10), give('weak', 2)],
    up: { text: 'Deal 14 damage. Apply 3 Weak.', ops: [hit(14), give('weak', 3)] },
  },

  // ---- common skills -------------------------------------------------------------------
  {
    id: 'shellward', name: 'Shellward', cost: 1, type: 'skill', rarity: 'common', target: 'self',
    art: 'shield', text: 'Gain 8 Block.', ops: [block(8)],
    up: { text: 'Gain 11 Block.', ops: [block(11)] },
  },
  {
    id: 'mistveil', name: 'Mistveil', cost: 1, type: 'skill', rarity: 'common', target: 'self',
    art: 'veil', text: 'Gain 5 Block. Draw 1 card.', ops: [block(5), draw(1)],
    up: { text: 'Gain 8 Block. Draw 1 card.', ops: [block(8), draw(1)] },
  },
  {
    id: 'pollenpuff', name: 'Pollenpuff', cost: 0, type: 'skill', rarity: 'common', target: 'all',
    art: 'burst', text: 'Apply 2 Spores to ALL enemies.', ops: [giveAll('spores', 2)],
    up: { text: 'Apply 3 Spores to ALL enemies.', ops: [giveAll('spores', 3)] },
  },
  {
    id: 'dimveil', name: 'Dimveil', cost: 1, type: 'skill', rarity: 'common', target: 'enemy',
    art: 'veil', text: 'Apply 2 Weak.', ops: [give('weak', 2)],
    up: { text: 'Apply 3 Weak.', ops: [give('weak', 3)] },
  },
  {
    id: 'cinderstep', name: 'Cinderstep', cost: 1, type: 'skill', rarity: 'common', target: 'self',
    art: 'step', text: 'Gain 4 Block. Gain 2 Bloom.', ops: [block(4), bloom(2)],
    up: { text: 'Gain 6 Block. Gain 3 Bloom.', ops: [block(6), bloom(3)] },
  },
  {
    id: 'gatherlight', name: 'Gatherlight', cost: 1, type: 'skill', rarity: 'common', target: 'self',
    art: 'spark', text: 'Gain 3 Bloom.', ops: [bloom(3)],
    up: { text: 'Gain 5 Bloom.', ops: [bloom(5)] },
  },
  {
    id: 'lanternsweep', name: 'Lanternsweep', cost: 1, type: 'skill', rarity: 'common', target: 'self',
    art: 'lantern', text: 'Draw 2 cards.', ops: [draw(2)],
    up: { cost: 0, text: 'Draw 2 cards.', ops: [draw(2)] },
  },
  {
    id: 'tendwound', name: 'Tendwound', cost: 1, type: 'skill', rarity: 'common', target: 'self',
    art: 'leaf', text: 'Gain 3 Mend.', ops: [self('mend', 3)],
    up: { text: 'Gain 5 Mend.', ops: [self('mend', 5)] },
  },
  {
    id: 'prune', name: 'Prune', cost: 0, type: 'skill', rarity: 'common', target: 'self',
    art: 'shield', keywords: ['exhaust'], text: 'Gain 6 Block. Exhaust.', ops: [block(6)],
    up: { text: 'Gain 9 Block. Exhaust.', ops: [block(9)] },
  },
  {
    id: 'scatterspore', name: 'Scatterspore', cost: 1, type: 'skill', rarity: 'common', target: 'enemy',
    art: 'burst', text: 'Apply 3 Spores. Draw 1 card.', ops: [give('spores', 3), draw(1)],
    up: { text: 'Apply 5 Spores. Draw 1 card.', ops: [give('spores', 5), draw(1)] },
  },

  // ---- uncommon ------------------------------------------------------------------------
  {
    id: 'bloomlance', name: 'Bloomlance', cost: 1, type: 'attack', rarity: 'uncommon', target: 'enemy',
    art: 'lance', text: 'Spend all Bloom. Deal 5 damage, +3 per Bloom spent.',
    ops: [hit(5), { op: 'spendBloom', damagePer: 3 }],
    up: { text: 'Spend all Bloom. Deal 7 damage, +4 per Bloom spent.', ops: [hit(7), { op: 'spendBloom', damagePer: 4 }] },
  },
  {
    id: 'floodlight', name: 'Floodlight', cost: 2, type: 'attack', rarity: 'uncommon', target: 'all',
    art: 'wings', text: 'Deal 9 damage and apply 1 Vulnerable to ALL enemies.',
    ops: [hitAll(9), giveAll('vulnerable', 1)],
    up: { text: 'Deal 13 damage and apply 2 Vulnerable to ALL enemies.', ops: [hitAll(13), giveAll('vulnerable', 2)] },
  },
  {
    id: 'husktear', name: 'Husktear', cost: 1, type: 'attack', rarity: 'uncommon', target: 'enemy',
    art: 'claw', text: 'Deal 9 damage. Double the target’s Spores.', ops: [hit(9), { op: 'doubleSpores' }],
    up: { text: 'Deal 12 damage. Double the target’s Spores.', ops: [hit(12), { op: 'doubleSpores' }] },
  },
  {
    id: 'ironbark', name: 'Ironbark', cost: 2, type: 'skill', rarity: 'uncommon', target: 'self',
    art: 'bark', text: 'Gain 12 Block and 2 Thornveil.', ops: [block(12), self('thorns', 2)],
    up: { text: 'Gain 16 Block and 3 Thornveil.', ops: [block(16), self('thorns', 3)] },
  },
  {
    id: 'sporecrown', name: 'Sporecrown', cost: 1, type: 'power', rarity: 'uncommon', target: 'self',
    art: 'crown', text: 'At the start of each turn, gain 2 Bloom.', ops: [engine('bloomEngine', 2)],
    up: { text: 'At the start of each turn, gain 3 Bloom.', ops: [engine('bloomEngine', 3)] },
  },
  {
    id: 'steadybreath', name: 'Steady Breath', cost: 1, type: 'power', rarity: 'uncommon', target: 'self',
    art: 'wave', text: 'Gain 1 Resolve.', ops: [self('resolve', 1)],
    up: { text: 'Gain 2 Resolve.', ops: [self('resolve', 2)] },
  },
  {
    id: 'furylamp', name: 'Furylamp', cost: 1, type: 'power', rarity: 'uncommon', target: 'self',
    art: 'lantern', text: 'Gain 1 Might.', ops: [self('might', 1)],
    up: { text: 'Gain 2 Might.', ops: [self('might', 2)] },
  },
  {
    id: 'overgrowth', name: 'Overgrowth', cost: 1, type: 'skill', rarity: 'uncommon', target: 'self',
    art: 'bark', text: 'Spend all Bloom. Gain 4 Block per Bloom spent.',
    ops: [{ op: 'spendBloom', blockPer: 4 }],
    up: { text: 'Spend all Bloom. Gain 6 Block per Bloom spent.', ops: [{ op: 'spendBloom', blockPer: 6 }] },
  },
  {
    id: 'duskmantle', name: 'Duskmantle', cost: 1, type: 'skill', rarity: 'uncommon', target: 'self',
    art: 'veil', text: 'Gain 7 Block. Apply 1 Frail to ALL enemies.', ops: [block(7), giveAll('frail', 1)],
    up: { text: 'Gain 10 Block. Apply 2 Frail to ALL enemies.', ops: [block(10), giveAll('frail', 2)] },
  },
  {
    id: 'wickwhip', name: 'Wickwhip', cost: 1, type: 'attack', rarity: 'uncommon', target: 'enemy',
    art: 'whip', text: 'Deal 3 damage three times.', ops: [hit(3, { times: 3 })],
    up: { text: 'Deal 4 damage three times.', ops: [hit(4, { times: 3 })] },
  },
  {
    id: 'rotlash', name: 'Rotlash', cost: 2, type: 'attack', rarity: 'uncommon', target: 'enemy',
    art: 'whip', text: 'Deal 8 damage. Apply 4 Spores.', ops: [hit(8), give('spores', 4)],
    up: { text: 'Deal 11 damage. Apply 5 Spores.', ops: [hit(11), give('spores', 5)] },
  },
  {
    id: 'lanternfeast', name: 'Lanternfeast', cost: 1, type: 'skill', rarity: 'uncommon', target: 'self',
    art: 'leaf', keywords: ['exhaust'], text: 'Heal 8 HP. Exhaust.', ops: [{ op: 'heal', n: 8 }],
    up: { text: 'Heal 12 HP. Exhaust.', ops: [{ op: 'heal', n: 12 }] },
  },
  {
    id: 'secondwind', name: 'Second Wind', cost: 1, type: 'skill', rarity: 'uncommon', target: 'self',
    art: 'wave', keywords: ['exhaust'], text: 'Draw 3 cards. Exhaust.', ops: [draw(3)],
    up: { cost: 0, text: 'Draw 3 cards. Exhaust.', ops: [draw(3)] },
  },
  {
    id: 'pulseward', name: 'Pulseward', cost: 0, type: 'skill', rarity: 'uncommon', target: 'self',
    art: 'shield', text: 'Gain 3 Block. Gain 1 Bloom.', ops: [block(3), bloom(1)],
    up: { text: 'Gain 5 Block. Gain 2 Bloom.', ops: [block(5), bloom(2)] },
  },
  {
    id: 'hollowcall', name: 'Hollow Call', cost: 2, type: 'attack', rarity: 'uncommon', target: 'enemy',
    art: 'horn', text: 'Deal 12 damage. Apply 2 Vulnerable.', ops: [hit(12), give('vulnerable', 2)],
    up: { text: 'Deal 16 damage. Apply 3 Vulnerable.', ops: [hit(16), give('vulnerable', 3)] },
  },
  {
    id: 'thornbloom', name: 'Thornbloom', cost: 2, type: 'power', rarity: 'uncommon', target: 'self',
    art: 'bark', text: 'Gain 4 Thornveil.', ops: [self('thorns', 4)],
    up: { text: 'Gain 6 Thornveil.', ops: [self('thorns', 6)] },
  },
  {
    id: 'witherwisp', name: 'Witherwisp', cost: 1, type: 'skill', rarity: 'uncommon', target: 'enemy',
    art: 'spark', text: 'Apply 2 Wither and 1 Weak.', ops: [give('wither', 2), give('weak', 1)],
    up: { text: 'Apply 3 Wither and 2 Weak.', ops: [give('wither', 3), give('weak', 2)] },
  },

  // ---- rare ----------------------------------------------------------------------------
  {
    id: 'starveil', name: 'Starveil', cost: 2, type: 'power', rarity: 'rare', target: 'self',
    art: 'crown', text: 'At the start of each turn, gain 5 Block.', ops: [engine('wardEngine', 5)],
    up: { text: 'At the start of each turn, gain 7 Block.', ops: [engine('wardEngine', 7)] },
  },
  {
    id: 'sporechoir', name: 'Sporechoir', cost: 2, type: 'power', rarity: 'rare', target: 'self',
    art: 'crown', text: 'At the end of your turn, apply 2 Spores to ALL enemies.', ops: [engine('sporeEngine', 2)],
    up: { text: 'At the end of your turn, apply 3 Spores to ALL enemies.', ops: [engine('sporeEngine', 3)] },
  },
  {
    id: 'nightbloomcodex', name: 'Nightbloom Codex', cost: 2, type: 'power', rarity: 'rare', target: 'self',
    art: 'book', text: 'Draw 1 additional card each turn.', ops: [engine('drawEngine', 1)],
    up: { text: 'Draw 2 additional cards each turn.', ops: [engine('drawEngine', 2)] },
  },
  {
    id: 'eclipseblade', name: 'Eclipseblade', cost: 3, type: 'attack', rarity: 'rare', target: 'enemy',
    art: 'lance', text: 'Deal 26 damage.', ops: [hit(26)],
    up: { text: 'Deal 33 damage.', ops: [hit(33)] },
  },
  {
    id: 'sunderspore', name: 'Sunderspore', cost: 2, type: 'attack', rarity: 'rare', target: 'enemy',
    art: 'burst', keywords: ['exhaust'], text: 'Consume the target’s Spores. Deal 3 damage per stack. Exhaust.',
    ops: [{ op: 'consumeSpores', per: 3 }],
    up: { text: 'Consume the target’s Spores. Deal 4 damage per stack. Exhaust.', ops: [{ op: 'consumeSpores', per: 4 }] },
  },
  {
    id: 'lastlantern', name: 'Last Lantern', cost: 1, type: 'skill', rarity: 'rare', target: 'self',
    art: 'lantern', keywords: ['exhaust'], text: 'Double your Bloom. Gain 5 Block. Exhaust.',
    ops: [{ op: 'doubleBloom' }, block(5)],
    up: { text: 'Double your Bloom. Gain 9 Block. Exhaust.', ops: [{ op: 'doubleBloom' }, block(9)] },
  },
  {
    id: 'grovewarden', name: 'Grovewarden', cost: 3, type: 'power', rarity: 'rare', target: 'self',
    art: 'bark', text: 'Gain 2 Might and 2 Resolve.', ops: [self('might', 2), self('resolve', 2)],
    up: { text: 'Gain 3 Might and 3 Resolve.', ops: [self('might', 3), self('resolve', 3)] },
  },
  {
    id: 'cullingvine', name: 'Culling Vine', cost: 2, type: 'attack', rarity: 'rare', target: 'all',
    art: 'whip', text: 'Deal 10 damage and apply 3 Spores to ALL enemies.', ops: [hitAll(10), giveAll('spores', 3)],
    up: { text: 'Deal 13 damage and apply 4 Spores to ALL enemies.', ops: [hitAll(13), giveAll('spores', 4)] },
  },
  {
    id: 'mirrorsap', name: 'Mirrorsap', cost: 2, type: 'skill', rarity: 'rare', target: 'self',
    art: 'veil', text: 'Gain 10 Block and 3 Thornveil. Draw 1 card.', ops: [block(10), self('thorns', 3), draw(1)],
    up: { text: 'Gain 14 Block and 4 Thornveil. Draw 1 card.', ops: [block(14), self('thorns', 4), draw(1)] },
  },
  {
    id: 'emberchoir', name: 'Emberchoir', cost: 1, type: 'attack', rarity: 'rare', target: 'enemy',
    art: 'horn', text: 'Deal 7 damage. Gain 1 Bloom and 1 energy.', ops: [hit(7), bloom(1), { op: 'energy', n: 1 }],
    up: { text: 'Deal 10 damage. Gain 1 Bloom and 1 energy.', ops: [hit(10), bloom(1), { op: 'energy', n: 1 }] },
  },
];

const BY_ID = new Map(CARDS.map((card) => [card.id, card]));

/** The library record for a card id. */
export function cardById(id) {
  return BY_ID.get(id);
}

/** The playable form of a deck entry `{ id, upgraded }`: the base card, patched when upgraded. */
export function resolveCard(entry) {
  const base = BY_ID.get(entry.id);
  if (!base) return null;
  if (!entry.upgraded) return Object.assign({}, base, { upgraded: false, uid: entry.uid });
  return Object.assign({}, base, base.up, { name: `${base.name}+`, upgraded: true, uid: entry.uid });
}

/** The ten cards every run begins with. */
export function startingDeck() {
  const deck = [];
  for (let i = 0; i < 5; i++) deck.push({ id: 'sporestrike', upgraded: false });
  for (let i = 0; i < 4; i++) deck.push({ id: 'wardlight', upgraded: false });
  deck.push({ id: 'kindle', upgraded: false });
  return deck;
}

/** Cards that can appear as a reward or in a shop, by rarity. */
export function rewardPool(rarity) {
  return CARDS.filter((card) => card.rarity === rarity);
}

/** Draws `count` distinct reward cards, weighted toward commons and away from rares. */
export function rollRewardCards(rng, count, luck) {
  const picked = [];
  const used = new Set();
  let guard = 0;
  while (picked.length < count && guard++ < 80) {
    const roll = rng.float() + (luck || 0);
    const rarity = roll > 0.92 ? 'rare' : roll > 0.6 ? 'uncommon' : 'common';
    const pool = rewardPool(rarity);
    const card = rng.pick(pool);
    if (used.has(card.id)) continue;
    used.add(card.id);
    picked.push({ id: card.id, upgraded: false });
  }
  return picked;
}
