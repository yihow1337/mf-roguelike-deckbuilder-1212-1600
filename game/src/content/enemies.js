// The bestiary of the Hollow Bloom: eleven ordinary creatures, three elites and three depth
// bosses, each a record of named moves. A move is a list of ops; intents.js reads those ops to
// show the player exactly what is coming, so nothing here has to describe itself twice.
//
// Enemy ops: strike (at the player), guard (Block on itself), curse (a status on the player),
// empower (a status on itself), mend (heal itself).

const strike = (amount, times) => ({ op: 'strike', amount, times: times || 1 });
const guard = (amount) => ({ op: 'guard', amount });
const curse = (id, stacks) => ({ op: 'curse', id, stacks });
const empower = (id, stacks) => ({ op: 'empower', id, stacks });
const mend = (n) => ({ op: 'mend', n });

export const ENEMIES = {
  // ---- depth 1: the Sporeway ------------------------------------------------------------
  gloamtick: {
    name: 'Gloamtick', art: 'tick', tier: 'basic', hp: [14, 18],
    moves: {
      needle: { name: 'Needle', ops: [strike(5)] },
      huddle: { name: 'Huddle', ops: [guard(6)] },
      twitch: { name: 'Twitch', ops: [strike(3), curse('weak', 1)] },
    },
    pattern: ['needle', ['huddle', 'twitch'], 'needle'],
  },
  ashmoth: {
    name: 'Ashmoth', art: 'moth', tier: 'basic', hp: [12, 16],
    moves: {
      dustfall: { name: 'Dustfall', ops: [strike(4), curse('frail', 2)] },
      flit: { name: 'Flit', ops: [guard(4), strike(5)] },
    },
    pattern: ['dustfall', 'flit'],
  },
  rustchoir: {
    name: 'Rust Choir', art: 'choir', tier: 'basic', hp: [20, 25],
    moves: {
      dirge: { name: 'Dirge', ops: [strike(8)] },
      hymn: { name: 'Rising Hymn', ops: [empower('might', 2)] },
      rasp: { name: 'Rasp', ops: [strike(3, 2)] },
    },
    pattern: ['rasp', 'hymn', 'dirge'],
  },
  cindergrub: {
    name: 'Cindergrub', art: 'grub', tier: 'basic', hp: [18, 23],
    moves: {
      chew: { name: 'Chew', ops: [strike(6)] },
      molt: { name: 'Molt', ops: [guard(8), empower('might', 1)] },
    },
    pattern: ['chew', 'chew', 'molt'],
  },

  // ---- depth 2: the Rotgallery -----------------------------------------------------------
  mirebishop: {
    name: 'Mire Bishop', art: 'bishop', tier: 'basic', hp: [28, 33],
    moves: {
      sermon: { name: 'Damp Sermon', ops: [curse('weak', 2), curse('vulnerable', 1)] },
      censer: { name: 'Censer Swing', ops: [strike(10)] },
      drip: { name: 'Drip', ops: [strike(5), curse('spores', 2)] },
    },
    pattern: ['sermon', 'censer', 'drip'],
  },
  glasshound: {
    name: 'Glasshound', art: 'hound', tier: 'basic', hp: [24, 29],
    moves: {
      lunge: { name: 'Lunge', ops: [strike(7, 2)] },
      howl: { name: 'Shardhowl', ops: [empower('might', 2)] },
    },
    pattern: ['lunge', 'howl', 'lunge'],
  },
  hollowchorister: {
    name: 'Hollow Chorister', art: 'chorister', tier: 'basic', hp: [30, 35],
    moves: {
      chant: { name: 'Low Chant', ops: [strike(12)] },
      wall: { name: 'Wall of Voices', ops: [guard(10), empower('resolve', 1)] },
    },
    pattern: ['chant', 'wall'],
  },

  // ---- depth 3: the Hollow Bloom ----------------------------------------------------------
  rotknight: {
    name: 'Rotknight', art: 'knight', tier: 'basic', hp: [40, 46],
    moves: {
      cleave: { name: 'Cleave', ops: [strike(14)] },
      brace: { name: 'Brace', ops: [guard(14), strike(6)] },
      rend: { name: 'Rend', ops: [strike(9), curse('frail', 2)] },
    },
    pattern: ['cleave', 'brace', 'rend'],
  },
  palelantern: {
    name: 'Pale Lantern', art: 'lanternfoe', tier: 'basic', hp: [34, 40],
    moves: {
      glare: { name: 'Glare', ops: [strike(10), curse('vulnerable', 1)] },
      drinklight: { name: 'Drink Light', ops: [mend(8), guard(8)] },
    },
    pattern: ['glare', 'glare', 'drinklight'],
  },

  // ---- elites -----------------------------------------------------------------------------
  thornwarden: {
    name: 'Thornwarden', art: 'warden', tier: 'elite', hp: [46, 52],
    moves: {
      bramblewall: { name: 'Bramble Wall', ops: [guard(12), empower('thorns', 3)] },
      flail: { name: 'Flail', ops: [strike(10, 2)] },
      snare: { name: 'Snare', ops: [strike(7), curse('frail', 2)] },
    },
    pattern: ['bramblewall', 'flail', 'snare'],
  },
  gloamwidow: {
    name: 'Gloamwidow', art: 'widow', tier: 'elite', hp: [54, 60],
    moves: {
      web: { name: 'Choking Web', ops: [strike(9), curse('weak', 2)] },
      venom: { name: 'Venom Kiss', ops: [strike(6), curse('spores', 4)] },
      skitter: { name: 'Skitter', ops: [guard(10), strike(8)] },
    },
    pattern: ['web', 'venom', 'skitter'],
  },
  emberchanter: {
    name: 'Emberchanter', art: 'chanter', tier: 'elite', hp: [62, 70],
    moves: {
      pyre: { name: 'Pyre', ops: [strike(18)] },
      choir: { name: 'Ash Choir', ops: [empower('might', 3), guard(8)] },
      scald: { name: 'Scald', ops: [strike(5, 3)] },
    },
    pattern: ['choir', 'scald', 'pyre'],
  },

  // ---- bosses -------------------------------------------------------------------------------
  bloomwarden: {
    name: 'Bloomwarden', art: 'bloomboss', tier: 'boss', hp: [80, 80],
    moves: {
      petalflare: { name: 'Petal Flare', ops: [strike(13)] },
      rootbind: { name: 'Rootbind', ops: [curse('frail', 2), curse('weak', 2)] },
      sporecloud: { name: 'Spore Cloud', ops: [strike(6, 2), curse('spores', 3)] },
      surge: { name: 'Bloom Surge', ops: [empower('might', 3), guard(10)] },
    },
    pattern: ['sporecloud', 'rootbind', 'petalflare', 'surge'],
  },
  carillon: {
    name: 'Carillon of Ash', art: 'carillon', tier: 'boss', hp: [106, 106],
    moves: {
      toll: { name: 'Great Toll', ops: [strike(16)] },
      ashfall: { name: 'Ashfall', ops: [strike(6, 3)] },
      // Might here compounds every cycle, so it climbs slowly: the bell wins long fights, not fast ones
      resonate: { name: 'Resonate', ops: [empower('might', 2), guard(10)] },
      mute: { name: 'Mute the Lamp', ops: [curse('weak', 2), curse('frail', 2), strike(6)] },
    },
    pattern: ['ashfall', 'resonate', 'mute', 'toll'],
  },
  hollowbloom: {
    name: 'The Hollow Bloom', art: 'hollowboss', tier: 'boss', hp: [140, 140],
    moves: {
      devour: { name: 'Devour', ops: [strike(20)] },
      monsoon: { name: 'Spore Monsoon', ops: [strike(6, 3), curse('spores', 4)] },
      // Regrow used to undo a whole turn of damage; now it is a wall to break, not a reset
      regrow: { name: 'Regrow', ops: [mend(10), guard(12)] },
      collapse: { name: 'Collapse', ops: [curse('vulnerable', 2), strike(14)] },
    },
    pattern: ['monsoon', 'collapse', 'regrow', 'devour'],
  },
};

