// game.js — the state machine and the update loop: title → playing →
// paused → game over, with scoring, combos, collisions, difficulty ramp
// and the debug hooks the screenshot pass uses to stage real game states.

import { CONFIG } from './config.js';
import { WaveDirector } from './waves.js';
import { Renderer } from './render.js';
import { Input } from './input.js';
import { SoundBank } from './audio.js';
import {
  makePlayer, makeBullet, makeEnemyBullet, makeCrystal, makeShard,
  makePowerup, burst,
} from './entities.js';

export const BEST_KEY = 'nova-harvest-best';

export class Game {
  constructor(canvas) {
    this.canvas = canvas;
    this.renderer = new Renderer(canvas);
    this.input = new Input(canvas);
    this.sound = new SoundBank();
    this.director = new WaveDirector();
    this.state = 'title'; // title | playing | paused | gameover
    this.time = 0;
    this.score = 0;
    this.best = 0;
    try { this.best = Number(window.localStorage.getItem(BEST_KEY)) || 0; } catch (e) { this.best = 0; }
    this.lives = CONFIG.maxLives;
    this.combo = 1;
    this.comboTimer = 0;
    this.bestCombo = 1;
    this.kills = 0;
    this.player = makePlayer();
    this.bullets = [];
    this.enemyBullets = [];
    this.enemies = [];
    this.shards = [];
    this.powerups = [];
    this.particles = [];
    this.banner = '';
    this.bannerTimer = 0;
    this.waveClearTimer = 0;
    this.shake = 0;

    // Screenshot / test hooks: staging real states of the live game.
    // window.__nova is the running game; its methods only set state the
    // game itself can reach by playing.
    window.__nova = {
      game: this,
      start: () => this.startGame(),
      stagePlay: (opts) => this.stagePlay(opts || {}),
      stageGameOver: (opts) => this.stageGameOver(opts || {}),
      stageTitle: () => { this.state = 'title'; },
    };
  }

  get wave() { return this.director.wave; }
  get enemiesLeft() { return this.enemies.length + this.director.queue.length; }

  startGame() {
    this.score = 0;
    this.lives = CONFIG.maxLives;
    this.combo = 1;
    this.comboTimer = 0;
    this.bestCombo = 1;
    this.kills = 0;
    this.player = makePlayer();
    this.bullets = [];
    this.enemyBullets = [];
    this.enemies = [];
    this.shards = [];
    this.powerups = [];
    this.particles = [];
    this.director.startWave(1);
    this.banner = this.director.bannerText();
    this.bannerTimer = 2.2;
    this.state = 'playing';
    this.sound.ensure();
  }

  /** Stage a busy mid-game scene for a screenshot: real entities, real HUD. */
  stagePlay(opts) {
    this.startGame();
    this.score = opts.score ?? 1240;
    this.lives = opts.lives ?? 2;
    if (opts.wave && opts.wave > 1) this.director.startWave(opts.wave);
    this.banner = '';
    this.bannerTimer = 0;
    const kinds = ['crystal', 'shooter', 'zigzag', 'splitter', 'crystal', 'shooter'];
    const spots = [[140, 150], [300, 110], [470, 190], [620, 120], [770, 170], [880, 110], [220, 260], [540, 280], [700, 260]];
    for (let i = 0; i < (opts.enemies ?? 8); i++) {
      const s = spots[i % spots.length];
      this.enemies.push(makeCrystal(s[0], s[1], kinds[i % kinds.length], 60 + this.wave * 8, this.wave));
    }
    for (let i = 0; i < (opts.shards ?? 5); i++) {
      this.shards.push(makeShard(200 + i * 130, 300 + (i % 2) * 60));
    }
    if (opts.powerup) this.powerups.push(makePowerup(480, 340, opts.powerup));
    this.combo = opts.combo ?? 2.5;
    this.comboTimer = CONFIG.comboWindow * 0.7;
    this.bestCombo = Math.max(this.bestCombo, this.combo);
    this.player.x = 480;
    this.player.y = 520;
    this.bullets.push(makeBullet(470, 500), makeBullet(490, 492));
    // The staged scene is the whole wave for the screenshot: clear the
    // spawn queue so "crystals left" counts only what is on screen.
    this.director.queue = [];
  }

