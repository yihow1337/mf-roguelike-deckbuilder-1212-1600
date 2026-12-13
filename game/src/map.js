// The road down: each depth is a graph of rooms drawn from the run's seed. Rows run from the
// mouth of the spire at the bottom to the depth boss at the top of the screen, and every node
// links forward to one or two rooms, so a run is a choice of path and then a fight.

export const ROOM_TYPES = {
  combat: { name: 'Hollow', glyph: 'blade', color: '#ff8d6b', hint: 'A fight with the spire’s ordinary horrors.' },
  elite: { name: 'Warden', glyph: 'skull', color: '#ff5c8a', hint: 'An elite: harder, and it drops a relic.' },
  rest: { name: 'Emberbed', glyph: 'flame', color: '#ffc14d', hint: 'Rest: mend 35% HP, or forge a card into its + form.' },
  shop: { name: 'Glimmarket', glyph: 'coin', color: '#6ff0c0', hint: 'Spend glims on cards, relics and a cut of the deck.' },
  event: { name: 'Whisper', glyph: 'spiral', color: '#b58cff', hint: 'A choice with a price.' },
  boss: { name: 'Depth Boss', glyph: 'crown', color: '#ff4d6d', hint: 'The depth boss. Beat it to descend.' },
};

export const DEPTH_NAMES = ['The Sporeway', 'The Rotgallery', 'The Hollow Bloom'];

// Seven rooms to a depth, twenty-one to a run: long enough to build a deck, short enough that the
// attrition of three depths is survivable by someone who plans their route.
const ROWS = 7;
const LANES = 5;

/**
 * A branching map of rooms for one depth, ending in its boss. Six routes are walked upward from
 * the mouth of the spire, each stepping at most one lane at a time and merging where they meet,
 * so every room has a short, readable way on and the whole depth funnels into the boss.
 */
export function makeMap(rng, depth) {
  const PATHS = 6;
  const lanesPerRow = Array.from({ length: ROWS }, () => new Set());
  const edges = [];
  const starts = rng.shuffled([0, 1, 2, 3, 4]);
  for (let path = 0; path < PATHS; path++) {
    let lane = path < starts.length ? starts[path] : rng.int(0, LANES - 1);
    lanesPerRow[0].add(lane);
    for (let r = 0; r < ROWS - 1; r++) {
      let next;
      if (r === ROWS - 2) {
        next = 2;
      } else {
        next = Math.max(0, Math.min(LANES - 1, lane + rng.pick([-1, 0, 1])));
        // the last rows funnel inward, so the road visibly narrows toward the boss
        if (r >= ROWS - 4 && Math.abs(next - 2) > 1) next += next > 2 ? -1 : 1;
      }
      lanesPerRow[r + 1].add(next);
      edges.push({ row: r, from: lane, to: next });
      lane = next;
    }
  }
  const rows = lanesPerRow.map((set, r) => [...set].sort((a, b) => a - b).map((lane, index) => ({
    lane,
    row: r,
    index,
    type: r === ROWS - 1 ? 'boss' : roomType(rng, r, depth),
    links: [],
  })));
  for (const edge of edges) {
    const from = rows[edge.row].find((node) => node.lane === edge.from);
    const to = rows[edge.row + 1].findIndex((node) => node.lane === edge.to);
    if (from && to >= 0 && !from.links.includes(to)) from.links.push(to);
  }
  for (const row of rows) {
    for (const node of row) node.links.sort((a, b) => a - b);
  }
  return {
    depth,
    name: DEPTH_NAMES[Math.min(depth, 3) - 1],
    rows,
    current: null,
    cleared: 0,
    open: rows[0].map((_, index) => ({ row: 0, index })),
  };
}

/** What a room at this row of this depth turns out to be. */
function roomType(rng, row, depth) {
  if (row === 0) return 'combat';
  if (row === ROWS - 2) return rng.chance(0.65) ? 'rest' : 'shop';
  const roll = rng.float();
  // a short depth has few rows to spare, so wardens start earlier and are likelier deeper down:
  // they are where relics come from, and a run that never meets one never grows teeth
  if (row >= 2 && roll < 0.12 + depth * 0.03) return 'elite';
  // the spire is a war of attrition, so a depth has to offer real chances to mend along the way
  if (roll < 0.22) return 'event';
  if (roll < 0.30) return 'shop';
  if (roll < 0.46) return 'rest';
  return 'combat';
}

/** The node at a {row, index} handle. */
export function nodeAt(map, handle) {
  if (!handle) return null;
  const row = map.rows[handle.row];
  return row ? row[handle.index] || null : null;
}

/** Whether a room can be entered from where the party stands. */
export function isOpen(map, handle) {
  return map.open.some((o) => o.row === handle.row && o.index === handle.index);
}

/** Steps into a room: it becomes current, and the rooms it links to become the open ones. */
export function enterRoom(map, handle) {
  const node = nodeAt(map, handle);
  if (!node) return null;
  node.visited = true;
  map.current = handle;
  map.cleared = handle.row + 1;
  map.open = node.links.map((index) => ({ row: handle.row + 1, index }));
  return node;
}

/** True once the boss of this depth has been walked into and beaten. */
export function isDepthDone(map) {
  const node = nodeAt(map, map.current);
  return !!node && node.type === 'boss';
}

/** The rooms of the next row, for the keyboard's left/right choice. */
export function openRooms(map) {
  return map.open.slice();
}
