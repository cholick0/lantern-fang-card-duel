// main.js — boot: canvas sizing, the render loop, and wiring input actions
// to state.js transitions with sound. ?shot= scenes come from shots.js.

import { VIEW_H, VIEW_W } from './config.js';
import { chooseReward, endTurn, newRun, playCard, startRound } from './state.js';
import { render } from './render.js';
import { attachInput } from './input.js';
import { isMuted, setMuted, sfx } from './audio.js';
import { shotScene } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const status = document.getElementById('status');

function fitCanvas() {
  const scale = Math.min(window.innerWidth / VIEW_W, window.innerHeight / VIEW_H);
  canvas.width = VIEW_W;
  canvas.height = VIEW_H;
  canvas.style.width = `${Math.floor(VIEW_W * scale)}px`;
  canvas.style.height = `${Math.floor(VIEW_H * scale)}px`;
  canvas.style.left = `${Math.floor((window.innerWidth - VIEW_W * scale) / 2)}px`;
  canvas.style.top = `${Math.floor((window.innerHeight - VIEW_H * scale) / 2)}px`;
  canvas.style.position = 'fixed';
}
window.addEventListener('resize', fitCanvas);
fitCanvas();

const params = new URLSearchParams(location.search);
const shot = params.get('shot');
let state = shot ? shotScene(shot) : newRun(Number(params.get('seed')) || undefined);

function announce() {
  if (state.screen === 'battle' && state.foe) {
    status.textContent = `Round ${state.round}. Your HP ${state.player.hp}, foe HP ${state.foe.hp}, energy ${state.player.energy}.`;
  } else {
    status.textContent = state.screen;
  }
}

const actions = {
  start() {
    if (state.screen !== 'title') return;
    startRound(state);
    sfx.turn();
    announce();
  },
  restart() {
    const muted = isMuted();
    state = newRun();
    setMuted(muted);
    startRound(state);
    sfx.turn();
    announce();
  },
  play(index) {
    const before = state.screen;
    if (playCard(state, index)) {
      sfx.play();
      setTimeout(() => sfx.hit(), 90);
      if (state.screen === 'win') sfx.win();
      if (state.screen === 'reward') sfx.heal();
      announce();
    }
    return before !== state.screen;
  },
  endTurn() {
    if (endTurn(state)) {
      sfx.turn();
      setTimeout(() => { if (state.screen === 'loss') sfx.loss(); announce(); }, 1600);
    }
  },
  reward(index) {
    if (chooseReward(state, index)) {
      sfx.heal();
      announce();
    }
  },
  mute() {
    setMuted(!isMuted());
    state.muted = isMuted();
  },
};

attachInput(canvas, () => state, actions);

window.__lanternFang = { get state() { return state; }, actions };

function frame(now) {
  render(ctx, state, now);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
announce();
