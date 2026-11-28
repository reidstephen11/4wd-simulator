import { describe, expect, it } from 'vitest';
import { Vector3 } from 'three';
import type { VehicleId } from '../src/data/vehicle';
import { vehicles } from '../src/data/vehicles';
import { boardKindOf } from '../src/data/tools';
import { takeMountedSpares } from '../src/render/spares';
import { vehicleLooks } from '../src/render/vehicleLooks';
import { wheelBack } from '../src/render/wheelBack';

/**
 * The recovery boards stowed on each vehicle (v2.41): two stacked pairs where the planks were.
 * Taller and shorter than the planks, the first build of them ran through the roof spares of
 * five vehicles (the 40s' by 33 cm). This checks no stowed board, rail, pin or strap is inside
 * a spare wheel, and that the era-matched kinds go where they should.
 */
const ids = Object.keys(vehicleLooks) as VehicleId[];

describe('stowed recovery boards', () => {
  it('the Army vehicles carry steel sand channels, the Camel Trophy car sand ladders, the rest MaxTrax-style boards', () => {
    expect(boardKindOf('perentie')).toBe('channel');
    expect(boardKindOf('unimog')).toBe('channel');
    expect(boardKindOf('camel')).toBe('ladder');
    for (const id of ids.filter((i) => !['perentie', 'unimog', 'camel'].includes(i)))
      expect(boardKindOf(id), id).toBe('maxtrax');
  });

  for (const id of ids)
    it(`${id}: nothing of the stowed boards is inside a spare wheel`, () => {
      const look = vehicleLooks[id];
      const t = vehicles[id].tuning;
      takeMountedSpares();
      look.body(t, wheelBack(look.wheel(t)));
      const spares = takeMountedSpares();
      const v = new Vector3();
      for (const i of [0, 1]) {
        const p = look.plank(i).getAttribute('position');
        for (const s of spares) {
          let inside = 0;
          for (let k = 0; k < p.count; k++) {
            v.fromBufferAttribute(p, k).sub(s.position);
            const along = v.dot(s.axle);
            if (Math.abs(along) < s.halfWidth * 0.9 && v.addScaledVector(s.axle, -along).length() < s.radius)
              inside++;
          }
          expect(inside, `${id} pair ${i}, ${s.facing} spare`).toBe(0);
        }
      }
    });
});
