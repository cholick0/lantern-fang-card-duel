// state.js — the duel itself: turns, energy, block, statuses, Resonance chains,
// rewards between rounds, and the win / loss ends of a run.
// Pure logic: it records visual effects in state.fx for render.js to play.

import { ENERGY_PER_TURN, HAND_MAX, HAND_SIZE, PLAYER_MAX_HP, RESONANCE_BONUS, ROUNDS_TO_WIN } from './config.js';
import { REWARD_POOL, cardDef, starterDeckIds } from './cards.js';
import { bossForRound, planFoeHand } from './ai.js';
import { makeRng, shuffle } from './random.js';

let uid = 1;
function inst(id) { return { uid: uid++, id }; }

export function newRun(seed) {
  const rng = makeRng(seed || 20261218);
  const s = {
    rng, screen: 'title', // title | battle | reward | win | loss
    round: 1, turn: 1, score: 0, cardsPlayed: 0, totalTurns: 0,
    player: { hp: PLAYER_MAX_HP, maxHp: PLAYER_MAX_HP, block: 0, energy: ENERGY_PER_TURN, dim: 0, burn: 0 },
    foe: null, deck: [], hand: [], discard: [], foeHand: [],
    lastSuit: null, chain: 0, log: [], fx: [], busyUntil: 0,
    rewardChoices: [], hover: -1, selected: 0, muted: false,
    banner: '', bannerUntil: 0,
  };
  s.deck = shuffle(rng, starterDeckIds().map(inst));
  return s;
}

export function log(s, text) {
  s.log.push(text);
  if (s.log.length > 6) s.log.shift();
}

export function startRound(s) {
  const boss = bossForRound(s.round);
  s.foe = { ...boss, hp: boss.maxHp, block: 0, strength: 0, burn: 0, weak: 0, flash: 0 };
  s.foeHand = planFoeHand(s.rng, boss, 1);
  s.player.block = 0; s.player.dim = 0; s.player.burn = 0;
  s.discard.push(...s.hand); s.hand = [];
  s.turn = 1; s.lastSuit = null; s.chain = 0;
  s.screen = 'battle';
  beginPlayerTurn(s, true);
  log(s, `Round ${s.round}: ${boss.name} — ${boss.title}.`);
  banner(s, `ROUND ${s.round} — ${boss.name.toUpperCase()}`);
}

export function banner(s, text) {
  s.banner = text;
  s.bannerUntil = performance.now() + 1600;
}

function drawCards(s, n) {
  for (let i = 0; i < n; i++) {
    if (s.hand.length >= HAND_MAX) return;
    if (s.deck.length === 0) {
      if (s.discard.length === 0) return;
      s.deck = shuffle(s.rng, s.discard);
      s.discard = [];
      log(s, 'Discard shuffled back into the deck.');
    }
    s.hand.push(s.deck.pop());
  }
}

export function beginPlayerTurn(s, first) {
  const p = s.player;
  p.block = 0;
  p.energy = Math.max(1, ENERGY_PER_TURN - p.dim);
  if (p.dim) log(s, 'Your lantern is dimmed: -1 Energy.');
  p.dim = 0;
  if (p.burn > 0) {
    p.hp -= p.burn;
    fx(s, 'floatPlayer', `-${p.burn} BURN`, '#ff7a3c');
    log(s, `Burn singes you for ${p.burn}.`);
    p.burn = Math.max(0, p.burn - 1);
    if (p.hp <= 0) return lose(s);
  }
  s.lastSuit = null; s.chain = 0;
  drawCards(s, first ? HAND_SIZE : HAND_SIZE - Math.min(s.hand.length, 2));
  s.selected = 0;
}

function fx(s, kind, text, color, extra) {
  s.fx.push({ kind, text, color, t0: performance.now(), ...(extra || {}) });
}

export function canPlay(s, index) {
  if (s.screen !== 'battle' || performance.now() < s.busyUntil) return false;
  const c = s.hand[index];
  return !!c && cardDef(c.id).cost <= s.player.energy;
}

