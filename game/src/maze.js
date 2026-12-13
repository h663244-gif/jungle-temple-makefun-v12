// Maze carving only: a recursive-backtracker temple floor plan, braided with
// extra loops so a collapsed rope bridge never strands the explorer.
import { shuffleRng } from './rng.js';

export const WALL = 1;
export const FLOOR = 0;
const DIRS = [[2, 0], [-2, 0], [0, 2], [0, -2]];

export function generateMaze(cols, rows, random) {
  const grid = [];
  for (let y = 0; y < rows; y += 1) grid.push(new Array(cols).fill(WALL));
  const stack = [[1, 1]];
  grid[1][1] = FLOOR;
  while (stack.length > 0) {
    const [cx, cy] = stack[stack.length - 1];
    const options = [];
    for (const [dx, dy] of DIRS) {
      const nx = cx + dx; const ny = cy + dy;
      if (nx > 0 && nx < cols - 1 && ny > 0 && ny < rows - 1 && grid[ny][nx] === WALL) options.push([dx, dy]);
    }
    if (options.length === 0) { stack.pop(); continue; }
    const [dx, dy] = options[Math.floor(random() * options.length)];
    grid[cy + dy / 2][cx + dx / 2] = FLOOR;
    grid[cy + dy][cx + dx] = FLOOR;
    stack.push([cx + dx, cy + dy]);
  }
  braidLoops(grid, cols, rows, random);
  return grid;
}

function braidLoops(grid, cols, rows, random) {
  const deadEnds = [];
  for (let y = 1; y < rows - 1; y += 1) {
    for (let x = 1; x < cols - 1; x += 1) {
      if (grid[y][x] !== FLOOR) continue;
      let open = 0;
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (grid[y + dy][x + dx] === FLOOR) open += 1;
      if (open === 1) deadEnds.push([x, y]);
    }
  }
  shuffleRng(deadEnds, random);
  for (const [x, y] of deadEnds) {
    if (random() > 0.45) continue;
    const walls = [];
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const wx = x + dx; const wy = y + dy;
      const bx = x + dx * 2; const by = y + dy * 2;
      if (bx > 0 && bx < cols - 1 && by > 0 && by < rows - 1 && grid[wy][wx] === WALL && grid[by][bx] === FLOOR) walls.push([wx, wy]);
    }
    if (walls.length > 0) {
      const [wx, wy] = walls[Math.floor(random() * walls.length)];
      grid[wy][wx] = FLOOR;
    }
  }
}

export function floorCells(grid, cols, rows) {
  const cells = [];
  for (let y = 1; y < rows - 1; y += 1) for (let x = 1; x < cols - 1; x += 1) if (grid[y][x] === FLOOR) cells.push([x, y]);
  return cells;
}

// Breadth-first distances over floor cells, skipping any blocked key set.
export function distancesFrom(grid, cols, rows, start, blocked) {
  const dist = new Map();
  const queue = [start];
  dist.set(start[0] + ',' + start[1], 0);
  while (queue.length > 0) {
    const [x, y] = queue.shift();
    const d = dist.get(x + ',' + y);
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = x + dx; const ny = y + dy;
      if (nx < 0 || nx >= cols || ny < 0 || ny >= rows || grid[ny][nx] !== FLOOR) continue;
      if (blocked && blocked.has(nx + ',' + ny)) continue;
      const key = nx + ',' + ny;
      if (!dist.has(key)) { dist.set(key, d + 1); queue.push([nx, ny]); }
    }
  }
  return dist;
}

export function shortestPath(grid, cols, rows, start, goal, blocked) {
  const prev = new Map();
  const queue = [start];
  const seen = new Set([start[0] + ',' + start[1]]);
  while (queue.length > 0) {
    const [x, y] = queue.shift();
    if (x === goal[0] && y === goal[1]) break;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = x + dx; const ny = y + dy;
      if (nx < 0 || nx >= cols || ny < 0 || ny >= rows || grid[ny][nx] !== FLOOR) continue;
      if (blocked && blocked.has(nx + ',' + ny)) continue;
      const key = nx + ',' + ny;
      if (!seen.has(key)) { seen.add(key); prev.set(key, [x, y]); queue.push([nx, ny]); }
    }
  }
  const path = [];
  let cur = goal;
  const goalKey = goal[0] + ',' + goal[1];
  if (!seen.has(goalKey)) return path;
  while (!(cur[0] === start[0] && cur[1] === start[1])) {
    path.unshift(cur);
    cur = prev.get(cur[0] + ',' + cur[1]);
  }
  path.unshift(start);
  return path;
}
