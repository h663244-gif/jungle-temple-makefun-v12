// The temple's rules and state, with no drawing and no browser in it:
// movement, stone dials and gates, monsoon flooding, collapsing rope
// bridges, idol shards, the golden exit, explored map, and the search
// that proves every level solvable and steers the autopilot.
import { HEARTS, LEVELS, MONSOON, STEP_SECONDS } from './config.js';
import { createRng, shuffleRng } from './rng.js';
import { applyDialStep, dialAt, gatesOpen } from './dials.js';
import { distancesFrom, floorCells, generateMaze, shortestPath, FLOOR } from './maze.js';

const TICKS_PER_CYCLE = Math.round(MONSOON.cycle / STEP_SECONDS);
const FLOOD_FIRST_TICK = Math.round(MONSOON.warnUntil / STEP_SECONDS);
const DIRS = [[1, 0], [-1, 0], [0, 1], [0, -1]];
const MAX_SEARCH = 400000;

function keyOf(x, y) { return x + ',' + y; }
export function tickOf(elapsed) {
  return Math.floor(elapsed / STEP_SECONDS) % TICKS_PER_CYCLE;
}
export function phaseOf(elapsed) {
  const seconds = elapsed % MONSOON.cycle;
  if (seconds < MONSOON.dryUntil) return 'dry';
  if (seconds < MONSOON.warnUntil) return 'rain';
  return 'flood';
}
export function secondsToPhase(elapsed) {
  const seconds = elapsed % MONSOON.cycle;
  if (seconds < MONSOON.dryUntil) return MONSOON.dryUntil - seconds;
  if (seconds < MONSOON.warnUntil) return MONSOON.warnUntil - seconds;
  return MONSOON.floodUntil - seconds;
}

// ---- level construction: place dials, shards, gates, bridges and flood
// cells, then prove the level with the same search the autopilot uses. ----
function buildLevel(seed, levelIndex) {
  const spec = LEVELS[levelIndex];
  for (let attempt = 0; attempt < 120; attempt += 1) {
    const random = createRng(seed * 1000003 + levelIndex * 9176 + attempt * 7919 + 13);
    const grid = generateMaze(spec.cols, spec.rows, random);
    const start = [1, 1];
    const dist = distancesFrom(grid, spec.cols, spec.rows, start, null);
    let exit = start; let best = -1;
    for (const [x, y] of floorCells(grid, spec.cols, spec.rows)) {
      const d = dist.get(keyOf(x, y)) ?? -1;
      if (d > best) { best = d; exit = [x, y]; }
    }
    const path = shortestPath(grid, spec.cols, spec.rows, start, exit, null);
    if (path.length < 14) continue;
    const gateCells = [];
    const gateIdx = [Math.floor(path.length * 0.62), Math.floor(path.length * 0.84)];
    for (const i of gateIdx) {
      const cell = path[i];
      if (cell && !(cell[0] === start[0] && cell[1] === start[1]) && !(cell[0] === exit[0] && cell[1] === exit[1])) gateCells.push(cell);
    }
    const blocked = new Set(gateCells.map(([x, y]) => keyOf(x, y)));
    const gated = distancesFrom(grid, spec.cols, spec.rows, start, blocked);
    const reachable = floorCells(grid, spec.cols, spec.rows).filter(([x, y]) => gated.has(keyOf(x, y)));
    const taken = new Set([keyOf(start[0], start[1]), keyOf(exit[0], exit[1]), ...blocked]);
    const dials = [];
    const byNear = [...reachable].sort((a, b) => (gated.get(keyOf(a[0], a[1])) - gated.get(keyOf(b[0], b[1]))));
    for (const [x, y] of byNear) {
      if (dials.length >= spec.dials) break;
      if (taken.has(keyOf(x, y))) continue;
      if ((gated.get(keyOf(x, y)) ?? 0) < 5) continue;
      if (dials.some(([dx, dy]) => Math.abs(dx - x) + Math.abs(dy - y) < 4)) continue;
      dials.push([x, y]); taken.add(keyOf(x, y));
    }
    if (dials.length < spec.dials) continue;
    const shards = [];
    const byFar = [...reachable].sort((a, b) => (gated.get(keyOf(b[0], b[1])) - gated.get(keyOf(a[0], a[1]))));
    for (const [x, y] of byFar) {
      if (shards.length >= spec.shards) break;
      if (taken.has(keyOf(x, y))) continue;
      if ((gated.get(keyOf(x, y)) ?? 0) < 8) continue;
      if (shards.some(([sx, sy]) => Math.abs(sx - x) + Math.abs(sy - y) < 5)) continue;
      shards.push([x, y]); taken.add(keyOf(x, y));
    }
    if (shards.length < spec.shards) continue;
    const bridges = [];
    for (const [x, y] of shuffleRng([...reachable], random)) {
      if (bridges.length >= spec.bridges) break;
      if (taken.has(keyOf(x, y))) continue;
      let open = 0;
      for (const [dx, dy] of DIRS) if (grid[y + dy] && grid[y + dy][x + dx] === FLOOR) open += 1;
      if (open < 2) continue;
      bridges.push([x, y]); taken.add(keyOf(x, y));
    }
    if (bridges.length < spec.bridges) continue;
    const floodCells = [];
    const floodPool = shuffleRng(reachable.filter(([x, y]) => !taken.has(keyOf(x, y))), random);
    const floodCount = Math.floor(floodPool.length * spec.floodRatio);
    for (let i = 0; i < floodCount; i += 1) floodCells.push(floodPool[i]);
    const level = { grid, cols: spec.cols, rows: spec.rows, start, exit, dials, gates: gateCells, bridges, flood: floodCells, shards };
    if (solveLevel(level).length > 0) return level;
  }
  // Fallback: no gates, bridges or flood — a plain braided maze, which the
  // same search always solves, so a level is never handed out unsolvable.
  const random = createRng(seed * 1000003 + levelIndex * 9176 + 99991);
  const grid = generateMaze(spec.cols, spec.rows, random);
  const start = [1, 1];
  const dist = distancesFrom(grid, spec.cols, spec.rows, start, null);
  let exit = start; let best = -1;
  for (const [x, y] of floorCells(grid, spec.cols, spec.rows)) {
    const d = dist.get(keyOf(x, y)) ?? -1;
    if (d > best) { best = d; exit = [x, y]; }
  }
  const dials = []; const shards = [];
  const cells = [...floorCells(grid, spec.cols, spec.rows)].sort((a, b) => (dist.get(keyOf(b[0], b[1])) ?? 0) - (dist.get(keyOf(a[0], a[1])) ?? 0));
  for (const [x, y] of cells) {
    if (dials.length < spec.dials && (dist.get(keyOf(x, y)) ?? 0) >= 5) dials.push([x, y]);
    else if (shards.length < spec.shards && (dist.get(keyOf(x, y)) ?? 0) >= 8) shards.push([x, y]);
    if (dials.length >= spec.dials && shards.length >= spec.shards) break;
  }
  return { grid, cols: spec.cols, rows: spec.rows, start, exit, dials, gates: [], bridges: [], flood: [], shards };
}

