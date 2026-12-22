import { orbit } from '../moves.ts'
import type { Shot } from './shot.ts'
import { HOME } from '../horizon.ts'
import { worlds } from '../worlds.ts'

export const home: Shot = {
  ...worlds.Earth,
  id: 'home',
  dur: 54,
  title: 'Earth',
  // Turned back by its own spin, so the last frame is the first again.
  lon: 0.62 + 54 * 0.0006,
  moves: [
    // In over the night side, up until the Sun clears the horizon, and round into the day.
    orbit('Earth', [
      [30.4, -182, 8, 3.6, 0.16, 38, 3],
      [35.2, -179, 29, 1.72, 0, 45, 31],
      [39.2, -174, 45, 1.44, 0, 46, 41],
      [43.2, -152, 48, 1.42, 0, 46, 42],
      [48.4, -90, 27, 1.41, 0, 46, 40],
      [54, ...HOME],
    ]),
  ],
  lines: [
    [1, 7, 'So the right distance is not enough. The air has to be right as well.'],
    [8.4, 14, 'And the zone does not stay still. The Sun is slowly growing brighter.'],
    [15.6, 21.6, 'In about a billion years the zone will have left us, and our oceans will dry up too.'],
  ],
  fx: {
    chart: [
      [0, 1],
      [22, 1],
      [27, 0],
    ],
    zone: [
      [0, 1],
      [22, 1],
      [27, 0],
    ],
    age: [
      [9, 0],
      [19, 1],
      [27, 1],
    ],
  },
}
