import { describe, expect, it } from 'vitest';
import {
  DoubleSide,
  Mesh,
  MeshBasicMaterial,
  Raycaster,
  Vector3,
  type BufferGeometry,
  type MeshStandardMaterial,
} from 'three';
import { Terrain, GroundTint, NO_WATER } from '../src/sim/world/terrain';
import { TerrainMesh } from '../src/render/terrainMesh';
import { VehicleModel } from '../src/render/vehicleModel';
import { vehicleLooks } from '../src/render/vehicleLooks';
import { Stow } from '../src/render/stowedBoards';
import { DIAL_START, DIAL_SWEEP } from '../src/render/vehicleInstruments';
import { vehicles } from '../src/data/vehicles';
import { vehicleTuning } from '../src/data/vehicle';
import { damageTuning } from '../src/data/damage';
import { createCondition } from '../src/sim/vehicle/condition';
import { makeScene } from './helpers/scenes';

function fixture(): Terrain {
  const size = 256,
    res = size + 1;
  const heights = new Float32Array(res * res);
  const tint = new Uint8Array(res * res);
  for (let z = 0; z < res; z++)
    for (let x = 0; x < res; x++) {
      heights[z * res + x] = Math.sin(x * 0.08) * 4 + Math.cos(z * 0.06) * 3;
      tint[z * res + x] = x < 128 ? GroundTint.DirtTrack : GroundTint.GrassDry;
    }
  return new Terrain(
    size,
    size,
    heights,
    new Uint8Array(res * res),
    tint,
    new Float32Array(res * res).fill(NO_WATER),
  );
}

function samples(geometry: BufferGeometry, x: number, z: number): number[][] {
  const p = geometry.getAttribute('position');
  const n = geometry.getAttribute('normal');
  const c = geometry.getAttribute('color');
  const result: number[][] = [];
  for (let i = 0; i < p.count; i++) {
    if (p.getX(i) === x && p.getZ(i) === z) {
      result.push([p.getY(i), n.getX(i), n.getY(i), n.getZ(i), c.getX(i), c.getY(i), c.getZ(i)]);
    }
  }
  return result;
}