// ---- the search: breadth-first over position, dial order, shards held,
// collapsed bridges and monsoon tick. A wait action advances the tick. ----
function searchLevel(level, startPos, startDial, startMask, startCollapsed, startTick, goalPos) {
  const bridgeBit = new Map(level.bridges.map(([x, y], i) => [keyOf(x, y), i]));
  const gateSet = new Set(level.gates.map(([x, y]) => keyOf(x, y)));
  const floodSet = new Set(level.flood.map(([x, y]) => keyOf(x, y)));
  const shardBit = new Map(level.shards.map(([x, y], i) => [keyOf(x, y), i]));
  const allMask = (1 << level.shards.length) - 1;
  const startKey = [startPos[0], startPos[1], startDial, startMask, startCollapsed, startTick].join(',');
  const seen = new Set([startKey]);
  const prev = new Map();
  const queue = [{ x: startPos[0], y: startPos[1], dial: startDial, mask: startMask, collapsed: startCollapsed, tick: startTick }];
  let head = 0; let expanded = 0;
  function goalReached(node) {
    if (goalPos) return node.x === goalPos[0] && node.y === goalPos[1];
    return node.x === level.exit[0] && node.y === level.exit[1] && node.dial >= level.dials.length && node.mask === allMask;
  }
  function nodeKey(n) { return [n.x, n.y, n.dial, n.mask, n.collapsed, n.tick].join(','); }
  function passable(nx, ny, node) {
    if (nx < 0 || nx >= level.cols || ny < 0 || ny >= level.rows) return false;
    if (level.grid[ny][nx] !== FLOOR) return false;
    const k = keyOf(nx, ny);
    if (gateSet.has(k) && !gatesOpen(node.dial, level.dials.length)) return false;
    const bit = bridgeBit.get(k);
    if (bit !== undefined && (node.collapsed & (1 << bit))) return false;
    if (floodSet.has(k) && node.tick >= FLOOD_FIRST_TICK) return false;
    if (nx === level.exit[0] && ny === level.exit[1] && !goalPos) {
      if (!(node.dial >= level.dials.length && node.mask === allMask)) return false;
    }
    return true;
  }
  while (head < queue.length && expanded < MAX_SEARCH) {
    const node = queue[head]; head += 1; expanded += 1;
    if (goalReached(node)) {
      const actions = [];
      let cur = nodeKey(node);
      while (prev.has(cur)) {
        const step = prev.get(cur);
        actions.unshift(step.action);
        cur = step.from;
      }
      return actions;
    }
    const neighbours = [];
    for (const [dx, dy] of DIRS) {
      const nx = node.x + dx; const ny = node.y + dy;
      if (!passable(nx, ny, node)) continue;
      let collapsed = node.collapsed;
      const leavingBit = bridgeBit.get(keyOf(node.x, node.y));
      if (leavingBit !== undefined) collapsed = collapsed | (1 << leavingBit);
      let dial = node.dial; let mask = node.mask;
      const di = dialAt(level.dials, nx, ny);
      if (di >= 0) dial = applyDialStep(di, node.dial, level.dials.length).position;
      const sb = shardBit.get(keyOf(nx, ny));
      if (sb !== undefined) mask = mask | (1 << sb);
      neighbours.push({ x: nx, y: ny, dial, mask, collapsed, tick: node.tick, action: { dx, dy, wait: false } });
    }
    const nearFlood = DIRS.some(([dx, dy]) => floodSet.has(keyOf(node.x + dx, node.y + dy)));
    if (nearFlood) {
      neighbours.push({ x: node.x, y: node.y, dial: node.dial, mask: node.mask, collapsed: node.collapsed, tick: (node.tick + 1) % TICKS_PER_CYCLE, action: { dx: 0, dy: 0, wait: true } });
    }
    for (const next of neighbours) {
      const k = nodeKey(next);
      if (seen.has(k)) continue;
      seen.add(k);
      prev.set(k, { from: nodeKey(node), action: next.action });
      queue.push(next);
    }
  }
  return [];
}

