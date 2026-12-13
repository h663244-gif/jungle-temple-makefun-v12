// Drawing only: the temple floor, vines, flood water, dials, gates,
// bridges, shards, the golden exit and the explorer. Unexplored cells
// stay dim so the map the player has earned reads at a glance.
import { PALETTE, FONT } from './config.js';
import { hashCell } from './rng.js';
import { dialAt } from './dials.js';
import { FLOOR } from './maze.js';

export function createRenderer(canvas) {
  const context = canvas.getContext('2d');
  const W = canvas.width; const H = canvas.height;

  function geometry(level) {
    const cell = Math.floor(Math.min(W / level.cols, H / level.rows));
    const ox = Math.floor((W - cell * level.cols) / 2);
    const oy = Math.floor((H - cell * level.rows) / 2);
    return { cell, ox, oy };
  }
  function cellAt(level, fracX, fracY) {
    const { cell, ox, oy } = geometry(level);
    const px = (fracX / 1000) * W; const py = (fracY / 1000) * H;
    return [Math.floor((px - ox) / cell), Math.floor((py - oy) / cell)];
  }
  function drawText(value, x, y, size, color, align) {
    context.font = `${size}px ${FONT}`;
    context.fillStyle = color;
    context.textAlign = align || 'left';
    context.textBaseline = 'middle';
    context.fillText(value, x, y);
  }
  function drawCellBackground(level, state, geo) {
    const { cell, ox, oy } = geo;
    context.fillStyle = '#08170e';
    context.fillRect(0, 0, W, H);
    for (let y = 0; y < level.rows; y += 1) {
      for (let x = 0; x < level.cols; x += 1) {
        const px = ox + x * cell; const py = oy + y * cell;
        const explored = state.explored.has(x + ',' + y);
        const isFloor = level.grid[y][x] === FLOOR;
        if (isFloor) {
          const wet = level.flood.some(([fx, fy]) => fx === x && fy === y);
          context.fillStyle = wet ? PALETTE.floorWet : ((x + y) % 2 === 0 ? PALETTE.floorA : PALETTE.floorB);
          context.fillRect(px, py, cell, cell);
          context.strokeStyle = 'rgba(20,32,20,0.35)';
          context.lineWidth = 1;
          context.strokeRect(px + 0.5, py + 0.5, cell - 1, cell - 1);
        } else {
          context.fillStyle = PALETTE.wall;
          context.fillRect(px, py, cell, cell);
          context.fillStyle = PALETTE.wallTop;
          context.fillRect(px + 2, py + 2, cell - 4, Math.max(3, cell * 0.22));
          context.strokeStyle = PALETTE.wallEdge;
          context.strokeRect(px + 0.5, py + 0.5, cell - 1, cell - 1);
        }
        if (!explored) {
          context.fillStyle = isFloor ? 'rgba(6,14,8,0.52)' : 'rgba(6,14,8,0.30)';
          context.fillRect(px, py, cell, cell);
        }
      }
    }
  }
  function drawVines(level, state, geo) {
    const { cell, ox, oy } = geo;
    for (let y = 0; y < level.rows; y += 1) {
      for (let x = 0; x < level.cols; x += 1) {
        if (level.grid[y][x] === FLOOR) continue;
        const h = hashCell(x, y, 7);
        if (h < 0.45) continue;
        const px = ox + x * cell; const py = oy + y * cell;
        context.strokeStyle = h > 0.75 ? PALETTE.vine : PALETTE.vineDark;
        context.lineWidth = Math.max(2, cell * 0.09);
        context.beginPath();
        context.moveTo(px + cell * 0.2, py + 2);
        context.quadraticCurveTo(px + cell * (0.3 + h * 0.4), py + cell * 0.5, px + cell * 0.7, py + cell - 2);
        context.stroke();
        context.fillStyle = PALETTE.vine;
        context.beginPath();
        context.arc(px + cell * 0.65, py + cell * 0.35, Math.max(2, cell * 0.08), 0, Math.PI * 2);
        context.fill();
      }
    }
  }
  function drawFlood(level, state, geo, phase) {
    const { cell, ox, oy } = geo;
    for (const [x, y] of level.flood) {
      const px = ox + x * cell; const py = oy + y * cell;
      if (phase === 'flood') {
        context.fillStyle = 'rgba(63,127,168,0.75)';
        context.fillRect(px, py, cell, cell);
        context.strokeStyle = PALETTE.waterDeep;
        context.beginPath();
        context.moveTo(px + 3, py + cell * 0.4);
        context.lineTo(px + cell - 3, py + cell * 0.4);
        context.moveTo(px + 3, py + cell * 0.65);
        context.lineTo(px + cell - 3, py + cell * 0.65);
        context.stroke();
      } else if (phase === 'rain') {
        context.fillStyle = 'rgba(63,127,168,0.30)';
        context.fillRect(px, py, cell, cell);
      }
    }
    if (phase === 'flood' || phase === 'rain') {
      context.strokeStyle = 'rgba(159,196,216,0.5)';
      context.lineWidth = 1;
      const t = Math.floor(performance.now() / 90) % 5;
      for (let i = 0; i < 26; i += 1) {
        const rx = ((i * 173 + t * 11) % W);
        const ry = ((i * 97 + t * 31) % H);
        context.beginPath();
        context.moveTo(rx, ry);
        context.lineTo(rx - 4, ry + 10);
        context.stroke();
      }
    }
  }
  function drawBridges(level, state, geo) {
    const { cell, ox, oy } = geo;
    for (const [x, y] of level.bridges) {
      if (state.collapsed.has(x + ',' + y)) continue;
      const px = ox + x * cell; const py = oy + y * cell;
      context.fillStyle = PALETTE.bridge;
      context.fillRect(px + 2, py + cell * 0.25, cell - 4, cell * 0.5);
      context.strokeStyle = PALETTE.bridgeEdge;
      context.lineWidth = 2;
      for (let i = 1; i <= 3; i += 1) {
        context.beginPath();
        context.moveTo(px + 2 + (i * (cell - 4)) / 4, py + cell * 0.25);
        context.lineTo(px + 2 + (i * (cell - 4)) / 4, py + cell * 0.75);
        context.stroke();
      }
    }
  }
  function drawGates(level, state, geo, open) {
    const { cell, ox, oy } = geo;
    for (const [x, y] of level.gates) {
      const px = ox + x * cell; const py = oy + y * cell;
      if (open) {
        context.fillStyle = 'rgba(242,201,76,0.25)';
        context.fillRect(px, py, cell, cell);
      } else {
        context.fillStyle = '#4a4a3a';
        context.fillRect(px + 2, py + 2, cell - 4, cell - 4);
        context.strokeStyle = PALETTE.goldDim;
        context.lineWidth = 2;
        context.strokeRect(px + 5, py + 5, cell - 10, cell - 10);
        drawText('✦', px + cell / 2, py + cell / 2 + 1, Math.floor(cell * 0.5), PALETTE.gold, 'center');
      }
    }
  }
  function drawDials(level, state, geo) {
    const { cell, ox, oy } = geo;
    level.dials.forEach(([x, y], i) => {
      const px = ox + x * cell; const py = oy + y * cell;
      const lit = i < state.dialPosition;
      const next = i === state.dialPosition;
      context.beginPath();
      context.arc(px + cell / 2, py + cell / 2, cell * 0.36, 0, Math.PI * 2);
      context.fillStyle = lit ? PALETTE.gold : '#5b5a48';
      context.fill();
      context.strokeStyle = next ? '#ffffff' : PALETTE.goldDim;
      context.lineWidth = next ? 3 : 2;
      context.stroke();
      drawText(String(i + 1), px + cell / 2, py + cell / 2 + 1, Math.floor(cell * 0.42), lit ? '#3a2c00' : PALETTE.text, 'center');
    });
  }
  function drawShards(level, state, geo) {
    const { cell, ox, oy } = geo;
    level.shards.forEach(([x, y], i) => {
      if (state.shardTaken[i]) return;
      const px = ox + x * cell; const py = oy + y * cell;
      const cx = px + cell / 2; const cy = py + cell / 2;
      const r = cell * 0.26;
      context.fillStyle = PALETTE.gold;
      context.beginPath();
      context.moveTo(cx, cy - r); context.lineTo(cx + r * 0.7, cy); context.lineTo(cx, cy + r); context.lineTo(cx - r * 0.7, cy);
      context.closePath(); context.fill();
      context.fillStyle = '#fff6c9';
      context.beginPath();
      context.moveTo(cx, cy - r * 0.55); context.lineTo(cx + r * 0.3, cy - r * 0.1); context.lineTo(cx, cy + r * 0.2);
      context.closePath(); context.fill();
    });
  }
  function drawExit(level, state, geo, open) {
    const { cell, ox, oy } = geo;
    const [x, y] = level.exit;
    const px = ox + x * cell; const py = oy + y * cell;
    const pulse = 0.5 + 0.5 * Math.sin(performance.now() / 350);
    context.fillStyle = open ? `rgba(255,217,77,${0.25 + pulse * 0.3})` : 'rgba(242,201,76,0.15)';
    context.fillRect(px - 2, py - 2, cell + 4, cell + 4);
    context.fillStyle = open ? PALETTE.exitGlow : PALETTE.goldDim;
    context.beginPath();
    context.arc(px + cell / 2, py + cell * 0.42, cell * 0.30, Math.PI, 0);
    context.fill();
    context.fillRect(px + cell * 0.2, py + cell * 0.42, cell * 0.6, cell * 0.5);
    context.fillStyle = '#2c2200';
    context.fillRect(px + cell * 0.32, py + cell * 0.5, cell * 0.36, cell * 0.42);
    drawText('EXIT', px + cell / 2, py + cell * 0.16, Math.max(9, Math.floor(cell * 0.24)), open ? '#fff6c9' : PALETTE.gold, 'center');
  }
  function drawPlayer(state, geo) {
    const { cell, ox, oy } = geo;
    const px = ox + state.player.x * cell; const py = oy + state.player.y * cell;
    const cx = px + cell / 2; const cy = py + cell / 2;
    context.fillStyle = 'rgba(0,0,0,0.35)';
    context.beginPath();
    context.ellipse(cx, cy + cell * 0.32, cell * 0.3, cell * 0.12, 0, 0, Math.PI * 2);
    context.fill();
    context.fillStyle = PALETTE.player;
    context.beginPath();
    context.arc(cx, cy + cell * 0.05, cell * 0.26, 0, Math.PI * 2);
    context.fill();
    context.fillStyle = PALETTE.playerHat;
    context.beginPath();
    context.ellipse(cx, cy - cell * 0.14, cell * 0.32, cell * 0.11, 0, 0, Math.PI * 2);
    context.fill();
    context.fillRect(cx - cell * 0.16, cy - cell * 0.34, cell * 0.32, cell * 0.2);
  }
  function drawHint(state, geo) {
    if (!state.hint || state.hint.length === 0) return;
    const { cell, ox, oy } = geo;
    context.fillStyle = 'rgba(255,246,201,0.85)';
    const steps = state.hint.slice(0, 14);
    for (const step of steps) {
      if (step.wait) continue;
      const px = ox + (state.player.x + step.dx) * cell; const py = oy + (state.player.y + step.dy) * cell;
      context.beginPath();
      context.arc(px + cell / 2, py + cell / 2, Math.max(2, cell * 0.08), 0, Math.PI * 2);
      context.fill();
      break;
    }
  }
  function draw(world, phase, open) {
    const state = world.state;
    const level = state.level;
    const geo = geometry(level);
    drawCellBackground(level, state, geo);
    drawVines(level, state, geo);
    drawFlood(level, state, geo, phase);
    drawBridges(level, state, geo);
    drawGates(level, state, geo, open);
    drawDials(level, state, geo);
    drawShards(level, state, geo);
    drawExit(level, state, geo, open);
    drawHint(state, geo);
    drawPlayer(state, geo);
    void dialAt;
  }
  return { draw, cellAt, geometry };
}