describe('graphics geometry regression', () => {
  it('keeps terrain shading continuous across chunk edges and LOD changes', () => {
    const terrain = fixture();
    const mesh = new TerrainMesh(terrain, 1);
    const fine = mesh.buildGeometry(120, 120, 8, 1);
    const coarse = mesh.buildGeometry(128, 120, 8, 2);
    const a = samples(fine, 0, -4)[0];
    const b = samples(coarse, 0, -4)[0];
    expect(a).toEqual(b);
    expect(a[0]).toBeCloseTo(terrain.heightAt(0, -4), 5);
    expect(Math.hypot(a[1], a[2], a[3])).toBeCloseTo(1, 5);
    // Every duplicate at a shared sample has the same normal and colour.
    for (const sample of samples(fine, 0, -4)) expect(sample.slice(1)).toEqual(a.slice(1));
    fine.dispose();
    coarse.dispose();
    mesh.dispose();
  });

  it('preserves the exact driving triangles under the smoother terrain shading', () => {
    const terrain = fixture();
    const mesh = new TerrainMesh(terrain, 1);
    const geometry = mesh.buildGeometry(120, 120, 8, 1);
    const p = geometry.getAttribute('position');
    const index = geometry.getIndex()!;
    // Surface triangles precede the skirts. Their barycentres must meet physics exactly.
    for (let k = 0; k < 8 * 8 * 6; k += 3) {
      const [a, b, c] = [index.getX(k), index.getX(k + 1), index.getX(k + 2)];
      const x = (p.getX(a) + p.getX(b) + p.getX(c)) / 3;
      const z = (p.getZ(a) + p.getZ(b) + p.getZ(c)) / 3;
      const y = (p.getY(a) + p.getY(b) + p.getY(c)) / 3;
      expect(y).toBeCloseTo(terrain.heightAt(x, z), 5);
    }
    geometry.dispose();
    mesh.dispose();
  });

  it('keeps dirt and dents working after separating paint, trim and glass', () => {
    const model = new VehicleModel(vehicleTuning);
    const geometry = model.body.geometry;
    const index = geometry.getIndex()!;
    expect(geometry.groups.reduce((count, group) => count + group.count, 0)).toBe(index.count);
    expect(new Set(index.array).size).toBe(geometry.getAttribute('position').count);
    const colors = Float32Array.from(geometry.getAttribute('color').array);
    const positions = Float32Array.from(geometry.getAttribute('position').array);
    const condition = createCondition();
    condition.dirt = { front: 1, sides: 1, rear: 1, wheels: 1 };
    condition.dents.push({ x: 0.82, y: 0.3, z: 0, nx: -1, ny: 0, nz: 0, radius: 0.8, depth: 0.08 });
    model.applyCondition(condition);
    expect(geometry.getAttribute('color').array).not.toEqual(colors);
    expect(geometry.getAttribute('position').array).not.toEqual(positions);
    expect(Array.from(geometry.getAttribute('normal').array).every(Number.isFinite)).toBe(true);
  });

  it('leaves real clearance through each wheel opening and the inboard floor', () => {
    const model = new VehicleModel(vehicleTuning);
    const shell = new Mesh(model.body.geometry, new MeshBasicMaterial({ side: DoubleSide }));
    shell.updateMatrixWorld();
    for (const wheel of vehicleTuning.wheels) {
      const side = Math.sign(wheel.x);
      const ray = new Raycaster(new Vector3(side * 0.6, 0.25, wheel.z), new Vector3(side, 0, 0), 0, 0.36);
      expect(ray.intersectObject(shell)).toHaveLength(0);
    }
  });

  it('articulates the solid axles and hides only the boards that have been placed', () => {
    const model = new VehicleModel(vehicleTuning);
    model.suspension.update([0.11, -0.08, -0.04, 0.03]);
    expect(model.suspension.axles[0].position.y).toBeCloseTo(0.015);
    expect(model.suspension.axles[0].rotation.z).toBeLessThan(0);
    expect(model.suspension.axles[1].position.y).toBeCloseTo(-0.005);
    expect(model.suspension.axles[1].rotation.z).toBeGreaterThan(0);
    expect(model.suspension.axles.map((axle) => axle.position.z)).toEqual([-1.15, 1.15]);
    // The boards on the vehicle go one at a time (v2.51; a pair at a time from v2.40).
    const shown = () => model.stowed.reduce((n, place) => n + (place.mesh.visible ? place.boards : 0), 0);
    for (const count of [4, 3, 2, 1]) {
      model.setPlanksOnRack(count);
      expect(shown()).toBe(count);
      expect(model.rackPlanks.visible).toBe(true);
    }
    model.setPlanksOnRack(0);
    expect(model.rackPlanks.visible).toBe(false);
    model.setPlanksOnRack(4);
    expect(model.rackPlanks.children.filter((plank) => plank.visible)).toHaveLength(2);
  });

  it('draws each stowed place with one board or both, on every vehicle (v2.51)', () => {
    for (const [id, look] of Object.entries(vehicleLooks))
      for (const i of [0, 1]) {
        const g = look.plank(i);
        const stow = g.getAttribute('stow');
        expect(stow, `${id} place ${i}`).toBeDefined();
        const parts = new Set(Array.from(stow.array));
        // An upper board, and fittings drawn down onto the lower one.
        expect(parts.has(Stow.Pair), `${id} place ${i}: upper board`).toBe(true);
        expect(parts.has(Stow.Single), `${id} place ${i}: fittings for one board`).toBe(true);
        expect(parts.has(Stow.Always), `${id} place ${i}: lower board`).toBe(true);
        // With one board the place is lower: nothing stands where the upper board was.
        const top = (hidden: number) => {
          const p = g.getAttribute('position');
          let y = -Infinity;
          for (let k = 0; k < p.count; k++) if (stow.getX(k) !== hidden) y = Math.max(y, p.getY(k));
          return y;
        };
        if (id !== 'camel') expect(top(Stow.Pair), `${id} place ${i}`).toBeLessThan(top(Stow.Single) - 0.01);
      }
  });

  it('updates the detailed model from real suspension, steering and brake input', async () => {
    const scene = await makeScene({ speed: 5 });
    const model = new VehicleModel(vehicleTuning);
    const lenses = model.body.material as MeshStandardMaterial[];
    model.update(scene.vehicle, 1, 1 / 60);
    const running = lenses[5].emissiveIntensity;
    scene.run(0.15, { brake: 1, steer: 0.5 });
    model.update(scene.vehicle, 1, 1 / 60);
    expect(lenses[5].emissiveIntensity).toBeGreaterThan(running);
    expect(Math.abs(model.wheels[0].pivot.rotation.y)).toBeGreaterThan(0);
    for (let i = 0; i < 4; i++) {
      expect(model.wheels[i].pivot.position.y).toBeCloseTo(
        vehicleTuning.wheels[i].y - scene.vehicle.wheels[i].suspension,
      );
    }
    const position = scene.vehicle.body.translation();
    expect(model.root.position.toArray()).toEqual([position.x, position.y, position.z]);
    expect(model.suspension.axles.every((axle) => axle.position.toArray().every(Number.isFinite))).toBe(true);
    scene.physics.world.free();
  });

  it('draws a flat tyre squashed flat where it meets the ground, bulging out, and the rim round', async () => {
    const scene = await makeScene({});
    const model = new VehicleModel(vehicleTuning);
    scene.vehicle.condition.tyres[0] = 0;
    scene.run(1, {});
    model.update(scene.vehicle, 1, 1 / 60);
    const [flat, round] = [model.wheels[0], model.wheels[1]];
    expect(flat.mesh.geometry).not.toBe(round.mesh.geometry);
    // In the wheel's own frame (spun back), the lowest point of the tyre is the ground.
    const lowest = (w: (typeof model.wheels)[number]) => {
      w.spin.updateMatrix();
      const pos = w.mesh.geometry.getAttribute('position');
      let y = Infinity;
      let x = 0;
      const v = new Vector3();
      for (let i = 0; i < pos.count; i++) {
        v.fromBufferAttribute(pos, i).applyMatrix4(w.spin.matrix);
        y = Math.min(y, v.y);
        // How wide the tyre is down by the ground.
        if (v.y < -0.24) x = Math.max(x, Math.abs(v.x));
      }
      return { y, x };
    };
    const drop = damageTuning.tyre.flatDrop;
    expect(lowest(flat).y).toBeGreaterThan(-(vehicleTuning.wheelRadius - drop) - 0.05);
    expect(lowest(round).y).toBeLessThan(-vehicleTuning.wheelRadius + 0.02);
    expect(lowest(flat).x).toBeGreaterThan(lowest(round).x + 0.02);
    // Pumped up again, it is round.
    scene.vehicle.condition.tyres[0] = 1;
    model.update(scene.vehicle, 1, 1 / 60);
    expect(flat.mesh.geometry).toBe(round.mesh.geometry);
    scene.physics.world.free();
  });

  it('turns the steering wheel with the front wheels and drives the dash gauges', async () => {
    const scene = await makeScene({ speed: 5 });
    const model = new VehicleModel(vehicleTuning);
    scene.run(0.5, { steer: 1, throttle: 0.4 });
    for (let i = 0; i < 120; i++) model.update(scene.vehicle, 1, 1 / 60);
    // A right turn winds the wheel clockwise as the driver sees it, over a full turn at lock.
    expect(model.instruments.wheel.rotation.z).toBeLessThan(-Math.PI * 2);
    const kmh = Math.abs(scene.vehicle.speed) * 3.6;
    expect(kmh).toBeGreaterThan(5);
    expect(-model.instruments.needles.speed.rotation.z).toBeCloseTo(
      DIAL_START + (DIAL_SWEEP * kmh) / vehicles.shortie.cabin.dials.speed.max,
      2,
    );
    const rpm = scene.vehicle.drivetrain.rpm;
    expect(-model.instruments.needles.rpm.rotation.z).toBeCloseTo(
      DIAL_START + (DIAL_SWEEP * rpm) / vehicles.shortie.cabin.dials.rpm.max,
      2,
    );
    scene.run(0.3, { steer: -1 });
    model.update(scene.vehicle, 1, 1 / 60);
    expect(model.instruments.wheel.rotation.z).toBeGreaterThan(0);
    scene.physics.world.free();
  });
});
