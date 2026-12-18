// cards.js — the card catalogue: every player card, its suit, cost and effect,
// plus the starter deck and the between-round reward pool.
// Effect fields: dmg, block, heal, draw, energy, burn (damage over time on foe),
// weak (foe hits softer), lifesteal is heal tied to a hit.

export const CARDS = {
  emberJab:   { id: 'emberJab',   name: 'Ember Jab',    suit: 'ember', cost: 1, kind: 'Attack', dmg: 6,  text: 'Deal 6 damage.' },
  cinderArc:  { id: 'cinderArc',  name: 'Cinder Arc',   suit: 'ember', cost: 2, kind: 'Attack', dmg: 11, text: 'Deal 11 damage.' },
  pyreLance:  { id: 'pyreLance',  name: 'Pyre Lance',   suit: 'ember', cost: 3, kind: 'Attack', dmg: 14, burn: 3, text: 'Deal 14. Apply 3 Burn.' },
  sparkKindle:{ id: 'sparkKindle',name: 'Spark Kindle', suit: 'ember', cost: 0, kind: 'Skill',  burn: 2, draw: 1, text: 'Apply 2 Burn. Draw 1.' },
  tideGuard:  { id: 'tideGuard',  name: 'Tide Guard',   suit: 'tide',  cost: 1, kind: 'Skill',  block: 8,  text: 'Gain 8 Block.' },
  mistVeil:   { id: 'mistVeil',   name: 'Mist Veil',    suit: 'tide',  cost: 1, kind: 'Skill',  block: 5, draw: 1, text: 'Gain 5 Block. Draw 1.' },
  riptide:    { id: 'riptide',    name: 'Riptide',      suit: 'tide',  cost: 2, kind: 'Attack', dmg: 8, draw: 1, text: 'Deal 8 damage. Draw 1.' },
  undertow:   { id: 'undertow',   name: 'Undertow',     suit: 'tide',  cost: 2, kind: 'Skill',  block: 7, weak: 2, text: 'Gain 7 Block. 2 Weak.' },
  thornSnare: { id: 'thornSnare', name: 'Thorn Snare',  suit: 'thorn', cost: 1, kind: 'Attack', dmg: 4, weak: 2, text: 'Deal 4. Apply 2 Weak.' },
  briarWall:  { id: 'briarWall',  name: 'Briar Wall',   suit: 'thorn', cost: 2, kind: 'Skill',  block: 13, text: 'Gain 13 Block.' },
  fangBite:   { id: 'fangBite',   name: 'Fang Bite',    suit: 'thorn', cost: 2, kind: 'Attack', dmg: 9, heal: 3, text: 'Deal 9. Heal 3.' },
  rootbind:   { id: 'rootbind',   name: 'Rootbind',     suit: 'thorn', cost: 1, kind: 'Skill',  weak: 3, draw: 1, text: 'Apply 3 Weak. Draw 1.' },
  starMend:   { id: 'starMend',   name: 'Star Mend',    suit: 'star',  cost: 2, kind: 'Skill',  heal: 8, text: 'Heal 8 HP.' },
  starfall:   { id: 'starfall',   name: 'Starfall',     suit: 'star',  cost: 3, kind: 'Attack', dmg: 13, draw: 2, text: 'Deal 13. Draw 2.' },
  lanternGlow:{ id: 'lanternGlow',name: 'Lantern Glow', suit: 'star',  cost: 0, kind: 'Skill',  energy: 1, text: 'Gain 1 Energy.' },
  dawnWard:   { id: 'dawnWard',   name: 'Dawn Ward',    suit: 'star',  cost: 1, kind: 'Skill',  block: 6, heal: 2, text: 'Gain 6 Block. Heal 2.' },
};

export function cardDef(id) {
  return CARDS[id];
}

// The 14-card deck every run starts with: two suits to attack, two to survive,
// so same-suit Resonance chains are a real decision from the first hand.
export function starterDeckIds() {
  return [
    'emberJab', 'emberJab', 'cinderArc', 'sparkKindle',
    'tideGuard', 'tideGuard', 'mistVeil', 'riptide',
    'thornSnare', 'briarWall', 'fangBite',
    'starMend', 'lanternGlow', 'dawnWard',
  ];
}

// Cards offered as a 1-of-3 reward after each won round.
export const REWARD_POOL = [
  'pyreLance', 'starfall', 'undertow', 'rootbind',
  'cinderArc', 'briarWall', 'fangBite', 'riptide', 'starMend',
];

// The big number printed on a card face: damage first, then block, then heal.
export function cardHeadline(def) {
  if (def.dmg) return { value: def.dmg, label: 'DMG' };
  if (def.block) return { value: def.block, label: 'BLOCK' };
  if (def.heal) return { value: def.heal, label: 'HEAL' };
  if (def.burn) return { value: def.burn, label: 'BURN' };
  if (def.weak) return { value: def.weak, label: 'WEAK' };
  return { value: def.energy || 0, label: 'ENERGY' };
}
