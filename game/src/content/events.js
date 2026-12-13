// Whisper rooms: a short scene and two or three choices, each with a price. The outcomes are
// declarative so run.js can apply them and the screen can print them without a second copy.
//
// outcome keys: heal, hurt, maxHp, gold, card (a rarity), relic (a rarity), upgrade, remove.

export const EVENTS = [
  {
    id: 'weepinglamp',
    name: 'The Weeping Lamp',
    art: 'lamp',
    text: 'A lantern is fused into the wall, leaking pale light that runs down the stone like sap.',
    choices: [
      { label: 'Drink the light', detail: 'Mend 20 HP.', outcome: { heal: 20 } },
      { label: 'Smother the wick', detail: 'Gain 60 glims.', outcome: { gold: 60 } },
      { label: 'Graft it to your lamp', detail: 'Lose 7 HP. Raise Max HP by 8.', outcome: { hurt: 7, maxHp: 8 } },
    ],
  },
  {
    id: 'sporeshrine',
    name: 'Spore Shrine',
    art: 'shrine',
    text: 'Someone built a shrine of ribs and fruiting bodies. It is still warm, and it is still breathing.',
    choices: [
      { label: 'Kneel and listen', detail: 'Forge one card in your deck into its + form.', outcome: { upgrade: 1 } },
      { label: 'Feed it', detail: 'Lose 9 HP. Take a rare card.', outcome: { hurt: 9, card: 'rare' } },
      { label: 'Walk past', detail: 'Nothing happens. Mend 6 HP.', outcome: { heal: 6 } },
    ],
  },
  {
    id: 'glassmerchant',
    name: 'The Glass Merchant',
    art: 'merchant',
    text: 'A dead trader sits against her pack, still holding the ledger. The spire did not take her coin.',
    choices: [
      { label: 'Take the purse', detail: 'Gain 85 glims.', outcome: { gold: 85 } },
      { label: 'Burn her ledger', detail: 'Cut one card out of your deck.', outcome: { remove: 1 } },
      { label: 'Take her shell charm', detail: 'Gain a common relic.', outcome: { relic: 'common' } },
    ],
  },
  {
    id: 'chorus',
    name: 'Chorus in the Walls',
    art: 'chorus',
    text: 'Voices move behind the masonry, keeping a rhythm that is almost your heartbeat.',
    choices: [
      { label: 'Learn the tune', detail: 'Take an uncommon card.', outcome: { card: 'uncommon' } },
      { label: 'Sing back', detail: 'Lose 11 HP. Gain an uncommon relic.', outcome: { hurt: 11, relic: 'uncommon' } },
      { label: 'Block your ears', detail: 'Gain 35 glims.', outcome: { gold: 35 } },
    ],
  },
  {
    id: 'pact',
    name: 'Mycelium Pact',
    art: 'pact',
    text: 'Threads of fungus reach from a crack and spell out an offer, letter by careful letter.',
    choices: [
      { label: 'Accept the graft', detail: 'Raise Max HP by 14 and mend fully.', outcome: { maxHp: 14, heal: 999 } },
      { label: 'Bargain instead', detail: 'Gain 50 glims and a common card.', outcome: { gold: 50, card: 'common' } },
      { label: 'Cut the threads', detail: 'Lose 5 HP. Cut one card out of your deck.', outcome: { hurt: 5, remove: 1 } },
    ],
  },
  {
    id: 'stair',
    name: 'The Collapsed Stair',
    art: 'stair',
    text: 'The stair below has fallen into a pit of soft, luminous rot. Something down there is chewing.',
    choices: [
      { label: 'Climb down quickly', detail: 'Lose 6 HP. Gain 70 glims.', outcome: { hurt: 6, gold: 70 } },
      { label: 'Harvest the rot', detail: 'Take a card from the deeper spire.', outcome: { card: 'uncommon' } },
      { label: 'Find another way', detail: 'Mend 12 HP.', outcome: { heal: 12 } },
    ],
  },
];

/** One event this run has not seen yet (falling back to any when all have been seen). */
export function rollEvent(rng, seen) {
  const fresh = EVENTS.filter((event) => !seen.includes(event.id));
  return rng.pick(fresh.length > 0 ? fresh : EVENTS);
}
