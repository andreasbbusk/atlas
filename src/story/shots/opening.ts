import { near, orbit } from '../moves.ts'
import type { Shot } from './shot.ts'
import { PASS } from '../moon.ts'
import { HOME } from '../horizon.ts'
import { worlds } from '../worlds.ts'

export const opening: Shot = {
  ...worlds.Earth,
  id: 'earth',
  dur: 52,
  title: 'The Goldilocks Paradox',
  lon: 0.62,
  moves: [
    // One long pull back, from the waves to the whole neighbourhood.
    orbit('Earth', [
      [0, ...HOME],
      [6, -50, 10.6, 2.6, 0.26, 39, 13],
      [12, -54, 12, 4.6, 0.42, 34, 0],
      [14.6, -56.4, 13, 7, 0.42, 32, -1],
      // Out past the Moon, until its edge comes up under the Earth.
      [17.2, ...PASS(-1.2, -0.42)],
      [18.6, ...PASS(-0.25, -0.08)],
      [25.4, ...PASS(0.14, 0.1)],
    ]),
    near('Earth', [
      [35.5, -6],
      [52.8, 0.6],
    ]),
  ],
  lines: [
    [6.8, 12.2, 'This is the only planet we know of with oceans on its surface.'],
    [19.4, 25, 'The Moon gets the same sunlight as we do. But it has no air, and no oceans.'],
    [27.4, 33.2, 'Closer to the Sun, our oceans would boil away. Farther out, they would freeze.'],
    [34.8, 39.8, 'Not too hot, not too cold. This green band is the Goldilocks zone.'],
    [40.6, 46, 'Venus and Mars are right next to us. Long ago, both may have had oceans too.'],
    [46.8, 51.4, 'Today they are dry. What went wrong?'],
  ],
  fx: {
    chart: [
      [27, 0],
      [31.5, 1],
    ],
    zone: [
      [31, 0],
      [34.5, 1],
      [52, 1],
    ],
  },
  acts: [{ at: 0, say: 'Begin' }],
}
