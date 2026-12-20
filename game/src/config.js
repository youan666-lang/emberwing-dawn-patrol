// Emberwing Dawn Patrol — every tuning number and colour in one place.

export const VIEW = { width: 1280, height: 720, focal: 640 };

export const PLANE = {
  start: { x: 0, y: 150, z: -620 },
  startHeading: 0, // radians, 0 = north (+z)
  startSpeed: 118, // knots
  minSpeed: 52,
  maxSpeed: 196,
  stallSpeed: 64,
  turnRate: 0.62, // radians per second at full bank
  pitchRate: 0.55,
  climbPerPitch: 46, // feet-ish world units per second at full pitch
  fuelSeconds: 420,
};

export const PALETTE = {
  skyTop: '#2b2a5e',
  skyMid: '#7a4a7e',
  skyLow: '#e8836b',
  horizon: '#f7c08a',
  sun: '#ffd9a0',
  cloud: 'rgba(255,214,196,0.85)',
  cloudShadow: 'rgba(122,74,126,0.45)',
  water: '#2e6f8e',
  waterDeep: '#245a78',
  sand: '#d9b77c',
  fieldA: '#7fa653',
  fieldB: '#5d8a46',
  fieldC: '#a8a04e',
  forest: '#3f6b3a',
  rock: '#7d6a72',
  snow: '#f4ecec',
  runway: '#3c3f4a',
  runwayMark: '#f2ead8',
  ringNext: '#ffc94d',
  ringLater: '#57d8c9',
  ringDone: 'rgba(140,220,170,0.35)',
  hull: '#c8433c',
  hullStripe: '#f2d492',
  canopy: '#9fd8e8',
  panel: 'rgba(24,20,38,0.88)',
  panelEdge: '#c9a86a',
  text: '#f7efe2',
  muted: '#cbb9a8',
  warn: '#ff7a5c',
  good: '#8fe3a8',
};

export const FONT = '"Avenir Next", "Segoe UI", system-ui, sans-serif';
export const FONT_MONO = '"SF Mono", "Cascadia Mono", Consolas, monospace';
