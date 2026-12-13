// The filling map: only cells the explorer has seen are drawn, so the
// minimap grows with every step. Unexplored temple stays black.
import { PALETTE } from './config.js';
import { FLOOR } from './maze.js';

export function drawMinimap(canvas, world) {
  const context = canvas.getContext('2d');
  const state = world.state;
  const level = state.level;
  const W = canvas.width; const H = canvas.height;
  context.fillStyle = '#050d07';
  context.fillRect(0, 0, W, H);
  const cellW = W / level.cols; const cellH = H / level.rows;
  for (let y = 0; y < level.rows; y += 1) {
    for (let x = 0; x < level.cols; x += 1) {
      if (!state.explored.has(x + ',' + y)) continue;
      if (level.grid[y][x] === FLOOR) context.fillStyle = '#7d8f66';
      else context.fillStyle = '#33402f';
      context.fillRect(x * cellW, y * cellH, cellW + 0.5, cellH + 0.5);
    }
  }
  for (const [x, y] of level.flood) {
    if (!state.explored.has(x + ',' + y)) continue;
    context.fillStyle = 'rgba(63,127,168,0.8)';
    context.fillRect(x * cellW, y * cellH, cellW, cellH);
  }
  for (const [x, y] of level.dials) {
    if (!state.explored.has(x + ',' + y)) continue;
    context.fillStyle = PALETTE.gold;
    context.fillRect(x * cellW + cellW * 0.25, y * cellH + cellH * 0.25, cellW * 0.5, cellH * 0.5);
  }
  if (state.explored.has(level.exit[0] + ',' + level.exit[1])) {
    context.fillStyle = PALETTE.exitGlow;
    context.fillRect(level.exit[0] * cellW, level.exit[1] * cellH, cellW, cellH);
  }
  context.fillStyle = '#ffffff';
  context.beginPath();
  context.arc((state.player.x + 0.5) * cellW, (state.player.y + 0.5) * cellH, Math.max(3, cellW * 0.35), 0, Math.PI * 2);
  context.fill();
  context.strokeStyle = PALETTE.playerHat;
  context.lineWidth = 2;
  context.stroke();
}
