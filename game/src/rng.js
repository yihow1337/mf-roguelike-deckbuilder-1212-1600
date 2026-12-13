// Seeded pseudo-random numbers. Every random choice in a run (map shape, enemy rolls, card
// rewards, shop stock) comes from one of these, so a seed replays the same run and the
// screenshot modes in shots.js render byte-stable frames.

/** A small, fast 32-bit generator: same seed, same stream, in every browser. */
export function makeRng(seed) {
  let state = (seed >>> 0) || 0x9e3779b9;
  const next = () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  return {
    /** Float in [0, 1). */
    float: next,
    /** Integer in [min, max], inclusive. */
    int(min, max) {
      return min + Math.floor(next() * (max - min + 1));
    },
    /** One member of a non-empty array. */
    pick(list) {
      return list[Math.floor(next() * list.length)];
    },
    /** True with probability p. */
    chance(p) {
      return next() < p;
    },
    /** A shuffled copy (Fisher-Yates, drawing from this stream). */
    shuffled(list) {
      const out = list.slice();
      for (let i = out.length - 1; i > 0; i--) {
        const j = Math.floor(next() * (i + 1));
        const swap = out[i];
        out[i] = out[j];
        out[j] = swap;
      }
      return out;
    },
    /** `count` distinct members of a list, in a shuffled order. */
    sample(list, count) {
      return this.shuffled(list).slice(0, count);
    },
  };
}

/** Reads ?seed=… from the page URL, falling back to a seed drawn from the clock. */
export function seedFromUrl(search) {
  const asked = new URLSearchParams(search).get('seed');
  if (asked !== null && asked.trim() !== '' && Number.isFinite(Number(asked))) return Number(asked) >>> 0;
  return (Date.now() ^ Math.floor(Math.random() * 0xffffff)) >>> 0;
}
