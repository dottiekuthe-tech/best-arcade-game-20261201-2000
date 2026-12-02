// config.js — every tuning number for NOVA HARVEST in one place.
// One rule, learned in ten seconds: blast the falling crystals, catch the
// shards they drop. Risk pays: shards fade fast, and combos multiply.

export const CONFIG = {
  width: 960,
  height: 640,
  hudHeight: 54,
  playerSpeed: 420,
  playerRadius: 16,
  maxLives: 3,
  bulletSpeed: 640,
  bulletRadius: 4,
  fireCooldown: 0.16,
  rapidCooldown: 0.07,
  shardFallSpeed: 70,
  shardLife: 4.5,
  shardValue: 25,
  crystalValue: 50,
  smallCrystalValue: 30,
  comboWindow: 3.0,
  comboStep: 0.5,
  maxCombo: 5,
  powerupChance: 0.14,
  powerupFallSpeed: 90,
  waveClearBonus: 150,
  enemyBulletSpeed: 230,
  colors: {
    bgTop: '#0b1030',
    bgBottom: '#05060f',
    score: '#ffd75e',
    lives: '#ff5e7a',
    wave: '#6ee7ff',
    combo: '#ff9f43',
    player: '#6ee7ff',
    playerCore: '#ffffff',
    bullet: '#ffe066',
    shard: '#ffd75e',
    crystal: '#b06eff',
    crystalSmall: '#ff7ad9',
    shooter: '#ff5e5e',
    zigzag: '#4dff9d',
    powerTriple: '#ff9f43',
    powerShield: '#6ee7ff',
    powerRapid: '#ff5e7a',
  },
};

/** Wave tuning: later waves spawn more, faster, tougher crystals. */
export function waveTuning(wave) {
  return {
    count: 6 + wave * 3,
    spawnInterval: Math.max(0.35, 1.15 - wave * 0.09),
    speed: 52 + wave * 11,
    shooterChance: Math.min(0.45, 0.08 + wave * 0.05),
    zigzagChance: Math.min(0.4, 0.1 + wave * 0.04),
    splitterChance: Math.min(0.35, 0.05 + wave * 0.04),
    hpBonus: wave >= 5 ? 1 : 0,
  };
}
