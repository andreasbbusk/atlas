import { clamp } from '../story/math.ts'
import type { SolarMap } from './map.ts'

// One finger or the mouse turns the map, two fingers or the wheel move closer and away.
export function createHand(map: SolarMap) {
  const fingers = new Map<number, [number, number]>()
  const spread = () => {
    const [a, b] = [...fingers.values()]
    return a && b ? Math.hypot(a[0] - b[0], a[1] - b[1]) : 0
  }
  return {
    pointerdown(event: PointerEvent) {
      ;(event.currentTarget as HTMLElement).setPointerCapture(event.pointerId)
      fingers.set(event.pointerId, [event.clientX, event.clientY])
    },
    pointermove(event: PointerEvent) {
      const was = fingers.get(event.pointerId)
      if (!was) return
      const before = spread()
      fingers.set(event.pointerId, [event.clientX, event.clientY])
      if (before) map.zoom(Math.log(before / Math.max(1, spread())))
      else map.turn(event.clientX - was[0], event.clientY - was[1])
    },
    pointerup: (event: PointerEvent) => void fingers.delete(event.pointerId),
    pointercancel: (event: PointerEvent) => void fingers.delete(event.pointerId),
    wheel: (event: WheelEvent) => map.zoom(clamp(event.deltaY, -60, 60) * (event.ctrlKey ? 0.008 : 0.0022)),
  }
}
