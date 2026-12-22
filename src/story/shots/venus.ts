import { near, orbit } from '../moves.ts'
import type { Shot } from './shot.ts'
import { PHOTO } from '../photo.ts'
import { probe } from '../venera.ts'
import { worlds } from '../worlds.ts'

export const venus: Shot = {
  ...worlds.Venus,
  id: 'venus',
  dur: 109,
  title: 'Venus',
  card: true,
  moves: [
    orbit('Venus', [
      [9.4, -58, 8, 5.4, 0.42],
      [22, -70, 9, 3.9, 0.4],
    ]),
    probe([
      [33.5, 186, 18, 46, 1, 2],
      [40.5, 176, 0, 30, 6, 3.6],
      [45, 171, -6, 25, 6.4, 4],
      [49.4, 166, -6, 22, 4.6, 3],
      [54, 161, 4, 9.4, 1.9, 4],
      [60, 154, 14, 7.6, 1.2, 5.4],
      [68, 146, 14, 7, 1.2, 6],
      [78, 135, 14, 6.4, 1.2, 6],
      [88, 125, 14, 6.1, 1.2, 6],
      [94, 119, 14, 6.6, 1.2, 6],
    ]),
    near('Mars', [
      [106, 5],
      [112.4, 7.6],
    ]),
  ],
  lines: [
    [10.6, 16.2, 'Almost the same size as Earth, and a little closer to the Sun.'],
    [18, 24.4, 'In 1982 a Soviet space probe, Venera 13, dropped in to see what was under the clouds.'],
    [42.4, 47.8, 'Fifty-five kilometres up, it is as warm as a summer’s day.'],
    [50, 55.6, 'It lets go of its parachute. The air is thick enough to fall through slowly.'],
    [62.6, 68, 'On the ground it is about 460 °C. Hot enough to melt lead.'],
    [69.8, 75.4, 'It took the first colour pictures from the ground of Venus.'],
    [76.8, 81.8, 'The air presses as hard as the sea does 900 metres down.'],
    [83, 88, 'The probe was built to last 32 minutes. It lasted 127.'],
    [89.2, 95.2, 'Venus has too much air. It traps the heat, and any ocean it had is gone.'],
  ],
  fx: {
    chart: [
      [0, 1],
      [3, 1],
      [8, 0],
      [99.5, 0],
      [104, 1],
    ],
    zone: [
      [0, 1],
      [4, 0],
      [101.5, 0],
      [106, 1],
    ],
    shake: [
      [33, 0],
      [38, 0.0016],
      [47, 0.0011],
      [50, 0.0026],
      [54, 0.0013],
      [61.8, 0.0008],
      [62.05, 0.0065],
      [63.4, 0],
    ],
  },
  acts: [
    { at: 49.4, say: 'Cut the parachute' },
    { at: PHOTO, say: 'Take a picture', aims: 'camera' },
  ],
}