// Play hand[index]. Returns true when the card was played.
export function playCard(s, index) {
  if (!canPlay(s, index)) return false;
  const [card] = s.hand.splice(index, 1);
  const def = cardDef(card.id);
  const p = s.player, f = s.foe;
  p.energy -= def.cost;
  s.cardsPlayed++;

  // Resonance: chaining the same suit as the previous card this turn
  // strengthens the card — the core decision of every hand.
  const resonant = s.lastSuit === def.suit;
  s.chain = resonant ? s.chain + 1 : 1;
  s.lastSuit = def.suit;
  const bonus = resonant ? RESONANCE_BONUS : 0;
  if (resonant) fx(s, 'resonance', `RESONANCE +${bonus}`, '#ffd94d');

  fx(s, 'playCard', def.name, '#f6ecd7', { suit: def.suit, cost: def.cost });
  if (def.dmg) {
    const dealt = damageFoe(s, def.dmg + bonus);
    s.score += dealt * 10 + (resonant ? 25 : 0);
    log(s, `${def.name} hits for ${dealt}${resonant ? ' (Resonance!)' : ''}.`);
  }
  if (def.block) {
    p.block += def.block + bonus;
    fx(s, 'floatPlayer', `+${def.block + bonus} BLOCK`, '#7dd3fc');
    log(s, `${def.name}: +${def.block + bonus} Block.`);
  }
  if (def.heal) {
    const healed = Math.min(p.maxHp - p.hp, def.heal + (resonant ? 2 : 0));
    p.hp += healed;
    fx(s, 'floatPlayer', `+${healed} HP`, '#57d977');
    log(s, `${def.name} heals ${healed}.`);
  }
  if (def.burn) { f.burn += def.burn; log(s, `${f.name} catches Burn ${f.burn}.`); }
  if (def.weak) { f.weak += def.weak; log(s, `${f.name} is Weakened (${f.weak}).`); }
  if (def.energy) { p.energy += def.energy; fx(s, 'floatPlayer', `+${def.energy} ENERGY`, '#ffd94d'); }
  if (def.draw) drawCards(s, def.draw);
  s.discard.push(card);
  s.selected = Math.max(0, Math.min(s.selected, s.hand.length - 1));

  if (f.hp <= 0) roundWon(s);
  return true;
}

function damageFoe(s, amount) {
  const f = s.foe;
  const blocked = Math.min(f.block, amount);
  f.block -= blocked;
  const dealt = amount - blocked;
  f.hp -= dealt;
  f.flash = performance.now();
  fx(s, 'floatFoe', blocked ? `-${dealt} (${blocked} blocked)` : `-${dealt}`, '#ff8a5c');
  fx(s, 'burstFoe', '', '#ff7a3c');
  return dealt;
}

function damagePlayer(s, amount, label) {
  const p = s.player;
  const blocked = Math.min(p.block, amount);
  p.block -= blocked;
  const dealt = amount - blocked;
  p.hp -= dealt;
  fx(s, 'floatPlayer', blocked ? `-${dealt} (${blocked} blocked)` : `-${dealt}`, '#ff5252');
  fx(s, 'shake', '', '#ff5252');
  log(s, `${label} hits you for ${dealt}${blocked ? ` (${blocked} blocked)` : ''}.`);
  if (p.hp <= 0) lose(s);
  return dealt;
}

