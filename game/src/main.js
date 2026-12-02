// main.js — bootstrap: create the game, run the frame loop, and surface
// any load error on the canvas so a broken build is visible, not silent.

import { Game } from './game.js';

const canvas = document.getElementById('game');
const game = new Game(canvas);

let last = performance.now();

function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  try {
    game.update(dt);
    game.render();
  } catch (err) {
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#20060a';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = '#ff8a8a';
    ctx.font = '16px monospace';
    ctx.fillText('Error: ' + err.message, 20, 40);
  }
  requestAnimationFrame(frame);
}

requestAnimationFrame(frame);
