// Keyboard and mouse, routed by which screen the run is on. Every action the mouse can do has a
// key, and every key has something visible on screen that says so.

import { inside } from './ui/draw.js';
import { cardOf } from './deck.js';

/** Wires a canvas to a session `{ run, view, regions, startRun, restart, audio }`. */
export function installInput(canvas, session) {
  const toStage = (event) => {
    const box = canvas.getBoundingClientRect();
    return {
      x: ((event.clientX - box.left) / box.width) * 1280,
      y: ((event.clientY - box.top) / box.height) * 720,
    };
  };

  canvas.addEventListener('mousemove', (event) => {
    const at = toStage(event);
    session.view.pointer = at;
    session.view.hoverCard = hoveredCard(session, at);
    canvas.style.cursor = overClickable(session, at) ? 'pointer' : 'default';
  });

  canvas.addEventListener('mousedown', (event) => {
    event.preventDefault();
    session.audio.unlock();
    const at = toStage(event);
    session.view.pointer = at;
    click(session, at, event.button === 2);
  });

  canvas.addEventListener('contextmenu', (event) => event.preventDefault());

  window.addEventListener('keydown', (event) => {
    if (event.repeat) return;
    session.audio.unlock();
    if (press(session, event.key)) event.preventDefault();
  });
}

/** Which card in the hand the pointer is over, or null. */
function hoveredCard(session, at) {
  const regions = session.regions;
  if (!regions || !regions.cards) return null;
  let found = null;
  for (const entry of regions.cards) {
    if (entry.index === undefined) continue;
    if (inside(entry.rect, at.x, at.y)) found = entry.index;
  }
  return found;
}

function overClickable(session, at) {
  const regions = session.regions;
  if (!regions) return false;
  const lists = [regions.cards, regions.enemies, regions.buttons, regions.nodes, regions.relics];
  for (const list of lists) {
    if (!list) continue;
    for (const entry of list) {
      if (entry.open === false) continue;
      if (inside(entry.rect, at.x, at.y)) return true;
    }
  }
  return false;
}

/** A mouse press, read in the context of the current screen. */
function click(session, at, rightButton) {
  const run = session.run;
  const regions = session.regions || {};
  const view = session.view;
  if (view.overlay) {
    view.overlay = null;
    return;
  }
  if (rightButton) {
    if (run.scene === 'battle' && run.combat) run.combat.selected = null;
    return;
  }
  const buttonAt = (regions.buttons || []).find((entry) => inside(entry.rect, at.x, at.y));

  if (run.scene === 'title') {
    if (buttonAt) session.startRun();
    return;
  }
  if (run.scene === 'death' || run.scene === 'victory') {
    if (buttonAt) session.restart();
    return;
  }
  if (run.scene === 'map') {
    const node = (regions.nodes || []).find((entry) => entry.open && inside(entry.rect, at.x, at.y));
    if (node) run.enterRoom({ row: node.row, index: node.index });
    return;
  }
  if (run.scene === 'select') {
    const card = (regions.cards || []).find((entry) => inside(entry.rect, at.x, at.y));
    if (card) run.chooseFromDeck(card.index);
    return;
  }
  if (run.scene === 'reward') {
    const card = (regions.cards || []).find((entry) => inside(entry.rect, at.x, at.y));
    if (card) {
      run.takeReward(card.index);
      return;
    }
    if (buttonAt && buttonAt.id === 'leave') run.leaveReward();
    return;
  }
  if (run.scene === 'shop') {
    const card = (regions.cards || []).find((entry) => inside(entry.rect, at.x, at.y));
    if (card) {
      run.buyCard(card.index);
      return;
    }
    const relic = (regions.relics || []).find((entry) => inside(entry.rect, at.x, at.y));
    if (relic) {
      run.buyRelic(relic.index);
      return;
    }
    if (buttonAt && buttonAt.id === 'cut') run.buyRemoval();
    if (buttonAt && buttonAt.id === 'leave') run.leaveShop();
    return;
  }
  if (run.scene === 'rest') {
    if (buttonAt && buttonAt.id === 'mend') run.restMend();
    if (buttonAt && buttonAt.id === 'forge') run.restForge();
    return;
  }
  if (run.scene === 'event') {
    if (!buttonAt) return;
    if (buttonAt.id === 'leave') run.leaveEvent();
    else if (buttonAt.id.startsWith('choice')) run.chooseEvent(Number(buttonAt.id.slice(6)));
    return;
  }
  if (run.scene === 'battle') {
    const combat = run.combat;
    if (!combat || combat.phase !== 'player') return;
    if (buttonAt && buttonAt.id === 'endTurn') {
      combat.endTurn();
      return;
    }
    const enemy = (regions.enemies || []).find((entry) => inside(entry.rect, at.x, at.y));
    if (enemy) {
      combat.target = enemy.index;
      if (combat.selected) {
        const instance = combat.piles.hand.find((entry) => entry.uid === combat.selected);
        if (instance) combat.playCard(instance, enemy.index);
      }
      return;
    }
    const card = (regions.cards || []).slice().reverse().find((entry) => inside(entry.rect, at.x, at.y));
    if (card) {
      const definition = cardOf(card.instance);
      if (combat.selected === card.instance.uid || definition.target !== 'enemy') combat.playCard(card.instance, combat.target);
      else combat.selected = card.instance.uid;
      return;
    }
    combat.selected = null;
  }
}

