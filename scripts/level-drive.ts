/**
 * Dev helper: drive each Ironbark Creek line with the autopilot and print how it went
 * (finished or how far short, time, steepest pitch and roll, deepest water).
 * Usage: npx vite-node scripts/level-drive.ts [--razorback] [track id ...]   (default: every signed line)
 * Each line is tried crawling in low range with both lockers, then with open diffs; lines
 * marked `back` are driven from their far end.
 */
import { environmentFor, lateAfternoon } from '../src/data/environment';
import { ironbarkLevel } from '../src/data/levels/ironbark';
import { ironbarkMap } from '../src/data/levels/ironbarkMap';
import { razorbackMap } from '../src/data/levels/razorbackMap';
import { razorbackLevel } from '../src/data/levels/razorback';
import { buildWorld } from '../src/sim/world/world';
import { driver, runLeg, type Lockers } from '../tests/helpers/drive';

const quarry = process.argv.includes('--razorback');
const world = buildWorld(quarry ? razorbackMap : ironbarkMap);
// The level's ruts are felt (v0.31): the car presses and feels them here as it does in the game.
// RUTS=off drives without, to compare.
const ruts = process.env.RUTS !== 'off' && !!(quarry ? razorbackLevel : ironbarkLevel).feltRuts;
const wet = process.argv.includes('--wet');
const env = wet ? environmentFor({ time: 'afternoon', weather: 'wet' }) : lateAfternoon;
const { drive, scene } = driver(world, env, { ruts });
console.log(`ruts ${ruts ? 'felt' : 'off'} · ${wet ? 'after rain' : 'dry'}`);
/** [track, driven from the far end]. */
const LINES: [string, boolean][] = [
  ['knoll-rock-climb', false],
  ['knoll-switchbacks', false],
  ['knoll-side-slope', false],
  ['knoll-drop', false],
  ['knoll-steep-descent', false],
  ['knoll-axle-twisters', false],
  ['knoll-bog-trench', false],
  ['creek-ford', false],
  ['creek-ford', true],
  ['creek-deep', false],
  ['creek-deep', true],
  ['creek-chute', false],
  ['creek-chute', true],
  ['bog-hole', false],
  ['rock-garden', false],
  ['rock-garden', true],
];
const want = process.argv.slice(2).filter((arg) => !arg.startsWith('--'));
const quarryLines = razorbackMap.tracks.slice(1).map((t): [string, boolean] => [t.id, false]);
for (const [id, back] of quarry ? quarryLines : LINES) {
  if (want.length && !want.includes(id)) continue;
  for (const lockers of ['both', 'open'] as Lockers[]) {
    const r = await drive(id, lockers, back, 240, undefined, 25);
    console.log(
      `${id.padEnd(20)} ${back ? 'back' : 'fwd '} ${lockers.padEnd(5)} ${r.done ? 'DONE ' : `short ${r.remaining.toFixed(1).padStart(5)} m`}  ${r.time.toFixed(0).padStart(3)} s  pitch ${r.pitch.toFixed(0)}°  roll ${r.roll.toFixed(0)}°  water ${r.water.toFixed(2)}  off-line ${r.deviation.toFixed(1)}`,
    );
  }
  if (quarry && (id === 'quarry-sump' || id === 'quarry-staircase')) {
    const s = await scene(id, back, 'both');
    try {
      const r = await runLeg(s, s.track, back, 240, true, undefined, undefined, 0, 45);
      console.log(
        `${id.padEnd(20)} with winch: ${r.done ? 'DONE' : `short ${r.remaining.toFixed(1)} m`}, ${r.winched} pulls, roll ${r.roll.toFixed(0)}°`,
      );
    } finally {
      s.sim.physics.free();
    }
  }
}
