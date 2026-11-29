import { boulder, endSign, gradedLine, headingOf, rockStep, slab, tread } from '../courseKit';
import { pointAt } from '../../sim/world/polyline';
import type { MapDef, PoiDef, TrackDef } from '../../sim/world/mapTypes';

const upper = 34;
const lower = 6;

const rock = {
  surface: 'rock',
  width: 4.2,
  shoulder: 1.2,
  smooth: 2,
  pinSmooth: 3,
  ruts: 0,
  camber: 0,
  markerColor: 'red',
} as const;

const haulRoad: TrackDef = {
  id: 'quarry-haul',
  name: 'Haul road',
  surface: 'gravel',
  width: 7,
  shoulder: 4,
  smooth: 4,
  pinSmooth: 6,
  ruts: 0.05,
  camber: 0,
  markerColor: 'green',
  points: [
    [48, 128, lower],
    [48, 80, lower],
    [48, 0, lower],
    [48, -105, lower],
    [46, -135, lower],
    [38, -150, lower],
    [25, -155, 8],
    [0, -155, 20],
    [-25, -155, 32],
    [-42, -148, upper],
    [-48, -133, upper],
    [-48, -75, upper],
    [-48, -2, upper],
    [-48, 57, upper],
    [-48, 94, upper],
    [-40, 115, upper],
    [-25, 124, 32],
    [0, 124, 20],
    [27, 124, 8],
    [48, 128, lower],
  ],
};

const steps: TrackDef = {
  ...rock,
  id: 'quarry-staircase',
  name: 'Shale Staircase',
  routeHint: 'Pick the ledges. Anchors ahead.',
  width: 5.4,
  shoulder: 4.5,
  points: [
    [48, 105, lower],
    [30, 105, lower],
    [17, 104, 11],
    [5, 102, 17],
    [-9, 103, 25],
    [-26, 105, 33],
    [-36, 106, upper],
    [-43.4, 106, upper],
  ],
  stones: [
    rockStep(24, -0.45, 0.36, 3.4, tread(0.36), 6),
    rockStep(31, 0.5, 0.42, 3.7, tread(0.42), -5),
    rockStep(38, -0.45, 0.43, 3.8, tread(0.43), 8),
    rockStep(46, 0.32, 0.46, 4.1, tread(0.46), -4),
    rockStep(54, -0.27, 0.39, 3.8, tread(0.39)),
    rockStep(62, 0.4, 0.43, 3.6, tread(0.43), 6),
    rockStep(69, -0.4, 0.36, 3.4, tread(0.36)),
  ],
};

const drop: TrackDef = {
  ...rock,
  id: 'quarry-drop',
  name: 'Breaker Drop',
  routeHint: 'Descent only. Stop before the lip.',
  width: 4.6,
  shoulder: 4,
  points: [
    [-48, -75, upper],
    [-30, -75, upper],
    [-16, -76, upper],
    [-9, -77, 31],
    [2, -78, 22],
    [12, -79, 14],
    [24, -79, 7],
    [36, -79, lower],
    [48, -79, lower],
  ],
  erosion: [
    {
      path: [
        [38, -0.8],
        [46, -0.55],
        [54, -0.9],
      ],
      width: 0.8,
      depth: 0.29,
    },
    {
      path: [
        [52, 0.72],
        [61, 0.86],
        [66, 0.7],
      ],
      width: 0.9,
      depth: 0.24,
    },
  ],
  cant: [
    [0, 0],
    [30, 0],
    [44, -9],
    [58, -5],
    [77, 0],
  ],
};

const rim: TrackDef = {
  ...rock,
  id: 'quarry-rim',
  name: 'Knife Edge',
  routeHint: 'Exposed shelf. Keep left of the broken edge.',
  width: 3.5,
  shoulder: 0.8,
  pinSmooth: 4,
  points: [
    [-48, 94, upper],
    [-26, 92, upper],
    [-12, 83, upper],
    [-6, 69, 33.8],
    [-7, 44, 33.7],
    [-5, 27, 34.4],
    [-4.5, 5, 34.6],
    [-5, -17, 33.9],
    [-6.5, -38, 34.1],
    [-8, -54, upper],
    [-20, -60, upper],
    [-36, -64, upper],
    [-48, -75, upper],
  ],
  cant: [
    [0, 0],
    [40, 0],
    [56, -17],
    [66, 0],
    [79, -14],
    [95, -22],
    [117, -24],
    [131, -18],
    [149, 0],
  ],
  stones: [
    slab(91, -0.83, 0.16, 1.1, 2.4, 8),
    slab(109, -0.8, 0.19, 1.2, 2.8, 6),
    slab(126, -0.82, 0.16, 1.0, 2.8, 4),
  ],
  erosion: [
    {
      path: [
        [96, 1.44],
        [104, 1.42],
        [113, 1.58],
      ],
      width: 0.78,
      depth: 0.33,
    },
  ],
};