function solveLevel(level) {
  return searchLevel(level, level.start, 0, 0, 0, 0, null);
}

export function createWorld(seed) {
  const state = {
    seed, levelIndex: 0, level: null, player: { x: 1, y: 1 }, hearts: HEARTS,
    dialPosition: 0, shardTaken: [], moves: 0, elapsed: 0, won: false, lost: false,
    collapsed: new Set(), explored: new Set(), message: '', lastEvent: 'start',
    floodHits: 0, dialResets: 0, hint: null, levelWins: 0,
  };

  function loadLevel(index) {
    state.levelIndex = index;
    state.level = buildLevel(seed, index);
    state.player = { x: state.level.start[0], y: state.level.start[1] };
    state.hearts = HEARTS;
    state.dialPosition = 0;
    state.shardTaken = state.level.shards.map(() => false);
    state.moves = 0; state.elapsed = 0; state.won = false; state.lost = false;
    state.collapsed = new Set(); state.explored = new Set();
    state.message = 'Find the idol shards. Light the stone dials in order.';
    state.lastEvent = 'start'; state.floodHits = 0; state.dialResets = 0; state.hint = null;
    revealAround();
  }

  function revealAround() {
    const { x, y } = state.player;
    for (let dy = -2; dy <= 2; dy += 1) for (let dx = -2; dx <= 2; dx += 1) {
      if (Math.abs(dx) + Math.abs(dy) > 2) continue;
      const nx = x + dx; const ny = y + dy;
      if (nx >= 0 && nx < state.level.cols && ny >= 0 && ny < state.level.rows) state.explored.add(keyOf(nx, ny));
    }
  }

  function exploredPercent() {
    return Math.floor((state.explored.size / (state.level.cols * state.level.rows)) * 100);
  }

  function shardsGot() { return state.shardTaken.filter(Boolean).length; }

  function isFloodedNow(x, y) {
    return state.level.flood.some(([fx, fy]) => fx === x && fy === y) && phaseOf(state.elapsed) === 'flood';
  }

  function tick(dt) {
    if (state.won || state.lost) return;
    state.elapsed += dt;
  }

  function stepPlayer(dx, dy) {
    if (state.won || state.lost) return 'ended';
    const level = state.level;
    const nx = state.player.x + dx; const ny = state.player.y + dy;
    if (nx < 0 || nx >= level.cols || ny < 0 || ny >= level.rows || level.grid[ny][nx] !== FLOOR) {
      state.message = 'Solid temple stone. Try another way.'; state.lastEvent = 'bump'; return 'bump';
    }
    const targetKey = keyOf(nx, ny);
    if (level.gates.some(([gx, gy]) => gx === nx && gy === ny) && !gatesOpen(state.dialPosition, level.dials.length)) {
      state.message = 'Stone gate sealed — light the dials in order.'; state.lastEvent = 'bump'; return 'bump';
    }
    if (state.collapsed.has(targetKey)) {
      state.message = 'The rope bridge is gone. Find another way.'; state.lastEvent = 'bump'; return 'bump';
    }
    if (nx === level.exit[0] && ny === level.exit[1] && !(shardsGot() === level.shards.length && gatesOpen(state.dialPosition, level.dials.length))) {
      state.message = 'Golden exit sealed — shards and dials first.'; state.lastEvent = 'bump'; return 'bump';
    }
    if (isFloodedNow(nx, ny)) {
      state.hearts -= 1; state.moves += 1; state.floodHits += 1;
      state.message = 'Monsoon water! A heart is lost — wait for the flood to pass.';
      state.lastEvent = 'flood';
      if (state.hearts <= 0) { state.lost = true; state.message = 'Swept away by the monsoon.'; state.lastEvent = 'lost'; return 'lost'; }
      return 'flood';
    }
    const leavingKey = keyOf(state.player.x, state.player.y);
    const leavingBridge = level.bridges.some(([bx, by]) => bx === state.player.x && by === state.player.y);
    state.player.x = nx; state.player.y = ny; state.moves += 1;
    if (leavingBridge) state.collapsed.add(leavingKey);
    revealAround();
    const di = dialAt(level.dials, nx, ny);
    if (di >= 0) {
      const result = applyDialStep(di, state.dialPosition, level.dials.length);
      if (result.kind === 'reset') {
        state.dialPosition = 0; state.dialResets += 1;
        state.message = 'Wrong dial! The sequence resets.'; state.lastEvent = 'dial-reset'; return 'dial-reset';
      }
      if (result.kind === 'advanced' || result.kind === 'opened') {
        state.dialPosition = result.position;
        state.message = result.kind === 'opened' ? 'All dials lit — the stone gates grind open!' : `Dial ${di + 1} lit.`;
        state.lastEvent = 'dial';
        state.hint = null;
        return 'dial';
      }
    }
    const shardIndex = level.shards.findIndex(([sx, sy]) => sx === nx && sy === ny);
    if (shardIndex >= 0 && !state.shardTaken[shardIndex]) {
      state.shardTaken[shardIndex] = true;
      state.message = `Idol shard ${shardsGot()} of ${level.shards.length} recovered!`;
      state.lastEvent = 'shard'; state.hint = null;
      return 'shard';
    }
    if (nx === level.exit[0] && ny === level.exit[1]) {
      state.won = true; state.levelWins += 1;
      state.message = 'The golden exit opens!'; state.lastEvent = 'won'; return 'won';
    }
    state.message = ''; state.lastEvent = 'moved';
    return 'moved';
  }

  function findPath() {
    const level = state.level;
    const mask = state.shardTaken.reduce((m, taken, i) => taken ? m | (1 << i) : m, 0);
    let collapsed = 0;
    level.bridges.forEach(([x, y], i) => { if (state.collapsed.has(keyOf(x, y))) collapsed |= (1 << i); });
    return searchLevel(level, [state.player.x, state.player.y], state.dialPosition, mask, collapsed, tickOf(state.elapsed), null);
  }

  function findPathTo(tx, ty) {
    const level = state.level;
    if (tx === level.exit[0] && ty === level.exit[1]) return findPath();
    const mask = state.shardTaken.reduce((m, taken, i) => taken ? m | (1 << i) : m, 0);
    let collapsed = 0;
    level.bridges.forEach(([x, y], i) => { if (state.collapsed.has(keyOf(x, y))) collapsed |= (1 << i); });
    return searchLevel(level, [state.player.x, state.player.y], state.dialPosition, mask, collapsed, tickOf(state.elapsed), [tx, ty]);
  }

  function executeActions(actions) {
    for (const action of actions) {
      if (state.won || state.lost) break;
      if (action.wait) tick(STEP_SECONDS);
      else stepPlayer(action.dx, action.dy);
    }
    return state.won;
  }

  function resetRun() { loadLevel(0); }
  function nextLevel() {
    if (state.levelIndex + 1 < LEVELS.length) loadLevel(state.levelIndex + 1);
    else loadLevel(0);
  }

  loadLevel(0);
  return {
    state, loadLevel, resetRun, nextLevel, tick, stepPlayer, findPath, findPathTo,
    executeActions, exploredPercent, shardsGot, isFloodedNow, phaseOf: () => phaseOf(state.elapsed),
    secondsToPhase: () => secondsToPhase(state.elapsed), gatesOpenNow: () => gatesOpen(state.dialPosition, state.level.dials.length),
  };
}