  /** Stage the game-over screen with a real final score. */
  stageGameOver(opts) {
    this.startGame();
    this.score = opts.score ?? 2480;
    this.lives = 0;
    this.kills = opts.kills ?? 37;
    this.bestCombo = opts.combo ?? 3.5;
    this.director.wave = opts.wave ?? 4;
    this.state = 'gameover';
    this.saveBest();
  }

  saveBest() {
    if (this.score > this.best) {
      this.best = this.score;
      try { window.localStorage.setItem(BEST_KEY, String(this.best)); } catch (e) { /* storage unavailable */ }
    }
  }

  addScore(base) {
    const gained = Math.round(base * this.combo);
    this.score += gained;
    return gained;
  }

  collectShard(shard) {
    shard.dead = true;
    this.combo = Math.min(CONFIG.maxCombo, this.combo + CONFIG.comboStep);
    this.comboTimer = CONFIG.comboWindow;
    if (this.combo > this.bestCombo) this.bestCombo = this.combo;
    this.addScore(CONFIG.shardValue);
    this.sound.collect();
    if (this.combo >= 2) this.sound.comboUp();
    burst(this.particles, shard.x, shard.y, CONFIG.colors.shard, 8, 160);
  }

  destroyCrystal(e) {
    e.dead = true;
    this.kills++;
    this.addScore(e.value);
    this.sound.hit();
    burst(this.particles, e.x, e.y, e.kind === 'splinter' ? CONFIG.colors.crystalSmall : CONFIG.colors.crystal, 14, 220);
    // shards spill out — the harvest
    const n = e.kind === 'splinter' ? 1 : 2;
    for (let i = 0; i < n; i++) this.shards.push(makeShard(e.x + (Math.random() - 0.5) * 24, e.y));
    // splitters break into two splinters
    if (e.kind === 'splitter') {
      this.enemies.push(makeCrystal(e.x - 24, e.y, 'splinter', 90, this.wave));
      this.enemies.push(makeCrystal(e.x + 24, e.y, 'splinter', 90, this.wave));
    }
    // power-up drop
    if (Math.random() < CONFIG.powerupChance) {
      const kinds = ['triple', 'shield', 'rapid'];
      this.powerups.push(makePowerup(e.x, e.y, kinds[Math.floor(Math.random() * kinds.length)]));
    }
  }

  hurtPlayer() {
    if (this.time < this.player.invulnerableUntil) return;
    if (this.time < this.player.shieldUntil) {
      this.player.shieldUntil = 0;
      this.player.invulnerableUntil = this.time + 1.2;
      this.sound.hurt();
      burst(this.particles, this.player.x, this.player.y, CONFIG.colors.powerShield, 16, 260);
      return;
    }
    this.lives--;
    this.combo = 1;
    this.comboTimer = 0;
    this.shake = 0.35;
    this.sound.hurt();
    burst(this.particles, this.player.x, this.player.y, '#ff5e7a', 26, 320);
    if (this.lives <= 0) {
      this.state = 'gameover';
      this.sound.gameOver();
      this.saveBest();
    } else {
      this.player.invulnerableUntil = this.time + 2;
      this.player.x = CONFIG.width / 2;
      this.player.y = CONFIG.height - 90;
    }
  }

  fireBullets() {
    const p = this.player;
    const triple = this.time < p.tripleUntil;
    const spread = triple ? [-140, 0, 140] : [0];
    for (const vx of spread) this.bullets.push(makeBullet(p.x, p.y - 18, vx, -CONFIG.bulletSpeed));
    this.sound.shoot();
  }