const twist: TrackDef = {
  ...rock,
  id: 'quarry-twist',
  name: 'Split Axle',
  markerColor: 'amber',
  routeHint: 'Alternating holes. Expect a wheel in the air.',
  width: 5.4,
  shoulder: 2,
  points: [
    [-48, 57, upper],
    [-59, 52, upper],
    [-65, 37, upper],
    [-65, 4, upper],
    [-60, -1, upper],
    [-48, -2, upper],
  ],
  erosion: Array.from({ length: 8 }, (_, i) => ({
    path: [
      [20 + i * 5, i % 2 ? 0.97 : -0.97],
      [22 + i * 5, i % 2 ? 0.83 : -0.83],
    ],
    width: 1.25,
    depth: 0.45 + (i % 3) * 0.04,
    ramp: 0.8,
  })),
  stones: [
    slab(35, -0.7, 0.23, 1.0, 2.4, -8),
    slab(45, 0.7, 0.24, 1.1, 2.4, 8),
    boulder(55, -1.23, 0.38, 1.1, 1.8, 28),
  ],
};

const bridge: TrackDef = {
  ...rock,
  id: 'quarry-bridge',
  name: 'Split Deck',
  routeHint: 'Broken centre boards. One wheel each side.',
  width: 4.5,
  shoulder: 2.2,
  points: [
    [48, -108, lower],
    [67, -105, lower],
    [91, -105, lower],
    [108, -105, lower],
    [120, -99, lower],
    [129, -85, lower],
    [128, -64, lower],
  ],
  bridges: [
    {
      from: 34,
      to: 59,
      kind: 'deck',
      width: 3.05,
      kerb: 0,
      rise: 0.18,
      ramp: 3,
      gaps: [{ from: 40, to: 54, left: -0.35, right: 0.35 }],
    },
  ],
};

const sump: TrackDef = {
  ...rock,
  id: 'quarry-sump',
  name: 'Black Sump',
  routeHint: 'Two deep holes. Check the marked anchors.',
  surface: 'clay',
  width: 5.2,
  shoulder: 2.6,
  ruts: 0.12,
  points: [
    [128, -64, lower],
    [123, -47, lower],
    [111, -36, lower],
    [97, -27, lower],
    [84, -14, lower],
    [68, -4, lower],
    [48, 0, lower],
  ],
};

const lines = [steps, drop, rim, twist, bridge, sump];
const tracks = [haulRoad, ...lines];
const grading = tracks.map((t) => gradedLine(t.points, t.width / 2 + t.shoulder));
const exits = [
  'Shale Staircase',
  'Breaker Drop: no climb',
  'Knife Edge: start south',
  'Split Axle',
  'Split Deck',
  'Black Sump',
];
const points = lines.map((t, i): PoiDef => {
  const p = pointAt(grading[i + 1].poly, 5);
  return {
    id: t.id,
    name: t.name!,
    kind: 'feature',
    x: p.x,
    z: p.z,
    radius: 11,
    reset: { x: p.x, z: p.z, headingDeg: headingOf(p) },
    note: t.routeHint,
  };
});

const anchors = (index: number, rows: ReadonlyArray<readonly [number, number, string]>): MapDef['boulders'] =>
  rows.map(([at, side, label]) => {
    const p = pointAt(grading[index].poly, at);
    return { x: p.x - p.dz * side, z: p.z + p.dx * side, radius: 0.91, anchor: true, label };
  });

