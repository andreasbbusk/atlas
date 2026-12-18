import type { BodyName } from './bodies'

// Longitude in map turns, camera pitch in radians, magnification and light angle.
export type Observation = {
  title: string
  text: string
  pose: [number, number, number, number]
  layer?: number
}

export const observations: Record<BodyName, Observation[]> = {
  Sun: [
    {
      title: 'Photosphere',
      pose: [0.68, -0.12, 1, -180],
      text: 'The bright disk is the photosphere, the layer where light escapes. Its rim looks dimmer because we see cooler gas higher up at that angle.',
    },
    {
      title: 'First bite',
      pose: [0.68, -0.12, 1.15, -130],
      text: 'The Moon crosses from the left. It looks almost as wide as the Sun because its much smaller diameter is matched by its much shorter distance from Earth.',
    },
    {
      title: 'Totality',
      pose: [0.68, -0.12, 1, 0],
      text: 'With the photosphere hidden, the faint outer atmosphere comes into view. Even a slight shift in alignment exposes the brilliant edge of the disk.',
    },
  ],
  Mercury: [
    {
      title: 'Crater rays',
      pose: [0.679, -0.6, 1.2, -24],
      text: 'Follow the pale streaks out from the bright crater. An impact flung crushed rock across the surface. The rays fade as the exposed material weathers in space.',
    },
    {
      title: 'Low Sun',
      pose: [0.29, 0.21, 2.15, 73],
      text: 'Look along the boundary between day and night. A real crater casts a long shadow here. The shading in this mosaic is fixed, even when the direction of sunlight changes.',
    },
    {
      title: 'North pole',
      pose: [0.42, -1.51, 1.45, -48],
      text: 'Mercury barely tilts. Sunlight skims the polar crater rims, leaving some floors in permanent shadow. Radar has found evidence of water ice in those cold traps.',
    },
  ],
  Venus: [
    {
      title: 'Cloud deck',
      pose: [0.18, 0.16, 1, -43],
      text: 'Follow the cream-coloured streaks across the disk. Switch to radar to see the same hemisphere beneath the clouds.',
    },
    {
      title: 'Radar',
      pose: [0.18, 0.16, 1, -43],
      layer: 1,
      text: 'Radar pulses pass through the clouds and bounce off rock. Rough slopes can send a strong echo back to the spacecraft. The amber colours are illustrative.',
    },
    {
      title: 'Highlands',
      pose: [0.77, 0.12, 2, 28],
      layer: 1,
      text: 'Trace the bright, broken belt of Aphrodite Terra near the equator. Ridges and troughs record how the crust stretched and folded.',
    },
  ],
  Earth: [
    {
      title: 'Daylight',
      pose: [0.585, -0.46, 1.15, -28],
      text: 'Find the narrow green Nile Valley crossing the Sahara. It widens into a fan at the Mediterranean. Switch to night to see how closely settlements follow the water.',
    },
    {
      title: 'Night lights',
      pose: [0.585, -0.46, 2.25, 173],
      text: 'A thread of lights runs south from the Nile Delta. In daylight the same narrow corridor stands out as a strip of farmland.',
    },
    {
      title: 'Infrared',
      pose: [0.32, -0.18, 1.25, 0],
      layer: 1,
      text: 'Purple marks cold cloud tops in this simulated view. Yellow shows where more heat escapes to space.',
    },
  ],
  Mars: [
    {
      title: 'Canyons',
      pose: [0.303, 0.2, 1.25, -44],
      text: 'The dark gash east of the Tharsis volcanoes is Valles Marineris. Its linked canyons stretch roughly 4,000 km. Some sections reach 7 km deep.',
    },
    {
      title: 'Lowlands',
      pose: [0.68, -1.05, 1.15, 32],
      text: 'The north sits much lower than the cratered south. Compare this dry basin with the ocean view. Both use the same terrain measured by a laser altimeter.',
    },
    {
      title: 'Ocean',
      pose: [0.68, -1.05, 1.15, 32],
      layer: 1,
      text: 'This hypothetical ocean reaches 2.5 km below the Martian reference level. Switch to Lowlands to see which ridges would become islands.',
    },
  ],
  Jupiter: [
    {
      title: 'Belts',
      pose: [0.41, 0.05, 1, -35],
      text: 'The pale zones and darker belts run parallel to the equator. Neighbouring jet streams race in opposite directions along their boundaries.',
    },
    {
      title: 'Red Spot',
      pose: [0.37, 0.38, 2.45, -20],
      text: 'The Great Red Spot is a vast rotating storm south of the equator. Look at the narrow lanes of cloud curling around the oval and spilling into its wake.',
    },
    {
      title: 'White ovals',
      pose: [0.25, 0.75, 2.1, 36],
      text: 'Look farther south for smaller white storms lined up along a band. Ovals like these can last for years and sometimes merge into a larger vortex.',
    },
  ],
  Saturn: [
    {
      title: 'Ring plane',
      pose: [0.74, -0.19, 1, -32],
      text: 'Seen nearly edge-on, the rings shrink to a thin line. The next view looks down on the ring plane. Each piece of ice follows its own orbit around Saturn.',
    },
    {
      title: 'Division',
      pose: [0.74, 0.82, 1.12, -24],
      text: 'Find the dark lane just inside the outer bright ring. The Cassini Division separates the A and B rings. It still contains some orbiting material.',
    },
    {
      title: 'Shadows',
      pose: [0.74, 0.22, 1.45, 98],
      text: 'Saturn blocks sunlight from part of the rings. The dark wedge points away from the Sun. The rings also cast bands of shade on the clouds.',
    },
  ],
  Uranus: [
    {
      title: 'Axial tilt',
      pose: [0.6, -0.35, 1, -35],
      text: 'The rings trace the equator. Their nearly upright angle gives away the planet’s 98° axial tilt.',
    },
    {
      title: 'Solstice',
      pose: [0.6, 0.04, 1.7, -90],
      text: 'The boundary between day and night almost follows the equator. A single season here lasts about 21 Earth years.',
    },
    {
      title: 'Rings',
      pose: [0.6, -1.31, 1, 12],
      text: 'Seen from above the pole, the narrow rings spread out. The bright outer line is the epsilon ring, about 51,000 km from the centre. Four rings are shown with exaggerated widths.',
    },
  ],
  Neptune: [
    {
      title: 'Methane',
      pose: [0.54, 0.12, 1, -46],
      text: 'Methane absorbs red light high in the atmosphere. Compare this approximate natural colour with the deeper blue of the storm views, where contrast is enhanced to bring out the clouds.',
    },
    {
      title: 'Dark Spot',
      pose: [0.546, 0.32, 2.15, -12],
      layer: 1,
      text: 'Voyager 2 saw the Great Dark Spot in 1989. When Hubble looked in 1994, the storm had vanished. This view preserves the earlier pattern.',
    },
    {
      title: 'Cloud tops',
      pose: [0.5, 0.42, 2.55, 48],
      layer: 1,
      text: 'The white streaks beside the vortex sit high above the darker clouds. As air rises over the storm it cools, allowing methane ice crystals to form.',
    },
  ],
  Europa: [
    {
      title: 'Fractures',
      pose: [0.39, -0.13, 1.12, -36],
      text: 'Dark lines arc across the ice. Jupiter’s gravity flexes Europa as its distance changes, repeatedly stressing the frozen shell above a salty ocean.',
    },
    {
      title: 'Crossings',
      pose: [0.414, -0.42, 1.85, 24],
      text: 'Trace one line to a crossing. Where one ridge cuts through another, the continuous ridge is usually younger.',
    },
    {
      title: 'Coverage',
      pose: [0.76, 0.12, 1.22, -18],
      text: 'Notice the abrupt change in sharpness. Voyager and Galileo photographed different areas at different distances. The straight seams belong to the mosaic, not the ice.',
    },
  ],
  Enceladus: [
    {
      title: 'Craters',
      pose: [0.46, -0.86, 1.3, -34],
      text: 'The northern ice preserves overlapping impact craters. Compare it with the smoother south, where fresh activity has erased much of the impact record.',
    },
    {
      title: 'South pole',
      pose: [0.31, 1.5, 1.7, 24],
      text: 'Four long fractures near the south pole are known as tiger stripes. Heat escapes along them, and jets carry material from the ocean into space.',
    },
    {
      title: 'Ice jets',
      pose: [0.31, 0, 1, 141],
      text: 'Sunlight catches ice grains as they fan out from four fractures called tiger stripes. Some grains escape to feed Saturn’s E ring. The jets are illustrated.',
    },
  ],
}
