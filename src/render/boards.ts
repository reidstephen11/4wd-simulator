import * as THREE from 'three';
import { boardKinds, type BoardKind } from '../data/tools';
import type { MeshBuilder } from './lowpoly';

/** The boards' colours: orange moulded plastic, olive drab steel, bare aluminium. */
export const boardColors: Record<BoardKind, THREE.Color> = {
  maxtrax: new THREE.Color('#E9701E'),
  channel: new THREE.Color('#58613A'),
  ladder: new THREE.Color('#B8BCBC'),
};
const hole = new THREE.Color('#1E1F1B');
/** Where a MaxTrax-style board's two handle slots are, from its middle along its length (m). */
export const BOARD_SLOTS = [-0.38, 0.38];

/**
 * One recovery board drawn at the builder's origin: its length along z, its width along x,
 * its underside at y = −thickness/2 and its teeth, rungs or plate at +thickness/2 (the same box
 * as its collider). Used for the boards laid on the ground and for the ones stowed on a vehicle.
 */
export function drawBoard(b: MeshBuilder, kind: BoardKind, color = boardColors[kind]): void {
  const B = boardKinds[kind];
  const L = B.length,
    W = B.width,
    T = B.thickness;
  const bottom = -T / 2;
  if (kind === 'maxtrax') {
    // A moulded deck with ramped ends, a raised rim down each side, rows of square teeth and a
    // handle slot near each end (where the mounting pins go through when it is stowed).
    const deck = 0.022;
    const ramp = 0.11;
    b.push().translate(0, bottom + deck / 2, 0);
    b.box(W, deck, L - 2 * ramp, color);
    b.pop();
    for (const end of [-1, 1]) {
      b.push()
        .translate(0, bottom + deck / 2 - 0.004, end * (L / 2 - ramp / 2))
        .rotate(end * 0.12, 0, 0);
      b.box(W, deck * 0.8, ramp, color);
      b.pop();
    }
    const rimH = T - deck - 0.012;
    for (const side of [-1, 1]) {
      b.push().translate(side * (W / 2 - 0.016), bottom + deck + rimH / 2, 0);
      b.box(0.032, rimH, L - 2 * ramp, color);
      b.pop();
    }
    const toothH = T - deck;
    const rows = 15;
    for (let r = 0; r < rows; r++) {
      const z = -L / 2 + ramp + 0.03 + ((L - 2 * ramp - 0.06) * r) / (rows - 1);
      const slot = BOARD_SLOTS.some((s) => Math.abs(z - s) < 0.07);
      for (const x of [-0.085, 0, 0.085]) {
        if (slot && Math.abs(x) < 0.1) continue;
        b.push().translate(x, bottom + deck + toothH / 2, z);
        b.box(0.034, toothH, 0.03, color.clone().multiplyScalar(0.92));
        b.pop();
      }
    }
    for (const z of BOARD_SLOTS) {
      b.push().translate(0, bottom + deck + 0.001, z);
      b.box(0.19, 0.003, 0.09, hole);
      b.pop();
    }
  } else if (kind === 'channel') {
    // Pressed steel: a plate with the edges turned down, a raised rib down each side and two
    // rows of round holes.
    const plate = 0.008;
    b.push().translate(0, T / 2 - plate / 2, 0);
    b.box(W, plate, L, color);
    b.pop();
    for (const side of [-1, 1]) {
      b.push().translate(side * (W / 2 - 0.004), 0, 0);
      b.box(0.008, T, L, color.clone().multiplyScalar(0.85));
      b.pop();
      b.push().translate(side * 0.1, T / 2 + 0.004, 0);
      b.box(0.02, 0.008, L - 0.08, color.clone().multiplyScalar(1.08));
      b.pop();
    }
    const n = 12;
    for (let i = 0; i < n; i++) {
      const z = -L / 2 + 0.1 + ((L - 0.2) * i) / (n - 1);
      for (const x of [-0.045, 0.045]) {
        b.push().translate(x, T / 2 + 0.0008, z);
        b.cylinder(0.024, 0.024, 0.002, 8, hole);
        b.pop();
      }
    }
  } else {
    // A perforated aluminium plate on a rail down each edge, with two rows of slots.
    const plate = 0.02;
    b.push().translate(0, T / 2 - plate / 2, 0);
    b.box(W, plate, L, color);
    b.pop();
    for (const side of [-1, 1]) {
      b.push().translate(side * (W / 2 - 0.0075), bottom + (T - plate) / 2, 0);
      b.box(0.015, T - plate, L - 0.04, color.clone().multiplyScalar(0.9));
      b.pop();
    }
    for (const x of [-0.05, 0.05])
      for (let i = 0; i < 16; i++) {
        const z = -L / 2 + 0.06 + ((L - 0.12) * i) / 15;
        b.push().translate(x, T / 2 + 0.001, z);
        b.box(0.048, 0.003, 0.074, hole);
        b.pop();
      }
  }
}
