import { type Marks, move } from './moves.ts'
import { facing } from './pose.ts'

// Along with the ice of Saturn's rings: azimuth, elevation, distance, and how far the camera has
// moved on among the pieces, in metres.
export const drift = (marks: Marks) =>
  move(marks, (_, az, el, away, on) => facing('rings', [0, 0, -on!], az!, el!, away!, 4), { ground: true })