// End turn: discard down, foe burns, then the foe plays its face-up hand
// one card at a time (staggered so each move can be read), then re-plans.
export function endTurn(s) {
  if (s.screen !== 'battle' || performance.now() < s.busyUntil) return false;
  s.totalTurns++;
  while (s.hand.length > 2) s.discard.push(s.hand.pop());
  const f = s.foe;
  if (f.burn > 0) {
    f.hp -= f.burn;
    fx(s, 'floatFoe', `-${f.burn} BURN`, '#ff7a3c');
    log(s, `Burn sears ${f.name} for ${f.burn}.`);
    f.burn = Math.max(0, f.burn - 1);
    if (f.hp <= 0) { roundWon(s); return true; }
  }
  f.block = 0;
  const moves = s.foeHand.slice(0, s.round === 3 && s.turn % 2 === 0 ? 2 : 1);
  s.foeHand = s.foeHand.slice(moves.length);
  const now = performance.now();
  moves.forEach((move, i) => {
    setTimeout(() => { if (s.screen === 'battle') foeMove(s, move); }, 450 + i * 750);
  });
  s.busyUntil = now + 450 + moves.length * 750;
  setTimeout(() => {
    if (s.screen !== 'battle') return;
    while (s.foeHand.length < 3) {
      s.foeHand.push(...planFoeHand(s.rng, bossForRound(s.round), f.hp / f.maxHp).slice(0, 3 - s.foeHand.length));
    }
    if (f.weak > 0) f.weak--;
    s.turn++;
    beginPlayerTurn(s, false);
  }, 500 + moves.length * 750);
  return true;
}

function foeMove(s, move) {
  const f = s.foe, p = s.player;
  fx(s, 'foeCard', move.name, '#c084fc');
  const weakCut = f.weak > 0 ? 0.7 : 1;
  const hit = (base) => Math.max(1, Math.round((base + f.strength) * weakCut));
  switch (move.kind) {
    case 'attack':
    case 'charge': {
      const hits = move.hits || 1;
      for (let i = 0; i < hits && s.screen === 'battle'; i++) damagePlayer(s, hit(move.dmg), move.name);
      if (move.burnPlayer) { p.burn += move.burnPlayer; log(s, `You catch Burn ${p.burn}.`); }
      if (move.dim) { p.dim += move.dim; log(s, 'Your lantern dims.'); }
      break;
    }
    case 'drain': {
      damagePlayer(s, hit(move.dmg), move.name);
      const healed = Math.min(f.maxHp - f.hp, move.heal);
      f.hp += healed;
      fx(s, 'floatFoe', `+${healed} HP`, '#57d977');
      log(s, `${f.name} drains ${healed} HP back.`);
      break;
    }
    case 'block':
      f.block += move.block;
      fx(s, 'floatFoe', `+${move.block} BLOCK`, '#7dd3fc');
      log(s, `${f.name} raises ${move.block} Block.`);
      break;
    case 'buff':
      f.strength += move.buff;
      fx(s, 'floatFoe', `+${move.buff} STR`, '#c084fc');
      log(s, `${f.name} flares up: +${move.buff} Strength.`);
      break;
    case 'dim':
      p.dim += move.dim;
      fx(s, 'floatPlayer', 'DIMMED -1', '#c084fc');
      log(s, `${f.name} dims your lantern.`);
      break;
  }
}

function roundWon(s) {
  s.score += 500 * s.round + Math.max(0, s.player.hp) * 5;
  fx(s, 'burstFoe', '', '#ffd94d');
  if (s.round >= ROUNDS_TO_WIN) {
    s.screen = 'win';
    log(s, 'The Hollow Lantern goes dark. You win!');
    return;
  }
  const pool = shuffle(s.rng, REWARD_POOL.slice());
  s.rewardChoices = pool.slice(0, 3);
  s.screen = 'reward';
  log(s, `${s.foe.name} is extinguished! Choose a reward.`);
}

export function chooseReward(s, index) {
  if (s.screen !== 'reward') return false;
  const id = s.rewardChoices[index];
  if (!id) return false;
  s.discard.push(inst(id));
  const healed = Math.min(s.player.maxHp - s.player.hp, 14);
  s.player.hp += healed;
  log(s, `Reward: ${cardDef(id).name} added, +${healed} HP.`);
  s.round++;
  startRound(s);
  return true;
}

function lose(s) {
  s.player.hp = Math.max(0, s.player.hp);
  s.screen = 'loss';
  log(s, 'Your lantern goes out...');
}
