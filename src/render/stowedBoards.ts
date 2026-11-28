import * as THREE from 'three';
import { boardKinds, type BoardKind } from '../data/tools';
import { BOARD_SLOTS, drawBoard } from './boards';
import { cleanGeometry } from './bodyRefinement';
import { VehicleBuilder, VehicleMaterial as M, type VehicleMaterialId } from './vehicleGeometry';

/** One of a vehicle's two places for a stacked pair of recovery boards. */
export interface StowPlace {
  /** Middle of the pair across and along the vehicle. */
  x: number;
  z: number;
  /** The surface the pair is mounted on: a rack's slats or bars, a tray or bed floor. */
  y: number;
  /** Dirt zone. */
  zone: number;
  /**
   * The rack bars or slats under the place, along z. Two flat mounting rails run lengthwise
   * across them under the boards, so a pair shorter than the bars' spacing still sits on them.
   * Leave out on a floor: the boards lie on it.
   */
  supports?: readonly number[];
  /** Boards already under this pair (a second pair stacked on the first in a ute's bed). */
  below?: number;
}

const RAIL = 0.02;
const black = new THREE.Color('#1C1D1B');
const steel = new THREE.Color('#8E928C');
const slots: Record<BoardKind, VehicleMaterialId> = { maxtrax: M.Fabric, channel: M.Fabric, ladder: M.Metal };

/**
 * A stacked pair of a vehicle's recovery boards where its rack planks used to be (v2.41). The
 * MaxTrax-style boards stand on two mounting rails (or the floor) and are held by two pins
 * through their handle slots into cross bars on the rails, each with a black knob on top. Steel
 * channels and sand ladders are strapped down round the pair and the rails.
 */
export function buildStowedPair(kind: BoardKind, p: StowPlace): THREE.BufferGeometry {
  const B = boardKinds[kind];
  const T = B.thickness;
  const b = new VehicleBuilder();
  b.tag = p.zone;
  const rails = p.supports && p.supports.length > 0;
  const floor = p.y + (rails ? RAIL : 0);
  const base = floor + (p.below ?? 0) * T;
  if (rails && !p.below) {
    const z0 = Math.min(...p.supports!, p.z - B.length / 2 + 0.05) - 0.025;
    const z1 = Math.max(...p.supports!, p.z + B.length / 2 - 0.05) + 0.025;
    for (const side of [-1, 1])
      b.block(
        p.x + side * (B.width / 2 - 0.05),
        p.y + RAIL / 2,
        (z0 + z1) / 2,
        0.035,
        RAIL,
        z1 - z0,
        black,
        M.Metal,
        p.zone,
      );
  }
  b.slot = slots[kind];
  for (let i = 0; i < 2; i++) {
    b.push().translate(p.x, base + T / 2 + i * T, p.z);
    drawBoard(b, kind);
    b.pop();
  }
  const top = base + 2 * T;
  if (kind === 'maxtrax') {
    for (const dz of BOARD_SLOTS) {
      const z = p.z + dz;
      // The pin's cross bar on the rails (or its plate on the floor), the pin up through both
      // boards' slots, and its knob.
      if (!p.below)
        b.block(
          p.x,
          p.y + (rails ? RAIL / 2 : 0.004),
          z,
          rails ? B.width - 0.06 : 0.12,
          rails ? RAIL : 0.008,
          0.04,
          black,
          M.Metal,
          p.zone,
        );
      b.rod({ x: p.x, y: floor, z }, { x: p.x, y: top + 0.02, z }, 0.011, steel, M.Metal, p.zone);
      b.slot = M.Rubber;
      b.push().translate(p.x, top + 0.032, z);
      b.cylinder(0.032, 0.036, 0.026, 10, black);
      b.pop();
    }
  } else {
    // Two straps round the pair and the rails, buckle on top.
    for (const dz of [-1, 1]) {
      const z = p.z + dz * (B.length / 2 - 0.25);
      const half = B.width / 2 + 0.006;
      const under = p.y - 0.004;
      b.block(p.x, top + 0.004, z, 2 * half, 0.008, 0.045, black, M.Rubber, p.zone);
      for (const s of [-1, 1])
        b.block(p.x + s * half, (top + under) / 2, z, 0.008, top - under, 0.045, black, M.Rubber, p.zone);
      if (rails) b.block(p.x, under, z, 2 * half, 0.008, 0.045, black, M.Rubber, p.zone);
      b.block(p.x + B.width * 0.25, top + 0.012, z, 0.035, 0.012, 0.055, steel, M.Metal, p.zone);
    }
  }
  return cleanGeometry(b.build());
}
