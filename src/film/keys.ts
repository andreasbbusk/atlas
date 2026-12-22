import type { Player } from './player.ts'
import { length } from '../story/timeline.ts'

// The whole story from the keyboard: Space and Enter act, Space also pauses, arrows step.
export function playerKeys(player: Player) {
  const back = () => player.skip(-1)
  const on = () => player.skip(1)
  const moves: Record<string, () => unknown> = {
    ArrowDown: on,
    ArrowRight: on,
    PageDown: on,
    ArrowUp: back,
    ArrowLeft: back,
    PageUp: back,
    Home: () => player.cut(0),
    End: () => player.cut(length),
  }
  return (event: KeyboardEvent) => {
    if (event.altKey || event.ctrlKey || event.metaKey) return
    const { key, target, repeat } = event
    const enter = key === ' ' || key === 'Enter'
    // Buttons and links keep their own keys. The act is the whole screen's.
    if (enter ? (target as HTMLElement).matches('button:not(.act), a, summary') : !moves[key]) return
    event.preventDefault()
    if (!enter) moves[key]!()
    else if (repeat) return
    else if (player.act.value) player.fire()
    else if (key === ' ') player.still.value = !player.still.value
  }
}
