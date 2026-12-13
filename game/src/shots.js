// Screenshot modes. `?shot=play&seed=1` builds one fixed, reproducible frame of the game — the
// same cards in the same hand, the same creatures with the same intents — so the pictures in the
// entry are honest renders of this code and can be taken again byte for byte.

import { createCombat } from './combat.js';
import { nextMove, spawnEnemy } from './content/enemies.js';
import { EVENTS } from './content/events.js';
import { describeIntent } from './intents.js';
import { addStatus } from './statuses.js';
import { makeMap } from './map.js';
import { makeRng } from './rng.js';

const EVENT_BY_ID = Object.fromEntries(EVENTS.map((event) => [event.id, event]));

/** Which shot names the page understands, and the scene each one freezes. */
export const SHOT_MODES = ['start', 'play', 'battle', 'map', 'reward', 'shop', 'rest', 'event', 'deck', 'help', 'end', 'victory', 'death'];

/** Builds the frame for a shot mode. Returns the fixed `time` the frame should be drawn at. */
export function applyShot(session, mode) {
  const run = session.run;
  const view = session.view;
  view.pointer = { x: -100, y: -100 };
  if (mode === 'start') {
    run.scene = 'title';
    return 2.1;
  }
  run.begin();
  if (mode === 'play' || mode === 'battle') return battleShot(session);
  if (mode === 'map') return mapShot(session);
  if (mode === 'reward') return rewardShot(session);
  if (mode === 'shop') return shopShot(session);
  if (mode === 'rest') {
    walkTo(run, 2);
    run.rest = { done: false, healed: 0 };
    run.scene = 'rest';
    return 1.4;
  }
  if (mode === 'event') {
    walkTo(run, 2);
    run.event = { def: eventNamed(run, 'sporeshrine'), result: null };
    run.scene = 'event';
    return 1.4;
  }
  if (mode === 'deck' || mode === 'help') {
    battleShot(session);
    view.overlay = mode === 'help' ? 'help' : 'deck';
    return 1.4;
  }
  if (mode === 'death') return deathShot(session);
  return victoryShot(session);
}

/** A mid-fight frame: three creatures, three kinds of intent, a hand with a card chosen. */
function battleShot(session) {
  const run = session.run;
  const view = session.view;
  run.depth = 2;
  run.map = makeMap(makeRng(7), 2);
  walkTo(run, 4);
  run.player.maxHp = 88;
  run.player.hp = 63;
  run.relics = ['emberlens', 'fangcharm', 'sporejar', 'brassbell'];
  run.gold = 184;
  run.deck = deckFor([
    'sporestrike', 'sporestrike', 'sporestrike', 'wardlight', 'wardlight', 'kindle',
    'bloomlance', 'husktear', 'sporeburst', 'shellward', 'sporechoir', 'twinfang',
    'gatherlight', 'emberlash', 'mistveil', 'furylamp',
  ]);

  const rng = makeRng(31);
  const enemies = [
    spawnEnemy(rng, 'rustchoir', 2),
    spawnEnemy(rng, 'gloamtick', 2),
    spawnEnemy(rng, 'ashmoth', 2),
  ];
  enemies[0].maxHp = 28;
  enemies[0].hp = 17;
  enemies[0].step = 2;
  addStatus(enemies[0], 'spores', 5);
  enemies[1].maxHp = 20;
  enemies[1].hp = 20;
  enemies[1].step = 1;
  enemies[1].block = 6;
  addStatus(enemies[1], 'spores', 2);
  enemies[2].maxHp = 16;
  enemies[2].hp = 11;
  enemies[2].step = 0;
  addStatus(enemies[2], 'vulnerable', 2);
  addStatus(enemies[2], 'weak', 1);

  const combat = createCombat(run, enemies, rng, session.fx, null);
  run.combat = combat;
  combat.kind = 'combat';
  combat.turn = 3;
  combat.phase = 'player';
  run.scene = 'battle';

  // a hand that shows all three card types, one of them already forged
  combat.piles.hand = handFor(['bloomlance', 'sporeburst', 'shellward', 'twinfang+', 'sporechoir']);
  combat.piles.draw = handFor(['sporestrike', 'wardlight', 'kindle', 'emberlash', 'mistveil', 'husktear', 'gatherlight']);
  combat.piles.discard = handFor(['sporestrike', 'wardlight', 'sporestrike', 'furylamp']);
  combat.piles.exhaust = [];
  run.player.energy = 2;
  run.player.maxEnergy = 3;
  run.player.bloom = 5;
  run.player.block = 12;
  run.player.statuses = { might: 2, resolve: 1 };
  combat.selected = combat.piles.hand[0].uid;
  combat.target = 0;
  view.hoverCard = 0;

  for (const enemy of enemies) {
    const move = nextMove(rng, enemy);
    enemy.move = move;
    enemy.intent = describeIntent(move, enemy, run.player);
  }
  // the numbers from the hit that just landed, caught mid-rise
  combat.anchors.enemies = [{ x: 600, y: 262 }, { x: 812, y: 262 }, { x: 1024, y: 262 }];
  session.fx.number(566, 300, 14, '#ffd4c2', 46);
  session.fx.number(1044, 320, 9, '#ffd4c2', 34);
  session.fx.burst(600, 282, '#ff9a6a', 16);
  session.fx.number(118, 352, '+12', '#8fdcff', 32);
  for (let i = 0; i < 14; i++) session.fx.update(1 / 60);
  return 1.6;
}

