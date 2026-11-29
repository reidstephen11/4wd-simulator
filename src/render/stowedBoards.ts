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
 * Which parts of a stowed place show with how many of its boards are carried (v2.51), kept
 * per vertex in the geometry's `stow` attribute: the lower board and the mountings show while
 * either board is there, the upper board and the fittings over it only with both, and the
 * fittings drawn down onto the lower board only with that one.
 */
export const Stow = { Always: 0, Pair: 1, Single: 2 } as const;
export type StowPart = (typeof Stow)[keyof typeof Stow];

/** Records which `Stow` part each run of a builder's triangles is (unmarked runs are `Always`). */
export class StowMarks {
  private readonly runs: { start: number; end: number; part: StowPart }[] = [];

  constructor(private readonly b: VehicleBuilder) {}

  /** Draw `draw` as the part `part`. */
  mark(part: StowPart, draw: () => void): void {
    const start = this.b.vertexCount;
    draw();
    this.runs.push({ start, end: this.b.vertexCount, part });
  }

  /** The builder's geometry with the `stow` attribute, before any triangles are dropped. */
  build(): THREE.BufferGeometry {
    const g = this.b.build();
    const stow = new Float32Array(this.b.vertexCount);
    for (const r of this.runs) stow.fill(r.part, r.start, r.end);
    g.setAttribute('stow', new THREE.BufferAttribute(stow, 1));
    return cleanGeometry(g);
  }
}

/**
 * A stacked pair of a vehicle's recovery boards where its rack planks used to be (v2.41). The
 * MaxTrax-style boards stand on two mounting rails (or the floor) and are held by two pins
 * through their handle slots into cross bars on the rails, each with a black knob on top. Steel
 * channels and sand ladders are strapped down round the pair and the rails. The fittings over
 * the boards are drawn twice, over both and down onto the lower one, so the boards can be laid
 * one at a time (`Stow`).
 */
export function buildStowedPair(kind: BoardKind, p: StowPlace): THREE.BufferGeometry {
  const B = boardKinds[kind];
  const T = B.thickness;
  const b = new VehicleBuilder();
  const marks = new StowMarks(b);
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
  for (let i = 0; i < 2; i++)
    marks.mark(i === 0 ? Stow.Always : Stow.Pair, () => {
      b.slot = slots[kind];
      b.push().translate(p.x, base + T / 2 + i * T, p.z);
      drawBoard(b, kind);
      b.pop();
    });
  if (kind === 'maxtrax') {
    // The pin's cross bar on the rails (or its plate on the floor).
    if (!p.below)
      for (const dz of BOARD_SLOTS)
        b.block(
          p.x,
          p.y + (rails ? RAIL / 2 : 0.004),
          p.z + dz,
          rails ? B.width - 0.06 : 0.12,
          rails ? RAIL : 0.008,
          0.04,
          black,
          M.Metal,
          p.zone,
        );
    // The pin up through the boards' slots, and its knob on top.
    for (const n of [2, 1])
      marks.mark(n === 2 ? Stow.Pair : Stow.Single, () => {
        const top = base + n * T;
        for (const dz of BOARD_SLOTS) {
          const z = p.z + dz;
          b.rod({ x: p.x, y: floor, z }, { x: p.x, y: top + 0.02, z }, 0.011, steel, M.Metal, p.zone);
          b.slot = M.Rubber;
          b.push().translate(p.x, top + 0.032, z);
          b.cylinder(0.032, 0.036, 0.026, 10, black);
          b.pop();
        }
      });
  } else {
    // Two straps round the boards and the rails, buckle on top.
    for (const n of [2, 1])
      marks.mark(n === 2 ? Stow.Pair : Stow.Single, () => {
        const top = base + n * T;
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
      });
  }
  return marks.build();
}

/** A stowed place's triangles, by material (as `groupVehicleMaterials`), with one or both boards. */
interface StowView {
  index: THREE.BufferAttribute;
  groups: { start: number; count: number; materialIndex: number }[];
}

function stowView(g: THREE.BufferGeometry, boards: 1 | 2): StowView {
  const slots = g.getAttribute('materialSlot');
  const stow = g.getAttribute('stow');
  const hidden = boards === 2 ? Stow.Single : Stow.Pair;
  const indices: number[] = [];
  const groups: StowView['groups'] = [];
  for (let slot = 0; slot < Object.keys(M).length; slot++) {
    const start = indices.length;
    for (let i = 0; i < slots.count; i += 3)
      if (slots.getX(i) === slot && (!stow || stow.getX(i) !== hidden)) indices.push(i, i + 1, i + 2);
    if (indices.length > start) groups.push({ start, count: indices.length - start, materialIndex: slot });
  }
  return { index: new THREE.Uint32BufferAttribute(indices, 1), groups };
}

/**
 * A stowed place drawn with as many of its boards as are carried (v2.51): 2 or 1, or hidden at 0.
 * Every vehicle's `look.plank` geometry works, with or without a `stow` attribute.
 */
export class StowedPlace {
  private readonly views: Record<1 | 2, StowView>;
  private shown: 0 | 1 | 2 = 2;

  constructor(readonly mesh: THREE.Mesh) {
    const g = mesh.geometry;
    this.views = { 1: stowView(g, 1), 2: stowView(g, 2) };
    this.show(2);
  }

  /** How many boards this place holds now. */
  get boards(): 0 | 1 | 2 {
    return this.shown;
  }

  show(boards: 0 | 1 | 2): void {
    this.shown = boards;
    this.mesh.visible = boards > 0;
    if (boards === 0) return;
    const g = this.mesh.geometry;
    const view = this.views[boards];
    g.setIndex(view.index);
    g.clearGroups();
    for (const gr of view.groups) g.addGroup(gr.start, gr.count, gr.materialIndex);
  }
}
