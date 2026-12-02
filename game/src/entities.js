// entities.js — factories for everything that moves: the harvester ship,
// its bolts, the void crystals (and their splinters), falling star shards,
// enemy bolts, drifting power-ups and the spark particles they all leave.

import { CONFIG } from './config.js';

export function makePlayer() {
  return {
    x: CONFIG.width / 2, y: CONFIG.height - 90,
    vx: 0, vy: 0, radius: CONFIG.playerRadius,
    invulnerableUntil: 0, shieldUntil: 0,
    tripleUntil: 0, rapidUntil: 0,
    cooldown: 0, tilt: 0,
  };
}

export function makeBullet(x, y, vx, vy) {
  return { x, y, vx: vx || 0, vy: vy || -CONFIG.bulletSpeed, radius: CONFIG.bulletRadius, dead: false };
}

export function makeEnemyBullet(x, y, vx, vy) {
  return { x, y, vx, vy, radius: 5, dead: false };
}

/** A void crystal. kind: 'crystal' | 'shooter' | 'zigzag' | 'splitter' | 'splinter'. */
export function makeCrystal(x, y, kind, speed, wave) {
  const base = { x, y, kind, dead: false, t: Math.random() * Math.PI * 2, baseX: x, spin: Math.random() * 2 - 1 };
  if (kind === 'splinter') return { ...base, radius: 11, hp: 1, vy: speed * 1.5, value: CONFIG.smallCrystalValue, score: 0 };
  if (kind === 'shooter') return { ...base, radius: 20, hp: 2 + (wave >= 5 ? 1 : 0), vy: speed * 0.7, shootTimer: 1.2 + Math.random(), value: CONFIG.crystalValue + 30 };
  if (kind === 'zigzag') return { ...base, radius: 17, hp: 1, vy: speed * 1.15, value: CONFIG.crystalValue };
  if (kind === 'splitter') return { ...base, radius: 22, hp: 2, vy: speed * 0.8, value: CONFIG.crystalValue + 20 };
  return { ...base, radius: 18, hp: 1 + (wave >= 5 ? 1 : 0), vy: speed, value: CONFIG.crystalValue };
}

export function makeShard(x, y) {
  return {
    x, y, vx: (Math.random() - 0.5) * 90, vy: CONFIG.shardFallSpeed,
    radius: 9, life: CONFIG.shardLife, maxLife: CONFIG.shardLife, spin: Math.random() * 4 - 2, dead: false,
  };
}

/** kind: 'triple' | 'shield' | 'rapid'. */
export function makePowerup(x, y, kind) {
  return { x, y, kind, vy: CONFIG.powerupFallSpeed, radius: 13, life: 7, dead: false };
}

export function makeParticle(x, y, color, speed, life, size) {
  const a = Math.random() * Math.PI * 2;
  return {
    x, y, vx: Math.cos(a) * speed, vy: Math.sin(a) * speed,
    color, life, maxLife: life, size: size || 3, dead: false,
  };
}

/** A burst of sparks at (x, y). */
export function burst(particles, x, y, color, n, speed) {
  for (let i = 0; i < n; i++) {
    particles.push(makeParticle(x, y, color, speed * (0.3 + Math.random() * 0.7), 0.4 + Math.random() * 0.4, 2 + Math.random() * 3));
  }
}
