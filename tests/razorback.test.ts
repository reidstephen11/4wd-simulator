import { describe, expect, it } from 'vitest';
import { environmentFor, lateAfternoon } from '../src/data/environment';
import { episodeOrder, episodes } from '../src/data/episodes';
import { razorbackLevel } from '../src/data/levels/razorback';
import { razorbackMap } from '../src/data/levels/razorbackMap';
import { maps } from '../src/data/maps';
import { trailPoint, trailProgress } from '../src/sim/world/crawlTrail';
import { buildWorld } from '../src/sim/world/world';
import { driver, runLeg } from './helpers/drive';

const world = buildWorld(razorbackMap);
const { drive, trackOf } = driver(world, lateAfternoon, { ruts: true });
const lines = world.features.tracks.filter((t) => t.def.id !== 'quarry-haul');

describe('Razorback Quarry', () => {
  it('is a separate selectable playground with two camps and six signed starts', () => {
    expect(episodeOrder).toEqual(['ironbark', 'razorback']);
    expect(episodes.razorback).toBe(razorbackLevel);
    expect(maps[razorbackLevel.mapId].def).toBe(razorbackMap);
    expect(razorbackLevel.goal).toBeUndefined();
    expect(razorbackLevel.fuelScale).toBe(0);
    expect(lines).toHaveLength(6);
    const camps = razorbackMap.pois.filter((p) => p.kind === 'campsite');
    expect(camps).toHaveLength(2);
    for (const camp of camps) {
      const p = camp.reset!;
      expect(trailProgress(trackOf('quarry-haul'), p.x, p.z).distance).toBeLessThan(0.75);
      expect(
        Math.abs(world.terrain.heightAt(p.x + 1, p.z) - world.terrain.heightAt(p.x - 1, p.z)),
      ).toBeLessThan(0.2);
    }
    for (const line of lines) {
      const id = line.def.id;
      const p = razorbackMap.pois.find((poi) => poi.id === id)!.reset!;
      const r = trailProgress(line, p.x, p.z);
      expect(r.distance, id).toBeLessThan(0.1);
      expect(r.along, id).toBeCloseTo(5, 0);
      expect(razorbackLevel.notes[id], id).toBeDefined();
      expect(
        razorbackMap.props.some(
          (q) => q.kind === 'signpost' && q.text === line.def.name && Math.hypot(q.x - p.x, q.z - p.z) < 28,
        ),
        id,
      ).toBe(true);
    }
  });

  it('leaves open air on the rim, and a real trench under the bridge', () => {
    const h = (x: number, z: number) => world.terrain.heightAt(x, z);
    const rim = trackOf('quarry-rim');
    const rimCentre = trailPoint(rim, 113);
    const rimOutside = trailPoint(rim, 113, 10);
    expect(h(rimCentre.x, rimCentre.z) - h(rimOutside.x, rimOutside.z)).toBeGreaterThan(15);
    const gap = razorbackMap.gullies[0];
    expect(h(gap.x - 8, gap.z) - h(gap.x, gap.z)).toBeGreaterThan(3);
    expect(world.features.timbers.length).toBeGreaterThan(0);
  });

  it.each(lines.map((t) => t.def.id))(
    'allows a careful dry crawl on %s',
    async (id) => {
      const r = await drive(id, 'both', false, 180, undefined, 25);
      expect(r.done, `${id}: ${r.remaining.toFixed(1)} m short`).toBe(true);
      expect(r.tilt).toBeLessThan(65);
      if (id === 'quarry-rim') expect(r.roll).toBeGreaterThan(25);
    },
    30_000,
  );

  it('can strand the locked truck after rain, but two marked anchors get it out', async () => {
    const wet = driver(world, environmentFor({ time: 'afternoon', weather: 'wet' }), { ruts: true });
    const blocked = await wet.drive('quarry-sump', 'both', false, 180, undefined, 25);
    expect(blocked.done).toBe(false);
    const s = await wet.scene('quarry-sump');
    try {
      const result = await runLeg(s, s.track, false, 240, true, undefined, undefined, 0, 45);
      expect(result.done).toBe(true);
      expect(result.winched).toBe(2);
    } finally {
      s.sim.physics.free();
    }
  }, 30_000);
});
