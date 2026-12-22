import { near, orbit } from '../moves.ts'
import type { Shot } from './shot.ts'
import { PASS } from '../moon.ts'
import { HOME } from '../horizon.ts'
import { worlds } from '../worlds.ts'

export const opening: Shot = {
  ...worlds.Earth,
  id: 'earth',
  dur: 41.6,
  title: 'The Goldilocks Paradox',
  lon: 0.62,
  moves: [
    // One long pull back, from the waves to the whole neighbourhood.
    orbit('Earth', [
      [0, ...HOME],
      [5, -50, 10.6, 2.6, 0.26, 39, 13],
      [10, -54, 12, 4.6, 0.42, 34, 0],
      [12, -56.4, 13, 7, 0.42, 32, -1],
      // Out past the Moon, until its edge comes up under the Earth.
      [14, ...PASS(-1.2, -0.42)],
      [15.2, ...PASS(-0.25, -0.08)],
      [21, ...PASS(0.14, 0.1)],
    ]),
    near('Earth', [
      [28, -6],
      [42.6, 0.6],
    ]),
  ],
  lines: [
    [5, 9.4, 'Earth is the only planet we know of with oceans on its surface.'],
    [15.6, 20.6, 'The Moon gets the same sunlight. But it has no air, and no oceans.'],
    [21.2, 25.8, 'Closer to the Sun, our oceans would boil. Farther out, they would freeze.'],
    [27.2, 30.8, 'This green band is the Goldilocks zone.'],
    [31.7, 36.6, 'Venus and Mars are right next door. Long ago, both may have had oceans too.'],
    [37.4, 41.3, 'Today they are dry. What went wrong?'],
  ],
  fx: {
    chart: [
      [21.88, 0],
      [24.36, 1],
    ],
    zone: [
      [26.7, 0],
      [29, 1],
      [41.6, 1],
    ],
  },
  acts: [
    { at: 0, say: 'Begin' },
    { at: 41, say: 'Go to Venus' },
  ],
}
