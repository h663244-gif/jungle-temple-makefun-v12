// Boot and the one loop: one key press is one temple step, the monsoon
// clock advances in real time, and the renderer paints what is there.
// ?seed=N fixes the temples. ?shot=start|play|map|win stages that scene
// instead of running the loop, paints it twice and sets window.__shotReady.
import { BEST_KEY, LEVELS } from './config.js';
import { createRng } from './rng.js';
import { createWorld } from './world.js';
import { createInput } from './input.js';
import { createRenderer } from './render.js';
import { drawMinimap } from './minimap.js';
import { createAudio } from './audio.js';
import { stageShot } from './shots.js';

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : 20261212;

const canvas = document.getElementById('game');
const minimapCanvas = document.getElementById('minimap');
const status = document.getElementById('status');
const hudLevel = document.getElementById('hudLevel');
const hudTime = document.getElementById('hudTime');
const hudMoves = document.getElementById('hudMoves');
const hudMap = document.getElementById('hudMap');
const hudHearts = document.getElementById('hudHearts');
const hudShards = document.getElementById('hudShards');
const hudDials = document.getElementById('hudDials');
const hudMonsoon = document.getElementById('hudMonsoon');
const monsoonFill = document.getElementById('monsoonFill');
const messageEl = document.getElementById('message');
const bestLine = document.getElementById('bestLine');
const titleOverlay = document.getElementById('titleOverlay');
const winOverlay = document.getElementById('winOverlay');
const winTitle = document.getElementById('winTitle');
const winStats = document.getElementById('winStats');

const world = createWorld(seed);
const renderer = createRenderer(canvas);
const audio = createAudio();

function formatTime(seconds) {
  const total = Math.floor(seconds);
  const minutes = Math.floor(total / 60);
  const rest = total % 60;
  return String(minutes).padStart(2, '0') + ':' + String(rest).padStart(2, '0');
}
function readBest() {
  try { return Number.parseFloat(window.localStorage.getItem(BEST_KEY) ?? '') || 0; } catch { return 0; }
}
function saveBest(value) {
  try { window.localStorage.setItem(BEST_KEY, String(value)); } catch { /* storage off: best lasts this visit only */ }
}
let best = readBest();
function updateBestLine() {
  bestLine.textContent = best > 0 ? `Best Canopy Gate clear: ${formatTime(best)}.` : 'Best: no temple cleared yet.';
}
function playEvent(event) {
  if (event === 'dial') audio.dial();
  else if (event === 'dial-reset') audio.dialReset();
  else if (event === 'shard') audio.shard();
  else if (event === 'flood') audio.flood();
  else if (event === 'won') audio.win();
  else if (event === 'lost') audio.lose();
  else if (event === 'bump') audio.bump();
  else if (event === 'moved') audio.step();
}
function updateHud() {
  const state = world.state;
  const level = state.level;
  hudLevel.textContent = `${state.levelIndex + 1}/6 · ${LEVELS[state.levelIndex].name}`;
  hudTime.textContent = formatTime(state.elapsed);
  hudMoves.textContent = String(state.moves);
  hudMap.textContent = `${world.exploredPercent()}%`;
  hudHearts.textContent = '♥'.repeat(Math.max(0, state.hearts)) + '♡'.repeat(Math.max(0, 3 - state.hearts));
  hudShards.textContent = `◆ ${world.shardsGot()}/${level.shards.length}`;
  hudDials.textContent = `${'●'.repeat(state.dialPosition)}${'○'.repeat(level.dials.length - state.dialPosition)} ${state.dialPosition}/${level.dials.length}`;
  const phase = world.phaseOf();
  const left = Math.ceil(world.secondsToPhase());
  hudMonsoon.textContent = phase === 'dry' ? `DRY ${left}s` : phase === 'rain' ? `RAIN ${left}s` : `FLOOD ${left}s`;
  const cyclePos = (state.elapsed % 14) / 14;
  monsoonFill.style.width = `${Math.round(cyclePos * 100)}%`;
  monsoonFill.style.background = phase === 'flood' ? '#e5534b' : phase === 'rain' ? '#f2c94c' : '#3f7fa8';
  messageEl.textContent = state.message || 'Find the idol shards. Light the stone dials in order.';
  drawMinimap(minimapCanvas, world);
}
function drawFrame() {
  renderer.draw(world, world.phaseOf(), world.gatesOpenNow());
  updateHud();
}

window.TEMPLE_MAZE = {
  getWorld() { return world; },
  findPath() { return world.findPath(); },
  stepPlayer(dx, dy) { return world.stepPlayer(dx, dy); },
  tick(dt) { world.tick(dt); },
  loadLevel(index) { world.loadLevel(index); },
};

