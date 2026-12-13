// A whole run: three depths of rooms, the deck you carry between them, and every screen the run
// can be on. Views read this state and call these methods; nothing else changes a run.
//
// scenes: title · map · battle · reward · shop · rest · event · select · death · victory

import { createCombat } from './combat.js';
import { makeRng } from './rng.js';
import { makeMap, enterRoom as stepInto, nodeAt, ROOM_TYPES } from './map.js';
import { rollRewardCards, startingDeck, resolveCard, CARDS } from './content/cards.js';
import { relicById, relicTotal, rollRelic } from './content/relics.js';
import { rollEvent } from './content/events.js';
import { spawnEncounter } from './content/enemies.js';

export const MAX_DEPTH = 3;

export function createRun(seed, fx, audio) {
  const run = {
    seed,
    rng: makeRng(seed),
    depth: 1,
    scene: 'title',
    map: null,
    combat: null,
    reward: null,
    shop: null,
    rest: null,
    event: null,
    select: null,
    room: null,
    overlay: null,
    seenEvents: [],
    message: '',
    player: {
      name: 'Lanternwright',
      hp: 80,
      maxHp: 80,
      maxEnergy: 3,
      energy: 3,
      block: 0,
      bloom: 0,
      statuses: {},
      engines: {},
      hurt: 0,
    },
    deck: startingDeck(),
    relics: ['emberlens'],
    gold: 60,
    stats: { rooms: 0, kills: 0, elites: 0, turns: 0, cards: 10, depthReached: 1 },
  };

  const luck = () => relicTotal(run.relics, 'luck');

  /** Begins a fresh descent: new map, starting deck, first depth. */
  function begin() {
    run.rng = makeRng(run.seed);
    run.depth = 1;
    run.map = makeMap(run.rng, 1);
    run.scene = 'map';
    run.player.hp = 80;
    run.player.maxHp = 80;
    run.player.statuses = {};
    run.deck = startingDeck();
    run.relics = ['emberlens'];
    run.gold = 60;
    run.stats = { rooms: 0, kills: 0, elites: 0, turns: 0, cards: 10, depthReached: 1 };
    applyRelicMaxHp();
    run.message = `Depth 1 — ${run.map.name}`;
  }

  function applyRelicMaxHp() {
    // Relics that raise Max HP do so once, when they are taken; this keeps the number honest
    // after a restart from the same state.
    run.player.maxHp = 80 + relicTotal(run.relics, 'maxHp');
    if (run.player.hp > run.player.maxHp) run.player.hp = run.player.maxHp;
  }

  /** Walks into an open room and opens whatever screen that room is. */
  function enterRoom(handle) {
    const node = stepInto(run.map, handle);
    if (!node) return;
    run.room = node;
    run.stats.rooms += 1;
    fx.clear();
    if (node.type === 'combat' || node.type === 'elite' || node.type === 'boss') {
      startFight(node.type);
    } else if (node.type === 'rest') {
      run.rest = { done: false, healed: 0 };
      run.scene = 'rest';
    } else if (node.type === 'shop') {
      run.shop = makeShop();
      run.scene = 'shop';
    } else {
      const event = rollEvent(run.rng, run.seenEvents);
      run.seenEvents.push(event.id);
      run.event = { def: event, result: null };
      run.scene = 'event';
    }
  }

  function startFight(kind) {
    const enemies = spawnEncounter(run.rng, run.depth, kind === 'boss' ? 'boss' : kind === 'elite' ? 'elite' : 'combat');
    run.combat = createCombat(run, enemies, run.rng, fx, audio);
    run.combat.kind = kind;
    run.combat.begin();
    run.scene = 'battle';
  }

  /** Called once a fight has ended: hands out the spoils, or ends the run. */
  function settleFight() {
    const combat = run.combat;
    if (!combat) return;
    run.stats.turns += combat.turn;
    if (combat.outcome === 'lost') {
      run.scene = 'death';
      if (audio) audio.defeat();
      return;
    }
    run.stats.kills += combat.enemies.length;
    const heal = relicTotal(run.relics, 'postCombatHeal');
    if (heal > 0) run.player.hp = Math.min(run.player.maxHp, run.player.hp + heal);
    const kind = combat.kind;
    if (kind === 'elite') run.stats.elites += 1;
    const gold = (kind === 'boss' ? 95 : kind === 'elite' ? 55 : 28 + run.rng.int(0, 14)) + relicTotal(run.relics, 'goldBonus');
    const count = 3 + relicTotal(run.relics, 'rewardCount');
    run.reward = {
      kind,
      gold,
      cards: rollRewardCards(run.rng, count, luck() + (kind === 'boss' ? 0.2 : kind === 'elite' ? 0.1 : 0)),
      relic: kind === 'elite' ? rollRelic(run.rng, run.relics, 'uncommon') : kind === 'boss' ? rollRelic(run.rng, run.relics, 'boss') : null,
      takenCard: false,
      takenRelic: false,
    };
    run.gold += gold;
    if (audio) audio.victory();
    run.scene = 'reward';
  }

  /** Takes one of the offered cards into the deck. */
  function takeReward(index) {
    if (!run.reward || run.reward.takenCard) return;
    const entry = run.reward.cards[index];
    if (!entry) return;
    run.deck.push({ id: entry.id, upgraded: false });
    run.stats.cards = run.deck.length;
    run.reward.takenCard = true;
    if (audio) audio.card('skill');
  }

  /** Leaves the reward screen: back to the map, or on to the next depth after a boss. */
  function leaveReward() {
    if (run.reward && run.reward.relic && !run.reward.takenRelic) {
      run.relics.push(run.reward.relic);
      run.reward.takenRelic = true;
      applyRelicMaxHp();
    }
    const wasBoss = run.reward && run.reward.kind === 'boss';
    run.reward = null;
    if (wasBoss) descend();
    else run.scene = 'map';
  }

  /** Down one depth, or out of the spire alive. */
  function descend() {
    if (run.depth >= MAX_DEPTH) {
      run.scene = 'victory';
      if (audio) audio.victory();
      return;
    }
    run.depth += 1;
    run.stats.depthReached = run.depth;
    run.map = makeMap(run.rng, run.depth);
    // A boss is the toll for the stairs, and the lamp burns brighter for it: the Lanternwright
    // comes out of every depth with a larger pool, or the third one is pure attrition.
    run.player.maxHp += 12;
    run.player.hp = Math.min(run.player.maxHp, run.player.hp + 28);
    run.message = `Depth ${run.depth} — ${run.map.name}`;
    run.scene = 'map';
  }

  // ---- rest, shop, events -------------------------------------------------------------

  /** Emberbed: mend, or forge one card into its + form. */
  /** What an emberbed is worth right now. The rest screen prints this, so it cannot drift. */
  function mendAmount() {
    return Math.round(run.player.maxHp * 0.35) + relicTotal(run.relics, 'restBonus');
  }

  function restMend() {
    if (!run.rest || run.rest.done) return;
    const healed = mendAmount();
    run.player.hp = Math.min(run.player.maxHp, run.player.hp + healed);
    run.rest.done = true;
    run.rest.healed = healed;
    run.message = `You mend ${healed} HP by the emberbed.`;
    run.scene = 'map';
  }

  function restForge() {
    if (!run.rest || run.rest.done) return;
    openSelect('forge', 'Forge a card into its + form');
  }

  /** Opens the deck as a picker, for forging a card or cutting one. */
  function openSelect(mode, title) {
    run.select = { mode, title, from: run.scene };
    run.scene = 'select';
  }

  /** Applies the picker's choice to the deck entry at `index`. */
  function chooseFromDeck(index) {
    const entry = run.deck[index];
    if (!entry || !run.select) return;
    const mode = run.select.mode;
    if (mode === 'forge') {
      if (entry.upgraded) return;
      entry.upgraded = true;
      run.message = `${resolveCard(entry).name} is forged.`;
      if (run.rest) run.rest.done = true;
      if (audio) audio.upgrade();
    } else if (mode === 'remove') {
      const [cut] = run.deck.splice(index, 1);
      run.stats.cards = run.deck.length;
      run.message = `${resolveCard(cut).name} is cut from the deck.`;
      if (run.shop) run.shop.removed = true;
    }
    run.select = null;
    run.scene = 'map';
  }

  function cancelSelect() {
    const back = run.select ? run.select.from : 'map';
    run.select = null;
    run.scene = back === 'select' ? 'map' : back;
  }

  function makeShop() {
    const cards = rollRewardCards(run.rng, 5, luck()).map((entry) => {
      const card = resolveCard(entry);
      const base = card.rarity === 'rare' ? 125 : card.rarity === 'uncommon' ? 82 : 52;
      return { entry, price: base + run.rng.int(-8, 12), sold: false };
    });
    const relics = [];
    for (let i = 0; i < 2; i++) {
      const id = rollRelic(run.rng, run.relics.concat(relics.map((r) => r.id)), i === 0 ? 'common' : 'uncommon');
      if (id) relics.push({ id, price: relicById(id).rarity === 'uncommon' ? 160 : 110, sold: false });
    }
    return { cards, relics, removePrice: 70, removed: false };
  }

  function buyCard(index) {
    const slot = run.shop && run.shop.cards[index];
    if (!slot || slot.sold || run.gold < slot.price) return;
    run.gold -= slot.price;
    slot.sold = true;
    run.deck.push({ id: slot.entry.id, upgraded: false });
    run.stats.cards = run.deck.length;
    if (audio) audio.buy();
  }

  function buyRelic(index) {
    const slot = run.shop && run.shop.relics[index];
    if (!slot || slot.sold || run.gold < slot.price) return;
    run.gold -= slot.price;
    slot.sold = true;
    run.relics.push(slot.id);
    applyRelicMaxHp();
    if (audio) audio.buy();
  }

  function buyRemoval() {
    if (!run.shop || run.shop.removed || run.gold < run.shop.removePrice) return;
    run.gold -= run.shop.removePrice;
    openSelect('remove', 'Cut a card out of the deck');
  }

  function leaveShop() {
    run.shop = null;
    run.scene = 'map';
  }

  /** Resolves an event choice and prints what it cost. */
  function chooseEvent(index) {
    if (!run.event || run.event.result) return;
    const choice = run.event.def.choices[index];
    if (!choice) return;
    const o = choice.outcome;
    const lines = [];
    if (o.heal) {
      const healed = Math.min(o.heal, run.player.maxHp - run.player.hp);
      run.player.hp += healed;
      lines.push(`Mended ${healed} HP.`);
    }
    if (o.hurt) {
      run.player.hp = Math.max(1, run.player.hp - o.hurt);
      lines.push(`Lost ${o.hurt} HP.`);
    }
    if (o.maxHp) {
      run.player.maxHp += o.maxHp;
      run.player.hp += o.maxHp;
      lines.push(`Max HP +${o.maxHp}.`);
    }
    if (o.gold) {
      run.gold += o.gold;
      lines.push(`+${o.gold} glims.`);
    }
    if (o.card) {
      const pool = CARDS.filter((card) => card.rarity === o.card);
      const card = run.rng.pick(pool);
      run.deck.push({ id: card.id, upgraded: false });
      run.stats.cards = run.deck.length;
      lines.push(`${card.name} joins the deck.`);
    }
    if (o.relic) {
      const id = rollRelic(run.rng, run.relics, o.relic);
      if (id) {
        run.relics.push(id);
        applyRelicMaxHp();
        lines.push(`${relicById(id).name} taken.`);
      }
    }
    run.event.result = { label: choice.label, lines };
    if (o.upgrade) {
      run.event.result.lines.push('Choose a card to forge.');
      openSelect('forge', 'Forge a card into its + form');
      return;
    }
    if (o.remove) {
      run.event.result.lines.push('Choose a card to cut.');
      openSelect('remove', 'Cut a card out of the deck');
    }
  }

  function leaveEvent() {
    run.event = null;
    run.scene = 'map';
  }

  /** The vital numbers the top bar shows, in one place. */
  function headline() {
    return {
      depth: run.depth,
      depthName: run.map ? run.map.name : '—',
      room: run.map ? run.map.cleared : 0,
      rooms: run.map ? run.map.rows.length : 0,
      roomName: run.room ? ROOM_TYPES[run.room.type].name : 'Mouth of the Spire',
    };
  }

  return Object.assign(run, {
    begin,
    enterRoom,
    settleFight,
    takeReward,
    leaveReward,
    descend,
    mendAmount,
    restMend,
    restForge,
    openSelect,
    chooseFromDeck,
    cancelSelect,
    buyCard,
    buyRelic,
    buyRemoval,
    leaveShop,
    chooseEvent,
    leaveEvent,
    headline,
    nodeAt: (handle) => nodeAt(run.map, handle),
  });
}