  updatePlaying(dt) {
    const p = this.player;
    const input = this.input;

    // movement: mouse leads, keys nudge
    if (input.mouseMoved && input.mouseX !== null) {
      const dx = input.mouseX - p.x;
      const dy = input.mouseY - p.y;
      p.x += dx * Math.min(1, dt * 14);
      p.y += dy * Math.min(1, dt * 14);
      p.tilt = Math.max(-1, Math.min(1, dx / 60));
    }
    p.x += input.axisX() * CONFIG.playerSpeed * dt;
    p.y += input.axisY() * CONFIG.playerSpeed * dt;
    p.x = Math.max(20, Math.min(CONFIG.width - 20, p.x));
    p.y = Math.max(CONFIG.hudHeight + 24, Math.min(CONFIG.height - 24, p.y));

    // firing
    p.cooldown -= dt;
    if (input.firing && p.cooldown <= 0) {
      this.fireBullets();
      p.cooldown = this.time < p.rapidUntil ? CONFIG.rapidCooldown : CONFIG.fireCooldown;
    }

    // combo decay
    if (this.comboTimer > 0) {
      this.comboTimer -= dt;
      if (this.comboTimer <= 0) this.combo = 1;
    }

    // wave flow
    const stillSpawning = this.director.update(dt, this.enemies);
    if (!stillSpawning && this.enemies.length === 0) {
      if (this.waveClearTimer <= 0) {
        this.waveClearTimer = 1.6;
        this.score += CONFIG.waveClearBonus;
        this.sound.waveClear();
      }
      this.waveClearTimer -= dt;
      if (this.waveClearTimer <= 0) {
        this.director.startWave(this.wave + 1);
        this.banner = this.director.bannerText();
        this.bannerTimer = 2.2;
      }
    }
    if (this.bannerTimer > 0) this.bannerTimer -= dt;
    if (this.shake > 0) this.shake -= dt;

    // enemies
    for (const e of this.enemies) {
      e.t += dt;
      e.y += e.vy * dt;
      if (e.kind === 'zigzag') e.x = e.baseX + Math.sin(e.t * 3) * 70;
      if (e.kind === 'shooter') {
        e.shootTimer -= dt;
        if (e.shootTimer <= 0 && e.y > CONFIG.hudHeight && e.y < CONFIG.height * 0.6) {
          e.shootTimer = 1.6 + Math.random() * 0.8;
          const dx = p.x - e.x, dy = p.y - e.y;
          const len = Math.hypot(dx, dy) || 1;
          this.enemyBullets.push(makeEnemyBullet(e.x, e.y + e.radius, (dx / len) * CONFIG.enemyBulletSpeed, (dy / len) * CONFIG.enemyBulletSpeed));
        }
      }
      if (e.y > CONFIG.height + 40) e.dead = true; // slipped past: no life lost, but no points either
    }

    // bullets
    for (const b of this.bullets) {
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      if (b.y < CONFIG.hudHeight - 10 || b.x < -10 || b.x > CONFIG.width + 10) b.dead = true;
    }
    for (const b of this.enemyBullets) {
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      if (b.y > CONFIG.height + 10 || b.x < -10 || b.x > CONFIG.width + 10) b.dead = true;
    }

    // bullet vs crystal
    for (const b of this.bullets) {
      if (b.dead) continue;
      for (const e of this.enemies) {
        if (e.dead) continue;
        const dx = b.x - e.x, dy = b.y - e.y;
        if (dx * dx + dy * dy < (b.radius + e.radius) * (b.radius + e.radius)) {
          b.dead = true;
          e.hp--;
          if (e.hp <= 0) this.destroyCrystal(e);
          else this.sound.hit();
          break;
        }
      }
    }

    // shards fall and get collected
    for (const s of this.shards) {
      s.x += s.vx * dt;
      s.y += s.vy * dt;
      s.life -= dt;
      if (s.life <= 0 || s.y > CONFIG.height + 20) { s.dead = true; continue; }
      const dx = s.x - p.x, dy = s.y - p.y;
      if (dx * dx + dy * dy < (s.radius + p.radius + 6) * (s.radius + p.radius + 6)) this.collectShard(s);
    }

    // power-ups
    for (const pu of this.powerups) {
      pu.y += pu.vy * dt;
      pu.life -= dt;
      if (pu.life <= 0 || pu.y > CONFIG.height + 20) { pu.dead = true; continue; }
      const dx = pu.x - p.x, dy = pu.y - p.y;
      if (dx * dx + dy * dy < (pu.radius + p.radius + 6) * (pu.radius + p.radius + 6)) {
        pu.dead = true;
        this.sound.powerup();
        if (pu.kind === 'triple') this.player.tripleUntil = this.time + 8;
        if (pu.kind === 'shield') this.player.shieldUntil = this.time + 10;
        if (pu.kind === 'rapid') this.player.rapidUntil = this.time + 8;
        this.addScore(100);
        burst(this.particles, pu.x, pu.y, '#ffffff', 12, 200);
      }
    }

    // enemy vs player, enemy bullet vs player
    for (const e of this.enemies) {
      if (e.dead) continue;
      const dx = e.x - p.x, dy = e.y - p.y;
      if (dx * dx + dy * dy < (e.radius + p.radius - 4) * (e.radius + p.radius - 4)) {
        this.destroyCrystal(e);
        this.hurtPlayer();
      }
    }
    for (const b of this.enemyBullets) {
      if (b.dead) continue;
      const dx = b.x - p.x, dy = b.y - p.y;
      if (dx * dx + dy * dy < (b.radius + p.radius - 2) * (b.radius + p.radius - 2)) {
        b.dead = true;
        this.hurtPlayer();
      }
    }

    // sweep dead
    this.bullets = this.bullets.filter((b) => !b.dead);
    this.enemyBullets = this.enemyBullets.filter((b) => !b.dead);
    this.enemies = this.enemies.filter((e) => !e.dead);
    this.shards = this.shards.filter((s) => !s.dead);
    this.powerups = this.powerups.filter((u) => !u.dead);

    // particles
    for (const pt of this.particles) {
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
      pt.vx *= 0.98; pt.vy *= 0.98;
      pt.life -= dt;
      if (pt.life <= 0) pt.dead = true;
    }
    this.particles = this.particles.filter((pt) => !pt.dead);
  }

