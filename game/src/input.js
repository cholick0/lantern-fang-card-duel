// input.js — mouse + keyboard: click cards/buttons, keys 1-7 play a card,
// arrows move the selection, Space/Enter ends the turn, M mutes, R restarts.

import { VIEW_H, VIEW_W } from './config.js';
import { LAYOUT, handRects, rewardRects } from './render.js';

function inside(x, y, r) {
  return x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h;
}

export function attachInput(canvas, getState, actions) {
  function toGame(ev) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((ev.clientX - rect.left) / rect.width) * VIEW_W,
      y: ((ev.clientY - rect.top) / rect.height) * VIEW_H,
    };
  }

  canvas.addEventListener('pointermove', (ev) => {
    const s = getState();
    const { x, y } = toGame(ev);
    s.hover = -1;
    if (s.screen === 'battle') {
      handRects(s).forEach((r, i) => { if (inside(x, y, r)) s.hover = i; });
    } else if (s.screen === 'reward') {
      rewardRects().forEach((r, i) => { if (inside(x, y, r)) s.hover = i; });
    }
  });

  canvas.addEventListener('pointerdown', (ev) => {
    const s = getState();
    const { x, y } = toGame(ev);
    if (s.screen === 'title') {
      if (inside(x, y, LAYOUT.startBtn)) actions.start();
      return;
    }
    if (s.screen === 'win' || s.screen === 'loss') {
      if (inside(x, y, LAYOUT.againBtn)) actions.restart();
      return;
    }
    if (s.screen === 'reward') {
      rewardRects().forEach((r, i) => { if (inside(x, y, r)) actions.reward(i); });
      return;
    }
    if (s.screen === 'battle') {
      if (inside(x, y, LAYOUT.endTurn)) { actions.endTurn(); return; }
      handRects(s).forEach((r, i) => { if (inside(x, y, r)) actions.play(i); });
    }
  });

  window.addEventListener('keydown', (ev) => {
    const s = getState();
    const key = ev.key.toLowerCase();
    if (key === 'm') { actions.mute(); return; }
    if (s.screen === 'title') {
      if (key === 'enter' || key === ' ') actions.start();
      return;
    }
    if (s.screen === 'win' || s.screen === 'loss') {
      if (key === 'enter' || key === ' ' || key === 'r') actions.restart();
      return;
    }
    if (s.screen === 'reward') {
      const n = parseInt(key, 10);
      if (n >= 1 && n <= 3) actions.reward(n - 1);
      return;
    }
    if (s.screen === 'battle') {
      const n = parseInt(key, 10);
      if (n >= 1 && n <= 7) { actions.play(n - 1); return; }
      if (key === 'arrowleft') s.selected = Math.max(0, s.selected - 1);
      if (key === 'arrowright') s.selected = Math.min(s.hand.length - 1, s.selected + 1);
      if (key === 'enter') { actions.play(s.selected); return; }
      if (key === ' ') { ev.preventDefault(); actions.endTurn(); }
      if (key === 'e') actions.endTurn();
      if (key === 'r') actions.restart();
    }
  });
}