/** A key press. Returns true when the game consumed it. */
function press(session, rawKey) {
  const run = session.run;
  const view = session.view;
  const key = rawKey.length === 1 ? rawKey.toLowerCase() : rawKey;

  if (key === 'h' || key === '?') {
    view.overlay = view.overlay === 'help' ? null : 'help';
    return true;
  }
  if (view.overlay) {
    if (key === 'Escape' || key === 'd' || key === 'Enter' || key === ' ') view.overlay = null;
    return true;
  }
  if (key === 'd' && run.scene !== 'select' && run.scene !== 'title') {
    view.overlay = view.overlay === 'deck' ? null : 'deck';
    view.deckPage = 0;
    return true;
  }

  if (run.scene === 'title') {
    if (key === 'Enter' || key === ' ') session.startRun();
    return true;
  }
  if (run.scene === 'death' || run.scene === 'victory') {
    if (key === 'r' || key === 'Enter' || key === ' ') session.restart();
    return true;
  }
  if (run.scene === 'select') {
    if (key === 'Escape') run.cancelSelect();
    if (key === 'ArrowLeft') view.deckPage = Math.max(0, (view.deckPage || 0) - 1);
    if (key === 'ArrowRight') view.deckPage = (view.deckPage || 0) + 1;
    return true;
  }
  if (run.scene === 'map') {
    const open = run.map.open;
    if (key === 'ArrowLeft') view.mapIndex = Math.max(0, (view.mapIndex || 0) - 1);
    if (key === 'ArrowRight') view.mapIndex = Math.min(open.length - 1, (view.mapIndex || 0) + 1);
    if (key === 'Enter' || key === ' ') {
      const choice = open[Math.min(view.mapIndex || 0, open.length - 1)];
      if (choice) {
        view.mapIndex = 0;
        run.enterRoom(choice);
      }
    }
    return true;
  }
  if (run.scene === 'reward') {
    const number = Number(key);
    if (Number.isInteger(number) && number >= 1 && number <= run.reward.cards.length) {
      run.takeReward(number - 1);
      return true;
    }
    if (key === 'Enter' || key === ' ' || key === 'Escape') run.leaveReward();
    return true;
  }
  if (run.scene === 'shop') {
    const number = Number(key);
    if (Number.isInteger(number) && number >= 1 && number <= 5) run.buyCard(number - 1);
    else if (number === 6 || number === 7) run.buyRelic(number - 6);
    else if (key === 'x') run.buyRemoval();
    else if (key === 'Enter' || key === ' ' || key === 'Escape') run.leaveShop();
    return true;
  }
  if (run.scene === 'rest') {
    if (key === '1') run.restMend();
    if (key === '2') run.restForge();
    return true;
  }
  if (run.scene === 'event') {
    const number = Number(key);
    if (!run.event.result && Number.isInteger(number) && number >= 1 && number <= run.event.def.choices.length) run.chooseEvent(number - 1);
    else if (key === 'Enter' || key === ' ' || key === 'Escape') run.leaveEvent();
    return true;
  }
  if (run.scene === 'battle') return battleKey(run, key);
  return false;
}

/** The fight's own keys: numbers play, arrows aim, E ends the turn. */
function battleKey(run, key) {
  const combat = run.combat;
  if (!combat) return false;
  if (key === 'm') {
    return true;
  }
  if (combat.phase !== 'player') return true;
  const hand = combat.piles.hand;
  const number = Number(key);
  if (Number.isInteger(number) && number >= 1 && number <= hand.length) {
    const instance = hand[number - 1];
    const card = cardOf(instance);
    if (card.target === 'enemy' && combat.selected !== instance.uid) combat.selected = instance.uid;
    else combat.playCard(instance, combat.target);
    return true;
  }
  if (key === 'ArrowRight' || key === 'ArrowLeft') {
    const alive = combat.enemies.map((enemy, index) => ({ enemy, index })).filter((entry) => entry.enemy.hp > 0);
    if (alive.length > 0) {
      const at = alive.findIndex((entry) => entry.index === combat.target);
      const step = key === 'ArrowRight' ? 1 : -1;
      const next = alive[(Math.max(0, at) + step + alive.length) % alive.length];
      combat.target = next.index;
    }
    return true;
  }
  if (key === 'Enter' || key === ' ') {
    if (combat.selected) {
      const instance = hand.find((entry) => entry.uid === combat.selected);
      if (instance) combat.playCard(instance, combat.target);
    }
    return true;
  }
  if (key === 'e') {
    combat.endTurn();
    return true;
  }
  if (key === 'Escape') {
    combat.selected = null;
    return true;
  }
  return false;
}
