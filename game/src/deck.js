// The four piles of a fight: draw, hand, discard and exhaust. The deck a run carries is a list of
// entries `{ id, upgraded }`; a fight works with instances of those entries, each with a uid so the
// screen can follow one card as it moves.

import { resolveCard } from './content/cards.js';

let nextUid = 1;

/** A shuffled set of piles for one fight, built from the run's deck. */
export function makePiles(rng, deckEntries) {
  const instances = deckEntries.map((entry) => ({ id: entry.id, upgraded: !!entry.upgraded, uid: nextUid++ }));
  return {
    draw: rng.shuffled(instances),
    hand: [],
    discard: [],
    exhaust: [],
  };
}

/** Moves up to `n` cards from draw to hand, reshuffling the discard when the draw pile runs dry. */
export function drawCards(piles, rng, n, handLimit) {
  const limit = handLimit || 10;
  const drawn = [];
  for (let i = 0; i < n; i++) {
    if (piles.hand.length >= limit) break;
    if (piles.draw.length === 0) {
      if (piles.discard.length === 0) break;
      piles.draw = rng.shuffled(piles.discard);
      piles.discard = [];
    }
    const card = piles.draw.pop();
    card.drawnAt = performance.now();
    piles.hand.push(card);
    drawn.push(card);
  }
  return drawn;
}

/** Sends one card from the hand to the discard pile (or to exhaust, when it says so). */
export function discardCard(piles, card, exhaust) {
  const at = piles.hand.indexOf(card);
  if (at >= 0) piles.hand.splice(at, 1);
  if (exhaust) piles.exhaust.push(card);
  else piles.discard.push(card);
}

/** Empties the hand into the discard pile at the end of a turn. */
export function discardHand(piles) {
  while (piles.hand.length > 0) piles.discard.push(piles.hand.pop());
}

/** The playable card record for an instance in a pile. */
export function cardOf(instance) {
  return resolveCard(instance);
}

/** The run deck, sorted for the deck list: by type, then cost, then name. */
export function sortedDeck(deckEntries) {
  const order = { attack: 0, skill: 1, power: 2 };
  return deckEntries
    .map((entry, index) => ({ entry, index, card: resolveCard(entry) }))
    .filter((row) => row.card)
    .sort((a, b) => {
      const byType = order[a.card.type] - order[b.card.type];
      if (byType !== 0) return byType;
      if (a.card.cost !== b.card.cost) return a.card.cost - b.card.cost;
      return a.card.name < b.card.name ? -1 : a.card.name > b.card.name ? 1 : 0;
    });
}

/** How many cards of the run deck are upgraded, for the deck-list header. */
export function upgradeCount(deckEntries) {
  return deckEntries.filter((entry) => entry.upgraded).length;
}
