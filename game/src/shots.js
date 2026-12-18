// shots.js — deterministic screenshot scenes via ?shot=cover|title|win|loss.
// Each scene builds a real game state through the same state.js logic the
// player uses, then freezes a representative moment for the camera.

import { newRun, startRound, log } from './state.js';

function inst(id, uid) { return { uid, id }; }

export function shotScene(name) {
  const s = newRun(20261218);
  if (name === 'title') return s;

  startRound(s);
  if (name === 'cover') {
    // Mid-duel against the Gloam Matron: resonance chain live, a big fang
    // telegraphed in the foe hand, damage numbers in the air.
    s.round = 2;
    startRound(s);
    s.turn = 4;
    s.score = 1240;
    s.cardsPlayed = 11;
    s.totalTurns = 7;
    s.foe.hp = 31;
    s.foe.burn = 3;
    s.foe.weak = 1;
    s.player.hp = 51;
    s.player.block = 8;
    s.player.energy = 2;
    s.hand = ['cinderArc', 'tideGuard', 'fangBite', 'starMend', 'sparkKindle']
      .map((id, i) => inst(id, 900 + i));
    s.foeHand = [
      { name: 'Fang Swipe', kind: 'attack', dmg: 11 },
      { name: 'Twin Fangs', kind: 'attack', dmg: 6, hits: 2 },
      { name: 'Mist Shroud', kind: 'block', block: 11 },
    ];
    s.lastSuit = 'ember';
    s.chain = 2;
    s.selected = 0;
    s.hover = 0;
    s.log = [];
    log(s, 'Ember Jab hits for 6.');
    log(s, 'Spark Kindle: Burn 2, draw 1.');
    log(s, 'RESONANCE! Cinder Arc ready at +3.');
    log(s, 'Fang Swipe 11 incoming — block it!');
    const now = performance.now();
    s.fx = [
      { kind: 'floatFoe', text: '-14', color: '#ff8a5c', t0: now - 60 },
      { kind: 'burstFoe', text: '', color: '#ff7a3c', t0: now - 60 },
      { kind: 'resonance', text: 'RESONANCE +3', color: '#ffd94d', t0: now - 40 },
      { kind: 'floatPlayer', text: '+8 BLOCK', color: '#7dd3fc', t0: now - 120 },
    ];
    s.banner = '';
    s.bannerUntil = 0;
    return s;
  }
  if (name === 'win') {
    s.round = 3;
    startRound(s);
    s.screen = 'win';
    s.foe.hp = 0;
    s.player.hp = 33;
    s.score = 4860;
    s.cardsPlayed = 34;
    s.totalTurns = 19;
    s.hand = ['emberJab', 'tideGuard', 'starMend'].map((id, i) => inst(id, 950 + i));
    return s;
  }
  if (name === 'loss') {
    s.round = 2;
    startRound(s);
    s.screen = 'loss';
    s.foe.hp = 18;
    s.player.hp = 0;
    s.score = 1730;
    s.cardsPlayed = 21;
    s.totalTurns = 12;
    s.hand = ['cinderArc', 'mistVeil'].map((id, i) => inst(id, 970 + i));
    return s;
  }
  return s;
}
