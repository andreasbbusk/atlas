import { ease } from './math.ts'

// Where water boils away, stays or freezes: 0, 1 or 2, softly at the edges. The zone moves outward with age.
export const waterAt = (r: number, age: number) => {
  const place = r / (1 + 0.3 * age)
  return ease((place - 0.82) / 0.12) + ease((place - 1.55) / 0.3)
}
