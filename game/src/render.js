// render.js — all canvas drawing: the neon starfield, the harvester ship,
// crystals, shards, particles, the HUD (score top, lives corner, wave
// number) and the title / pause / game-over screens.

import { CONFIG } from './config.js';

const C = CONFIG.colors;

export class Renderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.stars = [];
    for (let i = 0; i < 110; i++) {
      this.stars.push({
        x: Math.random() * CONFIG.width, y: Math.random() * CONFIG.height,
        size: 0.6 + Math.random() * 1.8, speed: 12 + Math.random() * 40,
        twinkle: Math.random() * Math.PI * 2,
      });
    }
  }

  drawBackground(dt, time) {
    const ctx = this.ctx;
    const g = ctx.createLinearGradient(0, 0, 0, CONFIG.height);
    g.addColorStop(0, C.bgTop);
    g.addColorStop(1, C.bgBottom);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, CONFIG.width, CONFIG.height);
    for (const s of this.stars) {
      s.y += s.speed * dt;
      if (s.y > CONFIG.height) { s.y = -2; s.x = Math.random() * CONFIG.width; }
      const a = 0.35 + 0.45 * Math.abs(Math.sin(time * 1.5 + s.twinkle));
      ctx.globalAlpha = a;
      ctx.fillStyle = '#cfe4ff';
      ctx.fillRect(s.x, s.y, s.size, s.size);
    }
    ctx.globalAlpha = 1;
    // faint nebula blobs
    ctx.globalAlpha = 0.10;
    ctx.fillStyle = '#7a3cff';
    ctx.beginPath(); ctx.arc(150, 150, 130, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#ff5e7a';
    ctx.beginPath(); ctx.arc(830, 480, 110, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#2b8cff';
    ctx.beginPath(); ctx.arc(760, 120, 90, 0, Math.PI * 2); ctx.fill();
    ctx.globalAlpha = 1;
  }

  drawHud(state) {
    const ctx = this.ctx;
    // top bar
    ctx.fillStyle = 'rgba(5, 8, 24, 0.72)';
    ctx.fillRect(0, 0, CONFIG.width, CONFIG.hudHeight);
    ctx.fillStyle = '#2b3f7a';
    ctx.fillRect(0, CONFIG.hudHeight, CONFIG.width, 2);

    // lives: little ships, top-left corner
    ctx.fillStyle = C.lives;
    ctx.font = 'bold 15px "Segoe UI", Verdana, sans-serif';
    ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
    ctx.fillText('LIVES', 18, 20);
    for (let i = 0; i < CONFIG.maxLives; i++) {
      const x = 88 + i * 30, y = 20;
      ctx.save();
      ctx.translate(x, y);
      ctx.fillStyle = i < state.lives ? C.lives : 'rgba(255,94,122,0.22)';
      ctx.beginPath();
      ctx.moveTo(0, -9); ctx.lineTo(8, 8); ctx.lineTo(0, 4); ctx.lineTo(-8, 8); ctx.closePath(); ctx.fill();
      ctx.restore();
    }
    ctx.fillStyle = '#8fa8d8';
    ctx.font = '12px "Segoe UI", Verdana, sans-serif';
    ctx.fillText(`HI ${state.best}`, 18, 40);

    // score: big, top-center
    ctx.textAlign = 'center';
    ctx.fillStyle = C.score;
    ctx.font = 'bold 30px "Segoe UI", Verdana, sans-serif';
    ctx.fillText(String(state.score).padStart(6, '0'), CONFIG.width / 2, 24);
    ctx.fillStyle = '#8fa8d8';
    ctx.font = 'bold 11px "Segoe UI", Verdana, sans-serif';
    ctx.fillText('S C O R E', CONFIG.width / 2, 44);

    // wave: top-right corner
    ctx.textAlign = 'right';
    ctx.fillStyle = C.wave;
    ctx.font = 'bold 22px "Segoe UI", Verdana, sans-serif';
    ctx.fillText(`WAVE ${state.wave}`, CONFIG.width - 18, 20);
    ctx.fillStyle = '#8fa8d8';
    ctx.font = '12px "Segoe UI", Verdana, sans-serif';
    const left = state.enemiesLeft;
    ctx.fillText(left > 0 ? `${left} crystals left` : 'wave clear!', CONFIG.width - 18, 40);

    // combo meter under the score
    if (state.combo > 1) {
      ctx.textAlign = 'center';
      ctx.fillStyle = C.combo;
      ctx.font = 'bold 16px "Segoe UI", Verdana, sans-serif';
      ctx.fillText(`COMBO x${state.combo.toFixed(1)}`, CONFIG.width / 2, 66);
      ctx.fillStyle = 'rgba(255,159,67,0.35)';
      ctx.fillRect(CONFIG.width / 2 - 50, 74, 100 * (state.comboTimer / CONFIG.comboWindow), 4);
    }
    ctx.textAlign = 'left';
  }

  drawPlayer(p, time) {
    const ctx = this.ctx;
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.rotate(p.tilt * 0.25);
    // engine flame
    const flick = 10 + Math.sin(time * 40) * 4;
    ctx.fillStyle = '#ff9f43';
    ctx.beginPath();
    ctx.moveTo(-6, 14); ctx.lineTo(0, 14 + flick); ctx.lineTo(6, 14); ctx.closePath(); ctx.fill();
    // hull: a swept harvester dart
    const grad = ctx.createLinearGradient(0, -18, 0, 16);
    grad.addColorStop(0, '#d8fbff');
    grad.addColorStop(0.5, C.player);
    grad.addColorStop(1, '#1c6f9e');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(0, -18); ctx.lineTo(13, 12); ctx.lineTo(5, 8); ctx.lineTo(0, 12); ctx.lineTo(-5, 8); ctx.lineTo(-13, 12);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = C.playerCore;
    ctx.beginPath(); ctx.arc(0, -2, 4, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
    // shield ring
    if (time < p.shieldUntil) {
      ctx.strokeStyle = 'rgba(110,231,255,0.8)';
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(p.x, p.y, 26 + Math.sin(time * 6) * 2, 0, Math.PI * 2); ctx.stroke();
    }
    // spawn blink
    if (time < p.invulnerableUntil && Math.floor(time * 12) % 2 === 0) {
      ctx.strokeStyle = 'rgba(255,255,255,0.7)';
      ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.arc(p.x, p.y, 22, 0, Math.PI * 2); ctx.stroke();
    }
  }

  drawCrystal(e, time) {
    const ctx = this.ctx;
    const color = e.kind === 'shooter' ? C.shooter : e.kind === 'zigzag' ? C.zigzag : e.kind === 'splitter' ? '#c9a6ff' : e.kind === 'splinter' ? C.crystalSmall : C.crystal;
    ctx.save();
    ctx.translate(e.x, e.y);
    ctx.rotate(Math.sin(time * 2 + e.t) * 0.25 + e.spin * time * 0.4);
    ctx.fillStyle = color;
    ctx.globalAlpha = 0.92;
    const r = e.radius;
    // faceted crystal: two overlapping diamonds
    ctx.beginPath();
    ctx.moveTo(0, -r); ctx.lineTo(r * 0.75, 0); ctx.lineTo(0, r); ctx.lineTo(-r * 0.75, 0); ctx.closePath(); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.55)';
    ctx.beginPath();
    ctx.moveTo(0, -r * 0.6); ctx.lineTo(r * 0.35, 0); ctx.lineTo(0, r * 0.6); ctx.lineTo(-r * 0.35, 0); ctx.closePath(); ctx.fill();
    ctx.restore();
    ctx.globalAlpha = 1;
    // hp pips for tough crystals
    if (e.hp > 1) {
      ctx.fillStyle = '#fff';
      for (let i = 0; i < e.hp; i++) ctx.fillRect(e.x - 8 + i * 8, e.y - e.radius - 10, 5, 3);
    }
    if (e.kind === 'shooter') {
      ctx.fillStyle = C.shooter;
      ctx.font = 'bold 10px "Segoe UI", Verdana, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('▼', e.x, e.y + e.radius + 12);
      ctx.textAlign = 'left';
    }
  }

  drawShard(s) {
    const ctx = this.ctx;
    const blink = s.life < 1.2 ? (Math.floor(s.life * 6) % 2 === 0 ? 0.35 : 1) : 1;
    ctx.save();
    ctx.translate(s.x, s.y);
    ctx.rotate(s.spin * 2);
    ctx.globalAlpha = blink;
    ctx.fillStyle = C.shard;
    ctx.shadowColor = C.shard; ctx.shadowBlur = 10;
    ctx.beginPath();
    ctx.moveTo(0, -9); ctx.lineTo(6, 0); ctx.lineTo(0, 9); ctx.lineTo(-6, 0); ctx.closePath(); ctx.fill();
    ctx.shadowBlur = 0;
    ctx.fillStyle = '#fff';
    ctx.beginPath(); ctx.arc(0, 0, 2.5, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
    ctx.globalAlpha = 1;
  }

  drawPowerup(p, time) {
    const ctx = this.ctx;
    const color = p.kind === 'triple' ? C.powerTriple : p.kind === 'shield' ? C.powerShield : C.powerRapid;
    const bob = Math.sin(time * 5 + p.x) * 3;
    ctx.save();
    ctx.translate(p.x, p.y + bob);
    ctx.fillStyle = 'rgba(5,8,24,0.85)';
    ctx.strokeStyle = color; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(0, 0, 14, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = color;
    ctx.font = 'bold 15px "Segoe UI", Verdana, sans-serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(p.kind === 'triple' ? '3×' : p.kind === 'shield' ? '◉' : '»', 0, 1);
    ctx.restore();
    ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
  }

  drawBullets(bullets, enemyBullets) {
    const ctx = this.ctx;
    ctx.fillStyle = C.bullet;
    ctx.shadowColor = C.bullet; ctx.shadowBlur = 8;
    for (const b of bullets) {
      ctx.beginPath(); ctx.arc(b.x, b.y, b.radius, 0, Math.PI * 2); ctx.fill();
      ctx.fillRect(b.x - 1.5, b.y, 3, 12);
    }
    ctx.shadowBlur = 0;
    ctx.fillStyle = '#ff8a8a';
    ctx.shadowColor = '#ff5e5e'; ctx.shadowBlur = 8;
    for (const b of enemyBullets) {
      ctx.beginPath(); ctx.arc(b.x, b.y, b.radius, 0, Math.PI * 2); ctx.fill();
    }
    ctx.shadowBlur = 0;
  }

  drawParticles(particles) {
    const ctx = this.ctx;
    for (const p of particles) {
      ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
      ctx.fillStyle = p.color;
      ctx.fillRect(p.x - p.size / 2, p.y - p.size / 2, p.size, p.size);
    }
    ctx.globalAlpha = 1;
  }

  drawCenterText(lines, y) {
    const ctx = this.ctx;
    ctx.textAlign = 'center';
    let cy = y;
    for (const line of lines) {
      ctx.fillStyle = line.color;
      ctx.font = line.font;
      ctx.fillText(line.text, CONFIG.width / 2, cy);
      cy += line.gap;
    }
    ctx.textAlign = 'left';
  }

  drawTitle(best) {
    const ctx = this.ctx;
    ctx.fillStyle = 'rgba(4,6,18,0.55)';
    ctx.fillRect(0, 0, CONFIG.width, CONFIG.height);
    this.drawCenterText([
      { text: 'NOVA HARVEST', color: C.score, font: 'bold 64px "Segoe UI", Verdana, sans-serif', gap: 76 },
      { text: 'blast the void crystals · catch the falling star shards', color: '#cfe4ff', font: '20px "Segoe UI", Verdana, sans-serif', gap: 40 },
      { text: 'shards fade fast — chain them for COMBO multipliers up to x5', color: C.combo, font: '17px "Segoe UI", Verdana, sans-serif', gap: 34 },
      { text: 'grab 3× shot · shield · rapid fire — survive every wave', color: '#8fa8d8', font: '16px "Segoe UI", Verdana, sans-serif', gap: 58 },
      { text: '▶  CLICK or press ENTER to launch  ◀', color: '#ffffff', font: 'bold 22px "Segoe UI", Verdana, sans-serif', gap: 44 },
      { text: 'mouse or WASD to fly · hold Space / click to fire · P pauses', color: '#8fa8d8', font: '15px "Segoe UI", Verdana, sans-serif', gap: 30 },
      { text: best > 0 ? `BEST SCORE ${best}` : 'no flights logged yet — make the first one count', color: C.wave, font: 'bold 15px "Segoe UI", Verdana, sans-serif', gap: 0 },
    ], 190);
  }

  drawPause() {
    const ctx = this.ctx;
    ctx.fillStyle = 'rgba(4,6,18,0.6)';
    ctx.fillRect(0, 0, CONFIG.width, CONFIG.height);
    this.drawCenterText([
      { text: 'PAUSED', color: '#ffffff', font: 'bold 52px "Segoe UI", Verdana, sans-serif', gap: 60 },
      { text: 'press P or click to resume', color: '#8fa8d8', font: '18px "Segoe UI", Verdana, sans-serif', gap: 0 },
    ], 300);
  }

  drawWaveBanner(text) {
    const ctx = this.ctx;
    ctx.textAlign = 'center';
    ctx.fillStyle = C.wave;
    ctx.font = 'bold 34px "Segoe UI", Verdana, sans-serif';
    ctx.shadowColor = C.wave; ctx.shadowBlur = 18;
    ctx.fillText(text, CONFIG.width / 2, 190);
    ctx.shadowBlur = 0;
    ctx.textAlign = 'left';
  }

  drawGameOver(state) {
    const ctx = this.ctx;
    ctx.fillStyle = 'rgba(10,4,14,0.72)';
    ctx.fillRect(0, 0, CONFIG.width, CONFIG.height);
    this.drawCenterText([
      { text: 'GAME OVER', color: '#ff5e7a', font: 'bold 60px "Segoe UI", Verdana, sans-serif', gap: 70 },
      { text: 'the void reclaims the harvest', color: '#cfe4ff', font: '19px "Segoe UI", Verdana, sans-serif', gap: 56 },
      { text: `FINAL SCORE  ${state.score}`, color: C.score, font: 'bold 34px "Segoe UI", Verdana, sans-serif', gap: 46 },
      { text: `waves survived: ${Math.max(0, state.wave - 1)}   ·   best combo x${state.bestCombo.toFixed(1)}   ·   crystals blasted: ${state.kills}`, color: '#8fa8d8', font: '17px "Segoe UI", Verdana, sans-serif', gap: 44 },
      { text: state.score >= state.best && state.score > 0 ? '★ NEW BEST SCORE ★' : `best score: ${state.best}`, color: state.score >= state.best && state.score > 0 ? C.score : C.wave, font: 'bold 18px "Segoe UI", Verdana, sans-serif', gap: 56 },
      { text: '▶  press R or click to fly again  ◀', color: '#ffffff', font: 'bold 21px "Segoe UI", Verdana, sans-serif', gap: 0 },
    ], 180);
  }
}
