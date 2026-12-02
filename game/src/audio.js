// audio.js — tiny WebAudio bleeps, synthesized in code. No audio files,
// no network. Created lazily on the first user gesture so browsers allow it.

export class SoundBank {
  constructor() {
    this.ctx = null;
    this.muted = false;
  }

  ensure() {
    if (!this.ctx) {
      try {
        const AC = window.AudioContext || window.webkitAudioContext;
        this.ctx = new AC();
      } catch (e) {
        this.ctx = null;
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume();
  }

  toggleMute() {
    this.muted = !this.muted;
    return this.muted;
  }

  /** One short oscillator blip. freq slides to freqEnd over `dur` seconds. */
  blip(freq, freqEnd, dur, type, vol) {
    if (!this.ctx || this.muted) return;
    try {
      const t = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = type || 'square';
      osc.frequency.setValueAtTime(freq, t);
      if (freqEnd && freqEnd !== freq) osc.frequency.exponentialRampToValueAtTime(Math.max(1, freqEnd), t + dur);
      gain.gain.setValueAtTime(vol || 0.08, t);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(t);
      osc.stop(t + dur + 0.02);
    } catch (e) { /* audio is cosmetic; never break the game */ }
  }

  shoot() { this.blip(720, 340, 0.07, 'square', 0.045); }
  hit() { this.blip(240, 90, 0.09, 'sawtooth', 0.07); }
  collect() { this.blip(880, 1320, 0.09, 'sine', 0.09); }
  comboUp() { this.blip(660, 1980, 0.14, 'sine', 0.09); }
  powerup() { this.blip(440, 880, 0.18, 'triangle', 0.1); }
  hurt() { this.blip(180, 55, 0.3, 'sawtooth', 0.12); }
  waveClear() { this.blip(523, 1046, 0.35, 'triangle', 0.1); }
  gameOver() { this.blip(392, 98, 0.7, 'sawtooth', 0.1); }
}
