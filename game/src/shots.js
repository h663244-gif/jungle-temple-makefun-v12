// Deterministic screenshot scenes behind ?shot=start|play|map|win. Each
// scene plays the real rules forward from a fresh world, steered by the
// world's own search, so the frame is what real play looks like and the
// same seed always gives the same frame.
import { LEVELS } from './config.js';

function playFraction(world, fraction) {
  const path = world.findPath();
  const cut = Math.max(1, Math.floor(path.length * fraction));
  let dialSeen = false;
  for (let i = 0; i < cut; i += 1) {
    const action = path[i];
    if (!action) break;
    if (action.wait) world.tick(0.5);
    else world.stepPlayer(action.dx, action.dy);
    if (world.state.dialPosition > 0) dialSeen = true;
    if (world.state.won || world.state.lost) break;
  }
  return { path, dialSeen };
}

export function stageShot(name, world) {
  if (name === 'play') {
    world.loadLevel(1);
    const staged = playFraction(world, 0.45);
    // Park the monsoon in its warning window so the timer reads RAIN.
    world.state.elapsed = 9.6;
    return { screen: 'play', levelName: LEVELS[1].name, dialSeen: staged.dialSeen };
  }
  if (name === 'map') {
    world.loadLevel(3);
    playFraction(world, 0.82);
    world.state.elapsed = 4.2;
    return { screen: 'play', levelName: LEVELS[3].name, dialSeen: true };
  }
  if (name === 'win') {
    world.loadLevel(0);
    const path = world.findPath();
    world.executeActions(path);
    world.state.elapsed = 41.5;
    return { screen: 'win', levelName: LEVELS[0].name, dialSeen: true };
  }
  world.loadLevel(0);
  world.state.elapsed = 0;
  return { screen: 'title', levelName: LEVELS[0].name, dialSeen: false };
}
