import { orbit } from '../moves.ts'
import type { Shot } from './shot.ts'
import { PHOTO } from '../photo.ts'
import { probe } from '../venera.ts'
import { worlds } from '../worlds.ts'

export const venus: Shot = {
  ...worlds.Venus,
  id: 'venus',
  dur: 83.5,
  title: 'Venus',
  card: true,
  moves: [
    orbit('Venus', [
      [7, -58, 8, 5.4, 0.42],
      [15.9, -70, 9, 3.9, 0.4],
    ]),
    probe([
      [21, 186, 18, 46, 1, 2],
      [26, 176, 0, 30, 6, 3.6],
      [29.7, 171, -6, 25, 6.4, 4],
      [33.5, 166, -6, 22, 4.6, 3],
      [37.5, 161, 4, 8, 1.6, 4],
      [42.8, 154, 14, 5.8, 1.05, 5.4],
      [49.6, 146, 14, 5.1, 1.05, 5],
      [57.3, 135, 14, 4.6, 1.05, 5],
      [63.5, 125, 14, 4.3, 1.05, 5],
      [71.5, 117, 14, 4.8, 1.05, 5],
    ]),
    // Up over the edge of Venus, with Mars ahead.
    orbit('Venus', [
      [77.5, -64, 9, 3.2, 0.42],
      [80, -62, 8, 4, 0.42],
    ]),
  ],
  lines: [
    [7.8, 12, 'Almost the same size as Earth, but a little closer to the Sun.'],
    [13, 17.8, 'In 1982 a Soviet probe, Venera 13, went to see what lay under the clouds.'],
    [27.5, 32.1, 'Fifty-five kilometres up, it is as warm as a summer’s day.'],
    [34.1, 39.5, 'It lets go of its parachute. The air is thick enough to fall through slowly.'],
    [45.1, 49.3, 'On the ground it is 460 °C. Hot enough to melt lead.'],
    [53.7, 57.5, 'It took the first colour pictures from the ground of Venus.'],
    [58.5, 64.5, 'The air presses like the sea 900 metres down. Built to last 32 minutes, the probe lasted 127.'],
    [65.5, 71.3, 'Venus has too much air. It traps the heat, and any ocean it had is gone.'],
  ],
  fx: {
    chart: [
      [0, 1],
      [2.2, 1],
      [6, 0],
    ],
    zone: [
      [0, 1],
      [3, 0],
    ],
    shake: [
      [19.66, 0],
      [22.5, 0.0016],
      [31.4, 0.0011],
      [34, 0.0026],
      [37.5, 0.0013],
      [44.4, 0.0008],
      [44.5, 0.0085],
      [44.85, 0.0032],
      [45.3, 0.0012],
      [46.3, 0],
      [71.7, 0],
      [73.1, 0.0022],
      [75.5, 0],
    ],
  },
  acts: [
    { at: 33.5, say: 'Cut the parachute' },
    { at: PHOTO, say: 'Take a picture', aims: 'camera' },
    { at: 70.9, say: 'Go to Mars' },
  ],
}
