// One fight, start to finish: energy, the four piles, card ops, enemy turns and the two ways a
// fight ends. The screen never changes the fight directly — it calls playCard and endTurn, and
// combat answers with damage numbers through the effects layer.

import { cardOf, discardCard, discardHand, drawCards, makePiles } from './deck.js';
import { nextMove } from './content/enemies.js';
import { describeIntent } from './intents.js';
import { relicTotal } from './content/relics.js';
import { addStatus, scaleBlock, scaleDamage, stacksOf, tickTimedStatuses } from './statuses.js';

export const HAND_SIZE = 5;
export const HAND_LIMIT = 10;

/**
 * Builds the fight. `run` carries the lasting player (hp, deck, relics); `anchors` is filled in by
 * the battle screen each frame so numbers pop where the creature stands.
 */
export function createCombat(run, enemies, rng, fx, audio) {
  const relics = run.relics;
  const player = run.player;
  player.block = 0;
  player.statuses = {};
  player.bloom = 0;
  player.engines = { wardEngine: 0, bloomEngine: 0, drawEngine: 0, sporeEngine: 0 };

  const combat = {
    player,
    enemies,
    piles: makePiles(rng, run.deck),
    turn: 0,
    phase: 'player',
    outcome: null,
    log: [],
    selected: null,
    target: 0,
    playing: null,
    anchors: { player: { x: 220, y: 330 }, enemies: [] },
    queue: [],
    waiting: 0,
  };

  const anchorEnemy = (index) => combat.anchors.enemies[index] || { x: 800, y: 300 };
  const anchorPlayer = () => combat.anchors.player;

  const note = (line) => {
    combat.log.push(line);
    if (combat.log.length > 6) combat.log.shift();
  };

  const living = () => combat.enemies.filter((enemy) => enemy.hp > 0);

  /** Queues a step to run after a pause, so an enemy turn reads one creature at a time. */
  const after = (delay, step) => combat.queue.push({ delay, step });

  // ---- damage and healing ----------------------------------------------------------------

  function hurtEnemy(enemy, raw, options) {
    const opts = options || {};
    let amount = raw;
    if (enemy.block > 0) {
      const soaked = Math.min(enemy.block, amount);
      enemy.block -= soaked;
      amount -= soaked;
      if (soaked > 0) fx.number(anchorEnemy(combat.enemies.indexOf(enemy)).x - 28, anchorEnemy(combat.enemies.indexOf(enemy)).y - 10, soaked, '#7fd8ff', 26);
    }
    if (amount > 0) {
      enemy.hp = Math.max(0, enemy.hp - amount);
      enemy.hurt = 0.32;
      const at = anchorEnemy(combat.enemies.indexOf(enemy));
      fx.number(at.x, at.y - 24, amount, opts.color || '#ffd4c2', amount >= 15 ? 44 : 34);
      fx.burst(at.x, at.y, opts.spark || '#ff9a6a', amount >= 15 ? 16 : 9);
      fx.shake(Math.min(14, 3 + amount * 0.35));
      if (audio) audio.hit(amount);
    }
    if (enemy.hp <= 0) {
      const at = anchorEnemy(combat.enemies.indexOf(enemy));
      fx.burst(at.x, at.y, '#d9ffd0', 26);
      fx.ring(at.x, at.y, '#eaffd8', 110);
      note(`${enemy.name} crumbles.`);
      if (audio) audio.death();
    }
    if (!opts.noThorns && stacksOf(enemy, 'thorns') > 0 && amount >= 0) {
      hurtPlayer(stacksOf(enemy, 'thorns'), { color: '#ffd166', noThorns: true });
    }
  }

  function hurtPlayer(raw, options) {
    const opts = options || {};
    let amount = raw;
    if (!opts.pierce && player.block > 0) {
      const soaked = Math.min(player.block, amount);
      player.block -= soaked;
      amount -= soaked;
      if (soaked > 0) fx.number(anchorPlayer().x + 40, anchorPlayer().y - 40, soaked, '#7fd8ff', 28);
    }
    if (amount > 0) {
      player.hp = Math.max(0, player.hp - amount);
      player.hurt = 0.35;
      fx.number(anchorPlayer().x, anchorPlayer().y - 30, amount, '#ff8e74', amount >= 14 ? 46 : 36);
      fx.burst(anchorPlayer().x, anchorPlayer().y, '#ff7a5c', 14);
      fx.shake(Math.min(20, 5 + amount * 0.5));
      fx.flash(Math.min(0.3, amount / 90));
      if (audio) audio.hurt();
    }
    if (player.hp <= 0) {
      combat.phase = 'over';
      combat.outcome = 'lost';
    }
  }

  function healPlayer(n) {
    const healed = Math.min(n, player.maxHp - player.hp);
    if (healed <= 0) return;
    player.hp += healed;
    fx.number(anchorPlayer().x, anchorPlayer().y - 46, `+${healed}`, '#7ff0b8', 32);
    fx.burst(anchorPlayer().x, anchorPlayer().y - 10, '#7ff0b8', 10);
  }

  function gainBlock(amount) {
    const total = scaleBlock(amount, player);
    if (total <= 0) return;
    player.block += total;
    fx.number(anchorPlayer().x - 54, anchorPlayer().y - 34, `+${total}`, '#8fdcff', 30);
    fx.ring(anchorPlayer().x, anchorPlayer().y, '#8fdcff', 78);
    if (audio) audio.block();
  }

  // ---- playing a card ---------------------------------------------------------------------

  /** Whether this card can be played right now, and why not. */
  function playable(card) {
    if (combat.phase !== 'player') return false;
    if (card.cost > player.energy) return false;
    if (card.target === 'enemy' && living().length === 0) return false;
    return true;
  }

  function resolveOps(ops, card, targetIndex) {
    const aimed = combat.enemies[targetIndex];
    for (const op of ops) {
      if (op.op === 'damage') {
        const marks = op.toAll ? living() : aimed && aimed.hp > 0 ? [aimed] : [];
        for (let round = 0; round < (op.times || 1); round++) {
          for (const enemy of marks) {
            if (enemy.hp <= 0) continue;
            hurtEnemy(enemy, scaleDamage(op.amount, player, enemy));
            if (op.drain) healPlayer(op.amount);
          }
        }
      } else if (op.op === 'block') {
        gainBlock(op.amount);
      } else if (op.op === 'status') {
        if (op.to === 'self') {
          addStatus(player, op.id, op.stacks);
          fx.number(anchorPlayer().x + 54, anchorPlayer().y - 54, `${op.id === 'mend' ? '' : '+'}${op.stacks}`, '#ffd98a', 28);
        } else {
          const marks = op.to === 'allEnemies' ? living() : aimed && aimed.hp > 0 ? [aimed] : [];
          for (const enemy of marks) {
            addStatus(enemy, op.id, op.stacks);
            const at = anchorEnemy(combat.enemies.indexOf(enemy));
            fx.number(at.x + 34, at.y + 16, `+${op.stacks}`, op.id === 'spores' ? '#9bff8a' : '#ffb0d8', 26);
          }
        }
      } else if (op.op === 'draw') {
        drawCards(combat.piles, rng, op.n, HAND_LIMIT);
      } else if (op.op === 'energy') {
        player.energy += op.n;
      } else if (op.op === 'heal') {
        healPlayer(op.n);
      } else if (op.op === 'bloom') {
        player.bloom += op.n;
        fx.number(anchorPlayer().x - 10, anchorPlayer().y - 70, `+${op.n} BLOOM`, '#c6ff86', 24);
        fx.ring(anchorPlayer().x, anchorPlayer().y - 20, '#c6ff86', 60);
      } else if (op.op === 'spendBloom') {
        const spent = player.bloom;
        player.bloom = 0;
        if (spent > 0) {
          if (op.damagePer) {
            const marks = aimed && aimed.hp > 0 ? [aimed] : living().slice(0, 1);
            for (const enemy of marks) hurtEnemy(enemy, scaleDamage(spent * op.damagePer, player, enemy), { color: '#d4ff9a', spark: '#c6ff86' });
          }
          if (op.blockPer) gainBlock(spent * op.blockPer);
          fx.ring(anchorPlayer().x, anchorPlayer().y, '#c6ff86', 120);
          note(`Bloom spent: ${spent}.`);
        }
      } else if (op.op === 'doubleBloom') {
        player.bloom *= 2;
        fx.number(anchorPlayer().x, anchorPlayer().y - 80, `BLOOM ×2`, '#c6ff86', 28);
      } else if (op.op === 'doubleSpores') {
        if (aimed && aimed.hp > 0) {
          const stacks = stacksOf(aimed, 'spores');
          addStatus(aimed, 'spores', stacks);
          if (stacks > 0) {
            const at = anchorEnemy(combat.enemies.indexOf(aimed));
            fx.number(at.x + 40, at.y + 30, `SPORES ×2`, '#9bff8a', 24);
          }
        }
      } else if (op.op === 'consumeSpores') {
        if (aimed && aimed.hp > 0) {
          const stacks = stacksOf(aimed, 'spores');
          addStatus(aimed, 'spores', -stacks);
          if (stacks > 0) hurtEnemy(aimed, stacks * op.per, { color: '#c6ff86', spark: '#9bff8a' });
        }
      } else if (op.op === 'engine') {
        player.engines[op.key] = (player.engines[op.key] || 0) + op.n;
        fx.ring(anchorPlayer().x, anchorPlayer().y, '#c08bff', 130);
      }
    }
  }

  /** Plays one card instance from the hand at an enemy index; returns false when it cannot. */
  function playCard(instance, targetIndex) {
    const card = cardOf(instance);
    if (!card || !playable(card)) return false;
    let aim = targetIndex;
    if (card.target === 'enemy' && (!combat.enemies[aim] || combat.enemies[aim].hp <= 0)) {
      const first = combat.enemies.findIndex((enemy) => enemy.hp > 0);
      if (first < 0) return false;
      aim = first;
    }
    player.energy -= card.cost;
    combat.playing = { uid: instance.uid, life: 0, name: card.name };
    if (audio) audio.card(card.type);
    note(`You play ${card.name}.`);
    const exhausts = (card.keywords && card.keywords.indexOf('exhaust') >= 0) || card.type === 'power';
    discardCard(combat.piles, instance, exhausts);
    resolveOps(card.ops, card, aim);
    combat.selected = null;
    afterStateChange();
    return true;
  }

  /** Checks for a won fight after anything that could have killed the last creature. */
  function afterStateChange() {
    if (combat.phase === 'over') return;
    if (living().length === 0) {
      combat.phase = 'over';
      combat.outcome = 'won';
      fx.flash(0.35);
    }
  }

  // ---- turns ---------------------------------------------------------------------------------

  function planIntents() {
    for (const enemy of combat.enemies) {
      if (enemy.hp <= 0) {
        enemy.intent = null;
        continue;
      }
      const move = nextMove(rng, enemy);
      enemy.move = move;
      enemy.intent = describeIntent(move, enemy, player);
    }
  }

  function startPlayerTurn() {
    combat.turn += 1;
    combat.phase = 'player';
    player.block = 0;
    player.energy = player.maxEnergy + (combat.turn === 1 ? relicTotal(relics, 'firstTurnEnergy') : 0);
    if (player.engines.wardEngine > 0) gainBlock(player.engines.wardEngine);
    if (player.engines.bloomEngine > 0) {
      player.bloom += player.engines.bloomEngine;
      fx.number(anchorPlayer().x - 10, anchorPlayer().y - 70, `+${player.engines.bloomEngine} BLOOM`, '#c6ff86', 24);
    }
    const extra = player.engines.drawEngine + (combat.turn === 1 ? relicTotal(relics, 'firstTurnDraw') : 0);
    drawCards(combat.piles, rng, HAND_SIZE + extra, HAND_LIMIT);
    combat.target = Math.max(0, combat.enemies.findIndex((enemy) => enemy.hp > 0));
    if (audio) audio.turn();
  }

  /** Ends the player's turn: end-of-turn upkeep, then every living creature acts in order. */
  function endTurn() {
    if (combat.phase !== 'player') return;
    combat.phase = 'enemy';
    combat.selected = null;
    if (player.engines.sporeEngine > 0) {
      for (const enemy of living()) addStatus(enemy, 'spores', player.engines.sporeEngine);
    }
    const mending = stacksOf(player, 'mend');
    if (mending > 0) healPlayer(mending);
    const playerSpores = stacksOf(player, 'spores');
    if (playerSpores > 0) {
      hurtPlayer(playerSpores, { pierce: true, color: '#9bff8a' });
      addStatus(player, 'spores', -1);
    }
    tickTimedStatuses(player);
    discardHand(combat.piles);
    if (combat.phase === 'over') return;

    let delay = 0.25;
    for (const enemy of combat.enemies) {
      if (enemy.hp <= 0) continue;
      after(delay, () => takeEnemyTurn(enemy));
      delay = 0.55;
    }
    after(0.45, () => {
      if (combat.phase === 'over') return;
      planIntents();
      startPlayerTurn();
    });
  }

  /** One creature's turn: Spores bite, then its lined-up move lands. */
  function takeEnemyTurn(enemy) {
    if (enemy.hp <= 0 || combat.phase === 'over') return;
    enemy.block = 0;
    const spores = stacksOf(enemy, 'spores');
    if (spores > 0) {
      hurtEnemy(enemy, spores, { color: '#c6ff86', spark: '#9bff8a', noThorns: true });
      addStatus(enemy, 'spores', -1);
      if (enemy.hp <= 0) {
        afterStateChange();
        return;
      }
    }
    if (stacksOf(enemy, 'wither') > 0) {
      addStatus(enemy, 'might', -1);
      addStatus(enemy, 'wither', -1);
    }
    const move = enemy.move || nextMove(rng, enemy);
    enemy.acting = 0.4;
    note(`${enemy.name} uses ${move.name}.`);
    for (const op of move.ops) {
      if (op.op === 'strike') {
        for (let i = 0; i < (op.times || 1); i++) hurtPlayer(scaleDamage(op.amount, enemy, player));
        if (stacksOf(player, 'thorns') > 0) hurtEnemy(enemy, stacksOf(player, 'thorns'), { color: '#ffd166', noThorns: true });
      } else if (op.op === 'guard') {
        enemy.block += op.amount;
        const at = anchorEnemy(combat.enemies.indexOf(enemy));
        fx.number(at.x - 30, at.y - 10, `+${op.amount}`, '#8fdcff', 26);
      } else if (op.op === 'curse') {
        addStatus(player, op.id, op.stacks);
        fx.number(anchorPlayer().x + 54, anchorPlayer().y - 54, `+${op.stacks}`, '#ff9ad0', 26);
      } else if (op.op === 'empower') {
        addStatus(enemy, op.id, op.stacks);
        const at = anchorEnemy(combat.enemies.indexOf(enemy));
        fx.number(at.x + 34, at.y - 4, `+${op.stacks}`, '#ffd166', 26);
      } else if (op.op === 'mend') {
        enemy.hp = Math.min(enemy.maxHp, enemy.hp + op.n);
        const at = anchorEnemy(combat.enemies.indexOf(enemy));
        fx.number(at.x, at.y - 28, `+${op.n}`, '#7ff0b8', 30);
      }
      if (combat.phase === 'over') return;
    }
    enemy.step += 1;
    tickTimedStatuses(enemy);
    afterStateChange();
  }

  /** Steps the queued enemy actions and the little per-creature animation timers. */
  function update(dt) {
    for (const enemy of combat.enemies) {
      if (enemy.hurt > 0) enemy.hurt = Math.max(0, enemy.hurt - dt);
      if (enemy.acting > 0) enemy.acting = Math.max(0, enemy.acting - dt);
      enemy.bob += dt;
    }
    if (player.hurt > 0) player.hurt = Math.max(0, player.hurt - dt);
    if (combat.playing) {
      combat.playing.life += dt;
      if (combat.playing.life > 0.4) combat.playing = null;
    }
    if (combat.queue.length === 0) return;
    combat.waiting -= dt;
    if (combat.waiting <= 0) {
      const next = combat.queue.shift();
      combat.waiting = next.delay;
      next.step();
    }
  }

  /** Opens the fight: relic gifts, the first intents, the first hand. */
  function begin() {
    player.block = relicTotal(relics, 'startBlock');
    player.bloom = relicTotal(relics, 'startBloom');
    if (relicTotal(relics, 'startMight') > 0) addStatus(player, 'might', relicTotal(relics, 'startMight'));
    if (relicTotal(relics, 'startResolve') > 0) addStatus(player, 'resolve', relicTotal(relics, 'startResolve'));
    if (relicTotal(relics, 'startThorns') > 0) addStatus(player, 'thorns', relicTotal(relics, 'startThorns'));
    if (relicTotal(relics, 'startSpores') > 0) {
      for (const enemy of combat.enemies) addStatus(enemy, 'spores', relicTotal(relics, 'startSpores'));
    }
    planIntents();
    startPlayerTurn();
    note('The spire exhales. The fight begins.');
  }

  return Object.assign(combat, {
    begin,
    playCard,
    playable,
    endTurn,
    update,
    living,
    hurtPlayer,
    healPlayer,
  });
}
