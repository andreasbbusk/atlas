import type { WorldName } from '../story/orbits.ts'

// The maps of each world from space: its surface, then the layers `space.wgsl` calls detail,
// region and nearby. Clouds, heights and sharper insets, and beside the Earth the Moon and its heights.
export const globes: Record<WorldName, [surface: string, ...layers: string[]]> = {
  Mercury: ['mercury.jpg'],
  Venus: ['venus.jpg', 'venus_clouds.jpg'],
  Earth: ['earth_daymap.jpg', 'moon.webp', 'moon_height.webp', 'earth_near.webp'],
  Mars: ['mars.jpg', 'mars_elevation.png', 'mars_region.webp', 'mars_near.webp'],
  Jupiter: ['jupiter.jpg'],
  Saturn: ['saturn.jpg'],
  Uranus: ['uranus.jpg'],
  Neptune: ['neptune.jpg'],
}
