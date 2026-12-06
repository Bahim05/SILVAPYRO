// Shape of the peat block (metres, y up, surface at y = 0): a 1.6 x 0.9 x 1.6 block with a
// soil pit dug in front of the node (open front, the node stands on its back edge) and a
// drainage canal along the back. Plain data shared by the cutaway, heatmap and camera.

export const BLOCK = { half: 0.8, bottom: -0.9 };
export const PIT = { x0: -0.5, x1: 0.6, z0: 0, z1: 0.8, floor: -0.78 };
export const CANAL = { z0: -0.74, z1: -0.5, bed: -0.82 };
export const LITTER_DEPTH = 0.03;
/** The node axis stands just in front of the back wall so the stake and probes show. */
export const NODE_Z = 0.014;

const H = BLOCK.half;
const B = BLOCK.bottom;

/**
 * Vertical cut faces. Each: start corner (x0, z0) on the viewer's left, unit direction
 * (ux, uz) along the face, width, top and bottom y, and px per metre for its texture.
 * Outward normal = (uz, -ux) rotated: for u = +x the face looks to +z.
 */
export const FACES = [
  // Soil pit: back wall (the main section with the probes), side walls.
  {
    id: 'pit_back',
    x0: PIT.x0,
    z0: 0,
    ux: 1,
    uz: 0,
    w: PIT.x1 - PIT.x0,
    top: 0,
    bot: PIT.floor,
    res: 170,
  },
  {
    id: 'pit_left',
    x0: PIT.x0,
    z0: PIT.z1,
    ux: 0,
    uz: -1,
    w: PIT.z1,
    top: 0,
    bot: PIT.floor,
    res: 120,
  },
  { id: 'pit_right', x0: PIT.x1, z0: 0, ux: 0, uz: 1, w: PIT.z1, top: 0, bot: PIT.floor, res: 120 },
  // Front of the block.
  { id: 'front_left', x0: -H, z0: H, ux: 1, uz: 0, w: H + PIT.x0, top: 0, bot: B, res: 70 },
  { id: 'front_right', x0: PIT.x1, z0: H, ux: 1, uz: 0, w: H - PIT.x1, top: 0, bot: B, res: 70 },
  {
    id: 'front_floor',
    x0: PIT.x0,
    z0: H,
    ux: 1,
    uz: 0,
    w: PIT.x1 - PIT.x0,
    top: PIT.floor,
    bot: B,
    res: 70,
  },
  // Right side (x = +0.8), front to back, around the canal notch.
  { id: 'right_front', x0: H, z0: H, ux: 0, uz: -1, w: H - CANAL.z1, top: 0, bot: B, res: 70 },
  {
    id: 'right_canal',
    x0: H,
    z0: CANAL.z1,
    ux: 0,
    uz: -1,
    w: CANAL.z1 - CANAL.z0,
    top: CANAL.bed,
    bot: B,
    res: 70,
  },
  {
    id: 'right_bank',
    x0: H,
    z0: CANAL.z0,
    ux: 0,
    uz: -1,
    w: CANAL.z0 + H,
    top: 0,
    bot: B,
    res: 70,
  },
  // Left side (x = -0.8), back to front.
  { id: 'left_bank', x0: -H, z0: -H, ux: 0, uz: 1, w: CANAL.z0 + H, top: 0, bot: B, res: 50 },
  {
    id: 'left_canal',
    x0: -H,
    z0: CANAL.z0,
    ux: 0,
    uz: 1,
    w: CANAL.z1 - CANAL.z0,
    top: CANAL.bed,
    bot: B,
    res: 50,
  },
  {
    id: 'left_front',
    x0: -H,
    z0: CANAL.z1,
    ux: 0,
    uz: 1,
    w: H - CANAL.z1,
    top: 0,
    bot: B,
    res: 50,
  },
  // Canal walls and the back of the block.
  {
    id: 'canal_near',
    x0: H,
    z0: CANAL.z1,
    ux: -1,
    uz: 0,
    w: 2 * H,
    top: 0,
    bot: CANAL.bed,
    res: 50,
  },
  {
    id: 'canal_far',
    x0: -H,
    z0: CANAL.z0,
    ux: 1,
    uz: 0,
    w: 2 * H,
    top: 0,
    bot: CANAL.bed,
    res: 70,
  },
  { id: 'back', x0: H, z0: -H, ux: -1, uz: 0, w: 2 * H, top: 0, bot: B, res: 40 },
];

/** Horizontal surfaces: [x0, x1, z0, z1, y, kind]. */
export const TOPS = [
  [-H, H, CANAL.z1, 0, 0, 'surface'],
  [-H, PIT.x0, 0, H, 0, 'surface'],
  [PIT.x1, H, 0, H, 0, 'surface'],
  [-H, H, -H, CANAL.z0, 0, 'surface'],
  [PIT.x0, PIT.x1, 0, H, PIT.floor, 'floor'],
  [-H, H, CANAL.z0, CANAL.z1, CANAL.bed, 'floor'],
];