/** The map, four rooms into the second depth. */
function mapShot(session) {
  const run = session.run;
  run.depth = 2;
  // this depth forks into a market and an elite right where the walk stops: the choice the map
  // screen exists to pose
  run.map = makeMap(makeRng(41), 2);
  walkTo(run, 4);
  run.player.hp = 63;
  run.player.maxHp = 88;
  run.gold = 184;
  run.relics = ['emberlens', 'fangcharm', 'sporejar', 'brassbell'];
  run.deck = deckFor([
    'sporestrike', 'sporestrike', 'sporestrike', 'wardlight', 'wardlight', 'kindle',
    'bloomlance', 'husktear', 'sporeburst', 'shellward', 'sporechoir', 'twinfang',
    'gatherlight', 'emberlash', 'mistveil', 'furylamp',
  ]);
  run.deck[6].upgraded = true;
  run.deck[9].upgraded = true;
  run.scene = 'map';
  run.message = 'Depth 2 — The Rotgallery';
  session.view.mapIndex = 0;
  return 1.9;
}

/** The spoils of an elite: glims, a relic and three cards to choose between. */
function rewardShot(session) {
  const run = session.run;
  battleShot(session);
  session.fx.clear();
  run.combat = null;
  run.reward = {
    kind: 'elite',
    gold: 67,
    cards: deckFor(['eclipseblade', 'duskmantle', 'sporechoir']),
    relic: 'thornseed',
    takenCard: false,
    takenRelic: false,
  };
  run.gold = 251;
  run.scene = 'reward';
  session.view.pointer = { x: 640, y: 380 };
  return 1.5;
}

function shopShot(session) {
  const run = session.run;
  battleShot(session);
  session.fx.clear();
  run.combat = null;
  run.gold = 251;
  run.shop = {
    cards: deckFor(['hollowcall', 'ironbark', 'starveil', 'wickwhip', 'pollenpuff']).map((entry, index) => ({
      entry, price: [96, 88, 131, 74, 52][index], sold: index === 4,
    })),
    relics: [
      { id: 'rootring', price: 160, sold: false },
      { id: 'warmcoal', price: 110, sold: false },
    ],
    removePrice: 70,
    removed: false,
  };
  run.scene = 'shop';
  return 1.5;
}

/** The end of a winning run, with its numbers. */
function victoryShot(session) {
  const run = session.run;
  run.depth = 3;
  run.map = makeMap(makeRng(5), 3);
  walkTo(run, 9);
  run.player.maxHp = 109;
  run.player.hp = 41;
  run.gold = 212;
  run.relics = ['emberlens', 'fangcharm', 'sporejar', 'lanternoil', 'deepcrown'];
  run.deck = deckFor([
    'sporestrike', 'sporestrike', 'wardlight', 'kindle', 'bloomlance', 'husktear', 'sporeburst',
    'shellward', 'sporechoir', 'twinfang', 'gatherlight', 'emberlash', 'mistveil', 'furylamp',
    'eclipseblade', 'overgrowth', 'ironbark', 'starveil', 'duskmantle', 'wickwhip', 'rotlash', 'lastlantern',
  ]);
  [4, 5, 8, 14, 17, 21].forEach((index) => {
    run.deck[index].upgraded = true;
  });
  // what a won run actually looks like: 21 rooms over three depths, measured from the play-tests
  run.stats = { rooms: 21, kills: 38, elites: 3, turns: 94, cards: run.deck.length, depthReached: 3 };
  run.scene = 'victory';
  return 2.4;
}

function deathShot(session) {
  const run = session.run;
  battleShot(session);
  run.player.hp = 0;
  run.stats = { rooms: 11, kills: 19, elites: 1, turns: 48, cards: run.deck.length, depthReached: 2 };
  run.combat.enemies[0].hp = 17;
  run.scene = 'death';
  // the fight's floating numbers belong to the fight, not to the screen that follows it
  session.fx.clear();
  return 1.8;
}

/**
 * Walks the map forward up to `steps` rooms for a believable path, and stops at the top of the
 * depth however many rows it has, so a shot can ask for more steps than the map is tall.
 */
function walkTo(run, steps) {
  // start from the middle mouth of the spire, so the walk sits in the centre lanes on screen
  let handle = { row: 0, index: Math.floor(run.map.rows[0].length / 2) };
  for (let step = 0; step < steps; step++) {
    const row = run.map.rows[handle.row];
    const node = row && row[handle.index];
    if (!node) break;
    node.visited = true;
    run.map.current = handle;
    run.map.cleared = handle.row + 1;
    run.map.open = node.links.map((index) => ({ row: handle.row + 1, index }));
    if (step === steps - 1 || node.links.length === 0) break;
    // the middle link keeps the walk near the centre lanes, where rooms still fork two ways
    handle = { row: handle.row + 1, index: node.links[Math.floor(node.links.length / 2)] };
  }
}

/** Deck entries from a list of ids; a trailing + marks the card as forged. */
function deckFor(ids) {
  return ids.map((id) => (id.endsWith('+')
    ? { id: id.slice(0, -1), upgraded: true }
    : { id, upgraded: false }));
}

let shotUid = 9000;

/** Pile instances from a list of ids, with stable uids. */
function handFor(ids) {
  return deckFor(ids).map((entry) => ({ id: entry.id, upgraded: entry.upgraded, uid: shotUid++ }));
}

/** The event record of a given id, marked as seen so the run would not offer it twice. */
function eventNamed(run, id) {
  run.seenEvents.push(id);
  return EVENT_BY_ID[id];
}