/** Which creatures fill an ordinary fight, an elite room or a boss room at each depth. */
export const ENCOUNTERS = {
  1: {
    combat: [
      ['gloamtick', 'gloamtick'],
      ['gloamtick', 'ashmoth'],
      ['rustchoir'],
      ['cindergrub', 'gloamtick'],
      ['ashmoth', 'ashmoth', 'gloamtick'],
      ['cindergrub', 'ashmoth'],
    ],
    elite: [['thornwarden'], ['gloamwidow']],
    boss: [['bloomwarden']],
  },
  2: {
    combat: [
      ['mirebishop', 'gloamtick'],
      ['glasshound', 'glasshound'],
      ['hollowchorister'],
      ['mirebishop', 'ashmoth'],
      ['glasshound', 'cindergrub'],
      ['hollowchorister', 'gloamtick'],
    ],
    elite: [['gloamwidow'], ['emberchanter'], ['thornwarden', 'ashmoth']],
    boss: [['carillon']],
  },
  3: {
    combat: [
      ['rotknight'],
      ['palelantern', 'glasshound'],
      ['rotknight', 'ashmoth'],
      ['mirebishop', 'hollowchorister'],
      ['palelantern', 'mirebishop'],
    ],
    elite: [['emberchanter'], ['rotknight', 'glasshound'], ['gloamwidow', 'ashmoth']],
    boss: [['hollowbloom']],
  },
};

/** A fresh fighting copy of one creature, its HP rolled from the seed. */
export function spawnEnemy(rng, id, depth) {
  const def = ENEMIES[id];
  const scale = 1 + (depth - 1) * 0.12;
  const hp = Math.round(rng.int(def.hp[0], def.hp[1]) * (def.tier === 'boss' ? 1 : scale));
  return {
    id,
    name: def.name,
    art: def.art,
    tier: def.tier,
    hp,
    maxHp: hp,
    block: 0,
    statuses: {},
    step: 0,
    intent: null,
    hurt: 0,
    bob: rng.float() * Math.PI * 2,
  };
}

/** The creatures of one room: `kind` is combat, elite or boss. */
export function spawnEncounter(rng, depth, kind) {
  const table = ENCOUNTERS[Math.min(depth, 3)][kind] || ENCOUNTERS[1].combat;
  const group = rng.pick(table);
  return group.map((id) => spawnEnemy(rng, id, depth));
}

/** The move an enemy has lined up next, following its pattern (an entry may be a choice). */
export function nextMove(rng, enemy) {
  const def = ENEMIES[enemy.id];
  const slot = def.pattern[enemy.step % def.pattern.length];
  const name = Array.isArray(slot) ? rng.pick(slot) : slot;
  return Object.assign({ key: name }, def.moves[name]);
}
