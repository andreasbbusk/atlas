import { orbit } from '../moves.ts'
import type { Shot } from './shot.ts'
import { valley } from '../rover.ts'
import { worlds } from '../worlds.ts'

export const mars: Shot = {
  ...worlds.Mars,
  id: 'mars',
  dur: 105.4,
  title: 'Mars',
  card: true,
  moves: [
    orbit('Mars', [
      [8, -48.6, 14, 5.4, 0.42],
      [15, -45, 14, 4.7, 0.42],
    ]),
    valley([
      [23.4, 130, 46, 330, 0, 0],
      // Low over the water, with the Sun ahead.
      [27.8, 132, 34, 165, 1, 0],
      [33.4, 137, 21, 112, 3, 0],
      [38.6, 142, 17, 76, 3, 0],
      [41.5, 153, 20, 26, 3, 0],
      [45.71, 170, 18, 0.7, 5, 0],
      [49.5, 179, 10, 0.13, 5, 0],
      [53.5, 188, 6, 0.076, 5, 0],
      [57.37, 197, 6, 0.06, 5, 0],
      [60, 203, 9, 0.054, 5, 0.1],
      // Close enough to see the spots, and for the laser. Then back, to let the arm in.
      [64.6, 210, 28, 0.0165, 7, 1],
      [68.8, 215, 36, 0.0108, 6, 1],
      [72.7, 219, 33, 0.0116, 6, 1],
      [77.5, 225, 19, 0.03, 5, 1],
      [83, 232, 14, 0.055, 6, 1],
      [86.8, 234, 14, 0.06, 6, 1],
      [90.6, 237, 20, 0.5, 4, 1],
      [94, 242, 35, 26, 1, 1],
    ]),
    // Out over the night side, with Saturn ahead.
    orbit('Mars', [
      [100, 128, 9, 3.2, 0.42],
      [102, 130, 8, 3.8, 0.42],
    ]),
  ],
  lines: [
    [0.8, 5.9, 'So look the other way, one planet farther from the Sun.'],
    [9.4, 14.4, 'Mars is smaller and colder, but still inside the Goldilocks zone.'],
    [23.4, 29.8, 'This dry plain is Jezero crater. More than 3.5 billion years ago, it was a lake.'],
    [32, 36.6, 'A river ran in here. Its mud built the fan of land you see.'],
    [37.4, 42.4, 'Then Mars lost most of its air to space. The water went too.'],
    [48.6, 54.2, 'In 2021 Perseverance, a robot the size of a car, came to look for signs of life.'],
    [62.6, 67, 'In 2024 it found this rock, a metre long, with tiny dark-rimmed spots.'],
    [69.6, 75, 'Each flash turns a speck of rock to vapour. The light shows what it is made of.'],
    [76, 82.2, 'On Earth, microbes can leave spots like these. So can plain chemistry. Nobody knows yet.'],
    [83.4, 87.6, 'Mars has too little air. It could not hold on to its water.'],
  ],
  fx: {
    lake: [
      [25.8, 0],
      [32.2, 1],
      [38.6, 1],
      [42.93, 0],
    ],
  },
  acts: [
    { at: 25.8, say: 'Bring the water back' },
    { at: 68.2, say: 'Fire the laser', aims: 'laser' },
    { at: 86.8, say: 'Go to Saturn', reads: true },
  ],
}
