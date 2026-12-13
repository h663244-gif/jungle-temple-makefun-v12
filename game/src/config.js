// Every tuning number, level shape and colour for Jungle Temple / Monsoon.
export const STEP_SECONDS = 0.5;
export const MONSOON = { cycle: 14, dryUntil: 9, warnUntil: 11, floodUntil: 14 };
export const HEARTS = 3;
export const LEVELS = [
  { name: 'Canopy Gate', cols: 15, rows: 11, dials: 2, shards: 3, bridges: 2, floodRatio: 0.10 },
  { name: 'Sunken Court', cols: 17, rows: 13, dials: 2, shards: 3, bridges: 2, floodRatio: 0.12 },
  { name: 'Dial Chamber', cols: 19, rows: 13, dials: 3, shards: 3, bridges: 2, floodRatio: 0.12 },
  { name: 'Monsoon Gallery', cols: 21, rows: 15, dials: 3, shards: 3, bridges: 2, floodRatio: 0.14 },
  { name: 'Vine Vault', cols: 23, rows: 15, dials: 3, shards: 3, bridges: 2, floodRatio: 0.14 },
  { name: 'Golden Sanctum', cols: 25, rows: 17, dials: 3, shards: 3, bridges: 2, floodRatio: 0.15 },
];
export const PALETTE = {
  page: '#0b1f13',
  panel: '#12291b',
  panelEdge: '#2e4a35',
  text: '#f3ead2',
  muted: '#b9c9a8',
  gold: '#f2c94c',
  goldDim: '#a8892e',
  floorA: '#7d8f66',
  floorB: '#71855e',
  floorWet: '#4e6b52',
  wall: '#33402f',
  wallTop: '#55644e',
  wallEdge: '#1e281c',
  vine: '#3fae5a',
  vineDark: '#2a7a3e',
  water: '#3f7fa8',
  waterDeep: '#2c5f82',
  bridge: '#8a6a3b',
  bridgeEdge: '#5e4622',
  player: '#e8b64c',
  playerHat: '#a33b2e',
  exitGlow: '#ffd94d',
  danger: '#e5534b',
  rain: '#9fc4d8',
};
export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';
export const BEST_KEY = 'jungle-temple.best';
