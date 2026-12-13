// One palette and one type scale for the whole game, so a card, an intent and a map node can
// never disagree about what "ember" or "bloom" looks like.

export const COLORS = {
  ink: '#05070c',
  deep: '#0a1019',
  panel: 'rgba(16,24,38,0.94)',
  panelSoft: 'rgba(22,33,51,0.88)',
  edge: '#2f4765',
  edgeBright: '#4e7399',
  text: '#eaf4ff',
  dim: '#9db3cd',
  faint: '#6b819b',
  cyan: '#6ee7ff',
  bloom: '#9bff8a',
  ember: '#ff8d5c',
  gold: '#ffc14d',
  danger: '#ff5c7a',
  violet: '#b58cff',
  mint: '#6ff0c0',
  blood: '#c6354f',
  shield: '#7fd8ff',
};

export const CARD_COLORS = {
  attack: { band: '#ff7a52', glow: 'rgba(255,122,82,0.45)', wash: '#2a1620' },
  skill: { band: '#4fd4ff', glow: 'rgba(79,212,255,0.4)', wash: '#102433' },
  power: { band: '#b58cff', glow: 'rgba(181,140,255,0.42)', wash: '#1d1733' },
};

export const RARITY_COLORS = {
  starter: '#8fa6c0',
  common: '#cfe0f2',
  uncommon: '#6ff0c0',
  rare: '#ffc14d',
  boss: '#ff5c7a',
};

export const FONT = '"Barlow", "Trebuchet MS", "Noto Sans", sans-serif';
export const FONT_TITLE = '"Barlow Semi Condensed", "Barlow", "Trebuchet MS", sans-serif';

/** A canvas font string: `font(800, 28)` → bold 28px of the UI face. */
export function font(weight, size, title) {
  return `${weight} ${size}px ${title ? FONT_TITLE : FONT}`;
}
