import { drift } from '../ice.ts'
import { orbit } from '../moves.ts'
import type { Shot } from './shot.ts'
import { worlds } from '../worlds.ts'

export const saturn: Shot = {
  ...worlds.Saturn,
  id: 'saturn',
  dur: 58.6,
  title: 'Saturn',
  card: true,
  moves: [
    orbit('Saturn', [
      [8.5, -18, 17, 9.4, 0.42],
      [15.7, -40, 15, 7.4, 0.41, 36],
    ]),
    drift([
      [23.6, 104, 11, 15, 0],
      [27, 112, 7, 9, 3],
      [33.4, 122, 7, 9, 10],
    ]),
    orbit('Saturn', [
      [42, -148, 7, 7.9, 0.4, 36],
      [46, -181.4, 4.2, 9.9, 0.4],
      [49.8, -182.2, 4, 10, 0.4, 32],
      [55.1, -182.8, 3.9, 10, 0.4, 30],
    ]),
  ],
  lines: [
    [0.8, 5.8, 'Now step far outside the zone. Saturn gets a hundredth of our sunlight.'],
    [11, 16.3, 'Its rings are billions of pieces of ice. There is plenty of water, all of it frozen.'],
    [24.8, 31.6, 'Some are as small as a pebble, some as big as a house. They all circle Saturn side by side.'],
    [39, 44.8, 'From behind, Saturn hides the Sun. The spacecraft Cassini saw it like this in 2013.'],
    [47, 50.4, 'That dot is Earth, 1.4 billion kilometres away.'],
    [51.2, 55, 'Every living thing we know of is on it.'],
  ],
  acts: [
    { at: 16.2, say: 'Fly into the rings' },
    { at: 32.4, say: 'Find Earth' },
    { at: 55.1, say: 'Fly home' },
  ],
}