export const razorbackMap: MapDef = {
  id: 'razorback',
  name: 'Razorback Quarry',
  seed: 29118,
  width: 384,
  length: 384,
  wall: [171, 171],
  floor: [
    [-192, lower],
    [192, lower],
  ],
  noise: {
    macroAmplitude: 0.65,
    macroScale: 94,
    midAmplitude: 0.29,
    midScale: 35,
    detailAmplitude: 0.1,
    detailScale: 6,
    creekCalm: 18,
  },
  border: { width: 20, height: 12, gaps: [], forested: false },
  scarps: [
    {
      id: 'quarry-face',
      raise: 'west',
      wobble: 0.7,
      points: [
        { x: 1, z: -192, height: 28, width: 12 },
        { x: 2, z: -72, height: 28, width: 10 },
        { x: 2, z: 18, height: 28, width: 10 },
        { x: 1, z: 85, height: 28, width: 10 },
        { x: -5, z: 192, height: 28, width: 22 },
      ],
    },
  ],
  hills: [
    { id: 'slag-west', x: -115, z: 24, radius: 35, height: 15, shape: 'mesa' },
    { id: 'slag-south', x: 110, z: 103, radius: 38, height: 10, shape: 'cone' },
    { id: 'slag-north', x: 113, z: -137, radius: 21, height: 9, shape: 'cone' },
    { id: 'cut-shoulder', x: -24, z: 6, radius: 12, height: 5.4, shape: 'cone', stretch: [1, 3.2, 0] },
    { id: 'crusher-spoil', x: 89, z: 57, radius: 21, height: 7, shape: 'cone' },
  ],
  ridges: [],
  flats: [
    { id: 'quarry-base-pad', x: 57, z: 80, radius: 15, blend: 4, height: lower },
    { id: 'quarry-pit-pad', x: 128, z: -64, radius: 8, blend: 3, height: lower },
    { id: 'quarry-upper-pad', x: -61, z: -119, radius: 14, blend: 4, height: upper },
  ],
  creeks: [],
  tracks,
  patches: [
    { id: 'quarry-floor', kind: 'gravel', x: 52, z: 12, radius: 100, ragged: 0.46 },
    { id: 'quarry-crest-mid', kind: 'rock', x: -3, z: -2, radius: 34, ragged: 0.42 },
    { id: 'quarry-crest-north', kind: 'rock', x: -2, z: -53, radius: 29, ragged: 0.42 },
    { id: 'quarry-crest-south', kind: 'rock', x: -4, z: 50, radius: 32, ragged: 0.44 },
    { id: 'quarry-staircase-foot', kind: 'rock', x: 6, z: 102, radius: 22, ragged: 0.38 },
    { id: 'quarry-sludge', kind: 'mud', x: 107, z: -32, radius: 19, ragged: 0.45 },
  ],
  bogs: [
    {
      id: 'upper-sump',
      x: 110,
      z: -35,
      radiusX: 6.6,
      radiusZ: 8.6,
      rotationDeg: 46,
      depth: 1.06,
      deep: true,
    },
    { id: 'lower-sump', x: 86, z: -15, radiusX: 6.2, radiusZ: 8.2, rotationDeg: 50, depth: 1.01, deep: true },
  ],
  gullies: [{ id: 'quarry-slot', x: 88, z: -105, headingDeg: 0, length: 31, gap: 7, depth: 3.5 }],
  pois: [
    {
      id: 'quarry-base',
      name: 'Quarry base camp',
      kind: 'campsite',
      x: 49,
      z: 80,
      radius: 13,
      reset: { x: 48, z: 80, headingDeg: 0 },
    },
    {
      id: 'quarry-upper',
      name: 'Upper workshop',
      kind: 'campsite',
      x: -56,
      z: -118,
      radius: 13,
      reset: { x: -48, z: -118, headingDeg: 180 },
    },
    ...points,
  ],
  props: [
    { kind: 'hut', x: 66, z: 83, headingDeg: 270, flatten: 4 },
    { kind: 'waterTank', x: 65, z: 75, headingDeg: 0, flatten: 2 },
    { kind: 'hut', x: -64, z: -125, headingDeg: 90, flatten: 4 },
    { kind: 'oldUte', x: 67, z: -88, headingDeg: 45, flatten: 3 },
    ...lines.flatMap((t, i) => [
      endSign(grading[i + 1], 0, t.name!, grading),
      endSign(grading[i + 1], 1, exits[i], grading),
    ]),
  ],
  boulders: [
    ...anchors(1, [
      [33, 4, 'Lower staircase anchor'],
      [55, -4, 'Middle staircase anchor'],
      [76, 4, 'Top staircase anchor'],
    ]),
    ...anchors(2, [
      [34, -4, 'Descent lip anchor'],
      [73, 4, 'Descent apron anchor'],
    ]),
    ...anchors(6, [
      [32, 3.6, 'First sump exit anchor'],
      [54, -3.7, 'Second sump exit anchor'],
      [89, 2.9, 'High sump exit anchor'],
    ]),
  ],
  tors: [
    { id: 'west-spoil', x: -101, z: -4, radius: 17, count: 24 },
    { id: 'east-spoil', x: 115, z: 100, radius: 13, count: 18 },
    { id: 'rim-spoil', x: -26, z: 12, radius: 8, count: 12 },
  ],
  fallenTrees: [],
  vegetation: {
    flora: 'highCountry',
    maxTreeDensity: 0.22,
    ashBelow: -40,
    snowGumAbove: 23,
    patchScale: 115,
    trackClearance: 4,
    boulderDensity: 0.001,
    clearings: [
      { x: 6, z: 0, radius: 100 },
      { x: 57, z: 80, radius: 20 },
      { x: -56, z: -118, radius: 20 },
      { x: 98, z: -69, radius: 49 },
    ],
  },
  palette: {
    dirtTrack: '#817567',
    dirtDark: '#51433a',
    grassDry: '#a79b6b',
    grassSage: '#69755c',
    mud: '#443527',
  },
  spawnCampsite: 'quarry-base',
};
