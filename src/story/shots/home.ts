import { orbit } from '../moves.ts'
import type { Shot } from './shot.ts'
import { HOME } from '../horizon.ts'
import { worlds } from '../worlds.ts'

export const home: Shot = {
  ...worlds.Earth,
  id: 'home',
  dur: 28.4,
  title: 'Earth',
  // Turned back by its own spin, so the last frame is the first again.
  lon: 0.62 + 28.4 * 0.0006,
  moves: [
    // In over the night side, up until the Sun clears the horizon, and round into the day.
    orbit('Earth', [
      [8, -182, 8, 3.6, 0.16, 38, 3],
      [12.1, -179, 29, 1.72, 0, 45, 31],
      [15.6, -174, 45, 1.44, 0, 46, 41],
      [19.1, -152, 48, 1.42, 0, 46, 42],
      [23.6, -90, 27, 1.41, 0, 46, 40],
      [28.4, ...HOME],
    ]),
  ],
  lines: [
    [1, 5.8, 'So the right distance is not enough. The air has to be right as well.'],
    [11, 17.4, 'The Sun is slowly growing brighter. In about a billion years, our oceans will dry up too.'],
  ],
}
