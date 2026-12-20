// The dawn valley: terrain height, the river, the ring course, the airfield.
// World units are roughly metres; x is east, z is north, y is up.

export const RUNWAY = { x: 0, zNear: -260, zFar: 260, width: 26, heading: 0 };

export const RINGS = [
  { x: 0, y: 165, z: 120, r: 30, name: 'Ring 1 · over the field' },
  { x: 340, y: 210, z: 620, r: 30, name: 'Ring 2 · river bend' },
  { x: 760, y: 300, z: 980, r: 32, name: 'Ring 3 · pine shoulder' },
  { x: 430, y: 390, z: 1500, r: 32, name: 'Ring 4 · high saddle' },
  { x: -260, y: 330, z: 1620, r: 30, name: 'Ring 5 · lighthouse turn' },
  { x: -560, y: 240, z: 980, r: 30, name: 'Ring 6 · coast run' },
  { x: -330, y: 180, z: 420, r: 28, name: 'Ring 7 · home stretch' },
];

export const PEAKS = [
  { x: 1450, z: 1950, h: 310, r: 620 },
  { x: -1550, z: 2250, h: 340, r: 700 },
  { x: 1850, z: 500, h: 260, r: 540 },
  { x: -1900, z: 250, h: 280, r: 580 },
  { x: 500, z: 2650, h: 380, r: 760 },
  { x: -700, z: 2800, h: 360, r: 720 },
];

export const LIGHTHOUSE = { x: -820, z: 1500 };
export const HANGARS = [
  { x: 90, z: -120, w: 70, d: 46, h: 22 },
  { x: 110, z: 40, w: 54, d: 40, h: 18 },
  { x: -95, z: 150, w: 60, d: 42, h: 20 },
];

function smoothstep(a, b, t) {
  const k = Math.min(1, Math.max(0, (t - a) / (b - a)));
  return k * k * (3 - 2 * k);
}

/** The river centreline wanders down the east side of the valley. */
export function riverX(z) {
  return 520 + Math.sin(z * 0.0016) * 240 + Math.sin(z * 0.00045) * 160;
}

/** Terrain height at a world point. Flat at the airfield, sea to the west. */
export function terrainHeight(x, z) {
  let h =
    22 +
    Math.sin(x * 0.0016 + 1.7) * 22 +
    Math.cos(z * 0.0013 - 0.6) * 19 +
    Math.sin((x + z) * 0.0007) * 27 +
    Math.sin(x * 0.006) * Math.cos(z * 0.005) * 7;
  for (const peak of PEAKS) {
    const dx = x - peak.x;
    const dz = z - peak.z;
    const d2 = dx * dx + dz * dz;
    h += peak.h * Math.exp(-d2 / (peak.r * peak.r));
  }
  // Carve the river channel.
  const riverDist = Math.abs(x - riverX(z));
  h -= 34 * Math.exp(-(riverDist * riverDist) / (90 * 90));
  // The sea takes the west.
  h = h * smoothstep(-1250, -650, x) - 14 * (1 - smoothstep(-1250, -650, x));
  // Flatten the airfield apron around the runway.
  const fieldDist = Math.hypot(Math.max(0, Math.abs(x) - 90), Math.max(0, Math.abs(z) - 340));
  const flat = smoothstep(60, 420, fieldDist);
  return h * flat + 6 * (1 - flat);
}

/** Biome colour for a terrain cell, by height, water and patchwork fields. */
export function terrainColour(x, z, h, palette) {
  if (h < 2) return x < -620 ? palette.waterDeep : palette.water;
  if (Math.abs(x - riverX(z)) < 46 && h < 26) return palette.water;
  if (h < 10) return palette.sand;
  if (h > 265) return palette.snow;
  if (h > 165) return palette.rock;
  if (h > 95) return palette.forest;
  const cell = Math.abs(Math.floor(x / 190) * 7 + Math.floor(z / 190) * 13) % 3;
  return [palette.fieldA, palette.fieldB, palette.fieldC][cell];
}

/** Is this point on the runway surface (for landing checks)? */
export function onRunway(x, z) {
  return Math.abs(x - RUNWAY.x) <= RUNWAY.width / 2 + 4 && z >= RUNWAY.zNear && z <= RUNWAY.zFar;
}

export function headingName(radians) {
  const deg = ((radians * 180) / Math.PI % 360 + 360) % 360;
  const names = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];
  return { deg: Math.round(deg), name: names[Math.round(deg / 45) % 8] };
}
