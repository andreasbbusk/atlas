import { far, orbit } from '../moves.ts'
import type { Shot } from './shot.ts'
import { valley } from '../rover.ts'
import { worlds } from '../worlds.ts'

export const mars: Shot = {
  ...worlds.Mars,
  id: 'mars',
  dur: 135,
  title: 'Mars',
  card: true,
  moves: [
    orbit('Mars', [
      [12.2, -48.6, 14, 5.4, 0.42],
      [22, -44, 14, 4.6, 0.42],
    ]),
    valley([
      [34, 148, 48, 330, 0, 0],
      [40, 152, 42, 150, 0, 0],
      [48, 158, 36, 104, 0, 0],
      [56, 164, 30, 66, 1, 0],
      [61, 168, 26, 24, 3, 0],
      [67, 173, 18, 0.7, 5, 0],
      [72, 179, 10, 0.13, 5, 0],
      [78, 188, 6, 0.076, 5, 0],
      [84, 197, 6, 0.06, 5, 0],
      [88, 203, 9, 0.054, 5, 0.1],
      // Close enough to see the spots, and for the laser. Then back, to let the arm in.
      [92.6, 210, 28, 0.0165, 7, 1],
      [97, 215, 36, 0.0108, 6, 1],
      [101, 219, 33, 0.0116, 6, 1],
      [106, 225, 19, 0.03, 5, 1],
      [112, 232, 14, 0.055, 6, 1],
      [115.6, 236, 20, 0.5, 4, 1],
      [119.6, 242, 35, 26, 1, 1],
    ]),
    far('Mars', [
      [130.4, -0.6],
      [138.6, 2.6],
    ]),
  ],
  lines: [
    [1, 6.6, 'So look the other way, one planet farther from the Sun.'],
    [14.4, 20.6, 'Mars is smaller and colder, but it is inside the Goldilocks zone.'],
    [35.8, 43.8, 'This dry plain is Jezero crater. More than 3.5 billion years ago, it was a lake.'],
    [48.4, 53.6, 'A river ran in here. Its mud piled up into the fan of land you see.'],
    [55.4, 61.6, 'Then Mars lost most of its air to space, and the water went too.'],
    [70, 75.6, 'In 2021 Perseverance, a robot the size of a car, came to look for signs of life.'],
    [77, 83.2, 'It has driven more than 45 kilometres, farther than anything else on another world.'],
    [91, 96, 'In 2024 it found this rock, a metre long, with tiny dark-rimmed spots.'],
    [98, 104, 'Each flash turns a speck of rock to vapour. The light shows what it is made of.'],
    [105.4, 112, 'On Earth, microbes can leave spots like these. So can plain chemistry. Nobody knows yet.'],
    [113.4, 118.6, 'Mars has too little air. It could not hold on to its water.'],
  ],
  fx: {
    chart: [
      [0, 1],
      [7, 1],
      [11.6, 0],
      [123.6, 0],
      [128, 1],
    ],
    zone: [
      [0, 1],
      [7, 1],
      [11.6, 0],
      [123.6, 0],
      [128, 1],
    ],
    lake: [
      [37.8, 0],
      [44.6, 1],
      [55, 1],
      [63, 0],
    ],
  },
  acts: [
    { at: 37.8, say: 'Bring the water back' },
    { at: 96.4, say: 'Fire the laser', aims: 'laser' },
  ],
}