function runShot(name) {
  const scene = stageShot(name, world);
  titleOverlay.classList.toggle('hidden', scene.screen !== 'title');
  if (scene.screen === 'win') {
    winTitle.textContent = 'TEMPLE CLEARED!';
    winStats.textContent = `${scene.levelName} · ${formatTime(world.state.elapsed)} · ${world.state.moves} moves · MAP ${world.exploredPercent()}% · ${world.shardsGot()}/${world.state.level.shards.length} shards`;
    winOverlay.classList.remove('hidden');
  } else {
    winOverlay.classList.add('hidden');
  }
  updateBestLine();
  let painted = 0;
  function paint() {
    drawFrame();
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  let screen = 'title';
  let last = performance.now();
  updateBestLine();

  function announce(message) { status.textContent = message; }
  function showEnd(won) {
    if (won) {
      winTitle.textContent = world.state.levelIndex + 1 >= LEVELS.length ? 'ALL TEMPLES CLEARED!' : 'TEMPLE CLEARED!';
      winStats.textContent = `${LEVELS[world.state.levelIndex].name} · ${formatTime(world.state.elapsed)} · ${world.state.moves} moves · MAP ${world.exploredPercent()}% · ${world.shardsGot()}/${world.state.level.shards.length} shards`;
      if (world.state.levelIndex === 0 && (best === 0 || world.state.elapsed < best)) {
        best = world.state.elapsed; saveBest(best); updateBestLine();
      }
      winOverlay.classList.remove('hidden');
      announce(`Temple cleared in ${formatTime(world.state.elapsed)}, ${world.state.moves} moves.`);
    } else {
      winTitle.textContent = 'SWEEPED AWAY';
      winStats.textContent = `${LEVELS[world.state.levelIndex].name} · the monsoon took the last heart. Press Enter to try this temple again.`;
      winOverlay.classList.remove('hidden');
      announce('Swept away. Press Enter to try again.');
    }
  }
  function startGame() {
    audio.unlock();
    if (screen === 'won') {
      if (world.state.levelIndex + 1 < LEVELS.length) world.nextLevel();
      else world.resetRun();
    } else if (screen === 'lost') {
      world.loadLevel(world.state.levelIndex);
    } else {
      world.resetRun();
    }
    screen = 'play';
    titleOverlay.classList.add('hidden');
    winOverlay.classList.add('hidden');
    announce(`Playing ${LEVELS[world.state.levelIndex].name}.`);
  }
  function handleStep(dx, dy) {
    audio.unlock();
    if (screen !== 'play') { startGame(); return; }
    const before = world.state.moves;
    const event = world.stepPlayer(dx, dy);
    if (world.state.moves !== before) world.state.hint = null;
    playEvent(event);
    if (event === 'won') { screen = 'won'; showEnd(true); }
    else if (event === 'lost') { screen = 'lost'; showEnd(false); }
  }
  function handleClick(fracX, fracY) {
    audio.unlock();
    if (screen !== 'play') { startGame(); return; }
    const [cx, cy] = renderer.cellAt(world.state.level, fracX, fracY);
    const state = world.state;
    if (cx < 0 || cy < 0 || cx >= state.level.cols || cy >= state.level.rows) return;
    const dx = cx - state.player.x; const dy = cy - state.player.y;
    if (Math.abs(dx) + Math.abs(dy) === 1) { handleStep(dx, dy); return; }
    if (dx === 0 && dy === 0) return;
    const path = world.findPathTo(cx, cy);
    if (path.length > 0 && !path[0].wait) handleStep(path[0].dx, path[0].dy);
  }
  const input = createInput(canvas,
    (a, b, c) => {
      if (a === 'click') handleClick(b, c);
      else handleStep(a, b);
    },
    () => { if (screen === 'play') { world.tick(0.5); audio.step(); } },
    () => startGame());
  void input;
  window.addEventListener('keydown', (event) => {
    if (event.code === 'KeyH' && screen === 'play') {
      world.state.hint = world.findPath();
      messageEl.textContent = world.state.hint.length > 0 ? 'Hint: follow the pale dot toward the exit.' : 'Hint: no route from here yet.';
    }
  });
  document.getElementById('btnNew').addEventListener('click', () => { world.resetRun(); screen = 'play'; titleOverlay.classList.add('hidden'); winOverlay.classList.add('hidden'); });
  document.getElementById('btnHint').addEventListener('click', () => {
    if (screen !== 'play') return;
    world.state.hint = world.findPath();
  });
  document.getElementById('btnSound').addEventListener('click', (event) => {
    audio.setEnabled(!audio.isEnabled());
    event.target.textContent = `Sound: ${audio.isEnabled() ? 'On' : 'Off'}`;
  });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && screen === 'play') announce('Paused while the tab is hidden.');
  });
  function frame(now) {
    requestAnimationFrame(frame);
    const dt = Math.min((now - last) / 1000, 0.25);
    last = now;
    if (screen === 'play') world.tick(dt);
    drawFrame();
  }
  announce('Jungle Temple. Press Enter or click to begin.');
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
