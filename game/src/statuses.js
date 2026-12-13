// Status effects, in one table: what each one is called, how it is drawn as a pip, and the rules
// combat.js asks it for. A status lives on an entity as `entity.statuses[id] = stacks`.
//
// Timed statuses lose one stack at the end of their owner's turn; the rest last the whole fight.

export const STATUSES = {
  vulnerable: {
    name: 'Vulnerable',
    short: 'VUL',
    glyph: '▼',
    color: '#ff8257',
    timed: true,
    bad: true,
    text: 'Takes 50% more attack damage.',
  },
  weak: {
    name: 'Weak',
    short: 'WEA',
    glyph: '≈',
    color: '#b58cff',
    timed: true,
    bad: true,
    text: 'Deals 25% less attack damage.',
  },
  frail: {
    name: 'Frail',
    short: 'FRA',
    glyph: '✖',
    color: '#8fa6c8',
    timed: true,
    bad: true,
    text: 'Gains 25% less Block.',
  },
  spores: {
    name: 'Spores',
    short: 'SPO',
    glyph: '✸',
    color: '#8ef06a',
    timed: false,
    bad: true,
    text: 'At the start of its turn, loses HP equal to Spores, then one stack settles.',
  },
  might: {
    name: 'Might',
    short: 'MGT',
    glyph: '✦',
    color: '#ffc14d',
    timed: false,
    bad: false,
    text: 'Attacks deal +1 damage per stack.',
  },
  resolve: {
    name: 'Resolve',
    short: 'RES',
    glyph: '◈',
    color: '#5fd1ff',
    timed: false,
    bad: false,
    text: 'Block cards grant +1 Block per stack.',
  },
  thorns: {
    name: 'Thornveil',
    short: 'THN',
    glyph: '✜',
    color: '#ffd166',
    timed: false,
    bad: false,
    text: 'Attackers take damage equal to Thornveil.',
  },
  mend: {
    name: 'Mend',
    short: 'MND',
    glyph: '✚',
    color: '#6ff0c0',
    timed: true,
    bad: false,
    text: 'Heals that much HP at the end of your turn.',
  },
  wither: {
    name: 'Wither',
    short: 'WTH',
    glyph: '◇',
    color: '#ff6b9d',
    timed: false,
    bad: true,
    text: 'Loses one point of Might at the start of each of its turns.',
  },
};

/** The display name of a status id, for card text and tooltips. */
export function statusName(id) {
  return STATUSES[id] ? STATUSES[id].name : id;
}

/** Stacks of a status on an entity (0 when it has none). */
export function stacksOf(entity, id) {
  return (entity.statuses && entity.statuses[id]) || 0;
}

/** Adds stacks of a status, removing it once it falls to zero. */
export function addStatus(entity, id, stacks) {
  if (!entity.statuses) entity.statuses = {};
  const next = stacksOf(entity, id) + stacks;
  if (next <= 0) delete entity.statuses[id];
  else entity.statuses[id] = next;
}

/** Attack damage after the attacker's Might and Weak and the defender's Vulnerable. */
export function scaleDamage(amount, attacker, defender) {
  let total = amount + stacksOf(attacker, 'might');
  if (total < 0) total = 0;
  if (stacksOf(attacker, 'weak') > 0) total = Math.floor(total * 0.75);
  if (defender && stacksOf(defender, 'vulnerable') > 0) total = Math.floor(total * 1.5);
  return total;
}

/** Block gained after the owner's Resolve and Frail. */
export function scaleBlock(amount, owner) {
  let total = amount + stacksOf(owner, 'resolve');
  if (total < 0) total = 0;
  if (stacksOf(owner, 'frail') > 0) total = Math.floor(total * 0.75);
  return total;
}

/** Every timed status on an entity loses a stack; called when its turn ends. */
export function tickTimedStatuses(entity) {
  for (const id of Object.keys(entity.statuses || {})) {
    if (STATUSES[id] && STATUSES[id].timed) addStatus(entity, id, -1);
  }
}

/** The pips to draw for an entity, in a stable order: harmful first, then boons. */
export function statusPips(entity) {
  const order = ['vulnerable', 'weak', 'frail', 'spores', 'wither', 'might', 'resolve', 'thorns', 'mend'];
  const pips = [];
  for (const id of order) {
    const stacks = stacksOf(entity, id);
    if (stacks > 0) pips.push({ id, stacks, def: STATUSES[id] });
  }
  return pips;
}
