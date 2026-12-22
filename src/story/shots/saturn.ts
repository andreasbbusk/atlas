import { near, orbit } from '../moves.ts'
import type { Shot } from './shot.ts'
import { worlds } from '../worlds.ts'

export const saturn: Shot = {
  ...worlds.Saturn,
  id: 'saturn',
  dur: 58,
  title: 'Saturn',
  card: true,
  moves: [
    orbit('Saturn', [
      [14.4, -18, 17, 9.4, 0.42],
      [21, -40, 15, 7.4, 0.41, 36],
      [27, -92, 11, 6.6, 0.42, 37],
      [32, -148, 7, 7.9, 0.4, 36],
      [36.6, -181.4, 4.2, 9.9, 0.4],
      [41, -182.2, 4, 10, 0.4, 32],
      [47, -182.8, 3.9, 10, 0.4, 30],
    ]),
    near('Earth', [
      [58.6, -5],
      [78.6, 1],
    ]),
  ],
  lines: [
    [1, 7, 'Now step far outside the zone. Saturn gets a hundredth of our sunlight.'],
    [15.2, 21.4, 'Its rings are billions of pieces of ice. There is plenty of water, all of it frozen.'],
    [28.6, 35, 'This is Saturn from behind, hiding the Sun. The spacecraft Cassini saw it like this in 2013.'],
    [37.8, 41.4, 'That dot is Earth, 1.4 billion kilometres away.'],
    [42.4, 47.4, 'Every living thing we know of is on it.'],
  ],
  acts: [{ at: 36.6, say: 'Find Earth' }],
  fx: {
    chart: [
      [0, 1],
      [6, 1],
      [11, 0],
      [49.5, 0],
      [54, 1],
    ],
    zone: [
      [0, 1],
      [6, 1],
      [11, 0],
      [52, 0],
      [56.6, 1],
    ],
  },
}
