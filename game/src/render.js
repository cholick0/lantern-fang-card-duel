// render.js — all drawing: the night table, lantern-keeper portraits, cards
// with big readable costs/values/suit glyphs, HUD, battle log, title, reward,
// victory and defeat screens, plus floating numbers and particle bursts.

import { PALETTE, SUITS, VIEW_H, VIEW_W } from './config.js';
import { cardDef, cardHeadline } from './cards.js';
import { moveIntentText } from './ai.js';

export const LAYOUT = {
  handY: 492, cardW: 148, cardH: 208, cardGap: 12,
  foeHandX: 852, foeHandY: 88, foeCardW: 124, foeCardH: 168,
  endTurn: { x: 1086, y: 612, w: 168, h: 64 },
  startBtn: { x: 490, y: 560, w: 300, h: 68 },
  againBtn: { x: 490, y: 540, w: 300, h: 64 },
};

export function handRects(s) {
  const n = s.hand.length;
  const total = n * LAYOUT.cardW + (n - 1) * LAYOUT.cardGap;
  const x0 = (VIEW_W - total) / 2 + 40;
  return s.hand.map((_, i) => ({
    x: x0 + i * (LAYOUT.cardW + LAYOUT.cardGap),
    y: LAYOUT.handY - (s.hover === i || s.selected === i ? 26 : 0),
    w: LAYOUT.cardW, h: LAYOUT.cardH,
  }));
}

export function rewardRects() {
  return [0, 1, 2].map((i) => ({ x: 330 + i * 230, y: 250, w: 190, h: 266 }));
}

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function text(ctx, str, x, y, size, color, align = 'center', weight = '700', font = 'system-ui, sans-serif') {
  ctx.font = `${weight} ${size}px ${font}`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillStyle = color;
  ctx.fillText(str, x, y);
}

// Suit glyphs drawn as shapes: flame, wave, leaf, star, fang.
export function drawGlyph(ctx, glyph, cx, cy, size, color) {
  ctx.save();
  ctx.fillStyle = color;
  ctx.strokeStyle = color;
  ctx.translate(cx, cy);
  const s = size;
  if (glyph === 'flame') {
    ctx.beginPath();
    ctx.moveTo(0, -s);
    ctx.bezierCurveTo(s * 0.7, -s * 0.2, s * 0.55, s * 0.55, 0, s * 0.85);
    ctx.bezierCurveTo(-s * 0.55, s * 0.55, -s * 0.7, -s * 0.2, 0, -s);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.75)';
    ctx.beginPath();
    ctx.moveTo(0, -s * 0.25);
    ctx.bezierCurveTo(s * 0.35, s * 0.15, s * 0.28, s * 0.6, 0, s * 0.8);
    ctx.bezierCurveTo(-s * 0.28, s * 0.6, -s * 0.35, s * 0.15, 0, -s * 0.25);
    ctx.fill();
  } else if (glyph === 'wave') {
    ctx.lineWidth = s * 0.34;
    ctx.lineCap = 'round';
    for (const dy of [-s * 0.42, s * 0.28]) {
      ctx.beginPath();
      ctx.moveTo(-s, dy);
      ctx.bezierCurveTo(-s * 0.4, dy - s * 0.55, s * 0.1, dy + s * 0.55, s * 0.55, dy);
      ctx.bezierCurveTo(s * 0.8, dy - s * 0.3, s * 0.95, dy - s * 0.2, s, dy - s * 0.35);
      ctx.stroke();
    }
  } else if (glyph === 'leaf') {
    ctx.beginPath();
    ctx.moveTo(0, -s);
    ctx.bezierCurveTo(s * 0.95, -s * 0.4, s * 0.8, s * 0.7, 0, s * 0.9);
    ctx.bezierCurveTo(-s * 0.8, s * 0.7, -s * 0.95, -s * 0.4, 0, -s);
    ctx.fill();
    ctx.strokeStyle = 'rgba(0,0,0,0.35)';
    ctx.lineWidth = s * 0.12;
    ctx.beginPath(); ctx.moveTo(0, -s * 0.8); ctx.lineTo(0, s * 0.85); ctx.stroke();
  } else if (glyph === 'star') {
    ctx.beginPath();
    for (let i = 0; i < 8; i++) {
      const ang = (i * Math.PI) / 4 - Math.PI / 2;
      const rad = i % 2 === 0 ? s : s * 0.36;
      const px = Math.cos(ang) * rad, py = Math.sin(ang) * rad;
      if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
    ctx.closePath(); ctx.fill();
  } else { // fang
    ctx.beginPath();
    ctx.moveTo(-s * 0.75, -s * 0.7);
    ctx.lineTo(-s * 0.25, -s * 0.7);
    ctx.lineTo(-s * 0.5, s * 0.85);
    ctx.closePath(); ctx.fill();
    ctx.beginPath();
    ctx.moveTo(s * 0.25, -s * 0.7);
    ctx.lineTo(s * 0.75, -s * 0.7);
    ctx.lineTo(s * 0.5, s * 0.85);
    ctx.closePath(); ctx.fill();
  }
  ctx.restore();
}