  handleKeys() {
    const input = this.input;
    if (input.wasPressed('m')) this.sound.toggleMute();
    if (this.state === 'title') {
      if (input.wasPressed('enter') || input.wasPressed(' ') || input.wasPressed('click')) this.startGame();
    } else if (this.state === 'playing') {
      if (input.wasPressed('p') || input.wasPressed('escape')) this.state = 'paused';
    } else if (this.state === 'paused') {
      if (input.wasPressed('p') || input.wasPressed('escape') || input.wasPressed('click')) this.state = 'playing';
    } else if (this.state === 'gameover') {
      if (input.wasPressed('r') || input.wasPressed('enter') || input.wasPressed('click')) this.startGame();
    }
    if (input.wasPressed('r') && this.state !== 'gameover' && this.state !== 'title') this.startGame();
  }

  update(dt) {
    this.time += dt;
    this.handleKeys();
    if (this.state === 'playing') this.updatePlaying(dt);
    this.input.endFrame();
  }

  render() {
    const r = this.renderer;
    r.drawBackground(this.state === 'playing' ? 1 / 60 : 1 / 120, this.time);
    const ctx = r.ctx;
    ctx.save();
    if (this.shake > 0) ctx.translate((Math.random() - 0.5) * 8, (Math.random() - 0.5) * 8);
    if (this.state === 'title') {
      r.drawTitle(this.best);
    } else {
      r.drawBullets(this.bullets, this.enemyBullets);
      for (const pu of this.powerups) r.drawPowerup(pu, this.time);
      for (const s of this.shards) r.drawShard(s);
      for (const e of this.enemies) r.drawCrystal(e, this.time);
      if (this.state !== 'gameover') r.drawPlayer(this.player, this.time);
      r.drawParticles(this.particles);
      r.drawHud({ score: this.score, lives: this.lives, wave: this.wave, best: this.best, combo: this.combo, comboTimer: this.comboTimer, enemiesLeft: this.enemiesLeft });
      if (this.bannerTimer > 0 && this.state === 'playing') r.drawWaveBanner(this.banner);
      if (this.state === 'paused') r.drawPause();
      if (this.state === 'gameover') r.drawGameOver({ score: this.score, best: this.best, wave: this.wave, bestCombo: this.bestCombo, kills: this.kills });
    }
    ctx.restore();
  }
}
