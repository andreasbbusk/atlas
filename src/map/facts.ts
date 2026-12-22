import type { WorldName } from '../story/orbits.ts'

// What the map tells about each world.
export const facts: Record<WorldName, { told: Record<'Sunlight' | 'Air' | 'Water', string>; ground?: string }> = {
  Mercury: {
    told: {
      Sunlight: '6.7 times ours',
      Air: 'Almost none',
      Water: 'Ice, in craters near the poles where the Sun never shines.',
    },
  },
  Venus: {
    told: {
      Sunlight: 'Almost twice ours',
      Air: '90 times ours',
      Water: 'A trace of vapour. If it had an ocean, it is gone.',
    },
    ground: 'Land beside Venera 13',
  },
  Earth: {
    told: {
      Sunlight: '1,361 watts on every square metre',
      Air: '1 bar at sea level',
      Water: 'Oceans, over 71% of the surface.',
    },
  },
  Mars: {
    told: {
      Sunlight: 'Less than half of ours',
      Air: 'Under 1% of ours',
      Water: 'Ice, at the poles and under the ground.',
    },
    ground: 'Land beside Perseverance',
  },
  Jupiter: {
    told: {
      Sunlight: 'A 27th of ours',
      Air: 'Deep gas, with no solid ground',
      Water: 'Clouds. And its moon Europa most likely hides an ocean under ice.',
    },
  },
  Saturn: {
    told: {
      Sunlight: 'A 90th of ours',
      Air: 'Deep gas, with no solid ground',
      Water: 'Ice, in its rings. Its small moon Enceladus sprays water into space.',
    },
  },
  Uranus: {
    told: {
      Sunlight: 'A 370th of ours',
      Air: 'Deep gas, with no solid ground',
      Water: 'Probably deep inside, hot and crushed into something stranger.',
    },
  },
  Neptune: {
    told: {
      Sunlight: 'A 900th of ours',
      Air: 'Deep gas, with no solid ground',
      Water: 'Probably deep inside, as in Uranus. Sunlight takes four hours to get here.',
    },
  },
}
