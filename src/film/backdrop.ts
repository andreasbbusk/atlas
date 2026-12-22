import { coverAt, groundAt, shotAt, shots, since } from '../story/timeline.ts'

// How words stand on the picture behind them.
export function backdropAt(time: number) {
  const { ground } = shots[shotAt(time)]!
  const down = coverAt(time) > 0.5
  const height = down ? groundAt(time).eye[1] : Infinity
  return {
    dusty: down && ground === 'mars',
    icy: down && ground === 'rings',
    hot: ground === 'venus' && height < 14,
    // Down on a world, and low over the Earth, the words move up into its sky.
    grounded: (down && ground === 'mars') || height < 90 || since('home', time) > 8,
    // Dark words over bright cloud, light words everywhere else.
    bright: ground === 'venus' && height >= 14 && height < 64,
  }
}
