import { coverAt, groundAt, shotAt, shots } from '../story/timeline.ts'

// How words stand on the picture behind them.
export function backdropAt(time: number) {
  const { ground } = shots[shotAt(time)]!
  const down = coverAt(time) > 0.5
  const height = down ? groundAt(time).eye[1] : Infinity
  return {
    dusty: down && ground === 'mars',
    // Down on a world the words move up into its sky.
    grounded: height < (ground === 'mars' ? 3 : 90),
    // Dark words over bright cloud, light words everywhere else.
    bright: ground === 'venus' && height > 4.2 && height < 64,
  }
}