function wrapText(ctx, str, cx, y, maxW, size, color, lineH) {
  ctx.font = `600 ${size}px system-ui, sans-serif`;
  const words = str.split(' ');
  const lines = [];
  let line = '';
  for (const w of words) {
    if (ctx.measureText(line + ' ' + w).width > maxW && line) { lines.push(line); line = w; }
    else line = line ? line + ' ' + w : w;
  }
  if (line) lines.push(line);
  lines.forEach((l, i) => text(ctx, l, cx, y + i * lineH, size, color));
  return lines.length;
}

// One card face. opts: {dim, highlight, keyHint, foeMove, strength}
export function drawCard(ctx, x, y, w, h, def, opts = {}) {
  const suit = SUITS[def.suit || 'foe'];
  ctx.save();
  if (opts.dim) ctx.globalAlpha = 0.55;
  // shadow + body
  ctx.fillStyle = 'rgba(0,0,0,0.45)';
  rr(ctx, x + 4, y + 7, w, h, 14); ctx.fill();
  const grad = ctx.createLinearGradient(x, y, x, y + h);
  grad.addColorStop(0, '#fdf6e3');
  grad.addColorStop(1, '#eadfc4');
  ctx.fillStyle = grad;
  rr(ctx, x, y, w, h, 14); ctx.fill();
  ctx.lineWidth = opts.highlight ? 5 : 3;
  ctx.strokeStyle = opts.highlight ? '#ffd94d' : suit.deep;
  rr(ctx, x, y, w, h, 14); ctx.stroke();
  // suit header band
  ctx.fillStyle = suit.color;
  ctx.beginPath();
  ctx.moveTo(x + 3, y + h * 0.30);
  ctx.lineTo(x + 3, y + 14);
  ctx.quadraticCurveTo(x + 3, y + 3, x + 14, y + 3);
  ctx.lineTo(x + w - 14, y + 3);
  ctx.quadraticCurveTo(x + w - 3, y + 3, x + w - 3, y + 14);
  ctx.lineTo(x + w - 3, y + h * 0.30);
  ctx.closePath(); ctx.fill();
  drawGlyph(ctx, suit.glyph, x + w / 2, y + h * 0.165, h * 0.085, 'rgba(255,255,255,0.95)');
  text(ctx, suit.name, x + w / 2, y + h * 0.275, Math.max(11, w * 0.085), 'rgba(0,0,0,0.55)', 'center', '800');
  // cost orb
  ctx.beginPath(); ctx.arc(x + w * 0.16, y + h * 0.115, w * 0.115, 0, Math.PI * 2);
  ctx.fillStyle = '#1d2a6b'; ctx.fill();
  ctx.lineWidth = 3; ctx.strokeStyle = '#ffd94d'; ctx.stroke();
  text(ctx, String(def.cost), x + w * 0.16, y + h * 0.12, w * 0.15, '#ffd94d', 'center', '900');
  // name + kind
  text(ctx, def.name, x + w / 2, y + h * 0.365, Math.max(13, w * 0.105), PALETTE.ink, 'center', '800', 'Georgia, serif');
  text(ctx, def.kind.toUpperCase(), x + w / 2, y + h * 0.435, Math.max(10, w * 0.075), suit.deep, 'center', '800');
  // headline value
  const head = opts.foeMove
    ? { value: opts.foeMove, label: 'NEXT MOVE' }
    : cardHeadline(def);
  if (opts.foeMove) {
    text(ctx, head.value, x + w / 2, y + h * 0.60, Math.max(17, w * 0.15), '#7c1d1d', 'center', '900');
  } else {
    text(ctx, String(head.value), x + w / 2, y + h * 0.585, w * 0.30, suit.deep, 'center', '900');
    text(ctx, head.label, x + w / 2, y + h * 0.70, Math.max(10, w * 0.08), '#6b5a3e', 'center', '800');
  }
  wrapText(ctx, def.text, x + w / 2, y + h * 0.80, w - 18, Math.max(11, w * 0.088), '#3d2f1c', h * 0.075);
  if (opts.keyHint) {
    ctx.beginPath(); ctx.arc(x + w - 16, y + h - 16, 12, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(20,16,40,0.85)'; ctx.fill();
    text(ctx, opts.keyHint, x + w - 16, y + h - 15, 13, '#fff', 'center', '800');
  }
  ctx.restore();
}

function drawBackground(ctx, now) {
  const g = ctx.createLinearGradient(0, 0, 0, VIEW_H);
  g.addColorStop(0, '#0b0e1a');
  g.addColorStop(0.55, '#141b33');
  g.addColorStop(1, '#0a0d18');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  // stars (deterministic scatter)
  ctx.fillStyle = 'rgba(255,255,255,0.7)';
  for (let i = 0; i < 90; i++) {
    const x = (i * 173) % VIEW_W, y = (i * 97) % 300;
    ctx.globalAlpha = 0.25 + ((i * 37) % 10) / 16;
    ctx.fillRect(x, y, 2, 2);
  }
  ctx.globalAlpha = 1;
  // moon
  ctx.beginPath(); ctx.arc(66, 108, 27, 0, Math.PI * 2);
  ctx.fillStyle = '#f6ecd7'; ctx.fill();
  ctx.beginPath(); ctx.arc(54, 99, 24, 0, Math.PI * 2);
  ctx.fillStyle = '#10162c'; ctx.fill();
  // drifting lantern bokeh
  for (let i = 0; i < 14; i++) {
    const x = ((i * 211 + now * 0.008 * (1 + (i % 3))) % (VIEW_W + 80)) - 40;
    const y = 60 + ((i * 61) % 380) + Math.sin(now / 900 + i) * 8;
    const r = 5 + (i % 4) * 3;
    const rg = ctx.createRadialGradient(x, y, 0, x, y, r * 3);
    rg.addColorStop(0, 'rgba(255,190,90,0.55)');
    rg.addColorStop(1, 'rgba(255,190,90,0)');
    ctx.fillStyle = rg;
    ctx.beginPath(); ctx.arc(x, y, r * 3, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#ffd9a0';
    ctx.beginPath(); ctx.arc(x, y, r * 0.45, 0, Math.PI * 2); ctx.fill();
  }
  // felt table
  ctx.save();
  ctx.beginPath(); ctx.ellipse(VIEW_W / 2, 430, 640, 300, 0, 0, Math.PI * 2);
  ctx.fillStyle = '#4a2f1a'; ctx.fill();
  ctx.beginPath(); ctx.ellipse(VIEW_W / 2, 422, 622, 288, 0, 0, Math.PI * 2);
  const felt = ctx.createRadialGradient(VIEW_W / 2, 380, 80, VIEW_W / 2, 430, 640);
  felt.addColorStop(0, '#1f5245');
  felt.addColorStop(1, PALETTE.feltEdge);
  ctx.fillStyle = felt; ctx.fill();
  ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(217,164,65,0.5)';
  ctx.beginPath(); ctx.ellipse(VIEW_W / 2, 422, 596, 266, 0, 0, Math.PI * 2); ctx.stroke();
  ctx.restore();
}

// The lantern-keeper portrait: a hooded lantern body, glowing eyes, horns.
function drawFoePortrait(ctx, s, cx, cy, now) {
  const f = s.foe;
  const bob = Math.sin(now / 620) * 5;
  const flash = now - f.flash < 160;
  ctx.save();
  ctx.translate(cx, cy + bob);
  // glow
  const rg = ctx.createRadialGradient(0, 0, 10, 0, 0, 150);
  rg.addColorStop(0, f.glow + '55');
  rg.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = rg;
  ctx.beginPath(); ctx.arc(0, 0, 150, 0, Math.PI * 2); ctx.fill();
  // horns
  ctx.fillStyle = '#e8dcc0';
  for (let i = 0; i < f.horns; i++) {
    const side = i % 2 === 0 ? -1 : 1;
    const off = 34 + Math.floor(i / 2) * 22;
    ctx.beginPath();
    ctx.moveTo(side * off, -62);
    ctx.quadraticCurveTo(side * (off + 34), -104, side * (off + 12), -128);
    ctx.quadraticCurveTo(side * (off + 6), -92, side * (off - 14), -66);
    ctx.closePath(); ctx.fill();
  }
  // lantern body
  const body = ctx.createLinearGradient(0, -80, 0, 90);
  body.addColorStop(0, flash ? '#ffffff' : f.body);
  body.addColorStop(1, '#0d0a18');
  ctx.fillStyle = body;
  rr(ctx, -62, -78, 124, 168, 46); ctx.fill();
  ctx.lineWidth = 4; ctx.strokeStyle = PALETTE.brass;
  rr(ctx, -62, -78, 124, 168, 46); ctx.stroke();
  // cage bars
  ctx.strokeStyle = 'rgba(217,164,65,0.55)';
  ctx.lineWidth = 3;
  for (const bx of [-38, 0, 38]) {
    ctx.beginPath(); ctx.moveTo(bx, -72); ctx.quadraticCurveTo(bx * 1.25, 0, bx, 84); ctx.stroke();
  }
  // flame heart + eyes
  drawGlyph(ctx, 'flame', 0, 26, 34 + Math.sin(now / 180) * 3, f.glow);
  for (const ex of [-26, 26]) {
    ctx.beginPath(); ctx.arc(ex, -34, 9, 0, Math.PI * 2);
    ctx.fillStyle = f.eye; ctx.fill();
    ctx.beginPath(); ctx.arc(ex, -34, 4, 0, Math.PI * 2);
    ctx.fillStyle = '#140f24'; ctx.fill();
  }
  // fangs
  drawGlyph(ctx, 'fang', 0, -6, 20, '#f6ecd7');
  // cap + ring
  ctx.fillStyle = PALETTE.brass;
  rr(ctx, -34, -96, 68, 20, 8); ctx.fill();
  ctx.beginPath(); ctx.arc(0, -108, 13, 0, Math.PI * 2);
  ctx.lineWidth = 5; ctx.strokeStyle = PALETTE.brass; ctx.stroke();
  ctx.restore();
}

function hpBar(ctx, x, y, w, hp, maxHp, label) {
  const ratio = Math.max(0, hp / maxHp);
  ctx.fillStyle = 'rgba(0,0,0,0.55)';
  rr(ctx, x, y, w, 26, 13); ctx.fill();
  ctx.fillStyle = ratio > 0.35 ? PALETTE.hpGood : PALETTE.hpBad;
  if (ratio > 0) { rr(ctx, x + 3, y + 3, (w - 6) * ratio, 20, 10); ctx.fill(); }
  text(ctx, `${label} ${Math.max(0, hp)} / ${maxHp}`, x + w / 2, y + 14, 16, '#fff', 'center', '900');
}

function statusChips(ctx, x, y, chips) {
  let cx = x;
  for (const chip of chips) {
    if (!chip) continue;
    ctx.font = '800 14px system-ui, sans-serif';
    const w = ctx.measureText(chip.text).width + 22;
    ctx.fillStyle = chip.color;
    rr(ctx, cx, y, w, 26, 13); ctx.fill();
    text(ctx, chip.text, cx + w / 2, y + 14, 14, '#10131f', 'center', '800');
    cx += w + 8;
  }
}

function drawBattle(ctx, s, now) {
  const f = s.foe, p = s.player;
  // top HUD
  text(ctx, 'LANTERN & FANG', 24, 30, 21, PALETTE.brass, 'left', '900', 'Georgia, serif');
  text(ctx, `ROUND ${s.round} / 3`, 640, 28, 20, '#f6ecd7', 'center', '900');
  text(ctx, `SCORE ${s.score}`, 640, 54, 16, '#ffd94d', 'center', '800');
  text(ctx, `Deck ${s.deck.length}   Discard ${s.discard.length}`, 1256, 590, 15, 'rgba(246,236,215,0.8)', 'right', '700');

  // foe portrait + plate (left of centre)
  drawFoePortrait(ctx, s, 330, 196, now);
  text(ctx, f.name, 330, 316, 27, '#f6ecd7', 'center', '900', 'Georgia, serif');
  text(ctx, f.title, 330, 342, 14, 'rgba(246,236,215,0.75)', 'center', '600');
  hpBar(ctx, 205, 356, 250, f.hp, f.maxHp, 'FOE HP');
  statusChips(ctx, 205, 390, [
    f.block ? { text: `BLOCK ${f.block}`, color: PALETTE.blockBlue } : null,
    f.burn ? { text: `BURN ${f.burn}`, color: '#ff9a5c' } : null,
    f.weak ? { text: `WEAK ${f.weak}`, color: '#a7f3b8' } : null,
    f.strength ? { text: `STR +${f.strength}`, color: '#e9d5ff' } : null,
  ]);

  // foe hand, face-up (right): read it and counter it
  text(ctx, "FOE'S HAND — READ & COUNTER", LAYOUT.foeHandX + 196, 40, 16, '#e9d5ff', 'center', '900');
  s.foeHand.forEach((move, i) => {
    const x = LAYOUT.foeHandX + i * (LAYOUT.foeCardW + 10);
    const isNext = i === 0;
    drawCard(ctx, x, LAYOUT.foeHandY, LAYOUT.foeCardW, LAYOUT.foeCardH, {
      name: move.name, suit: 'foe', cost: i + 1, kind: isNext ? 'Next move' : 'Coming up',
      text: isNext ? 'The foe plays this when you end your turn.' : 'Queued after the next move.',
    }, { highlight: isNext, foeMove: moveIntentText(move, f.strength), dim: !isNext });
    if (isNext) text(ctx, '▼ NEXT', x + LAYOUT.foeCardW / 2, LAYOUT.foeHandY - 14, 15, '#ff8a5c', 'center', '900');
  });
  if (s.foeHand[0]) {
    const move = s.foeHand[0];
    ctx.fillStyle = 'rgba(76,29,149,0.85)';
    rr(ctx, LAYOUT.foeHandX, 266, 392, 40, 12); ctx.fill();
    text(ctx, `INTENT: ${move.name} — ${moveIntentText(move, f.strength)}`, LAYOUT.foeHandX + 196, 287, 18, '#fff', 'center', '900');
  }

  // centre arena hint: resonance chain
  if (s.chain >= 1 && s.lastSuit) {
    const suit = SUITS[s.lastSuit];
    drawGlyph(ctx, suit.glyph, 640, 300, 22, suit.color);
    text(ctx, s.chain >= 2 ? `RESONANCE CHAIN ×${s.chain} — keep chaining ${suit.name}!` : `Chain another ${suit.name} card for RESONANCE +3`, 640, 338, 16, '#ffd94d', 'center', '800');
  } else {
    text(ctx, 'Play cards — chain the same suit for RESONANCE +3', 640, 322, 16, 'rgba(246,236,215,0.75)', 'center', '700');
  }

  // battle log (left)
  ctx.fillStyle = 'rgba(8,10,22,0.72)';
  rr(ctx, 18, 430, 252, 150, 12); ctx.fill();
  text(ctx, 'BATTLE LOG', 34, 448, 13, PALETTE.brass, 'left', '900');
  s.log.slice(-5).forEach((line, i) => {
    text(ctx, line, 34, 472 + i * 21, 13.5, 'rgba(246,236,215,0.92)', 'left', '600');
  });

  // player plate (bottom-left)
  drawGlyph(ctx, 'flame', 52, 612, 20, '#ffb84d');
  text(ctx, 'YOU — Lantern Bearer', 82, 600, 17, '#f6ecd7', 'left', '900');
  hpBar(ctx, 24, 620, 238, p.hp, p.maxHp, 'YOUR HP');
  statusChips(ctx, 24, 654, [
    p.block ? { text: `BLOCK ${p.block}`, color: PALETTE.blockBlue } : null,
    p.burn ? { text: `BURN ${p.burn}`, color: '#ff9a5c' } : null,
    p.dim ? { text: 'DIMMED', color: '#e9d5ff' } : null,
  ]);
  // energy orbs
  text(ctx, 'ENERGY', 24, 696, 13, '#ffd94d', 'left', '900');
  for (let i = 0; i < Math.max(3, p.energy); i++) {
    ctx.beginPath(); ctx.arc(112 + i * 30, 696, 12, 0, Math.PI * 2);
    ctx.fillStyle = i < p.energy ? '#ffd94d' : 'rgba(255,217,77,0.18)';
    ctx.fill();
    ctx.lineWidth = 2; ctx.strokeStyle = '#7a5a08'; ctx.stroke();
  }

  // player hand
  const rects = handRects(s);
  s.hand.forEach((card, i) => {
    const def = cardDef(card.id);
    const r = rects[i];
    drawCard(ctx, r.x, r.y, r.w, r.h, def, {
      dim: def.cost > p.energy,
      highlight: s.hover === i || s.selected === i,
      keyHint: String(i + 1),
    });
  });
  text(ctx, 'YOUR HAND — click a card or press 1–7', 704, 454, 14, 'rgba(246,236,215,0.8)', 'center', '800');

  // end turn button
  const b = LAYOUT.endTurn;
  const busy = now < s.busyUntil;
  ctx.fillStyle = busy ? '#3a3f55' : '#b45309';
  rr(ctx, b.x, b.y, b.w, b.h, 14); ctx.fill();
  ctx.lineWidth = 3; ctx.strokeStyle = '#ffd94d'; rr(ctx, b.x, b.y, b.w, b.h, 14); ctx.stroke();
  text(ctx, busy ? 'FOE MOVES…' : 'END TURN', b.x + b.w / 2, b.y + 24, 21, '#fff', 'center', '900');
  text(ctx, 'Space', b.x + b.w / 2, b.y + 48, 13, 'rgba(255,255,255,0.8)', 'center', '700');
}

function drawFx(ctx, s, now) {
  s.fx = s.fx.filter((e) => now - e.t0 < 1500);
  for (const e of s.fx) {
    const age = (now - e.t0) / 1000;
    const alpha = Math.max(0, 1 - age / 1.4);
    ctx.save();
    ctx.globalAlpha = alpha;
    if (e.kind === 'floatFoe' || e.kind === 'floatPlayer') {
      const x = e.kind === 'floatFoe' ? 486 : 640;
      const y = (e.kind === 'floatFoe' ? 176 : 392) - age * 55;
      ctx.font = '900 30px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.lineWidth = 5; ctx.strokeStyle = 'rgba(0,0,0,0.7)';
      ctx.strokeText(e.text, x, y);
      ctx.fillStyle = e.color;
      ctx.fillText(e.text, x, y);
    } else if (e.kind === 'burstFoe') {
      for (let i = 0; i < 26; i++) {
        const ang = (i / 26) * Math.PI * 2 + i * 0.7;
        const dist = age * (120 + (i % 5) * 34);
        ctx.fillStyle = i % 3 ? '#ffb84d' : '#ff7a3c';
        ctx.beginPath();
        ctx.arc(330 + Math.cos(ang) * dist, 196 + Math.sin(ang) * dist * 0.8 - age * 30, 4.5 - age * 2, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (e.kind === 'playCard' || e.kind === 'foeCard') {
      const scale = 1 + Math.sin(Math.min(1, age * 3) * Math.PI) * 0.12;
      ctx.translate(640, 408);
      ctx.scale(scale, scale);
      ctx.fillStyle = e.kind === 'playCard' ? 'rgba(20,26,52,0.92)' : 'rgba(76,29,149,0.92)';
      rr(ctx, -150, -30, 300, 60, 14); ctx.fill();
      ctx.lineWidth = 3; ctx.strokeStyle = '#ffd94d'; rr(ctx, -150, -30, 300, 60, 14); ctx.stroke();
      text(ctx, e.text.toUpperCase(), 0, 1, 24, '#f6ecd7', 'center', '900', 'Georgia, serif');
    } else if (e.kind === 'resonance') {
      text(ctx, e.text, 640, 262 - age * 30, 26, '#ffd94d', 'center', '900');
    }
    ctx.restore();
  }
  if (s.banner && now < s.bannerUntil) {
    ctx.save();
    ctx.globalAlpha = Math.min(1, (s.bannerUntil - now) / 500);
    ctx.fillStyle = 'rgba(8,10,22,0.78)';
    rr(ctx, 340, 150, 600, 64, 14); ctx.fill();
    text(ctx, s.banner, 640, 183, 30, '#ffd94d', 'center', '900', 'Georgia, serif');
    ctx.restore();
  }
}

function drawTitle(ctx, s, now) {
  text(ctx, 'LANTERN & FANG', 640, 108, 76, '#ffd94d', 'center', '900', 'Georgia, serif');
  text(ctx, 'A TACTICAL CARD DUEL AGAINST THE LANTERN-KEEPERS', 640, 158, 19, '#f6ecd7', 'center', '800');
  // fanned sample cards, one per suit
  const samples = ['pyreLance', 'riptide', 'fangBite', 'starfall'];
  samples.forEach((id, i) => {
    ctx.save();
    ctx.translate(430 + i * 142, 330 + Math.abs(i - 1.5) * 10);
    ctx.rotate((i - 1.5) * 0.07);
    drawCard(ctx, -66, -96, 132, 192, cardDef(id), {});
    ctx.restore();
  });
  ctx.fillStyle = 'rgba(8,10,22,0.78)';
  rr(ctx, 252, 448, 776, 96, 14); ctx.fill();
  text(ctx, 'Read the foe\'s face-up hand. Counter its NEXT move with Block, Weak and Burn.', 640, 472, 17, '#f6ecd7', 'center', '700');
  text(ctx, 'Chain cards of one suit for RESONANCE +3. Beat 3 keepers. Choose a reward after each.', 640, 500, 17, '#f6ecd7', 'center', '700');
  text(ctx, 'Mouse: click cards · Keys 1–7 play · Space ends turn · M mute', 640, 526, 15, 'rgba(246,236,215,0.75)', 'center', '600');
  const b = LAYOUT.startBtn;
  const pulse = 1 + Math.sin(now / 300) * 0.02;
  ctx.save();
  ctx.translate(b.x + b.w / 2, b.y + b.h / 2);
  ctx.scale(pulse, pulse);
  ctx.fillStyle = '#b45309';
  rr(ctx, -b.w / 2, -b.h / 2, b.w, b.h, 16); ctx.fill();
  ctx.lineWidth = 3; ctx.strokeStyle = '#ffd94d'; rr(ctx, -b.w / 2, -b.h / 2, b.w, b.h, 16); ctx.stroke();
  text(ctx, '▶  START THE DUEL', 0, 1, 26, '#fff', 'center', '900');
  ctx.restore();
}

function drawReward(ctx, s) {
  drawBattle(ctx, s, performance.now());
  ctx.fillStyle = 'rgba(5,6,14,0.82)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  text(ctx, `${s.foe.name.toUpperCase()} EXTINGUISHED!`, 640, 96, 42, '#ffd94d', 'center', '900', 'Georgia, serif');
  text(ctx, 'Choose 1 card to add to your deck — and heal 14 HP', 640, 142, 20, '#f6ecd7', 'center', '800');
  text(ctx, `Your HP ${s.player.hp} / ${s.player.maxHp}   ·   Score ${s.score}   ·   Next: Round ${s.round + 1} of 3`, 640, 178, 17, '#a7f3b8', 'center', '800');
  rewardRects().forEach((r, i) => {
    drawCard(ctx, r.x, r.y, r.w, r.h, cardDef(s.rewardChoices[i]), {
      highlight: s.hover === i, keyHint: String(i + 1),
    });
  });
  text(ctx, 'Click a card or press 1–3', 640, 566, 16, 'rgba(246,236,215,0.85)', 'center', '700');
}

function drawEnd(ctx, s, won) {
  drawBattle(ctx, s, performance.now());
  ctx.fillStyle = won ? 'rgba(30,24,4,0.82)' : 'rgba(24,4,10,0.86)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  drawGlyph(ctx, won ? 'star' : 'flame', 640, 150, 52, won ? '#ffd94d' : '#5b6478');
  text(ctx, won ? 'VICTORY!' : 'YOUR LANTERN GOES OUT', 640, 238, 58, won ? '#ffd94d' : '#ff8a8a', 'center', '900', 'Georgia, serif');
  text(ctx, won
    ? 'All three lantern-keepers are extinguished. The road home is lit again.'
    : `${s.foe.name} snuffs your flame in Round ${s.round}. The hollow keeps its dark… for now.`,
    640, 292, 19, '#f6ecd7', 'center', '700');
  ctx.fillStyle = 'rgba(8,10,22,0.85)';
  rr(ctx, 440, 330, 400, 168, 14); ctx.fill();
  const rows = [
    ['Final score', String(s.score)],
    ['Rounds cleared', `${won ? 3 : s.round - 1} / 3`],
    ['Cards played', String(s.cardsPlayed)],
    ['Turns taken', String(s.totalTurns)],
    ['HP remaining', `${Math.max(0, s.player.hp)} / ${s.player.maxHp}`],
  ];
  rows.forEach(([k, v], i) => {
    text(ctx, k, 480, 358 + i * 30, 17, 'rgba(246,236,215,0.85)', 'left', '700');
    text(ctx, v, 800, 358 + i * 30, 17, '#ffd94d', 'right', '900');
  });
  const b = LAYOUT.againBtn;
  ctx.fillStyle = '#b45309';
  rr(ctx, b.x, b.y, b.w, b.h, 16); ctx.fill();
  ctx.lineWidth = 3; ctx.strokeStyle = '#ffd94d'; rr(ctx, b.x, b.y, b.w, b.h, 16); ctx.stroke();
  text(ctx, won ? '▶  DUEL AGAIN' : '▶  RELIGHT & RETRY', b.x + b.w / 2, b.y + b.h / 2 + 1, 24, '#fff', 'center', '900');
}

export function render(ctx, s, now) {
  ctx.save();
  const shake = s.fx.find((e) => e.kind === 'shake' && now - e.t0 < 320);
  if (shake) {
    const k = 1 - (now - shake.t0) / 320;
    ctx.translate(Math.sin(now / 18) * 7 * k, Math.cos(now / 23) * 5 * k);
  }
  drawBackground(ctx, now);
  if (s.screen === 'title') drawTitle(ctx, s, now);
  else if (s.screen === 'reward') drawReward(ctx, s);
  else if (s.screen === 'win') drawEnd(ctx, s, true);
  else if (s.screen === 'loss') drawEnd(ctx, s, false);
  else { drawBattle(ctx, s, now); drawFx(ctx, s, now); }
  ctx.restore();
}
