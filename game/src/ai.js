// ai.js — the three lantern-keepers you duel, and how each one plans its hand.
// The foe's hand is dealt face-up: its next move is always readable, so the
// player's job is to counter it (block the big fang, race the heal, ...).

import { pick, randInt } from './random.js';

export const BOSSES = [
  {
    name: 'Wisp Warden', title: 'Keeper of the First Flame', maxHp: 40,
    body: '#3b2d5e', glow: '#ffb84d', eye: '#ffe9a8', horns: 1,
    moves: [
      { name: 'Wick Swipe', kind: 'attack', dmg: 7 },
      { name: 'Wick Swipe', kind: 'attack', dmg: 8 },
      { name: 'Ember Spit', kind: 'attack', dmg: 6, burnPlayer: 2 },
      { name: 'Glass Shield', kind: 'block', block: 8 },
      { name: 'Flare Up', kind: 'buff', buff: 2 },
    ],
  },
  {
    name: 'Gloam Matron', title: 'She Who Dims the Road', maxHp: 56,
    body: '#173a4d', glow: '#3cb6ff', eye: '#bfe9ff', horns: 2,
    moves: [
      { name: 'Fang Swipe', kind: 'attack', dmg: 9 },
      { name: 'Fang Swipe', kind: 'attack', dmg: 10 },
      { name: 'Dusk Drain', kind: 'drain', dmg: 7, heal: 5 },
      { name: 'Dim the Wick', kind: 'dim', dim: 1 },
      { name: 'Mist Shroud', kind: 'block', block: 11 },
      { name: 'Twin Fangs', kind: 'attack', dmg: 6, hits: 2 },
    ],
  },
  {
    name: 'The Hollow Lantern', title: 'Last Light of the Hollow', maxHp: 74,
    body: '#4d1730', glow: '#ff5252', eye: '#ffd1d1', horns: 3,
    moves: [
      { name: 'Hollow Fang', kind: 'attack', dmg: 11 },
      { name: 'Hollow Fang', kind: 'attack', dmg: 12 },
      { name: 'Soul Snuff', kind: 'charge', dmg: 18 },
      { name: 'Grave Chill', kind: 'attack', dmg: 8, dim: 1 },
      { name: 'Iron Cage', kind: 'block', block: 14 },
      { name: 'Devour Light', kind: 'drain', dmg: 9, heal: 7 },
    ],
  },
];

export function bossForRound(round) {
  return BOSSES[Math.min(round - 1, BOSSES.length - 1)];
}

// Deal the foe a fresh face-up hand of 3 planned moves. A charge move is
// always telegraphed a full turn ahead: it can only sit in slot 2 or 3,
// never as the immediate next move, so the player always gets to answer it.
export function planFoeHand(rng, boss, foeHpRatio) {
  const hand = [];
  for (let i = 0; i < 3; i++) {
    let move = pick(rng, boss.moves);
    if (i === 0 && move.kind === 'charge') move = boss.moves[0];
    if (move.kind === 'drain' && foeHpRatio > 0.92) move = boss.moves[0];
    hand.push({ ...move });
  }
  return hand;
}

// Short readable intent line for a foe move, shown on its card and banner.
export function moveIntentText(move, strength) {
  const bonus = strength || 0;
  switch (move.kind) {
    case 'attack': return move.hits ? `${move.dmg + bonus}×${move.hits} DMG` : `${move.dmg + bonus} DMG`;
    case 'charge': return `${move.dmg + bonus} DMG!`;
    case 'drain': return `${move.dmg + bonus} DMG +heal`;
    case 'block': return `+${move.block} BLOCK`;
    case 'buff': return `+${move.buff} STR`;
    case 'dim': return '-1 ENERGY';
    default: return move.name.toUpperCase();
  }
}

export function jitterDamage(rng, base) {
  return Math.max(1, base + randInt(rng, -1, 1));
}
