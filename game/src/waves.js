// waves.js — the wave director. Each wave queues a set of crystals with a
// mix that shifts as waves climb: shooters, zigzags and splitters appear,
// spawn gaps shrink and everything falls faster. Clearing a wave pays a bonus.

import { CONFIG, waveTuning } from './config.js';
import { makeCrystal } from './entities.js';

export class WaveDirector {
  constructor() {
    this.wave = 0;
    this.queue = [];
    this.spawnTimer = 0;
    this.tuning = waveTuning(1);
    this.betweenWaves = 0;
  }

  startWave(wave) {
    this.wave = wave;
    this.tuning = waveTuning(wave);
    this.queue = [];
    for (let i = 0; i < this.tuning.count; i++) {
      const roll = Math.random();
      let kind = 'crystal';
      if (roll < this.tuning.splitterChance) kind = 'splitter';
      else if (roll < this.tuning.splitterChance + this.tuning.shooterChance) kind = 'shooter';
      else if (roll < this.tuning.splitterChance + this.tuning.shooterChance + this.tuning.zigzagChance) kind = 'zigzag';
      this.queue.push(kind);
    }
    this.spawnTimer = 0.4;
    this.betweenWaves = 0;
  }

  /** Spawn due crystals into `enemies`. Returns true while the wave is still spawning. */
  update(dt, enemies) {
    if (this.queue.length === 0) return false;
    this.spawnTimer -= dt;
    if (this.spawnTimer > 0) return true;
    this.spawnTimer = this.tuning.spawnInterval * (0.7 + Math.random() * 0.6);
    const kind = this.queue.shift();
    const margin = 40;
    const x = margin + Math.random() * (CONFIG.width - margin * 2);
    enemies.push(makeCrystal(x, -30, kind, this.tuning.speed, this.wave));
    return true;
  }

  get spawning() { return this.queue.length > 0; }

  /** Label shown on the wave banner, e.g. "WAVE 3 — SHOOTERS INBOUND". */
  bannerText() {
    if (this.wave >= 5) return `WAVE ${this.wave} — THE VOID FIGHTS BACK`;
    if (this.wave >= 3) return `WAVE ${this.wave} — SHOOTERS INBOUND`;
    if (this.wave >= 2) return `WAVE ${this.wave} — FASTER SHARDS`;
    return `WAVE ${this.wave} — HARVEST THE FALLING LIGHT`;
  }
}
