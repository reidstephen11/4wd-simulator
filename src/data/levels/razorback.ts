import type { EpisodeDef } from '../episodes';

export const razorbackLevel: EpisodeDef = {
  id: 'razorback',
  number: 2,
  title: 'Razorback Quarry',
  route: 'An old quarry with six technical lines',
  mapId: 'razorback',
  mission: 'Pick a line through the quarry',
  startHour: 10,
  weather: 'clear',
  feltRuts: true,
  clockRate: 0,
  fuelScale: 0,
  loadout: { fuel: 60, jerryCans: 0, spares: 1, plugs: 3 },
  briefing: [
    'This abandoned quarry has six optional obstacles. Follow the gravel haul road to scout the upper benches without tackling a red line. Base camp and the Upper Workshop repair damage and give you somewhere to restart.',
    'Shale Staircase climbs the quarry face. Knife Edge crosses a narrow, outward-leaning shelf above the face, and Breaker Drop dives back to the floor. Split Axle puts wheels in the air; Split Deck crosses a trench on an unrailed bridge; Black Sump is a two-stage mud recovery.',
  ],
  notes: {
    'quarry-staircase': {
      title: 'Shale Staircase',
      instruction: 'locks',
      text: 'Seven rock risers on a steep haul up the face. Pick one wheel at a time rather than hitting a ledge square at speed. Marked boulders give you a pull if you hang up.',
    },
    'quarry-drop': {
      title: 'Breaker Drop',
      instruction: 'range',
      text: 'Stop before the lip and look down the descent. Use low range, keep the wheels straight through the steepest part, and leave space before the erosion channels. The haul road is the way back up.',
    },
    'quarry-rim': {
      title: 'Knife Edge',
      instruction: 'precision',
      text: 'The rock shelf falls away to your right after the first bend. Keep the uphill edge in view, leave the broken outer edge alone and make corrections before the truck starts sliding.',
    },
    'quarry-twist': {
      title: 'Split Axle',
      instruction: 'locks',
      text: 'Holes alternate under the wheel lines. The open diffs can strand you with opposite wheels unloaded, and straddling both holes puts the belly near the rock.',
    },
    'quarry-bridge': {
      title: 'Split Deck',
      instruction: 'precision',
      text: 'The middle boards are missing over the trench. Get straight on the approach and keep one wheel line on each strip of timber. No rails will stop a slide.',
    },
    'quarry-sump': {
      title: 'Black Sump',
      instruction: 'winch',
      text: 'Two deep holes, with marked boulders by their exits. Check what you can reach before going in. If the truck stops moving, stop spinning the tyres and rig the next pull.',
    },
  },
  wrapUp: [],
  failures: {
    time: '',
    fuel: 'Out of fuel.',
    tyre: 'A flat tyre and nothing left to fix it with.',
    engine: 'The engine is wrecked.',
    swept: 'The vehicle cannot be recovered here.',
  },
};
