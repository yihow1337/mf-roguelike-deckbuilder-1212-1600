// Relics: trinkets the spire gives up, each a bundle of declarative effects that combat.js and
// run.js read. Nothing here runs code — a relic is numbers with a name, so its text and its
// behaviour can never drift apart.
//
// effect keys: maxHp, startBlock, startBloom, startMight, startResolve, startThorns, startSpores,
// firstTurnEnergy, firstTurnDraw, postCombatHeal, goldBonus, restBonus, rewardCount, luck.

export const RELICS = [
  {
    id: 'emberlens', name: 'Emberlens', art: 'lens', rarity: 'common',
    text: 'Start each fight with 2 Bloom.', effects: { startBloom: 2 },
  },
  {
    id: 'tickshell', name: 'Tickshell', art: 'shell', rarity: 'common',
    text: 'Start each fight with 4 Block.', effects: { startBlock: 4 },
  },
  {
    id: 'warmcoal', name: 'Warm Coal', art: 'coal', rarity: 'common',
    text: 'Heal 4 HP after every fight.', effects: { postCombatHeal: 4 },
  },
  {
    id: 'duskcoin', name: 'Dusk Coin', art: 'coin', rarity: 'common',
    text: 'Fights pay 12 extra glims.', effects: { goldBonus: 12 },
  },
  {
    id: 'glassheart', name: 'Glass Heart', art: 'heart', rarity: 'common',
    text: 'Raise Max HP by 8 when found.', effects: { maxHp: 8 },
  },
  {
    id: 'hollowmap', name: 'Hollow Map', art: 'map', rarity: 'common',
    text: 'Rest sites mend 6 extra HP.', effects: { restBonus: 6 },
  },
  {
    id: 'fangcharm', name: 'Fang Charm', art: 'fang', rarity: 'uncommon',
    text: 'Start each fight with 1 Might.', effects: { startMight: 1 },
  },
  {
    id: 'rootring', name: 'Rootring', art: 'ring', rarity: 'uncommon',
    text: 'Start each fight with 1 Resolve.', effects: { startResolve: 1 },
  },
  {
    id: 'sporejar', name: 'Spore Jar', art: 'jar', rarity: 'uncommon',
    text: 'Fights open with 2 Spores on every enemy.', effects: { startSpores: 2 },
  },
  {
    id: 'thornseed', name: 'Thornseed', art: 'seed', rarity: 'uncommon',
    text: 'Start each fight with 2 Thornveil.', effects: { startThorns: 2 },
  },
  {
    id: 'brassbell', name: 'Brass Bell', art: 'bell', rarity: 'uncommon',
    text: 'Draw 1 extra card on the first turn of a fight.', effects: { firstTurnDraw: 1 },
  },
  {
    id: 'mothwing', name: 'Mothwing', art: 'wing', rarity: 'uncommon',
    text: 'Card rewards offer one more card.', effects: { rewardCount: 1 },
  },
  {
    id: 'lanternoil', name: 'Lantern Oil', art: 'oil', rarity: 'rare',
    text: 'Gain 1 extra energy on the first turn of a fight.', effects: { firstTurnEnergy: 1 },
  },
  {
    id: 'ashenprism', name: 'Ashen Prism', art: 'prism', rarity: 'rare',
    text: 'Rarer cards are offered more often.', effects: { luck: 0.12 },
  },
  {
    id: 'deepcrown', name: 'Deep Crown', art: 'crown', rarity: 'boss',
    text: 'Start each fight with 3 Bloom and 1 Might.', effects: { startBloom: 3, startMight: 1 },
  },
  {
    id: 'spirekey', name: 'Spirekey', art: 'key', rarity: 'boss',
    text: 'Raise Max HP by 15 and start fights with 6 Block.', effects: { maxHp: 15, startBlock: 6 },
  },
];

const BY_ID = new Map(RELICS.map((relic) => [relic.id, relic]));

/** The relic record for an id. */
export function relicById(id) {
  return BY_ID.get(id);
}

/** The total of one effect key over the relics a run holds. */
export function relicTotal(relicIds, key) {
  let total = 0;
  for (const id of relicIds) {
    const relic = BY_ID.get(id);
    if (relic && relic.effects[key]) total += relic.effects[key];
  }
  return total;
}

/** A relic the run does not hold yet, drawn from one rarity (falling back to any). */
export function rollRelic(rng, held, rarity) {
  const pool = RELICS.filter((relic) => relic.rarity === rarity && !held.includes(relic.id));
  const fallback = RELICS.filter((relic) => relic.rarity !== 'boss' && !held.includes(relic.id));
  const from = pool.length > 0 ? pool : fallback;
  if (from.length === 0) return null;
  return rng.pick(from).id;
}
