// config.js — board geometry, palette and the four suits of Lantern & Fang.
// Every suit is told apart by colour AND shape, never by text alone.

export const VIEW_W = 1280;
export const VIEW_H = 720;

export const SUITS = {
  ember: { id: 'ember', name: 'EMBER', color: '#ff7a3c', deep: '#8a2f10', glyph: 'flame' },
  tide:  { id: 'tide',  name: 'TIDE',  color: '#3cb6ff', deep: '#0f4a75', glyph: 'wave' },
  thorn: { id: 'thorn', name: 'THORN', color: '#57d977', deep: '#14532a', glyph: 'leaf' },
  star:  { id: 'star',  name: 'STAR',  color: '#ffd94d', deep: '#7a5a08', glyph: 'star' },
  foe:   { id: 'foe',   name: 'FOE',   color: '#c084fc', deep: '#4c1d95', glyph: 'fang' },
};

export const PALETTE = {
  night: '#0b0e1a',
  felt: '#173b33',
  feltEdge: '#0d2620',
  brass: '#d9a441',
  parchment: '#f6ecd7',
  ink: '#241a10',
  hpGood: '#57d977',
  hpBad: '#ff5252',
  blockBlue: '#7dd3fc',
  energy: '#ffd94d',
};

export const PLAYER_MAX_HP = 68;
export const ENERGY_PER_TURN = 3;
export const HAND_SIZE = 5;
export const HAND_MAX = 7;
export const ROUNDS_TO_WIN = 3;
export const RESONANCE_BONUS = 3; // extra damage/block when chaining one suit
